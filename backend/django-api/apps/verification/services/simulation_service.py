"""
AI Simulation Service (Claude)
================================
Generates role-specific scenario questions and evaluates candidate responses
for non-technical roles (e.g. sales, HR, operations, finance).

Replace ANTHROPIC_API_KEY with real value; ANTHROPIC_MODEL can stay.
"""

import json
import logging
import os
from datetime import datetime, timezone
from typing import Optional

import requests

from apps.verification.models import (
    CandidateProfile,
    SkillVerification,
    TestType,
    VerificationAuditLog,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# ⚙️  Configuration — loaded from environment variables
# ---------------------------------------------------------------------------
ANTHROPIC_API_URL = os.getenv("ANTHROPIC_API_URL", "https://api.anthropic.com/v1/messages")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
ANTHROPIC_MODEL   = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-5")

_PASS_THRESHOLD_SCORE = 60


# ---------------------------------------------------------------------------
# Exceptions
# ---------------------------------------------------------------------------

class SimulationGenerationFailed(Exception):
    """Claude failed to generate a scenario."""

class SimulationEvaluationFailed(Exception):
    """Claude failed to evaluate the candidate's response."""


# ---------------------------------------------------------------------------
# Difficulty → token budget mapping
# ---------------------------------------------------------------------------
_DIFFICULTY_TOKENS = {
    "easy":   512,
    "medium": 768,
    "hard":   1024,
}


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class SimulationService:
    """
    Stateless service for AI-simulation skill assessments.
    Generates scenario questions and evaluates free-text responses via Claude.
    """

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def generate_scenario(
        self, role: str, difficulty: str = "medium"
    ) -> dict:
        """
        Ask Claude to create a role-specific 5-minute scenario question.

        Args:
            role:       Job role string, e.g. "Sales Executive", "HR Manager".
            difficulty: "easy" | "medium" | "hard"

        Returns:
            {
                "role":        str,
                "difficulty":  str,
                "scenario":    str,   ← the question/situation to present
                "context":     str,   ← background info for the candidate
                "time_limit":  int,   ← suggested response time in minutes
            }

        Raises:
            SimulationGenerationFailed on any error.
        """
        difficulty = difficulty.lower()
        if difficulty not in _DIFFICULTY_TOKENS:
            difficulty = "medium"

        system_prompt = (
            "You are an expert HR assessment designer creating workplace simulation scenarios. "
            "Generate a realistic, role-specific 5-minute scenario question that tests "
            "practical judgment, communication, and problem-solving. "
            "Return ONLY valid JSON with keys: "
            '{"scenario": str, "context": str, "time_limit": int}'
        )
        user_message = (
            f"Create a {difficulty} difficulty simulation scenario for a {role}. "
            "The scenario should be grounded in a realistic workplace situation that "
            "the candidate is likely to encounter in this role. "
            "It must require a thoughtful, structured response that reveals professional competence."
        )

        raw = self._call_claude(
            system_prompt,
            user_message,
            max_tokens=_DIFFICULTY_TOKENS[difficulty],
        )
        data = self._parse_json_response(
            raw, required_keys=["scenario", "context", "time_limit"]
        )

        logger.info("[SimulationService] Generated scenario for role=%s difficulty=%s", role, difficulty)
        return {
            "role":       role,
            "difficulty": difficulty,
            "scenario":   data["scenario"],
            "context":    data.get("context", ""),
            "time_limit": data.get("time_limit", 5),
        }

    # ------------------------------------------------------------------

    def evaluate_response(
        self,
        scenario: str,
        user_response: str,
        role: str,
        candidate_id: int,
        skill_name: Optional[str] = None,
        persist: bool = True,
    ) -> dict:
        """
        Evaluate a candidate's free-text response with Claude.

        Args:
            scenario:      The scenario question that was presented.
            user_response: Candidate's written response.
            role:          Job role for context.
            candidate_id:  PK of CandidateProfile.
            skill_name:    Label stored in SkillVerification (defaults to role).
            persist:       If True, creates a SkillVerification record.

        Returns:
            {
                "score":                  int,
                "passed":                 bool,
                "feedback":               str,
                "strengths":              list[str],
                "improvement_areas":      list[str],
                "skill_verification_id":  int | None,
            }

        Raises:
            SimulationEvaluationFailed on any error.
        """
        if not user_response or len(user_response.strip()) < 20:
            raise SimulationEvaluationFailed(
                "Response is too short to evaluate (minimum 20 characters)."
            )

        candidate = self._get_candidate(candidate_id)

        system_prompt = (
            "Evaluate this professional's response to the scenario. "
            "Score 0-100 on: problem understanding, practical thinking, communication clarity. "
            "Return JSON: "
            '{"score": int, "passed": bool, "feedback": str, '
            '"strengths": list, "improvement_areas": list}'
        )
        user_message = (
            f"Role: {role}\n\n"
            f"Scenario:\n{scenario}\n\n"
            f"Candidate Response:\n{user_response}"
        )

        raw = self._call_claude(system_prompt, user_message, max_tokens=1024)
        data = self._parse_json_response(
            raw, required_keys=["score", "passed", "feedback"]
        )

        score   = max(0, min(100, int(data["score"])))
        passed  = bool(data.get("passed", score >= _PASS_THRESHOLD_SCORE))
        # Normalise passed against threshold regardless of Claude's opinion
        passed  = passed and score >= _PASS_THRESHOLD_SCORE

        sv_id: Optional[int] = None
        if persist:
            sv = SkillVerification.objects.create(
                candidate=candidate,
                skill_name=skill_name or role,
                test_type=TestType.AI_SIMULATION,
                score=score,
                passed=passed,
                judge0_submission_id=None,
                llm_evaluation={
                    "score":             score,
                    "passed":            passed,
                    "feedback":          data.get("feedback"),
                    "strengths":         data.get("strengths", []),
                    "improvement_areas": data.get("improvement_areas", []),
                    "role":              role,
                    "scenario_excerpt":  scenario[:300],
                },
                taken_at=datetime.now(tz=timezone.utc),
            )
            sv_id = sv.pk
            self._audit(
                candidate,
                "simulation_result_saved",
                "",
                f"sv_id={sv_id} score={score} passed={passed}",
            )
            # Trust score update is handled by the post_save signal
            # on SkillVerification → TrustScoreService.recalculate_on_event()

        logger.info(
            "[SimulationService] candidate=%s role=%s score=%s passed=%s",
            candidate_id, role, score, passed,
        )

        return {
            "score":                 score,
            "passed":                passed,
            "feedback":              data.get("feedback", ""),
            "strengths":             data.get("strengths", []),
            "improvement_areas":     data.get("improvement_areas", []),
            "skill_verification_id": sv_id,
        }

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _call_claude(
        self, system_prompt: str, user_message: str, max_tokens: int = 1024
    ) -> str:
        headers = {
            "x-api-key":         ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "Content-Type":      "application/json",
        }
        payload = {
            "model":      ANTHROPIC_MODEL,
            "max_tokens": max_tokens,
            "system":     system_prompt,
            "messages":   [{"role": "user", "content": user_message}],
        }

        try:
            resp = requests.post(
                ANTHROPIC_API_URL, json=payload, headers=headers, timeout=90
            )
        except requests.exceptions.RequestException as exc:
            raise SimulationGenerationFailed(f"Anthropic API unreachable: {exc}")

        if resp.status_code != 200:
            raise SimulationGenerationFailed(
                f"Anthropic API returned HTTP {resp.status_code}: {resp.text[:300]}"
            )

        try:
            body = resp.json()
            return body["content"][0]["text"]
        except (KeyError, IndexError, ValueError) as exc:
            raise SimulationGenerationFailed(
                f"Could not extract Claude response text: {exc}"
            )

    @staticmethod
    def _parse_json_response(text: str, required_keys: list[str]) -> dict:
        cleaned = text.strip()
        if cleaned.startswith("```"):
            lines   = cleaned.split("\n")
            cleaned = "\n".join(
                line for line in lines if not line.startswith("```")
            ).strip()

        start = cleaned.find("{")
        end   = cleaned.rfind("}") + 1
        if start == -1 or end == 0:
            raise SimulationEvaluationFailed(
                f"No JSON object found in Claude response: {text[:200]}"
            )

        try:
            data = json.loads(cleaned[start:end])
        except json.JSONDecodeError as exc:
            raise SimulationEvaluationFailed(
                f"JSON parse error: {exc} — raw: {text[:200]}"
            )

        for key in required_keys:
            if key not in data:
                raise SimulationEvaluationFailed(
                    f"Missing required key '{key}' in Claude response: {data}"
                )
        return data

    @staticmethod
    def _get_candidate(candidate_id: int) -> CandidateProfile:
        try:
            return CandidateProfile.objects.select_related("user").get(pk=candidate_id)
        except CandidateProfile.DoesNotExist:
            raise SimulationEvaluationFailed(
                f"CandidateProfile {candidate_id} not found."
            )

    @staticmethod
    def _audit(
        candidate: CandidateProfile,
        action: str,
        old_value: str,
        new_value: str,
    ) -> None:
        try:
            VerificationAuditLog.objects.create(
                candidate=candidate,
                action=action,
                old_value=old_value,
                new_value=new_value,
            )
        except Exception as exc:
            logger.error("[SimulationService] Audit log error: %s", exc)
