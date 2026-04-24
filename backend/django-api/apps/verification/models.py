"""
CoreSetu — Candidate Verification Models
=========================================
Provides trust-scored, audit-logged, encrypted verification records for
candidates on the platform.

Dependencies:
    pip install django-encrypted-model-fields

Settings required:
    FIELD_ENCRYPTION_KEY = <Fernet key>   # generate once with:
    #   from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())
"""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from encrypted_model_fields.fields import EncryptedCharField


# ---------------------------------------------------------------------------
# Choices
# ---------------------------------------------------------------------------

class TrustTier(models.TextChoices):
    NONE   = "NONE",   "None"
    SILVER = "SILVER", "Silver"
    GOLD   = "GOLD",   "Gold"
    APEX   = "APEX",   "Apex"


class TestType(models.TextChoices):
    CODING        = "CODING",        "Coding"
    AI_SIMULATION = "AI_SIMULATION", "AI Simulation"


# ---------------------------------------------------------------------------
# 1. CandidateProfile
# ---------------------------------------------------------------------------

class CandidateProfile(models.Model):
    """
    Central verification record for a candidate.

    One-to-one with the platform User; stores identity verification status,
    computed trust score, and the derived trust tier.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="verification_profile",
    )

    # --- Aadhaar ---
    aadhaar_verified    = models.BooleanField(default=False)
    aadhaar_verified_at = models.DateTimeField(null=True, blank=True)

    # --- PAN ---
    pan_verified = models.BooleanField(default=False)

    # --- Face / Liveness ---
    face_liveness_passed = models.BooleanField(default=False)

    # --- Trust ---
    trust_score = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(1000)],
        help_text="Composite score 0–1000 computed by the trust engine.",
    )
    trust_tier = models.CharField(
        max_length=10,
        choices=TrustTier.choices,
        default=TrustTier.NONE,
        db_index=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Candidate Profile"
        verbose_name_plural = "Candidate Profiles"
        ordering            = ["-created_at"]
        indexes = [
            models.Index(fields=["trust_tier"]),
            models.Index(fields=["trust_score"]),
            models.Index(fields=["aadhaar_verified"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.email} — {self.trust_tier} (score: {self.trust_score})"




# ---------------------------------------------------------------------------
# 2. EmploymentVerification
# ---------------------------------------------------------------------------

class EmploymentVerification(models.Model):
    """
    EPFO / UAN-linked employment record for a candidate.

    `uan_number` is stored encrypted at rest via django-encrypted-model-fields.
    `raw_epfo_response` preserves the full API payload for auditability.
    """

    candidate     = models.ForeignKey(
        CandidateProfile,
        on_delete=models.CASCADE,
        related_name="employment_verifications",
    )
    uan_number    = EncryptedCharField(
        max_length=20,
        help_text="Universal Account Number — encrypted at rest.",
    )
    employer_name = models.CharField(max_length=255)
    start_date    = models.DateField()
    end_date      = models.DateField(
        null=True, blank=True,
        help_text="Null indicates currently employed.",
    )
    epfo_verified      = models.BooleanField(default=False, db_index=True)
    raw_epfo_response  = models.JSONField(
        default=dict,
        help_text="Raw payload returned by the EPFO API.",
    )
    verified_at = models.DateTimeField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Employment Verification"
        verbose_name_plural = "Employment Verifications"
        ordering            = ["-start_date"]
        indexes = [
            models.Index(fields=["candidate", "epfo_verified"]),
            models.Index(fields=["verified_at"]),
            models.Index(fields=["employer_name"]),
        ]

    def __str__(self) -> str:
        status = "✓" if self.epfo_verified else "✗"
        return f"{status} {self.employer_name} — {self.candidate.user.email}"


# ---------------------------------------------------------------------------
# 3. SkillVerification
# ---------------------------------------------------------------------------

class SkillVerification(models.Model):
    """
    Result of a candidate's skill assessment.

    Supports two assessment modes:
    - CODING: graded via Judge0 sandbox (judge0_submission_id populated)
    - AI_SIMULATION: graded via LLM evaluator (llm_evaluation populated)
    """

    candidate  = models.ForeignKey(
        CandidateProfile,
        on_delete=models.CASCADE,
        related_name="skill_verifications",
    )
    skill_name = models.CharField(max_length=150, db_index=True)
    test_type  = models.CharField(
        max_length=15,
        choices=TestType.choices,
        db_index=True,
    )
    score = models.IntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text="Percentage score 0–100.",
    )
    passed = models.BooleanField(default=False, db_index=True)

    # --- CODING path ---
    judge0_submission_id = models.CharField(
        max_length=100,
        null=True, blank=True,
        help_text="Submission token returned by Judge0.",
    )

    # --- AI_SIMULATION path ---
    llm_evaluation = models.JSONField(
        null=True, blank=True,
        help_text="Structured rubric output from the LLM evaluator.",
    )

    taken_at = models.DateTimeField(db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Skill Verification"
        verbose_name_plural = "Skill Verifications"
        ordering            = ["-taken_at"]
        indexes = [
            models.Index(fields=["candidate", "skill_name"]),
            models.Index(fields=["candidate", "passed"]),
            models.Index(fields=["test_type", "passed"]),
            models.Index(fields=["taken_at"]),
        ]

    def __str__(self) -> str:
        result = "PASS" if self.passed else "FAIL"
        return (
            f"{self.skill_name} [{self.test_type}] — "
            f"{self.score}/100 ({result}) — {self.candidate.user.email}"
        )


# ---------------------------------------------------------------------------
# 4. VerificationAuditLog
# ---------------------------------------------------------------------------

class VerificationAuditLog(models.Model):
    """
    Immutable audit trail for every state change in a candidate's
    verification lifecycle.

    Records are append-only; no update or delete signals should modify rows.
    """

    candidate  = models.ForeignKey(
        CandidateProfile,
        on_delete=models.CASCADE,
        related_name="audit_logs",
    )
    action     = models.CharField(
        max_length=100,
        db_index=True,
        help_text=(
            "Machine-readable action key, e.g. 'aadhaar_verified', "
            "'trust_tier_changed', 'employment_added'."
        ),
    )
    old_value  = models.TextField(
        blank=True, default="",
        help_text="Serialised previous state (JSON string or plain value).",
    )
    new_value  = models.TextField(
        blank=True, default="",
        help_text="Serialised new state (JSON string or plain value).",
    )
    timestamp  = models.DateTimeField(auto_now_add=True, db_index=True)
    ip_address = models.GenericIPAddressField(
        null=True, blank=True,
        protocol="both",
        help_text="IP address of the actor who triggered the change.",
    )

    class Meta:
        verbose_name        = "Verification Audit Log"
        verbose_name_plural = "Verification Audit Logs"
        ordering            = ["-timestamp"]
        indexes = [
            models.Index(fields=["candidate", "action"]),
            models.Index(fields=["candidate", "timestamp"]),
            models.Index(fields=["action", "timestamp"]),
            models.Index(fields=["ip_address"]),
        ]
        # Audit logs must never be modified after creation.
        # Enforce at the app layer; no model-level auto-update fields.

    def __str__(self) -> str:
        return (
            f"[{self.timestamp:%Y-%m-%d %H:%M:%S}] "
            f"{self.candidate.user.email} — {self.action}"
        )

    def save(self, *args, **kwargs):
        """Guard against accidental updates to existing audit records."""
        if self.pk is not None:
            raise ValueError(
                "VerificationAuditLog entries are immutable and cannot be updated."
            )
        super().save(*args, **kwargs)
