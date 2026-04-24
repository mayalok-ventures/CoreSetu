"""
EPFO Verification Celery Tasks
================================
Autodiscovered by Celery via `app.autodiscover_tasks()` in celery_app.py.

Task:
    verify_employment_async  — runs EPFOService.verify_employment in the
                               background and fires the `epfo_verification_complete`
                               Django signal when done (success or failure).

Signal:
    epfo_verification_complete
        Kwargs sent to receivers:
            sender      : str  ("epfo_task")
            task_id     : str  (Celery task UUID)
            candidate_id: int
            success     : bool
            result      : dict | None   (verify_employment return value, on success)
            error       : str | None    (error message, on failure)

Usage:
    from apps.verification.tasks import verify_employment_async

    task = verify_employment_async.delay(uan_number="123456789012", candidate_id=7)
    print(task.id)   # store this to poll status
"""

import logging

from celery import shared_task
from django.dispatch import Signal

from apps.verification.services.epfo_service import (
    EPFOInvalidInput,
    EPFOService,
    EPFOServiceUnavailable,
    EPFOVerificationFailed,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Django Signal — fired when the Celery task completes (success or failure)
# ---------------------------------------------------------------------------

epfo_verification_complete = Signal()
# Receivers will receive: task_id, candidate_id, success, result, error


# ---------------------------------------------------------------------------
# Celery Task
# ---------------------------------------------------------------------------

@shared_task(
    bind=True,
    name="verification.verify_employment_async",
    max_retries=2,
    default_retry_delay=60,       # 60 s between retries
    acks_late=True,               # only ack after the task body finishes
    time_limit=120,               # hard kill after 2 min
    soft_time_limit=90,           # raises SoftTimeLimitExceeded at 90 s
)
def verify_employment_async(self, uan_number: str, candidate_id: int) -> dict:
    """
    Background task: run EPFO verification and fire `epfo_verification_complete`.

    Returns the same dict as EPFOService.verify_employment() so Celery
    stores it in the result backend for status polling.

    Retry policy:
      - EPFOServiceUnavailable (network / 5xx) → retry up to 2 times after 60 s.
      - EPFOVerificationFailed / EPFOInvalidInput → no retry (data issue).
    """
    task_id = self.request.id
    logger.info(
        "[EPFO Task] Starting task_id=%s candidate=%s", task_id, candidate_id
    )

    service = EPFOService()

    try:
        result = service.verify_employment(
            uan_number=uan_number,
            candidate_id=candidate_id,
        )

    except (EPFOServiceUnavailable,) as exc:
        logger.warning(
            "[EPFO Task] Transient failure task_id=%s: %s — retrying.", task_id, exc
        )
        try:
            raise self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            logger.error(
                "[EPFO Task] Max retries exceeded task_id=%s candidate=%s",
                task_id, candidate_id,
            )
            epfo_verification_complete.send(
                sender="epfo_task",
                task_id=task_id,
                candidate_id=candidate_id,
                success=False,
                result=None,
                error=str(exc),
            )
            return {"success": False, "error": str(exc)}

    except (EPFOVerificationFailed, EPFOInvalidInput) as exc:
        logger.error(
            "[EPFO Task] Verification failed task_id=%s: %s", task_id, exc
        )
        epfo_verification_complete.send(
            sender="epfo_task",
            task_id=task_id,
            candidate_id=candidate_id,
            success=False,
            result=None,
            error=str(exc),
        )
        return {"success": False, "error": str(exc)}

    except Exception as exc:
        logger.exception(
            "[EPFO Task] Unexpected error task_id=%s: %s", task_id, exc
        )
        epfo_verification_complete.send(
            sender="epfo_task",
            task_id=task_id,
            candidate_id=candidate_id,
            success=False,
            result=None,
            error="An unexpected error occurred during EPFO verification.",
        )
        return {"success": False, "error": str(exc)}

    # --- Success ---
    epfo_verification_complete.send(
        sender="epfo_task",
        task_id=task_id,
        candidate_id=candidate_id,
        success=True,
        result=result,
        error=None,
    )

    logger.info(
        "[EPFO Task] Completed task_id=%s employers=%s anomalies=%s",
        task_id, result.get("employers_found"), result.get("anomaly_flags"),
    )

    return {"success": True, **result}


# ---------------------------------------------------------------------------
# Trust Score — Decay Task (runs every Monday 5 AM UTC via Celery Beat)
# ---------------------------------------------------------------------------

@shared_task(
    name="apps.verification.tasks.apply_decay_all_candidates",
    max_retries=0,
    time_limit=1800,      # 30 min hard limit
    soft_time_limit=1500,
)
def apply_decay_all_candidates() -> dict:
    """
    Apply score decay to every active CandidateProfile.
    Called weekly by Celery Beat — registered in settings.CELERY_BEAT_SCHEDULE.

    Returns a summary dict: { processed, decayed, errors }
    """
    from apps.verification.models import CandidateProfile
    from apps.verification.services.trust_score_service import TrustScoreService

    logger.info("[DecayTask] Starting weekly decay run.")
    service   = TrustScoreService()
    processed = 0
    decayed   = 0
    errors    = 0

    candidate_pks = list(
        CandidateProfile.objects.filter(user__is_active=True)
        .values_list("pk", flat=True)
    )

    for pk in candidate_pks:
        try:
            result = service.apply_decay(pk)
            processed += 1
            if result["decay_applied"] > 0:
                decayed += 1
        except Exception as exc:
            logger.exception("[DecayTask] Failed for candidate=%s: %s", pk, exc)
            errors += 1

    logger.info(
        "[DecayTask] Done — processed=%s decayed=%s errors=%s",
        processed, decayed, errors,
    )
    return {"processed": processed, "decayed": decayed, "errors": errors}


# ---------------------------------------------------------------------------
# Trust Score — Full Recalculation Task (runs every Sunday 1 AM UTC)
# ---------------------------------------------------------------------------

@shared_task(
    name="apps.verification.tasks.recalculate_all_scores_task",
    max_retries=0,
    time_limit=3600,      # 60 min hard limit
    soft_time_limit=3300,
)
def recalculate_all_scores_task() -> dict:
    """
    Full trust score recalculation for all active candidates.
    Called weekly by Celery Beat — mirrors the recalculate_all_scores command.

    Returns a summary dict: { processed, errors }
    """
    from apps.verification.models import CandidateProfile
    from apps.verification.services.trust_score_service import TrustScoreService

    logger.info("[RecalcTask] Starting weekly full recalculation.")
    service   = TrustScoreService()
    processed = 0
    errors    = 0

    candidate_pks = list(
        CandidateProfile.objects.filter(user__is_active=True)
        .values_list("pk", flat=True)
    )

    for pk in candidate_pks:
        try:
            service.calculate_score(pk)
            processed += 1
        except Exception as exc:
            logger.exception("[RecalcTask] Failed for candidate=%s: %s", pk, exc)
            errors += 1

    logger.info("[RecalcTask] Done — processed=%s errors=%s", processed, errors)
    return {"processed": processed, "errors": errors}


# ---------------------------------------------------------------------------
# Weekly Simulation Assignment Task (runs every Monday 9 AM UTC)
# ---------------------------------------------------------------------------

@shared_task(
    name="apps.verification.tasks.schedule_weekly_simulations_task",
    max_retries=0,
    time_limit=3600,
    soft_time_limit=3300,
)
def schedule_weekly_simulations_task(difficulty: str = "medium") -> dict:
    """
    Celery Beat wrapper for the schedule_weekly_simulations management command.
    Assigns new simulation scenarios to eligible candidates.

    Returns a summary dict: { assigned, errors }
    """
    from datetime import datetime, timedelta, timezone

    from apps.verification.models import CandidateProfile, SkillVerification, TestType
    from apps.verification.services.simulation_service import (
        SimulationGenerationFailed,
        SimulationService,
    )

    logger.info("[SimTask] Starting weekly simulation assignment.")
    service   = SimulationService()

    now        = datetime.now(tz=timezone.utc)
    week_start = now - timedelta(days=now.weekday())
    week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
    week_end   = week_start + timedelta(days=7)

    completed_ids = set(
        SkillVerification.objects.filter(
            test_type=TestType.AI_SIMULATION,
            taken_at__gte=week_start,
            taken_at__lt=week_end,
        ).values_list("candidate_id", flat=True)
    )

    eligible = (
        CandidateProfile.objects.select_related("user")
        .filter(user__is_active=True)
        .exclude(pk__in=completed_ids)
    )

    assigned = 0
    errors   = 0

    for cp in eligible:
        user      = cp.user
        role      = getattr(user, "job_title", "") or getattr(user, "headline", "") or "Professional"
        try:
            scenario_data = service.generate_scenario(role=role[:150], difficulty=difficulty)
            SkillVerification.objects.create(
                candidate=cp,
                skill_name=role[:150],
                test_type=TestType.AI_SIMULATION,
                score=0,
                passed=False,
                llm_evaluation={
                    "status":     "assigned",
                    "scenario":   scenario_data["scenario"],
                    "context":    scenario_data.get("context", ""),
                    "difficulty": difficulty,
                    "role":       role,
                    "week_start": week_start.isoformat(),
                },
                taken_at=now,
            )
            assigned += 1
        except SimulationGenerationFailed as exc:
            logger.error("[SimTask] Failed for candidate=%s: %s", cp.pk, exc)
            errors += 1
        except Exception as exc:
            logger.exception("[SimTask] Unexpected error candidate=%s: %s", cp.pk, exc)
            errors += 1

    logger.info("[SimTask] Done — assigned=%s errors=%s", assigned, errors)
    return {"assigned": assigned, "errors": errors}
