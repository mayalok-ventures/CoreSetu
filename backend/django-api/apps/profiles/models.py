from django.conf import settings
from django.db import models
from django.db.models import UniqueConstraint

class CandidateProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='candidate_profile')
    
    # Career intent
    target_role = models.CharField(max_length=200, blank=True)
    open_to = models.JSONField(default=list)
    available_from = models.DateField(null=True, blank=True)
    is_open_to_work = models.BooleanField(default=True)
    
    # External links
    portfolio_url = models.URLField(max_length=2048, blank=True)
    github_url = models.URLField(max_length=2048, blank=True)
    
    # Resume
    resume_last_generated = models.DateTimeField(null=True, blank=True)
    
    # Privacy
    profile_visibility = models.CharField(
        max_length=20,
        choices=[
            ('public', 'Public — anyone on CoreSetu'),
            ('connections', 'Connections only'),
            ('recruiters_only', 'Verified recruiters only'),
        ],
        default='public'
    )
    show_contact_to = models.CharField(
        max_length=20,
        choices=[('everyone', 'Everyone'), ('connections', 'Connections')],
        default='connections'
    )
    
    # Signal Strength
    signal_strength_percent = models.PositiveSmallIntegerField(default=0)
    signal_strength_breakdown = models.JSONField(default=dict)
    
    is_active = models.BooleanField(default=True)
    deactivated_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class CandidateExperience(models.Model):
    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name='experiences')
    role_title = models.CharField(max_length=200)
    company_name = models.CharField(max_length=200)
    company_profile = models.ForeignKey(
        'CompanyProfile', on_delete=models.SET_NULL, null=True, blank=True
    )
    is_current = models.BooleanField(default=False)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True)
    is_digilocker_verified = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)
    
    class Meta:
        ordering = ['-start_date']


class CandidateEducation(models.Model):
    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name='education')
    degree = models.CharField(max_length=200)
    institution_name = models.CharField(max_length=200)
    institution_profile = models.ForeignKey(
        'CollegeProfile', on_delete=models.SET_NULL, null=True, blank=True
    )
    start_year = models.PositiveSmallIntegerField()
    end_year = models.PositiveSmallIntegerField(null=True, blank=True)
    cgpa_or_percentage = models.CharField(max_length=20, blank=True)
    is_college_verified = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)


class CandidatePortfolioItem(models.Model):
    ITEM_TYPES = [
        ('post', 'Feed Post'),
        ('project', 'Project'),
        ('github', 'GitHub Repo'),
        ('case_study', 'Case Study'),
        ('certificate', 'Certificate'),
    ]
    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name='portfolio')
    item_type = models.CharField(max_length=20, choices=ITEM_TYPES)
    post = models.ForeignKey('feed.Post', on_delete=models.SET_NULL, null=True, blank=True)
    
    title = models.CharField(max_length=200)
    description = models.CharField(max_length=500, blank=True)
    thumbnail_url = models.URLField(max_length=2048, blank=True)
    external_url = models.URLField(max_length=2048, blank=True)
    skills_used = models.ManyToManyField('skills.Skill', blank=True)
    is_pinned = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-is_pinned', 'order']


class CandidateEndorsement(models.Model):
    ENDORSER_TYPES = [
        ('recruiter', 'Recruiter'),
        ('institution', 'Professor / Institution'),
        ('peer', 'Peer Candidate'),
    ]
    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name='endorsements')
    endorser = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='given_endorsements')
    endorser_type = models.CharField(max_length=20, choices=ENDORSER_TYPES)
    body = models.TextField()
    skills_endorsed = models.ManyToManyField('skills.Skill', blank=True)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('profile', 'endorser')


class SkillOnProfile(models.Model):
    VERIFICATION_STATUSES = [
        ('ai_verified', 'AI-Verified'),
        ('course_backed', 'Course-Backed'),
        ('digilocker_backed', 'DigiLocker-Backed'),
        ('endorsed', 'Peer/Recruiter Endorsed'),
        ('claimed', 'Claimed — Pending Verification'),
    ]
    PRIORITY_MAP = {'ai_verified': 1, 'digilocker_backed': 2, 'course_backed': 3, 'endorsed': 4, 'claimed': 5}
    
    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name='skills')
    skill = models.ForeignKey('skills.Skill', on_delete=models.CASCADE)
    verification_status = models.CharField(max_length=30, choices=VERIFICATION_STATUSES, default='claimed')
    verification_source = models.CharField(max_length=300, blank=True)
    endorsement_count = models.PositiveSmallIntegerField(default=0)
    priority = models.PositiveSmallIntegerField(default=5)
    order = models.PositiveSmallIntegerField(default=0)
    
    class Meta:
        unique_together = ('profile', 'skill')
        ordering = ['priority', 'order']


class CollegeProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='college_profile')
    
    is_coresetu_verified = models.BooleanField(default=False)
    is_published = models.BooleanField(default=False)
    
    # Placement stats
    students_on_platform = models.PositiveIntegerField(default=0)
    placement_rate_percent = models.FloatField(default=0)
    avg_package_lpa = models.FloatField(default=0)
    highest_package_lpa = models.FloatField(default=0)
    median_days_to_placement = models.PositiveSmallIntegerField(default=0)
    total_placements_via_coresetu = models.PositiveIntegerField(default=0)
    stats_last_updated = models.DateTimeField(null=True, blank=True)
    
    is_active = models.BooleanField(default=True)
    deactivated_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)


class CollegeProgramme(models.Model):
    college = models.ForeignKey(CollegeProfile, on_delete=models.CASCADE, related_name='programmes')
    name = models.CharField(max_length=200)
    duration_years = models.PositiveSmallIntegerField()
    fees_per_year_inr = models.PositiveIntegerField(null=True, blank=True)
    total_seats = models.PositiveSmallIntegerField(null=True, blank=True)
    is_applications_open = models.BooleanField(default=False)
    apply_url = models.URLField(max_length=2048, blank=True)


class CompanyProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='company_profile')
    
    tagline = models.CharField(max_length=200, blank=True)
    founded_year = models.PositiveSmallIntegerField(null=True, blank=True)
    headquarters = models.CharField(max_length=200, blank=True)
    
    cin_number = models.CharField(max_length=30, blank=True)
    gst_number = models.CharField(max_length=20, blank=True)
    is_legally_verified = models.BooleanField(default=False)
    
    trust_score_status = models.CharField(
        max_length=20,
        choices=[
            ('verified', 'Verified'),
            ('caution', 'Caution'),
            ('under_review', 'Under Review'),
            ('unverified', 'Unverified'),
        ],
        default='unverified'
    )
    trust_score_breakdown = models.JSONField(default=dict)
    trust_score_last_updated = models.DateTimeField(null=True, blank=True)
    
    total_hires_via_coresetu = models.PositiveIntegerField(default=0)
    avg_response_time_days = models.FloatField(default=0)
    
    is_published = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    deactivated_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class CompanyBenefit(models.Model):
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name='benefits')
    label = models.CharField(max_length=100)
    icon_key = models.CharField(max_length=50, blank=True)


class CompanyCulturePhoto(models.Model):
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name='culture_photos')
    image_url = models.URLField(max_length=2048)
    caption = models.CharField(max_length=200, blank=True)
    order = models.PositiveSmallIntegerField(default=0)
    
    class Meta:
        ordering = ['order']


class HiredCandidateShowcase(models.Model):
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name='hired_showcase')
    candidate = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role_hired_for = models.CharField(max_length=200)
    hired_month_year = models.CharField(max_length=10)
    candidate_trust_tier_at_hire = models.CharField(max_length=10)
    is_verified = models.BooleanField(default=True)
    consent_given = models.BooleanField(default=False)
    consent_given_at = models.DateTimeField(null=True, blank=True)
    consent_withdrawn_at = models.DateTimeField(null=True, blank=True)
    
    @property
    def is_visible(self):
        return self.consent_given and self.consent_withdrawn_at is None


class CreatorProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='creator_profile')
    
    tagline = models.CharField(max_length=200, blank=True)
    years_of_experience = models.PositiveSmallIntegerField(default=0)
    past_employers = models.CharField(max_length=300, blank=True)
    
    is_verified = models.BooleanField(default=False)
    
    total_learners = models.PositiveIntegerField(default=0)
    total_courses_published = models.PositiveSmallIntegerField(default=0)
    avg_completion_rate_percent = models.FloatField(default=0)
    total_students_placed = models.PositiveIntegerField(default=0)
    avg_learner_rating = models.FloatField(default=0)
    
    is_active = models.BooleanField(default=True)
    deactivated_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)


class CreatorOutcomeRecord(models.Model):
    creator = models.ForeignKey(CreatorProfile, on_delete=models.CASCADE, related_name='outcome_records')
    role_title = models.CharField(max_length=200)
    company_name = models.CharField(max_length=200)
    hired_month_year = models.CharField(max_length=10)
    source_course_title = models.CharField(max_length=300, blank=True)
    # TODO: Add source_enrollment FK to knowledge.CourseEnrollment when that model is created
    is_coresetu_verified = models.BooleanField(default=True)
    is_anonymized = models.BooleanField(default=True)
    
    class Meta:
        ordering = ['-hired_month_year']


class ProfileView(models.Model):
    viewed_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile_views')
    viewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True)
    viewer_role = models.CharField(max_length=20, blank=True)
    view_date = models.DateField(auto_now_add=True)
    view_count = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        indexes = [models.Index(fields=['viewed_user', 'created_at'])]
        constraints = [
            UniqueConstraint(fields=['viewed_user', 'viewer', 'view_date'], name='unique_daily_profile_view'),
        ]
