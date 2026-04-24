"""
Verification App — Django Signals
===================================
Connects post_save events on EmploymentVerification and SkillVerification
to TrustScoreService.recalculate_on_event().

Registered in VerificationConfig.ready() inside apps.py.

Signal design decisions:
- Uses `dispatch_uid` to prevent duplicate registration if the app is loaded
  more than once (e.g. in tests).
- Runs synchronously in the same request/response cycle for correctness.
  If latency becomes a concern, swap to a Celery task here without touching
  any other code.
- Wraps the service call in a broad try/except so a scoring bug never
  rolls back the original save that triggered it.
"""

import logging

from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.verification.models import EmploymentVerification, SkillVerification

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lazy import helper — avoids circular imports at module load time
# ---------------------------------------------------------------------------

def _get_service():
    from apps.verification.services.trust_score_service import TrustScoreService
    return TrustScoreService()


# ---------------------------------------------------------------------------
# Signal: EmploymentVerification saved
# ---------------------------------------------------------------------------

@receiver(
    post_save,
    sender=EmploymentVerification,
    dispatch_uid="verification.recalculate_on_employment_save",
)
def on_employment_verification_saved(
    sender, instance: EmploymentVerification, created: bool, **kwargs
) -> None:
    """
    Trigger trust score recalculation whenever an EmploymentVerification
    is created or updated.

    Only fires when epfo_verified=True to avoid recalculating on every
    intermediate save (e.g. when the Celery task is writing back partial data).
    """
    if not instance.epfo_verified:
        return

    candidate_id = instance.candidate_id
    event_type   = "employment_verified" if created else "employment_updated"

    logger.info(
        "[Signal] EmploymentVerification %s → recalculate candidate=%s",
        event_type, candidate_id,
    )
    try:
        _get_service().recalculate_on_event(
            candidate_id=candidate_id,
            event_type=event_type,
        )
    except Exception as exc:
        logger.exception(
            "[Signal] Trust score recalculation failed after %s for candidate=%s: %s",
            event_type, candidate_id, exc,
        )


# ---------------------------------------------------------------------------
# Signal: SkillVerification saved
# ---------------------------------------------------------------------------

@receiver(
    post_save,
    sender=SkillVerification,
    dispatch_uid="verification.recalculate_on_skill_save",
)
def on_skill_verification_saved(
    sender, instance: SkillVerification, created: bool, **kwargs
) -> None:
    """
    Trigger trust score recalculation whenever a SkillVerification
    is created or updated.

    Only recalculates when the test has actually been scored (score > 0
    OR the record explicitly marks passed=True), preventing spurious
    recalculations for placeholder rows created by schedule_weekly_simulations.
    """
    # Skip unscored placeholders (score=0, passed=False, status='assigned')
    llm_eval = instance.llm_evaluation or {}
    if llm_eval.get("status") == "assigned":
        return

    candidate_id = instance.candidate_id
    event_type   = "skill_verified" if created else "skill_updated"

    logger.info(
        "[Signal] SkillVerification %s → recalculate candidate=%s",
        event_type, candidate_id,
    )
    try:
        _get_service().recalculate_on_event(
            candidate_id=candidate_id,
            event_type=event_type,
        )
    except Exception as exc:
        logger.exception(
            "[Signal] Trust score recalculation failed after %s for candidate=%s: %s",
            event_type, candidate_id, exc,
        )
