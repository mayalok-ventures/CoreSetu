from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    PROFILE_TYPE_CHOICES = [
        ('jobseeker', 'Jobseeker'),
        ('company', 'Company'),
        ('college', 'College'),
        ('creator', 'Creator'),
    ]

    TRUST_LEVEL_CHOICES = [
        ('silver', 'Silver'),
        ('gold', 'Gold'),
        ('apex', 'Apex'),
    ]

    AVAILABILITY_CHOICES = [
        ('open_to_work', 'Open to Work'),
        ('hiring', 'Hiring'),
        ('not_looking', 'Not Looking'),
        ('not_set', 'Not Set'),
    ]

    HIRING_STATUS_CHOICES = [
        ('actively_hiring', 'Actively Hiring'),
        ('hiring', 'Hiring'),
        ('paused', 'Paused'),
        ('not_hiring', 'Not Hiring'),
        ('not_set', 'Not Set'),
    ]

    email = models.EmailField(unique=True)
    username = models.CharField(max_length=20, unique=True, null=True, blank=True)
    name = models.CharField(max_length=255, blank=True, default='')
    avatar = models.URLField(max_length=2048, blank=True, default='')
    banner_image = models.URLField(max_length=2048, blank=True, default='')
    headline = models.CharField(max_length=200, blank=True, default='')
    bio = models.TextField(blank=True, default='')
    location = models.CharField(max_length=255, blank=True, default='')
    website = models.URLField(max_length=2048, blank=True, default='')
    phone = models.CharField(max_length=30, blank=True, default='')
    company = models.CharField(max_length=255, blank=True, default='')
    job_title = models.CharField(max_length=255, blank=True, default='')

    skills = models.JSONField(default=list, blank=True)
    social_links = models.JSONField(default=dict, blank=True)
    experience = models.JSONField(default=list, blank=True)
    education = models.JSONField(default=list, blank=True)

    profile_type = models.CharField(max_length=20, choices=PROFILE_TYPE_CHOICES, default='jobseeker')
    provider = models.CharField(max_length=30, default='email')

    # Trust & Verification
    trust_score = models.IntegerField(default=0)
    trust_level = models.CharField(max_length=10, choices=TRUST_LEVEL_CHOICES, default='silver')
    verification = models.JSONField(default=dict, blank=True)

    # Resume & Certificates
    resume_url = models.URLField(max_length=2048, blank=True, default='')
    resume_verified = models.BooleanField(default=False)
    certificates = models.JSONField(default=list, blank=True)

    # Languages
    languages = models.JSONField(default=list, blank=True)

    # Availability
    availability = models.CharField(max_length=20, choices=AVAILABILITY_CHOICES, default='not_set')

    # Interest Tags & Career Goals
    interest_tags = models.JSONField(default=list, blank=True)
    career_goal = models.CharField(max_length=500, blank=True, default='')

    # Company-specific fields
    industry = models.CharField(max_length=255, blank=True, default='')
    team_size = models.CharField(max_length=50, blank=True, default='')
    hiring_status = models.CharField(max_length=20, choices=HIRING_STATUS_CHOICES, default='not_set')
    hiring_roles = models.JSONField(default=list, blank=True)
    culture = models.JSONField(default=dict, blank=True)

    # College-specific fields
    departments = models.JSONField(default=list, blank=True)
    placement_active = models.BooleanField(default=False)
    affiliations = models.JSONField(default=list, blank=True)

    # Creator-specific fields
    expertise_areas = models.JSONField(default=list, blank=True)
    featured_content = models.JSONField(default=list, blank=True)

    # Activity Intelligence
    activity_stats = models.JSONField(default=dict, blank=True)

    # Endorsements
    endorsements = models.JSONField(default=list, blank=True)

    # Settings
    settings = models.JSONField(default=dict, blank=True)

    # Django auth fields
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['username']),
            models.Index(fields=['profile_type']),
        ]

    def __str__(self):
        return self.email


class UserOrganizationMembership(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]

    ROLE_CHOICES = [
        ('member', 'Member'),
        ('admin', 'Admin'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='memberships')
    organization = models.ForeignKey(User, on_delete=models.CASCADE, related_name='org_members')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')
    org_name = models.CharField(max_length=255, blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'organization')

    def __str__(self):
        return f'{self.user} -> {self.organization} ({self.status})'
