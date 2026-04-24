from datetime import datetime, timezone
from rest_framework import serializers

from apps.verification.models import CandidateProfile, EmploymentVerification, SkillVerification

class CandidatePublicProfileSerializer(serializers.ModelSerializer):
    """
    Publicly exposes a candidate's verified trust profile without
    leaking PII or raw verification payloads.
    """
    display_name = serializers.SerializerMethodField()
    total_verified_experience_years = serializers.SerializerMethodField()
    skills_verified = serializers.SerializerMethodField()
    last_verified_at = serializers.SerializerMethodField()

    class Meta:
        model = CandidateProfile
        fields = [
            "display_name",
            "trust_score",
            "trust_tier",
            "aadhaar_verified",
            "total_verified_experience_years",
            "skills_verified",
            "last_verified_at",
        ]

    def get_display_name(self, obj: CandidateProfile) -> str:
        # Fallback to email prefix if name is not set
        user = obj.user
        return getattr(user, "name", "") or user.email.split("@")[0]

    def get_total_verified_experience_years(self, obj: CandidateProfile) -> float:
        # Same calculation used in TrustScoreService
        verifications = EmploymentVerification.objects.filter(
            candidate=obj, epfo_verified=True
        )
        total_days = 0
        for ev in verifications:
            start = ev.start_date
            end = ev.end_date or datetime.now(tz=timezone.utc).date()
            if start and end >= start:
                total_days += (end - start).days
        
        return round(total_days / 365.25, 2)

    def get_skills_verified(self, obj: CandidateProfile) -> list[dict]:
        skills = SkillVerification.objects.filter(
            candidate=obj, passed=True
        ).order_by("-score")
        
        return [
            {
                "skill_name": skill.skill_name,
                "score": skill.score,
                "test_type": skill.test_type,
            }
            for skill in skills
        ]

    def get_last_verified_at(self, obj: CandidateProfile):
        sim_date = (
            SkillVerification.objects.filter(candidate=obj)
            .order_by("-taken_at")
            .values_list("taken_at", flat=True)
            .first()
        )
        emp_date = (
            EmploymentVerification.objects.filter(candidate=obj)
            .order_by("-verified_at")
            .values_list("verified_at", flat=True)
            .first()
        )
        dates = [d for d in (obj.aadhaar_verified_at, sim_date, emp_date) if d is not None]
        return max(dates).isoformat() if dates else None
