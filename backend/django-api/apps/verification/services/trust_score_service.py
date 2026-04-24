"""
Trust Score Calculation Engine
================================
Central scoring authority for CoreSetu candidate trust scores.

Scoring model (max 1,000 points):
┌────────────────────────────────────────────────────────┬──────────────┐
│ Component                                              │ Max Points   │
├────────────────────────────────────────────────────────┼──────────────┤
│ Identity gate (Aadhaar + Face liveness)                │ 200 (gate)   │
│ Employment verified (EPFO) — scaled by verified years  │ 350          │
│ Skill tests passed — scaled by best test score         │ 300          │
│ Clean employment record (no anomaly flags)             │ 150          │
├────────────────────────────────────────────────────────┼──────────────┤
│ TOTAL                                                  │ 1 000        │
└────────────────────────────────────────────────────────┴──────────────┘

Identity gate rule:
  If aadhaar_verified is False OR face_liveness_passed is False,
  the total score stays at 0 regardless of other components.

Tier assignment:
  NONE   → 0 – 399
  SILVER → 400 – 599
  GOLD   → 600 – 799
  APEX   → 800 – 1000

Decay policy (applied by weekly cron / Celery Beat):
  • No simulation in last 30 days  → -15 pts
  • No activity of any kind in 60 days → -30 pts  (in lieu of the -15)
  • Score floor: 0
  • Email notification sent when decay fires.

Signal hooks:
  post_save on EmploymentVerification → recalculate_on_event
  post_save on SkillVerification      → recalculate_on_event
"""

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from django.core.mail import send_mail
from django.conf import settings
from django.db.models import Max

from apps.verification.models import (
    CandidateProfile,
    EmploymentVerification,
    SkillVerification,
    TestType,
    TrustTier,
    VerificationAuditLog,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Scoring constants
# ---------------------------------------------------------------------------

# Identity gate
_IDENTITY_GATE_POINTS   = 200

# Employment (EPFO)
_EMPLOYMENT_MAX_POINTS  = 350
_EMPLOYMENT_MAX_YEARS   = 5          # full 350 pts awarded at ≥ 5 verified years

# Skills
_SKILL_MAX_POINTS       = 300

# Anomaly penalty
_ANOMALY_CLEAN_POINTS   = 150        # awarded when zero anomaly flags
_ANOMALY_DEDUCT_PER_FLAG = 50        # deducted per unique flag type

# Decay
_DECAY_30_DAY_POINTS    = 15
_DECAY_60_DAY_POINTS    = 30

# Tier thresholds  (lower bound inclusive)
_TIER_THRESHOLDS = [
    (800, TrustTier.APEX),
    (600, TrustTier.GOLD),
    (400, TrustTier.SILVER),
    (0,   TrustTier.NONE),
]


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class TrustScoreService:
    """
    Stateless service — all public methods accept a candidate_id and
    operate on the DB directly.  Thread-safe; safe to call from Celery.
    """

    # ------------------------------------------------------------------
    # 1. calculate_score
    # ------------------------------------------------------------------

    def calculate_score(self, candidate_id: int) -> dict:
        """
        Recompute and persist the trust score for a single candidate.

        Returns a breakdown dict so callers (and audit logs) can see exactly
        how the score was derived:

        {
            "candidate_id":        int,
            "identity_points":     int,
            "employment_points":   int,
            "skill_points":        int,
            "anomaly_points":      int,
            "total_score":         int,
            "tier":                str,
            "identity_gate_open":  bool,
            "verified_years":      float,
            "best_skill_score":    int,
            "anomaly_flag_count":  int,
        }
        """
        candidate = self._get_candidate(candidate_id)

        # ----------------------------------------------------------------
        # Component 1: Identity gate
        # ----------------------------------------------------------------
        identity_gate_open = (
            candidate.aadhaar_verified and candidate.face_liveness_passed
        )
        identity_points = _IDENTITY_GATE_POINTS if identity_gate_open else 0

        if not identity_gate_open:
            # Gate is closed — lock everything at 0
            breakdown = self._persist_score(
                candidate=candidate,
                identity_points=0,
                employment_points=0,
                skill_points=0,
                anomaly_points=0,
                total=0,
                identity_gate_open=False,
                verified_years=0.0,
                best_skill_score=0,
                anomaly_flag_count=0,
            )
            return breakdown

        # ----------------------------------------------------------------
        # Component 2: Employment (EPFO)
        # ----------------------------------------------------------------
        employment_points, verified_years = self._compute_employment_points(candidate)

        # ----------------------------------------------------------------
        # Component 3: Skill tests
        # ----------------------------------------------------------------
        skill_points, best_skill_score = self._compute_skill_points(candidate)

        # ----------------------------------------------------------------
        # Component 4: Anomaly cleanliness
        # ----------------------------------------------------------------
        anomaly_points, anomaly_flag_count = self._compute_anomaly_points(candidate)

        # ----------------------------------------------------------------
        # Total
        # ----------------------------------------------------------------
        total = min(
            1000,
            identity_points + employment_points + skill_points + anomaly_points,
        )

        breakdown = self._persist_score(
            candidate=candidate,
            identity_points=identity_points,
            employment_points=employment_points,
            skill_points=skill_points,
            anomaly_points=anomaly_points,
            total=total,
            identity_gate_open=identity_gate_open,
            verified_years=verified_years,
            best_skill_score=best_skill_score,
            anomaly_flag_count=anomaly_flag_count,
        )

        logger.info(
            "[TrustScore] candidate=%s → %s pts (%s)  gate=%s emp=%s skill=%s anomaly=%s",
            candidate_id, total, breakdown["tier"],
            identity_points, employment_points, skill_points, anomaly_points,
        )
        return breakdown

    # ------------------------------------------------------------------
    # 2. assign_tier
    # ------------------------------------------------------------------

    @staticmethod
    def assign_tier(score: int) -> str:
        """
        Map a numeric score to its tier string.

        Thresholds:
          APEX   ≥ 800
          GOLD   ≥ 600
          SILVER ≥ 400
          NONE   <  400
        """
        for threshold, tier in _TIER_THRESHOLDS:
            if score >= threshold:
                return tier
        return TrustTier.NONE

    # ------------------------------------------------------------------
    # 3. apply_decay
    # ------------------------------------------------------------------

    def apply_decay(self, candidate_id: int) -> dict:
        """
        Apply score decay for inactivity. Designed to run weekly via cron.

        Decay rules (evaluated in order; only the largest applicable applies):
          60-day inactivity (no verification of any kind) → -30 pts
          30-day no simulation                            → -15 pts
          Otherwise                                       →   0 pts

        Args:
            candidate_id: PK of CandidateProfile.

        Returns:
            {
                "candidate_id":  int,
                "decay_applied": int,   ← points deducted (0 if none)
                "new_score":     int,
                "new_tier":      str,
                "reason":        str,
            }
        """
        candidate = self._get_candidate(candidate_id)
        now       = datetime.now(tz=timezone.utc)

        decay_pts = 0
        reason    = "no_decay"

        # --- 60-day total inactivity check ---
        last_any_activity = self._last_activity_date(candidate)
        if last_any_activity is None or (now - last_any_activity).days >= 60:
            decay_pts = _DECAY_60_DAY_POINTS
            reason    = "60_day_inactivity"
        else:
            # --- 30-day no simulation check ---
            last_sim = self._last_simulation_date(candidate)
            if last_sim is None or (now - last_sim).days >= 30:
                decay_pts = _DECAY_30_DAY_POINTS
                reason    = "30_day_no_simulation"

        if decay_pts == 0:
            return {
                "candidate_id":  candidate_id,
                "decay_applied": 0,
                "new_score":     candidate.trust_score,
                "new_tier":      candidate.trust_tier,
                "reason":        reason,
            }

        old_score = candidate.trust_score
        new_score = max(0, old_score - decay_pts)
        new_tier  = self.assign_tier(new_score)

        candidate.trust_score = new_score
        candidate.trust_tier  = new_tier
        candidate.save(update_fields=["trust_score", "trust_tier", "updated_at"])

        self._audit(
            candidate,
            action="trust_score_decay",
            old_value=str(old_score),
            new_value=str(new_score),
        )

        # Send email notification
        self._send_decay_email(candidate, decay_pts, new_score, reason)

        logger.info(
            "[TrustScore] Decay applied candidate=%s reason=%s -%d pts → %d (%s)",
            candidate_id, reason, decay_pts, new_score, new_tier,
        )

        return {
            "candidate_id":  candidate_id,
            "decay_applied": decay_pts,
            "new_score":     new_score,
            "new_tier":      new_tier,
            "reason":        reason,
        }

    # ------------------------------------------------------------------
    # 4. recalculate_on_event
    # ------------------------------------------------------------------

    def recalculate_on_event(self, candidate_id: int, event_type: str) -> dict:
        """
        Entry point called by Django post_save signals after any verification
        record is created or updated.

        Args:
            candidate_id: PK of CandidateProfile.
            event_type:   Human-readable label for the audit log,
                          e.g. 'employment_verified', 'skill_verified'.

        Returns:
            Same breakdown dict as calculate_score().
        """
        logger.info(
            "[TrustScore] recalculate_on_event candidate=%s event=%s",
            candidate_id, event_type,
        )
        try:
            breakdown = self.calculate_score(candidate_id)
        except Exception as exc:
            logger.exception(
                "[TrustScore] recalculate_on_event failed candidate=%s: %s",
                candidate_id, exc,
            )
            raise

        self._audit(
            self._get_candidate(candidate_id),
            action=f"trust_score_recalculated.{event_type}",
            old_value="",
            new_value=json.dumps({
                "total":  breakdown["total_score"],
                "tier":   breakdown["tier"],
                "event":  event_type,
            }),
        )
        return breakdown

    # ------------------------------------------------------------------
    # Private: component calculators
    # ------------------------------------------------------------------

    @staticmethod
    def _compute_employment_points(candidate: CandidateProfile) -> tuple[int, float]:
        """
        Award up to 350 pts based on total verified employment years.
        Scales linearly from 0 → max at _EMPLOYMENT_MAX_YEARS years.
        """
        verifications = EmploymentVerification.objects.filter(
            candidate=candidate, epfo_verified=True
        )

        total_days = 0
        for ev in verifications:
            start = ev.start_date
            end   = ev.end_date or datetime.now(tz=timezone.utc).date()
            if start and end >= start:
                total_days += (end - start).days

        verified_years = total_days / 365.25
        ratio          = min(1.0, verified_years / _EMPLOYMENT_MAX_YEARS)
        points         = round(ratio * _EMPLOYMENT_MAX_POINTS)
        return points, round(verified_years, 2)

    @staticmethod
    def _compute_skill_points(candidate: CandidateProfile) -> tuple[int, int]:
        """
        Award up to 300 pts based on the best passing skill test score.
        Only PASSED tests count. Points = (best_score / 100) * 300.
        """
        best = (
            SkillVerification.objects.filter(
                candidate=candidate, passed=True
            ).aggregate(best=Max("score"))["best"]
            or 0
        )
        points = round((best / 100) * _SKILL_MAX_POINTS)
        return points, best

    @staticmethod
    def _compute_anomaly_points(candidate: CandidateProfile) -> tuple[int, int]:
        """
        Start with 150 pts and deduct 50 per unique anomaly flag type
        found across all EmploymentVerification records. Floor: 0.
        """
        unique_flags: set[str] = set()
        for ev in EmploymentVerification.objects.filter(candidate=candidate):
            raw = ev.raw_epfo_response or {}
            flags = raw.get("anomaly_flags", [])
            unique_flags.update(flags)

        deduction = len(unique_flags) * _ANOMALY_DEDUCT_PER_FLAG
        points    = max(0, _ANOMALY_CLEAN_POINTS - deduction)
        return points, len(unique_flags)

    # ------------------------------------------------------------------
    # Private: activity helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _last_simulation_date(candidate: CandidateProfile) -> Optional[datetime]:
        """Most recent AI_SIMULATION SkillVerification taken_at."""
        result = (
            SkillVerification.objects.filter(
                candidate=candidate,
                test_type=TestType.AI_SIMULATION,
            ).order_by("-taken_at").values_list("taken_at", flat=True).first()
        )
        return result  # already timezone-aware from DateTimeField

    @staticmethod
    def _last_activity_date(candidate: CandidateProfile) -> Optional[datetime]:
        """
        Latest taken_at / verified_at across all verification records.
        Used for the 60-day total inactivity check.
        """
        sim_date  = (
            SkillVerification.objects.filter(candidate=candidate)
            .order_by("-taken_at").values_list("taken_at", flat=True).first()
        )
        emp_date  = (
            EmploymentVerification.objects.filter(candidate=candidate)
            .order_by("-verified_at").values_list("verified_at", flat=True).first()
        )

        candidates_dates = [d for d in (sim_date, emp_date) if d is not None]
        return max(candidates_dates) if candidates_dates else None

    # ------------------------------------------------------------------
    # Private: persistence
    # ------------------------------------------------------------------

    @staticmethod
    def _persist_score(
        candidate: CandidateProfile,
        identity_points: int,
        employment_points: int,
        skill_points: int,
        anomaly_points: int,
        total: int,
        identity_gate_open: bool,
        verified_years: float,
        best_skill_score: int,
        anomaly_flag_count: int,
    ) -> dict:
        old_score = candidate.trust_score
        new_tier  = TrustScoreService.assign_tier(total)

        candidate.trust_score = total
        candidate.trust_tier  = new_tier
        candidate.save(update_fields=["trust_score", "trust_tier", "updated_at"])

        return {
            "candidate_id":       candidate.pk,
            "identity_points":    identity_points,
            "employment_points":  employment_points,
            "skill_points":       skill_points,
            "anomaly_points":     anomaly_points,
            "total_score":        total,
            "tier":               new_tier,
            "identity_gate_open": identity_gate_open,
            "verified_years":     verified_years,
            "best_skill_score":   best_skill_score,
            "anomaly_flag_count": anomaly_flag_count,
            "previous_score":     old_score,
        }

    # ------------------------------------------------------------------
    # Private: audit + email
    # ------------------------------------------------------------------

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
            logger.error("[TrustScore] Audit log write failed: %s", exc)

    @staticmethod
    def _send_decay_email(
        candidate: CandidateProfile,
        decay_pts: int,
        new_score: int,
        reason: str,
    ) -> None:
        """
        Send a score-decay notification email to the candidate.
        Silently fails if email is not configured — never disrupts the main flow.
        """
        user          = candidate.user
        from_email    = getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@coresetu.in")
        reason_labels = {
            "60_day_inactivity":      "60 days of inactivity",
            "30_day_no_simulation":   "30 days without completing a skill simulation",
        }
        reason_text = reason_labels.get(reason, reason)

        subject = "Your CoreSetu Trust Score has decreased"
        body = (
            f"Hi {user.name or user.email},\n\n"
            f"Your CoreSetu Trust Score has decreased by {decay_pts} points "
            f"due to {reason_text}.\n\n"
            f"Current score: {new_score} / 1000\n\n"
            "To maintain or improve your score, log in and complete a skill "
            "simulation or update your employment verification.\n\n"
            "CoreSetu Trust Engine\n"
            "https://coresetu.in"
        )

        try:
            send_mail(
                subject=subject,
                message=body,
                from_email=from_email,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except Exception as exc:
            logger.warning("[TrustScore] Decay email failed for %s: %s", user.email, exc)

    # ------------------------------------------------------------------
    # Private: DB helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _get_candidate(candidate_id: int) -> CandidateProfile:
        try:
            return CandidateProfile.objects.select_related("user").get(pk=candidate_id)
        except CandidateProfile.DoesNotExist:
            raise ValueError(f"CandidateProfile {candidate_id} not found.")
