"""
Skill Verification API Views
==============================
Endpoints:

  POST /api/verify/skills/code/submit/        — submit code to Judge0
  POST /api/verify/skills/code/results/       — poll results + evaluate quality
  POST /api/verify/skills/simulation/         — generate a scenario
  POST /api/verify/skills/simulation/submit/  — evaluate candidate's response

Authentication: IsAuthenticated (JWT)
Rate limiting:  3 code submissions / user / day (cache-backed)
                5 simulation attempts / user / day (cache-backed)
"""

import logging
from datetime import datetime, timezone

from django.core.cache import cache
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.verification.models import CandidateProfile, SkillVerification
from apps.verification.services.coding_service import (
    CodingService,
    CodeEvaluationFailed,
    Judge0SubmissionFailed,
    Judge0Unavailable,
)
from apps.verification.services.simulation_service import (
    SimulationService,
    SimulationEvaluationFailed,
    SimulationGenerationFailed,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Rate-limit helpers
# ---------------------------------------------------------------------------
_CODE_LIMIT       = 3
_SIM_LIMIT        = 5
_CACHE_TTL        = 86_400


def _rl_key(prefix: str, user_id: int) -> str:
    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    return f"{prefix}:{user_id}:{today}"


def _check_rl(prefix: str, user_id: int, limit: int) -> tuple[bool, int]:
    key      = _rl_key(prefix, user_id)
    attempts = cache.get(key, 0)
    if attempts >= limit:
        return False, 0
    cache.set(key, 1, timeout=_CACHE_TTL) if attempts == 0 else cache.incr(key)
    return True, limit - (attempts + 1)


def _get_or_create_candidate(user) -> CandidateProfile:
    profile, _ = CandidateProfile.objects.get_or_create(user=user)
    return profile


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

class TestCaseSerializer(serializers.Serializer):
    stdin           = serializers.CharField(default="", allow_blank=True)
    expected_output = serializers.CharField(default="", allow_blank=True)


class CodeSubmitSerializer(serializers.Serializer):
    code        = serializers.CharField(help_text="Source code.")
    language_id = serializers.IntegerField(
        min_value=1,
        help_text="Judge0 language ID (e.g. 71=Python3, 62=Java, 63=JS).",
    )
    test_cases  = TestCaseSerializer(many=True, min_length=1)
    skill_name  = serializers.CharField(max_length=150, default="coding")

    def validate_code(self, value):
        if not value.strip():
            raise serializers.ValidationError("Code cannot be blank.")
        return value


class CodeResultsSerializer(serializers.Serializer):
    submission_tokens  = serializers.ListField(
        child=serializers.CharField(),
        min_length=1,
        help_text="Token list returned by the submit endpoint.",
    )
    skill_name         = serializers.CharField(max_length=150, default="coding")
    code               = serializers.CharField(
        default="", allow_blank=True,
        help_text="Original code — enables LLM quality evaluation.",
    )
    problem_statement  = serializers.CharField(
        default="", allow_blank=True,
        help_text="Problem description — enables LLM quality evaluation.",
    )


class SimulationGenerateSerializer(serializers.Serializer):
    role       = serializers.CharField(max_length=150)
    difficulty = serializers.ChoiceField(
        choices=["easy", "medium", "hard"], default="medium"
    )


class SimulationSubmitSerializer(serializers.Serializer):
    scenario      = serializers.CharField(
        help_text="The scenario text presented to the candidate.",
    )
    user_response = serializers.CharField(
        min_length=20,
        help_text="Candidate's free-text response.",
    )
    role       = serializers.CharField(max_length=150)
    skill_name = serializers.CharField(max_length=150, required=False, allow_blank=True)


# ---------------------------------------------------------------------------
# View 1 — Submit code to Judge0
# ---------------------------------------------------------------------------

class CodeSubmitView(APIView):
    """
    POST /api/verify/skills/code/submit/

    Request:
        {
            "code":         "def solution(n): ...",
            "language_id":  71,
            "test_cases":   [{"stdin": "5", "expected_output": "120"}],
            "skill_name":   "python_fundamentals"
        }

    Response 202:
        {
            "submission_tokens": ["<uuid>", ...],
            "test_case_count":   1,
            "attempts_remaining": 2,
            "message": "Code submitted to Judge0. Call /code/results/ to get outcome."
        }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        allowed, remaining = _check_rl("code_submit", request.user.id, _CODE_LIMIT)
        if not allowed:
            return Response(
                {"detail": f"Daily coding submission limit ({_CODE_LIMIT}) reached."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        serializer = CodeSubmitSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        vd        = serializer.validated_data
        candidate = _get_or_create_candidate(request.user)
        service   = CodingService()

        try:
            result = service.submit_code(
                code=vd["code"],
                language_id=vd["language_id"],
                test_cases=vd["test_cases"],
                candidate_id=candidate.pk,
                skill_name=vd["skill_name"],
            )
        except Judge0Unavailable as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Judge0SubmissionFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception as exc:
            logger.exception("[SkillView] submit_code unexpected: %s", exc)
            return Response(
                {"detail": "Unexpected error. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                **result,
                "attempts_remaining": remaining,
                "message": (
                    "Code submitted to Judge0. "
                    "Call POST /api/verify/skills/code/results/ with submission_tokens to get outcome."
                ),
            },
            status=status.HTTP_202_ACCEPTED,
        )


# ---------------------------------------------------------------------------
# View 2 — Poll Judge0 results + evaluate quality
# ---------------------------------------------------------------------------

class CodeResultsView(APIView):
    """
    POST /api/verify/skills/code/results/

    Request:
        {
            "submission_tokens": ["<uuid>"],
            "skill_name":        "python_fundamentals",
            "code":              "<original code>",
            "problem_statement": "<problem description>"
        }

    Response 200:
        {
            "passed_cases":           1,
            "failed_cases":           0,
            "total_cases":            1,
            "pass_rate":              1.0,
            "execution_time":         45.5,
            "quality_eval":           { "score": 82, "feedback": "...", "red_flags": [] },
            "final_score":            84,
            "passed":                 true,
            "skill_verification_id":  12
        }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CodeResultsSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        vd        = serializer.validated_data
        candidate = _get_or_create_candidate(request.user)
        service   = CodingService()

        try:
            result = service.get_results(
                submission_tokens=vd["submission_tokens"],
                candidate_id=candidate.pk,
                skill_name=vd["skill_name"],
                code=vd.get("code", ""),
                problem_statement=vd.get("problem_statement", ""),
            )
        except Judge0Unavailable as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except (Judge0SubmissionFailed, CodeEvaluationFailed) as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception as exc:
            logger.exception("[SkillView] get_results unexpected: %s", exc)
            return Response(
                {"detail": "Unexpected error. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(result, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# View 3 — Generate AI simulation scenario
# ---------------------------------------------------------------------------

class SimulationGenerateView(APIView):
    """
    POST /api/verify/skills/simulation/

    Request:
        { "role": "Sales Executive", "difficulty": "medium" }

    Response 200:
        {
            "role":       "Sales Executive",
            "difficulty": "medium",
            "scenario":   "You are presenting to a skeptical CFO...",
            "context":    "The company is a mid-size SaaS firm...",
            "time_limit": 5
        }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SimulationGenerateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        vd      = serializer.validated_data
        service = SimulationService()

        try:
            result = service.generate_scenario(
                role=vd["role"],
                difficulty=vd["difficulty"],
            )
        except SimulationGenerationFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception as exc:
            logger.exception("[SkillView] generate_scenario unexpected: %s", exc)
            return Response(
                {"detail": "Unexpected error. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(result, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# View 4 — Submit simulation response for evaluation
# ---------------------------------------------------------------------------

class SimulationSubmitView(APIView):
    """
    POST /api/verify/skills/simulation/submit/

    Request:
        {
            "scenario":      "You are presenting to a skeptical CFO...",
            "user_response": "I would first acknowledge the CFO's concerns...",
            "role":          "Sales Executive",
            "skill_name":    "sales_simulation"   (optional)
        }

    Response 200:
        {
            "score":                  78,
            "passed":                 true,
            "feedback":               "Strong opening, clear structure...",
            "strengths":              ["Active listening", "Data-driven approach"],
            "improvement_areas":      ["Could quantify ROI more explicitly"],
            "skill_verification_id":  15
        }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        allowed, remaining = _check_rl("sim_submit", request.user.id, _SIM_LIMIT)
        if not allowed:
            return Response(
                {"detail": f"Daily simulation limit ({_SIM_LIMIT}) reached."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        serializer = SimulationSubmitSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        vd        = serializer.validated_data
        candidate = _get_or_create_candidate(request.user)
        service   = SimulationService()

        try:
            result = service.evaluate_response(
                scenario=vd["scenario"],
                user_response=vd["user_response"],
                role=vd["role"],
                candidate_id=candidate.pk,
                skill_name=vd.get("skill_name") or vd["role"],
            )
        except SimulationEvaluationFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except SimulationGenerationFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception as exc:
            logger.exception("[SkillView] evaluate_response unexpected: %s", exc)
            return Response(
                {"detail": "Unexpected error. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {**result, "attempts_remaining": remaining},
            status=status.HTTP_200_OK,
        )
