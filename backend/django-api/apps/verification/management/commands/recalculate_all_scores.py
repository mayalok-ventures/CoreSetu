"""
Management command: recalculate_all_scores
============================================
Bulk recalculates trust scores for all (or filtered) CandidateProfile records.
Designed to be run after schema changes, scoring model updates, or data imports.

Usage:
    python manage.py recalculate_all_scores
    python manage.py recalculate_all_scores --dry-run
    python manage.py recalculate_all_scores --candidate-id 42
    python manage.py recalculate_all_scores --tier NONE        # only NONE-tier candidates
    python manage.py recalculate_all_scores --limit 200 --offset 0
    python manage.py recalculate_all_scores --batch-size 50    # DB query chunk size

Integrate with Celery Beat (weekly full recalculation):
    CELERY_BEAT_SCHEDULE = {
        ...
        "recalculate-all-trust-scores": {
            "task": "verification.tasks.recalculate_all_scores_task",
            "schedule": crontab(hour=1, minute=0, day_of_week=0),  # Sunday 1 AM UTC
        },
    }
"""

import logging
import time
from datetime import datetime, timezone

from django.core.management.base import BaseCommand, CommandError

from apps.verification.models import CandidateProfile, TrustTier
from apps.verification.services.trust_score_service import TrustScoreService

logger = logging.getLogger(__name__)

_VALID_TIERS = {t.value for t in TrustTier}


class Command(BaseCommand):
    help = "Bulk recalculate trust scores for all active CandidateProfile records."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            default=False,
            help="Print what would be recalculated without making DB changes.",
        )
        parser.add_argument(
            "--candidate-id",
            type=int,
            default=None,
            help="Recalculate only this specific CandidateProfile PK.",
        )
        parser.add_argument(
            "--tier",
            type=str,
            default=None,
            choices=list(_VALID_TIERS),
            help="Recalculate only candidates currently in this tier.",
        )
        parser.add_argument(
            "--limit",
            type=int,
            default=None,
            help="Maximum number of candidates to process.",
        )
        parser.add_argument(
            "--offset",
            type=int,
            default=0,
            help="Skip this many candidates (use with --limit for pagination).",
        )
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
            help="Number of candidates fetched per DB query (default: 100).",
        )
        parser.add_argument(
            "--no-active-filter",
            action="store_true",
            default=False,
            help="Include inactive (is_active=False) users. Default: active only.",
        )

    def handle(self, *args, **options):
        dry_run     = options["dry_run"]
        specific_id = options["candidate_id"]
        tier_filter = options["tier"]
        limit       = options["limit"]
        offset      = options["offset"]
        batch_size  = options["batch_size"]
        all_users   = options["no_active_filter"]

        started_at = datetime.now(tz=timezone.utc)
        self.stdout.write(
            f"🔄  recalculate_all_scores started at {started_at:%Y-%m-%d %H:%M:%S} UTC"
        )
        self.stdout.write(
            f"    dry_run={dry_run}  tier={tier_filter}  "
            f"candidate_id={specific_id}  limit={limit}  offset={offset}"
        )

        # ── Build queryset ────────────────────────────────────────────
        qs = CandidateProfile.objects.select_related("user").order_by("pk")

        if not all_users:
            qs = qs.filter(user__is_active=True)

        if specific_id is not None:
            qs = qs.filter(pk=specific_id)
        elif tier_filter:
            qs = qs.filter(trust_tier=tier_filter)

        if offset:
            qs = qs[offset:]
        if limit:
            qs = qs[:limit]

        total = qs.count()
        self.stdout.write(f"    Candidates to process: {total}\n")

        if total == 0:
            self.stdout.write(self.style.WARNING("No candidates matched the filter. Exiting."))
            return

        if dry_run:
            for cp in qs:
                self.stdout.write(
                    f"  [DRY RUN] would recalculate → {cp.user.email}  "
                    f"current_score={cp.trust_score}  tier={cp.trust_tier}"
                )
            self.stdout.write(self.style.WARNING(f"\nDry run — {total} candidates would be updated."))
            return

        # ── Process in batches ────────────────────────────────────────
        service = TrustScoreService()
        processed = 0
        errors    = 0
        tier_changes = 0

        # Iterate in chunks to avoid loading all PKs into memory
        pk_list = list(qs.values_list("pk", flat=True))

        for i in range(0, len(pk_list), batch_size):
            chunk_pks   = pk_list[i : i + batch_size]
            chunk_qs    = CandidateProfile.objects.filter(pk__in=chunk_pks).select_related("user")

            for cp in chunk_qs:
                old_tier  = cp.trust_tier
                old_score = cp.trust_score
                try:
                    breakdown = service.calculate_score(cp.pk)
                except Exception as exc:
                    self.stderr.write(
                        f"  ✗ {cp.user.email} (id={cp.pk}) — ERROR: {exc}"
                    )
                    logger.exception(
                        "[recalculate_all_scores] Failed for candidate=%s: %s", cp.pk, exc
                    )
                    errors += 1
                    continue

                new_score = breakdown["total_score"]
                new_tier  = breakdown["tier"]
                processed += 1

                if old_tier != new_tier:
                    tier_changes += 1
                    self.stdout.write(
                        f"  ↑ {cp.user.email}  {old_score}→{new_score}  "
                        f"{old_tier}→{new_tier}"
                    )
                else:
                    logger.debug(
                        "[recalculate_all_scores] %s %d→%d (%s)",
                        cp.user.email, old_score, new_score, new_tier,
                    )

            # Small sleep between batches to reduce DB pressure in production
            if i + batch_size < len(pk_list):
                time.sleep(0.05)

        # ── Summary ──────────────────────────────────────────────────
        elapsed = (datetime.now(tz=timezone.utc) - started_at).total_seconds()
        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"✅  Done in {elapsed:.1f}s — "
                f"processed: {processed}  |  tier changes: {tier_changes}  |  errors: {errors}"
            )
        )

        if errors:
            raise CommandError(
                f"{errors} candidate(s) could not be recalculated. Check logs."
            )
