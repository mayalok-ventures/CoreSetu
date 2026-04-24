"""
Management command: schedule_weekly_simulations
================================================
Assigns a fresh AI simulation scenario to every active candidate who has
NOT completed one in the current ISO week.

Usage:
    python manage.py schedule_weekly_simulations
    python manage.py schedule_weekly_simulations --dry-run
    python manage.py schedule_weekly_simulations --difficulty hard
    python manage.py schedule_weekly_simulations --limit 100

Schedule via Celery Beat (add to settings.CELERY_BEAT_SCHEDULE):
    "schedule-weekly-simulations": {
        "task": "verification.tasks.schedule_weekly_simulations_task",
        "schedule": crontab(hour=9, minute=0, day_of_week=1),  # every Monday 9 AM UTC
    }

Or via cron on the server:
    0 9 * * 1 /path/to/venv/bin/python manage.py schedule_weekly_simulations
"""

import logging
from datetime import datetime, timedelta, timezone

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db.models import Q

from apps.verification.models import (
    CandidateProfile,
    SkillVerification,
    TestType,
    VerificationAuditLog,
)
from apps.verification.services.simulation_service import (
    SimulationGenerationFailed,
    SimulationService,
)

logger = logging.getLogger(__name__)
User = get_user_model()


def _iso_week_bounds() -> tuple[datetime, datetime]:
    """Return (start_of_week, end_of_week) in UTC for the current ISO week."""
    now  = datetime.now(tz=timezone.utc)
    # ISO week starts on Monday (weekday 0)
    start = now - timedelta(days=now.weekday())
    start = start.replace(hour=0, minute=0, second=0, microsecond=0)
    end   = start + timedelta(days=7)
    return start, end


def _infer_role(user) -> str:
    """
    Best-effort role inference from user model fields.
    Falls back to 'Professional' if nothing is set.
    """
    job_title = getattr(user, "job_title", "") or ""
    industry  = getattr(user, "industry", "") or ""
    headline  = getattr(user, "headline", "") or ""

    for candidate_role in (job_title, headline, industry):
        stripped = candidate_role.strip()
        if stripped:
            return stripped[:150]
    return "Professional"


class Command(BaseCommand):
    help = (
        "Assign a weekly AI simulation scenario to all active candidates "
        "who haven't completed one this week."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            default=False,
            help="Print eligible candidates without generating scenarios.",
        )
        parser.add_argument(
            "--difficulty",
            choices=["easy", "medium", "hard"],
            default="medium",
            help="Scenario difficulty level (default: medium).",
        )
        parser.add_argument(
            "--limit",
            type=int,
            default=None,
            help="Maximum number of candidates to process in one run.",
        )
        parser.add_argument(
            "--role",
            type=str,
            default=None,
            help=(
                "Force a specific role for all generated scenarios. "
                "If omitted, role is inferred from each user's profile."
            ),
        )

    def handle(self, *args, **options):
        dry_run    = options["dry_run"]
        difficulty = options["difficulty"]
        limit      = options["limit"]
        forced_role = options.get("role")

        week_start, week_end = _iso_week_bounds()
        self.stdout.write(
            f"📅  Week: {week_start.date()} → {week_end.date()}  "
            f"difficulty={difficulty}  dry_run={dry_run}"
        )

        # --- Candidates who completed a simulation THIS week already ----
        completed_ids = set(
            SkillVerification.objects.filter(
                test_type=TestType.AI_SIMULATION,
                taken_at__gte=week_start,
                taken_at__lt=week_end,
            ).values_list("candidate_id", flat=True)
        )

        # --- All active candidates NOT already done this week -----------
        qs = (
            CandidateProfile.objects.select_related("user")
            .filter(user__is_active=True)
            .exclude(pk__in=completed_ids)
        )
        if limit:
            qs = qs[:limit]

        total    = qs.count()
        skipped  = len(completed_ids)
        assigned = 0
        errors   = 0

        self.stdout.write(
            f"👥  Candidates eligible: {total}  |  already done this week: {skipped}"
        )

        if dry_run:
            for cp in qs:
                role = forced_role or _infer_role(cp.user)
                self.stdout.write(f"  [DRY RUN] Would assign → {cp.user.email} | role={role}")
            self.stdout.write(self.style.WARNING("Dry run complete — no scenarios created."))
            return

        service = SimulationService()

        for cp in qs:
            role = forced_role or _infer_role(cp.user)
            try:
                scenario_data = service.generate_scenario(
                    role=role, difficulty=difficulty
                )
            except SimulationGenerationFailed as exc:
                self.stderr.write(
                    f"  ✗ {cp.user.email} — scenario generation failed: {exc}"
                )
                logger.error(
                    "[WeeklySimulation] Failed for candidate=%s: %s", cp.pk, exc
                )
                errors += 1
                continue

            # Persist a pending SkillVerification placeholder so we can
            # track that a scenario was assigned (score=-1 = not yet attempted).
            # The candidate submits their response via the API.
            SkillVerification.objects.create(
                candidate=cp,
                skill_name=role,
                test_type=TestType.AI_SIMULATION,
                score=0,          # placeholder — updated when evaluated
                passed=False,     # placeholder
                llm_evaluation={
                    "status":     "assigned",
                    "scenario":   scenario_data["scenario"],
                    "context":    scenario_data.get("context", ""),
                    "difficulty": difficulty,
                    "role":       role,
                    "week_start": week_start.isoformat(),
                },
                taken_at=datetime.now(tz=timezone.utc),
            )

            # Audit log
            try:
                VerificationAuditLog.objects.create(
                    candidate=cp,
                    action="weekly_simulation_assigned",
                    old_value="",
                    new_value=f"role={role} difficulty={difficulty} week={week_start.date()}",
                )
            except Exception as exc:
                logger.warning("[WeeklySimulation] Audit log failed: %s", exc)

            assigned += 1
            self.stdout.write(f"  ✓ {cp.user.email} | role={role}")

        # --- Summary ---
        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"✅  Done — assigned: {assigned}  |  errors: {errors}  |  skipped (done): {skipped}"
            )
        )
        if errors:
            raise CommandError(
                f"{errors} scenario(s) could not be generated. Check logs for details."
            )
