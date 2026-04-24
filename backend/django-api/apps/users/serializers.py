from rest_framework import serializers

from .models import User, UserOrganizationMembership


class UserMiniSerializer(serializers.ModelSerializer):
    profileType = serializers.CharField(source='profile_type', read_only=True)
    trustLevel = serializers.CharField(source='trust_level', read_only=True)
    trustScore = serializers.IntegerField(source='trust_score', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'name', 'username', 'avatar', 'headline', 'profileType', 'trustLevel', 'trustScore']
        read_only_fields = fields


class UserSerializer(serializers.ModelSerializer):
    bannerImage = serializers.URLField(source='banner_image', read_only=True)
    jobTitle = serializers.CharField(source='job_title', read_only=True)
    socialLinks = serializers.JSONField(source='social_links', read_only=True)
    profileType = serializers.CharField(source='profile_type', read_only=True)
    trustScore = serializers.IntegerField(source='trust_score', read_only=True)
    trustLevel = serializers.CharField(source='trust_level', read_only=True)
    resumeUrl = serializers.URLField(source='resume_url', read_only=True)
    resumeVerified = serializers.BooleanField(source='resume_verified', read_only=True)
    interestTags = serializers.JSONField(source='interest_tags', read_only=True)
    careerGoal = serializers.CharField(source='career_goal', read_only=True)
    teamSize = serializers.CharField(source='team_size', read_only=True)
    hiringStatus = serializers.CharField(source='hiring_status', read_only=True)
    hiringRoles = serializers.JSONField(source='hiring_roles', read_only=True)
    placementActive = serializers.BooleanField(source='placement_active', read_only=True)
    expertiseAreas = serializers.JSONField(source='expertise_areas', read_only=True)
    featuredContent = serializers.JSONField(source='featured_content', read_only=True)
    activityStats = serializers.JSONField(source='activity_stats', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = User
        exclude = ['password', 'banner_image', 'job_title', 'social_links', 'profile_type',
                   'trust_score', 'trust_level', 'resume_url', 'resume_verified',
                   'interest_tags', 'career_goal', 'team_size', 'hiring_status',
                   'hiring_roles', 'placement_active', 'expertise_areas',
                   'featured_content', 'activity_stats', 'created_at', 'updated_at']
        read_only_fields = ['id', 'createdAt', 'updatedAt', 'trustScore', 'trustLevel']


class UserPublicSerializer(serializers.ModelSerializer):
    postCount = serializers.SerializerMethodField()
    followerCount = serializers.SerializerMethodField()
    followingCount = serializers.SerializerMethodField()
    connectionCount = serializers.SerializerMethodField()
    subscriberCount = serializers.SerializerMethodField()
    memberCount = serializers.SerializerMethodField()
    trustScore = serializers.IntegerField(source='trust_score', read_only=True)
    trustLevel = serializers.CharField(source='trust_level', read_only=True)

    class Meta:
        model = User
        exclude = ['password', 'settings']
        read_only_fields = ['id', 'created_at', 'updated_at', 'trust_score', 'trust_level']

    def get_postCount(self, obj):
        return self.context.get('postCount', 0)

    def get_followerCount(self, obj):
        return self.context.get('followerCount', 0)

    def get_followingCount(self, obj):
        return self.context.get('followingCount', 0)

    def get_connectionCount(self, obj):
        return self.context.get('connectionCount', 0)

    def get_subscriberCount(self, obj):
        return self.context.get('subscriberCount', 0)

    def get_memberCount(self, obj):
        return self.context.get('memberCount', 0)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    name = serializers.CharField(required=False, default='')
    profileType = serializers.CharField(source='profile_type', required=False, default='jobseeker')

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Email already registered')
        return value.lower()


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class UpdateProfileSerializer(serializers.ModelSerializer):
    bannerImage = serializers.URLField(source='banner_image', required=False, allow_blank=True)
    jobTitle = serializers.CharField(source='job_title', required=False, allow_blank=True)
    socialLinks = serializers.JSONField(source='social_links', required=False)
    profileType = serializers.CharField(source='profile_type', required=False)
    resumeUrl = serializers.URLField(source='resume_url', required=False, allow_blank=True)
    resumeVerified = serializers.BooleanField(source='resume_verified', required=False)
    interestTags = serializers.JSONField(source='interest_tags', required=False)
    careerGoal = serializers.CharField(source='career_goal', required=False, allow_blank=True)
    teamSize = serializers.CharField(source='team_size', required=False, allow_blank=True)
    hiringStatus = serializers.CharField(source='hiring_status', required=False)
    hiringRoles = serializers.JSONField(source='hiring_roles', required=False)
    placementActive = serializers.BooleanField(source='placement_active', required=False)
    expertiseAreas = serializers.JSONField(source='expertise_areas', required=False)
    featuredContent = serializers.JSONField(source='featured_content', required=False)
    activityStats = serializers.JSONField(source='activity_stats', required=False)

    class Meta:
        model = User
        fields = [
            'name', 'username', 'headline', 'bio', 'location', 'website',
            'avatar', 'bannerImage', 'phone', 'company', 'jobTitle',
            'skills', 'socialLinks', 'experience', 'education',
            'profileType', 'verification', 'resumeUrl', 'resumeVerified',
            'certificates', 'languages', 'availability', 'interestTags',
            'careerGoal', 'industry', 'teamSize', 'hiringStatus',
            'hiringRoles', 'culture', 'departments', 'placementActive',
            'affiliations', 'expertiseAreas', 'featuredContent',
            'activityStats', 'endorsements', 'settings',
        ]

    def validate_username(self, value):
        if value is None:
            return value
        value = value.lower()
        if len(value) < 3 or len(value) > 20:
            raise serializers.ValidationError('Username must be 3-20 characters')
        import re
        if not re.match(r'^[a-z0-9_]+$', value):
            raise serializers.ValidationError('Username can only contain lowercase letters, numbers, and underscores')
        existing = User.objects.filter(username=value).exclude(pk=self.instance.pk if self.instance else None).first()
        if existing:
            raise serializers.ValidationError('Username already taken')
        return value


class UserOrganizationMembershipSerializer(serializers.ModelSerializer):
    user = UserMiniSerializer(read_only=True)
    organization = UserMiniSerializer(read_only=True)
    orgName = serializers.CharField(source='org_name', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = UserOrganizationMembership
        fields = ['id', 'user', 'organization', 'status', 'role', 'orgName', 'createdAt', 'updatedAt']
        read_only_fields = ['id', 'createdAt', 'updatedAt']
