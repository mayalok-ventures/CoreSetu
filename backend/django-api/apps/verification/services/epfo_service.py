"""
EPFO Employment Verification Service
======================================
Uses the Tartan API to fetch an EPFO passbook history for a given UAN.
Replace the placeholder constants below with real credentials.

Tartan EPFO API reference: https://developer.tartanhq.com/docs/epfo

Flow (async):
  1. View receives UAN → enqueues verify_employment_async Celery task → returns task_id.
  2. Celery worker calls EPFOService.verify_employment() → hits Tartan API.
  3. On completion, sends the `epfo_verification_complete` Django signal.
  4. Client polls GET /api/verify/employment/status/?task_id=<id> for result.
"""

import json
import logging
import os
from datetime import date, datetime, timedelta, timezone
from typing import Optional

import requests
from django.db import transaction

from apps.verification.models import (
    CandidateProfile,
    EmploymentVerification,
    VerificationAuditLog,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# ⚙️  Configuration — loaded from environment variables
# ---------------------------------------------------------------------------
TARTAN_API_URL = os.getenv("TARTAN_API_URL", "https://api.tartanhq.com/v1")
TARTAN_API_KEY = os.getenv("TARTAN_API_KEY", "")

_REQUEST_TIMEOUT = 45   # Tartan EPFO calls can take 10-30 s; give headroom


# ---------------------------------------------------------------------------
# Custom Exceptions
# ---------------------------------------------------------------------------

class EPFOServiceUnavailable(Exception):
    """Raised when Tartan API cannot be reached or returns 5xx."""


class EPFOVerificationFailed(Exception):
    """Raised when Tartan rejects the UAN or returns an application error."""


class EPFOInvalidInput(Exception):
    """Raised on bad UAN format before the network call."""


# ---------------------------------------------------------------------------
# Anomaly flag constants (returned in detect_anomalies result list)
# ---------------------------------------------------------------------------
FLAG_GAP_GT_6_MONTHS     = "GAP_GREATER_THAN_6_MONTHS"
FLAG_SHORT_TENURE         = "SUSPICIOUSLY_SHORT_TENURE_UNDER_30_DAYS"
FLAG_CONTRIBUTION_DROP    = "CONTRIBUTION_AMOUNT_INCONSISTENCY"
FLAG_OVERLAPPING_PERIODS  = "OVERLAPPING_EMPLOYMENT_PERIODS"


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class EPFOService:
    """
    Stateless service for EPFO employment verification via Tartan API.
    All public methods are safe to call from Celery workers.
    """

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def verify_employment(self, uan_number: str, candidate_id: int) -> dict:
        """
        Fetch EPFO passbook from Tartan, persist EmploymentVerification
        records, run anomaly detection, and update CandidateProfile trust score.

        Args:
            uan_number:   12-digit Universal Account Number.
            candidate_id: PK of CandidateProfile.

        Returns:
            {
                "employers_found":      <int>,
                "verification_ids":     [<int>, ...],
                "anomaly_flags":        [<str>, ...],
                "trust_score_delta":    <int>,
            }

        Raises:
            EPFOInvalidInput:       Bad UAN format.
            EPFOServiceUnavailable: Network / 5xx error.
            EPFOVerificationFailed: Tartan application-level rejection.
        """
        self._validate_uan(uan_number)
        candidate = self._get_candidate(candidate_id)

        self._audit(candidate, "epfo_verify_start", "", f"uan_hash={hash(uan_number)}")

        # --- 1. Call Tartan -----------------------------------------------
        raw_response = self._call_tartan(uan_number, candidate)

        # --- 2. Parse employer records ------------------------------------
        parsed_employers = self.parse_epfo_response(raw_response)

        if not parsed_employers:
            self._audit(candidate, "epfo_no_records", "", "zero_employers_returned")
            raise EPFOVerificationFailed(
                "No employment records found for this UAN."
            )

        # --- 3. Anomaly detection -----------------------------------------
        anomaly_flags = self.detect_anomalies(parsed_employers)

        # --- 4. Persist records atomically --------------------------------
        verification_ids = []
        with transaction.atomic():
            for emp in parsed_employers:
                ev = EmploymentVerification.objects.create(
                    candidate=candidate,
                    uan_number=uan_number,       # encrypted by EncryptedCharField
                    employer_name=emp["employer_name"],
                    start_date=emp["start_date"],
                    end_date=emp.get("end_date"),
                    epfo_verified=True,
                    raw_epfo_response={
                        **emp,
                        "anomaly_flags": anomaly_flags,
                        "start_date":    str(emp["start_date"]),
                        "end_date":      str(emp.get("end_date") or ""),
                    },
                    verified_at=datetime.now(tz=timezone.utc),
                )
                verification_ids.append(ev.pk)
                self._audit(
                    candidate,
                    "epfo_employment_added",
                    "",
                    f"employer={emp['employer_name']} ev_id={ev.pk}",
                )

        # --- 5. Trust score update is handled by the post_save signal
        #     on EmploymentVerification → TrustScoreService.recalculate_on_event()
        trust_delta = self._compute_trust_delta(
            employer_count=len(parsed_employers),
            anomaly_count=len(anomaly_flags),
        )

        self._audit(
            candidate,
            "epfo_verify_complete",
            "",
            json.dumps({
                "employers": len(parsed_employers),
                "anomalies": anomaly_flags,
                "trust_delta": trust_delta,
            }),
        )

        logger.info(
            "[EPFO] candidate=%s employers=%s anomalies=%s delta=%s",
            candidate_id, len(parsed_employers), anomaly_flags, trust_delta,
        )

        return {
            "employers_found":   len(parsed_employers),
            "verification_ids":  verification_ids,
            "anomaly_flags":     anomaly_flags,
            "trust_score_delta": trust_delta,
        }

    # ------------------------------------------------------------------

    @staticmethod
    def parse_epfo_response(raw_response: dict) -> list[dict]:
        """
        Normalise the Tartan EPFO response into a clean list of employer dicts.

        Handles two Tartan response shapes:
        Shape A — `data.passbook` list of contribution months (group by est_id)
        Shape B — `data.employment_history` list of employer objects

        Returns list of:
            {
                "employer_name":      str,
                "establishment_id":   str,
                "start_date":         date,
                "end_date":           date | None,
                "monthly_contribution": float | None,
                "total_contribution": float | None,
            }
        """
        data = raw_response.get("data") or raw_response

        # ---- Shape B: pre-structured employment_history ----------------
        history = (
            data.get("employment_history")
            or data.get("employmentHistory")
            or []
        )
        if history:
            return [
                EPFOService._normalise_employer_record(rec)
                for rec in history
            ]

        # ---- Shape A: passbook (grouped by establishment) --------------
        passbook = data.get("passbook") or data.get("passBook") or []
        if passbook:
            return EPFOService._group_passbook_by_employer(passbook)

        return []

    # ------------------------------------------------------------------

    @staticmethod
    def detect_anomalies(employment_records: list[dict]) -> list[str]:
        """
        Inspect a list of parsed employer dicts and return a list of
        string anomaly flags.

        Checks:
          - GAP > 6 months between consecutive employments
          - Tenure < 30 days
          - Monthly contribution drops > 50 % from one employer to the next
          - Overlapping employment periods (two employers at same time)

        Args:
            employment_records: Output of parse_epfo_response().

        Returns:
            Deduplicated list of FLAG_* string constants.
        """
        if not employment_records:
            return []

        flags: set[str] = set()

        # Sort chronologically
        sorted_records = sorted(
            employment_records,
            key=lambda r: r.get("start_date") or date.min,
        )

        prev_end: Optional[date]         = None
        prev_contribution: Optional[float] = None

        for rec in sorted_records:
            start: Optional[date] = rec.get("start_date")
            end:   Optional[date] = rec.get("end_date")      # None = current employer
            contribution          = rec.get("monthly_contribution")

            # --- Tenure check ---
            if start and end:
                tenure_days = (end - start).days
                if 0 < tenure_days < 30:
                    flags.add(FLAG_SHORT_TENURE)

            # --- Gap check ---
            if prev_end and start:
                gap_days = (start - prev_end).days
                if gap_days > 183:          # ~6 months
                    flags.add(FLAG_GAP_GT_6_MONTHS)

            # --- Overlap check ---
            if prev_end and start and start < prev_end:
                flags.add(FLAG_OVERLAPPING_PERIODS)

            # --- Contribution inconsistency ---
            if (
                contribution is not None
                and prev_contribution is not None
                and prev_contribution > 0
            ):
                drop_ratio = (prev_contribution - contribution) / prev_contribution
                if drop_ratio > 0.50:       # > 50 % drop
                    flags.add(FLAG_CONTRIBUTION_DROP)

            prev_end          = end or date.today()
            prev_contribution = contribution if contribution is not None else prev_contribution

        return sorted(flags)     # deterministic order

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _call_tartan(self, uan_number: str, candidate: CandidateProfile) -> dict:
        """POST to Tartan EPFO endpoint and return parsed JSON."""
        url = f"{TARTAN_API_URL.rstrip('/')}/epfo/passbook"
        headers = {
            "x-api-key":    TARTAN_API_KEY,
            "Content-Type": "application/json",
            "Accept":       "application/json",
        }
        payload = {
            "uan":     uan_number,
            "consent": "Y",
        }

        self._audit(candidate, "epfo_api_request", "", f"url={url}")

        try:
            response = requests.post(
                url, json=payload, headers=headers, timeout=_REQUEST_TIMEOUT
            )
        except requests.exceptions.Timeout:
            logger.error("[EPFO] Tartan API timed out after %ss", _REQUEST_TIMEOUT)
            raise EPFOServiceUnavailable(
                "EPFO verification service timed out. Please try again later."
            )
        except requests.exceptions.ConnectionError as exc:
            logger.error("[EPFO] Connection error: %s", exc)
            raise EPFOServiceUnavailable(
                "Unable to reach EPFO verification service."
            )
        except requests.exceptions.RequestException as exc:
            logger.error("[EPFO] Unexpected request error: %s", exc)
            raise EPFOServiceUnavailable(str(exc))

        self._audit(
            candidate, "epfo_api_response", "", f"http_status={response.status_code}"
        )

        if response.status_code >= 500:
            raise EPFOServiceUnavailable(
                f"Tartan API returned HTTP {response.status_code}."
            )

        try:
            data = response.json()
        except ValueError:
            raise EPFOServiceUnavailable(
                f"Tartan returned non-JSON response (HTTP {response.status_code})."
            )

        if response.status_code not in (200, 201):
            error_msg = data.get("message") or data.get("error") or str(data)
            raise EPFOVerificationFailed(error_msg)

        # Application-level failure embedded in 200
        if str(data.get("status", "")).upper() in ("FAILED", "ERROR", "NOT_FOUND"):
            raise EPFOVerificationFailed(
                data.get("message", "EPFO verification failed.")
            )

        return data

    # ------------------------------------------------------------------

    @staticmethod
    def _normalise_employer_record(rec: dict) -> dict:
        """Normalise a single Tartan employment_history entry."""
        return {
            "employer_name":       (
                rec.get("establishment_name")
                or rec.get("employer_name")
                or rec.get("name")
                or "Unknown Employer"
            ),
            "establishment_id":    rec.get("establishment_id") or rec.get("est_id") or "",
            "start_date":          EPFOService._parse_date(
                rec.get("doj") or rec.get("date_of_joining") or rec.get("start_date")
            ),
            "end_date":            EPFOService._parse_date(
                rec.get("doe") or rec.get("date_of_exit") or rec.get("end_date")
            ),
            "monthly_contribution": EPFOService._parse_float(
                rec.get("monthly_pf_contribution")
                or rec.get("employee_contribution")
                or rec.get("monthly_contribution")
            ),
            "total_contribution":  EPFOService._parse_float(
                rec.get("total_pf_contribution")
                or rec.get("total_contribution")
            ),
        }

    # ------------------------------------------------------------------

    @staticmethod
    def _group_passbook_by_employer(passbook: list[dict]) -> list[dict]:
        """
        Aggregate passbook entries (one per month) into per-employer records.
        Groups by establishment_id, picks min wage_month as start_date and
        max wage_month as end_date, averages monthly contributions.
        """
        from collections import defaultdict

        groups: dict[str, list[dict]] = defaultdict(list)
        for entry in passbook:
            est_id = (
                entry.get("establishment_id")
                or entry.get("est_id")
                or entry.get("member_id", "UNKNOWN")
            )
            groups[est_id].append(entry)

        records = []
        for est_id, entries in groups.items():
            dates = [
                EPFOService._parse_date(e.get("wage_month") or e.get("month"))
                for e in entries
            ]
            valid_dates = [d for d in dates if d]
            contributions = [
                EPFOService._parse_float(
                    e.get("employee_share") or e.get("ee_share") or e.get("contribution")
                )
                for e in entries
            ]
            valid_contributions = [c for c in contributions if c is not None]

            records.append({
                "employer_name":       (
                    entries[0].get("establishment_name")
                    or entries[0].get("employer_name")
                    or f"Establishment {est_id}"
                ),
                "establishment_id":    est_id,
                "start_date":          min(valid_dates) if valid_dates else None,
                "end_date":            max(valid_dates) if valid_dates else None,
                "monthly_contribution": (
                    round(sum(valid_contributions) / len(valid_contributions), 2)
                    if valid_contributions else None
                ),
                "total_contribution":  (
                    round(sum(valid_contributions), 2) if valid_contributions else None
                ),
            })

        return records

    # ------------------------------------------------------------------

    @staticmethod
    def _parse_date(value) -> Optional[date]:
        if not value:
            return None
        if isinstance(value, date):
            return value
        value = str(value).strip()
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%Y", "%Y-%m", "%Y/%m/%d"):
            try:
                parsed = datetime.strptime(value, fmt)
                # Monthly formats: treat as first of that month
                return parsed.date()
            except ValueError:
                continue
        logger.debug("[EPFO] Could not parse date: %r", value)
        return None

    @staticmethod
    def _parse_float(value) -> Optional[float]:
        if value is None:
            return None
        try:
            return float(str(value).replace(",", "").strip())
        except (ValueError, TypeError):
            return None

    @staticmethod
    def _validate_uan(uan_number: str) -> None:
        cleaned = uan_number.strip()
        if not cleaned.isdigit() or len(cleaned) != 12:
            raise EPFOInvalidInput("UAN must be exactly 12 digits.")

    @staticmethod
    def _get_candidate(candidate_id: int) -> CandidateProfile:
        try:
            return CandidateProfile.objects.select_related("user").get(pk=candidate_id)
        except CandidateProfile.DoesNotExist:
            raise EPFOVerificationFailed(f"CandidateProfile {candidate_id} not found.")

    @staticmethod
    def _compute_trust_delta(employer_count: int, anomaly_count: int) -> int:
        """
        Award up to +150 points for EPFO verification.
        Deduct 20 points per anomaly flag (floor 0).
        """
        base = min(employer_count * 50, 150)
        penalty = anomaly_count * 20
        return max(0, base - penalty)

    @staticmethod
    def _audit(
        candidate: CandidateProfile,
        action: str,
        old_value: str,
        new_value: str,
        ip_address: Optional[str] = None,
    ) -> None:
        try:
            VerificationAuditLog.objects.create(
                candidate=candidate,
                action=action,
                old_value=old_value,
                new_value=new_value,
                ip_address=ip_address,
            )
        except Exception as exc:
            logger.error("[EPFO] Audit log write failed: %s", exc)
