"""
EPFO Employment Verification API Views
========================================
POST /api/verify/employment/          — submit UAN, enqueue Celery task
GET  /api/verify/employment/status/  — poll task status by task_id

Authentication: IsAuthenticated (JWT)
Rate limiting:  Max 5 EPFO verifications per user per day via Django cache.

Task state machine (Celery result backend):
    PENDING   → task queued, not started yet
    STARTED   → worker picked it up
    SUCCESS   → verify_employment completed; result dict available
    FAILURE   → unhandled exception escaped the task; retry may be pending
    RETRY     → worker is about to retry after a transient failure
"""

import logging

from celery.result import AsyncResult
from django.core.cache import cache
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.verification.models import CandidateProfile, EmploymentVerification
from apps.verification.tasks import verify_employment_async

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
_DAILY_ATTEMPT_LIMIT = 5
_CACHE_TTL_SECONDS   = 86_400


# ---------------------------------------------------------------------------
# Input serializers
# ---------------------------------------------------------------------------

class EmploymentVerifySerializer(serializers.Serializer):
    uan_number = serializers.CharField(
        min_length=12,
        max_length=12,
        help_text="12-digit Universal Account Number.",
    )

    def validate_uan_number(self, value: str) -> str:
        cleaned = value.strip().replace(" ", "").replace("-", "")
        if not cleaned.isdigit() or len(cleaned) != 12:
            raise serializers.ValidationError("UAN must be exactly 12 digits.")
        return cleaned


class StatusQuerySerializer(serializers.Serializer):
    task_id = serializers.CharField(
        help_text="Celery task ID returned by the initiate endpoint.",
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _rate_limit_key(user_id: int) -> str:
    from datetime import datetime, timezone
    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    return f"epfo_attempts:{user_id}:{today}"


def _check_rate_limit(user_id: int) -> tuple[bool, int]:
    """Returns (is_allowed, attempts_remaining). Increments the counter."""
    key      = _rate_limit_key(user_id)
    attempts = cache.get(key, 0)
    if attempts >= _DAILY_ATTEMPT_LIMIT:
        return False, 0
    if attempts == 0:
        cache.set(key, 1, timeout=_CACHE_TTL_SECONDS)
    else:
        cache.incr(key)
    return True, _DAILY_ATTEMPT_LIMIT - (attempts + 1)


def _get_or_create_candidate(user) -> CandidateProfile:
    profile, _ = CandidateProfile.objects.get_or_create(user=user)
    return profile


# ---------------------------------------------------------------------------
# View 1 — Initiate EPFO verification (async)
# ---------------------------------------------------------------------------

class EmploymentVerifyView(APIView):
    """
    POST /api/verify/employment/

    Request body:
        { "uan_number": "123456789012" }

    Response 202 (accepted):
        {
            "task_id":           "<celery-uuid>",
            "message":           "EPFO verification started.",
            "attempts_remaining": 4,
            "poll_url":          "/api/verify/employment/status/?task_id=<uuid>"
        }

    Response 429 — rate limit exceeded.
    Response 400 — bad input.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        # --- Rate limit ---
        allowed, attempts_remaining = _check_rate_limit(request.user.id)
        if not allowed:
            return Response(
                {
                    "detail": (
                        f"You have reached the daily limit of {_DAILY_ATTEMPT_LIMIT} "
                        "EPFO verification attempts. Please try again tomorrow."
                    )
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        # --- Validate input ---
        serializer = EmploymentVerifySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uan_number = serializer.validated_data["uan_number"]
        candidate  = _get_or_create_candidate(request.user)

        # --- Enqueue Celery task ---
        try:
            task = verify_employment_async.delay(
                uan_number=uan_number,
                candidate_id=candidate.pk,
            )
        except Exception as exc:
            logger.exception("[EPFOView] Failed to enqueue task: %s", exc)
            return Response(
                {"detail": "Failed to start verification. Please try again."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        logger.info(
            "[EPFOView] Enqueued task=%s for candidate=%s", task.id, candidate.pk
        )

        return Response(
            {
                "task_id":            task.id,
                "message":            "EPFO verification started in background.",
                "attempts_remaining": attempts_remaining,
                "poll_url":           f"/api/verify/employment/status/?task_id={task.id}",
            },
            status=status.HTTP_202_ACCEPTED,
        )


# ---------------------------------------------------------------------------
# View 2 — Poll task status
# ---------------------------------------------------------------------------

class EmploymentVerifyStatusView(APIView):
    """
    GET /api/verify/employment/status/?task_id=<uuid>

    Response when pending / in-progress:
        {
            "task_id": "...",
            "state":   "PENDING" | "STARTED" | "RETRY",
            "status":  "in_progress",
            "message": "Verification is still running."
        }

    Response on success:
        {
            "task_id":          "...",
            "state":            "SUCCESS",
            "status":           "complete",
            "employers_found":  2,
            "anomaly_flags":    [],
            "trust_score_delta": 100,
            "verification_ids": [1, 2],
            "employments":      [ { ...EmploymentVerification fields... } ]
        }

    Response on failure:
        {
            "task_id": "...",
            "state":   "FAILURE",
            "status":  "failed",
            "error":   "..."
        }
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        # --- Validate query params ---
        query_serializer = StatusQuerySerializer(data=request.query_params)
        if not query_serializer.is_valid():
            return Response(
                {"detail": "task_id is required.", "errors": query_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        task_id   = query_serializer.validated_data["task_id"]
        async_res = AsyncResult(task_id)
        state     = async_res.state       # PENDING | STARTED | RETRY | SUCCESS | FAILURE

        # --- In flight ---
        if state in ("PENDING", "STARTED", "RETRY"):
            return Response(
                {
                    "task_id": task_id,
                    "state":   state,
                    "status":  "in_progress",
                    "message": "EPFO verification is still running. Check back shortly.",
                },
                status=status.HTTP_200_OK,
            )

        # --- Success ---
        if state == "SUCCESS":
            task_result = async_res.result or {}

            if not task_result.get("success", True):
                # The task returned {"success": False, "error": "..."} without raising
                return Response(
                    {
                        "task_id": task_id,
                        "state":   "SUCCESS",
                        "status":  "failed",
                        "error":   task_result.get("error", "Verification failed."),
                    },
                    status=status.HTTP_200_OK,
                )

            # Fetch persisted EmploymentVerification records for rich response
            candidate = _get_or_create_candidate(request.user)
            verification_ids = task_result.get("verification_ids", [])
            employments = list(
                EmploymentVerification.objects.filter(
                    pk__in=verification_ids
                ).values(
                    "id", "employer_name", "start_date",
                    "end_date", "epfo_verified", "verified_at",
                )
            )

            return Response(
                {
                    "task_id":           task_id,
                    "state":             "SUCCESS",
                    "status":            "complete",
                    "employers_found":   task_result.get("employers_found", 0),
                    "anomaly_flags":     task_result.get("anomaly_flags", []),
                    "trust_score_delta": task_result.get("trust_score_delta", 0),
                    "verification_ids":  verification_ids,
                    "employments":       employments,
                },
                status=status.HTTP_200_OK,
            )

        # --- Failure (unhandled exception escaped the task) ---
        error_detail = "Unknown error."
        if async_res.result and isinstance(async_res.result, Exception):
            error_detail = str(async_res.result)

        return Response(
            {
                "task_id": task_id,
                "state":   state,
                "status":  "failed",
                "error":   error_detail,
            },
            status=status.HTTP_200_OK,
        )
