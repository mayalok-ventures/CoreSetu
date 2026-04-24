"""
Coding Test Service (Judge0 + Claude)
=======================================
Handles code submission to Judge0, result polling, LLM quality evaluation,
and persistence to SkillVerification.

Judge0 CE API: https://judge0.com/
Anthropic API: https://docs.anthropic.com/

Replace the placeholder constants below with real values before go-live.
"""

import json
import logging
import os
import time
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
JUDGE0_API_URL  = os.getenv("JUDGE0_API_URL", "https://judge0-ce.p.rapidapi.com")
JUDGE0_API_KEY  = os.getenv("JUDGE0_API_KEY", "")
JUDGE0_API_HOST = os.getenv("JUDGE0_API_HOST", "judge0-ce.p.rapidapi.com")

ANTHROPIC_API_URL = os.getenv("ANTHROPIC_API_URL", "https://api.anthropic.com/v1/messages")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
ANTHROPIC_MODEL   = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-5")

# Judge0 polling settings
_POLL_INTERVAL_SECONDS = 2
_POLL_MAX_ATTEMPTS     = 15   # 30 s max wait

# Judge0 status IDs that indicate "still running"
_JUDGE0_RUNNING_STATUSES = {1, 2}   # 1=In Queue, 2=Processing

# Passing threshold for automated code tests
_PASS_THRESHOLD_SCORE = 60


# ---------------------------------------------------------------------------
# Custom Exceptions
# ---------------------------------------------------------------------------

class Judge0Unavailable(Exception):
    """Judge0 API unreachable or returning 5xx."""

class Judge0SubmissionFailed(Exception):
    """Judge0 rejected the submission."""

class CodeEvaluationFailed(Exception):
    """Claude evaluation failed or returned unparsable JSON."""


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class CodingService:
    """
    Stateless service for coding test submission, result polling,
    LLM quality evaluation, and SkillVerification persistence.
    """

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def submit_code(
        self,
        code: str,
        language_id: int,
        test_cases: list[dict],
        candidate_id: int,
        skill_name: str = "coding",
    ) -> dict:
        """
        Submit code to Judge0 for all test cases.

        Args:
            code:         Source code string.
            language_id:  Judge0 language ID (e.g. 71 = Python 3, 62 = Java).
            test_cases:   List of {"stdin": str, "expected_output": str}.
            candidate_id: PK of CandidateProfile.
            skill_name:   Human-readable skill label stored in SkillVerification.

        Returns:
            {
                "submission_tokens": ["<uuid>", ...],
                "test_case_count":   <int>,
                "candidate_id":      <int>,
            }

        Raises:
            Judge0Unavailable:       Network / 5xx error.
            Judge0SubmissionFailed:  400-level rejection.
        """
        if not code.strip():
            raise Judge0SubmissionFailed("Code submission cannot be empty.")
        if not test_cases:
            raise Judge0SubmissionFailed("At least one test case is required.")

        candidate = self._get_candidate(candidate_id)
        tokens: list[str] = []

        for i, tc in enumerate(test_cases):
            token = self._submit_single(
                code=code,
                language_id=language_id,
                stdin=tc.get("stdin", ""),
                expected_output=tc.get("expected_output", ""),
            )
            tokens.append(token)
            self._audit(
                candidate,
                "coding_submission",
                "",
                f"tc={i} token={token} lang={language_id}",
            )

        logger.info(
            "[CodingService] candidate=%s submitted %d test cases",
            candidate_id, len(tokens),
        )

        return {
            "submission_tokens": tokens,
            "test_case_count":   len(test_cases),
            "candidate_id":      candidate_id,
        }

    # ------------------------------------------------------------------

    def get_results(
        self,
        submission_tokens: list[str],
        candidate_id: int,
        skill_name: str = "coding",
        code: str = "",
        problem_statement: str = "",
        persist: bool = True,
    ) -> dict:
        """
        Poll Judge0 for all submission tokens, tally results, optionally
        run Claude quality evaluation, and persist to SkillVerification.

        Args:
            submission_tokens:  List of tokens from submit_code().
            candidate_id:       PK of CandidateProfile.
            skill_name:         Stored in SkillVerification.skill_name.
            code:               Original code (for Claude quality eval).
            problem_statement:  Problem description (for Claude quality eval).
            persist:            If True, creates a SkillVerification record.

        Returns:
            {
                "passed_cases":    <int>,
                "failed_cases":    <int>,
                "total_cases":     <int>,
                "pass_rate":       <float 0.0–1.0>,
                "execution_time":  <float ms avg>,
                "quality_eval":    { score, feedback, red_flags } | None,
                "final_score":     <int 0–100>,
                "passed":          <bool>,
                "skill_verification_id": <int> | None,
            }
        """
        candidate = self._get_candidate(candidate_id)

        passed       = 0
        failed       = 0
        total_time   = 0.0
        time_samples = 0

        for token in submission_tokens:
            result = self._poll_result(token)
            status_id = result.get("status", {}).get("id", 0)

            # Judge0 status 3 = Accepted
            if status_id == 3:
                passed += 1
            else:
                failed += 1

            t = result.get("time")
            if t:
                try:
                    total_time   += float(t) * 1000    # convert s → ms
                    time_samples += 1
                except (TypeError, ValueError):
                    pass

        total          = passed + failed
        pass_rate      = passed / total if total else 0.0
        avg_exec_ms    = round(total_time / time_samples, 2) if time_samples else 0.0

        # --- LLM quality evaluation (best-effort) ----------------------
        quality_eval: Optional[dict] = None
        if code and problem_statement:
            try:
                quality_eval = self.evaluate_quality(code, problem_statement)
            except CodeEvaluationFailed as exc:
                logger.warning("[CodingService] Quality eval failed: %s", exc)

        # --- Composite score ------------------------------------------
        # 70 % from test-case pass rate, 30 % from LLM quality score
        tc_score = int(pass_rate * 100)
        if quality_eval:
            llm_score   = quality_eval.get("score", tc_score)
            final_score = round(0.70 * tc_score + 0.30 * llm_score)
        else:
            final_score = tc_score

        is_passed = final_score >= _PASS_THRESHOLD_SCORE

        sv_id: Optional[int] = None
        if persist:
            sv = SkillVerification.objects.create(
                candidate=candidate,
                skill_name=skill_name,
                test_type=TestType.CODING,
                score=final_score,
                passed=is_passed,
                judge0_submission_id=",".join(submission_tokens),
                llm_evaluation=quality_eval,
                taken_at=datetime.now(tz=timezone.utc),
            )
            sv_id = sv.pk
            self._audit(
                candidate,
                "coding_result_saved",
                "",
                f"sv_id={sv_id} score={final_score} passed={is_passed}",
            )
            # Trust score update is handled by the post_save signal
            # on SkillVerification → TrustScoreService.recalculate_on_event()

        return {
            "passed_cases":           passed,
            "failed_cases":           failed,
            "total_cases":            total,
            "pass_rate":              round(pass_rate, 4),
            "execution_time":         avg_exec_ms,
            "quality_eval":           quality_eval,
            "final_score":            final_score,
            "passed":                 is_passed,
            "skill_verification_id":  sv_id,
        }

    # ------------------------------------------------------------------

    def evaluate_quality(self, code: str, problem_statement: str) -> dict:
        """
        Ask Claude to score code quality on a 0–100 rubric.

        Returns:
            { "score": int, "feedback": str, "red_flags": list[str] }

        Raises:
            CodeEvaluationFailed on network error or bad JSON.
        """
        system_prompt = (
            "You are a senior software engineer evaluating code quality. "
            "Score 0-100 on: correctness, efficiency, readability, edge case handling. "
            'Return JSON: {"score": int, "feedback": str, "red_flags": list}'
        )
        user_message = (
            f"Problem Statement:\n{problem_statement}\n\n"
            f"Submitted Code:\n```\n{code}\n```"
        )

        raw = self._call_claude(system_prompt, user_message)
        return self._parse_json_response(raw, required_keys=["score", "feedback", "red_flags"])

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _submit_single(
        self, code: str, language_id: int, stdin: str, expected_output: str
    ) -> str:
        """Submit one (code, stdin) pair to Judge0 and return the token."""
        url = f"{JUDGE0_API_URL.rstrip('/')}/submissions?base64_encoded=false&wait=false"
        headers = {
            "X-RapidAPI-Key":  JUDGE0_API_KEY,
            "X-RapidAPI-Host": JUDGE0_API_HOST,
            "Content-Type":    "application/json",
        }
        payload = {
            "source_code":      code,
            "language_id":      language_id,
            "stdin":            stdin,
            "expected_output":  expected_output,
        }

        try:
            resp = requests.post(url, json=payload, headers=headers, timeout=20)
        except requests.exceptions.Timeout:
            raise Judge0Unavailable("Judge0 timed out on submission.")
        except requests.exceptions.ConnectionError as exc:
            raise Judge0Unavailable(f"Judge0 connection error: {exc}")

        if resp.status_code >= 500:
            raise Judge0Unavailable(f"Judge0 returned HTTP {resp.status_code}.")

        try:
            data = resp.json()
        except ValueError:
            raise Judge0Unavailable("Judge0 returned non-JSON on submission.")

        if resp.status_code not in (200, 201):
            raise Judge0SubmissionFailed(
                data.get("message") or data.get("error") or str(data)
            )

        token = data.get("token")
        if not token:
            raise Judge0SubmissionFailed(f"No token in Judge0 response: {data}")
        return token

    def _poll_result(self, token: str) -> dict:
        """Poll Judge0 until execution is complete or max attempts reached."""
        url = (
            f"{JUDGE0_API_URL.rstrip('/')}/submissions/{token}"
            "?base64_encoded=false&fields=status,stdout,stderr,time,memory,compile_output"
        )
        headers = {
            "X-RapidAPI-Key":  JUDGE0_API_KEY,
            "X-RapidAPI-Host": JUDGE0_API_HOST,
        }

        for attempt in range(_POLL_MAX_ATTEMPTS):
            try:
                resp = requests.get(url, headers=headers, timeout=15)
            except requests.exceptions.RequestException as exc:
                raise Judge0Unavailable(f"Judge0 poll error: {exc}")

            if resp.status_code >= 500:
                raise Judge0Unavailable(f"Judge0 returned HTTP {resp.status_code} on poll.")

            try:
                data = resp.json()
            except ValueError:
                raise Judge0Unavailable("Judge0 returned non-JSON on poll.")

            status_id = data.get("status", {}).get("id", 0)
            if status_id not in _JUDGE0_RUNNING_STATUSES:
                return data     # terminal state

            logger.debug("[CodingService] token=%s still running (attempt %d)", token, attempt + 1)
            time.sleep(_POLL_INTERVAL_SECONDS)

        logger.warning("[CodingService] token=%s timed out after polling", token)
        return {"status": {"id": 0, "description": "Timeout"}}   # treat as failure

    def _call_claude(self, system_prompt: str, user_message: str) -> str:
        """Send a message to Claude and return the text content."""
        headers = {
            "x-api-key":         ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "Content-Type":      "application/json",
        }
        payload = {
            "model":      ANTHROPIC_MODEL,
            "max_tokens": 1024,
            "system":     system_prompt,
            "messages":   [{"role": "user", "content": user_message}],
        }

        try:
            resp = requests.post(
                ANTHROPIC_API_URL, json=payload, headers=headers, timeout=60
            )
        except requests.exceptions.RequestException as exc:
            raise CodeEvaluationFailed(f"Anthropic API unreachable: {exc}")

        if resp.status_code != 200:
            raise CodeEvaluationFailed(
                f"Anthropic API returned HTTP {resp.status_code}: {resp.text[:300]}"
            )

        try:
            body = resp.json()
            return body["content"][0]["text"]
        except (KeyError, IndexError, ValueError) as exc:
            raise CodeEvaluationFailed(f"Could not extract Claude response: {exc}")

    @staticmethod
    def _parse_json_response(text: str, required_keys: list[str]) -> dict:
        """
        Extract the first JSON object from Claude's response text.
        Claude sometimes wraps JSON in markdown code fences.
        """
        # Strip markdown fences if present
        cleaned = text.strip()
        if cleaned.startswith("```"):
            lines = cleaned.split("\n")
            cleaned = "\n".join(
                line for line in lines
                if not line.startswith("```")
            ).strip()

        # Find JSON boundaries
        start = cleaned.find("{")
        end   = cleaned.rfind("}") + 1
        if start == -1 or end == 0:
            raise CodeEvaluationFailed(f"No JSON object found in response: {text[:200]}")

        try:
            data = json.loads(cleaned[start:end])
        except json.JSONDecodeError as exc:
            raise CodeEvaluationFailed(f"JSON parse error: {exc} — raw: {text[:200]}")

        for key in required_keys:
            if key not in data:
                raise CodeEvaluationFailed(
                    f"Missing required key '{key}' in response: {data}"
                )
        return data

    @staticmethod
    def _get_candidate(candidate_id: int) -> CandidateProfile:
        try:
            return CandidateProfile.objects.select_related("user").get(pk=candidate_id)
        except CandidateProfile.DoesNotExist:
            raise Judge0SubmissionFailed(f"CandidateProfile {candidate_id} not found.")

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
            logger.error("[CodingService] Audit log error: %s", exc)
