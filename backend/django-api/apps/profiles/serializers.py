from rest_framework import serializers
from .models import (
    CandidateProfile, CandidateExperience, CandidateEducation, CandidatePortfolioItem,
    CandidateEndorsement, SkillOnProfile, CollegeProfile, CollegeProgramme,
    CompanyProfile, CompanyBenefit, CompanyCulturePhoto, HiredCandidateShowcase,
    CreatorProfile, CreatorOutcomeRecord
)
from apps.users.serializers import UserPublicSerializer

class SkillSerializer(serializers.Serializer):
    id = serializers.IntegerField(source='skill.id', read_only=True)
    name = serializers.CharField(source='skill.name', read_only=True)
    verification_status = serializers.CharField()
    verification_source = serializers.CharField()
    endorsement_count = serializers.IntegerField()

class CandidateExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = CandidateExperience
        exclude = ['profile']

class CandidateEducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = CandidateEducation
        exclude = ['profile']

class CandidatePortfolioItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = CandidatePortfolioItem
        exclude = ['profile']

class CandidateEndorsementSerializer(serializers.ModelSerializer):
    endorser_name = serializers.CharField(source='endorser.name', read_only=True)
    endorser_avatar = serializers.URLField(source='endorser.avatar', read_only=True)
    
    class Meta:
        model = CandidateEndorsement
        exclude = ['profile']

class CandidateProfileSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    experiences = CandidateExperienceSerializer(many=True, read_only=True)
    education = CandidateEducationSerializer(many=True, read_only=True)
    portfolio = CandidatePortfolioItemSerializer(many=True, read_only=True)
    endorsements = CandidateEndorsementSerializer(many=True, read_only=True)
    skills = SkillSerializer(many=True, read_only=True)
    
    class Meta:
        model = CandidateProfile
        fields = '__all__'


class CollegeProgrammeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeProgramme
        exclude = ['college']

class CollegeProfileSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    programmes = CollegeProgrammeSerializer(many=True, read_only=True)

    class Meta:
        model = CollegeProfile
        fields = '__all__'


class CompanyBenefitSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyBenefit
        exclude = ['company']

class CompanyCulturePhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyCulturePhoto
        exclude = ['company']

class HiredCandidateShowcaseSerializer(serializers.ModelSerializer):
    candidate_name = serializers.CharField(source='candidate.name', read_only=True)
    candidate_avatar = serializers.URLField(source='candidate.avatar', read_only=True)

    class Meta:
        model = HiredCandidateShowcase
        exclude = ['company']

class CompanyProfileSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    benefits = CompanyBenefitSerializer(many=True, read_only=True)
    culture_photos = CompanyCulturePhotoSerializer(many=True, read_only=True)
    hired_showcase = HiredCandidateShowcaseSerializer(many=True, read_only=True)

    class Meta:
        model = CompanyProfile
        fields = '__all__'


class CreatorOutcomeRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreatorOutcomeRecord
        exclude = ['creator']

class CreatorProfileSerializer(serializers.ModelSerializer):
    user = UserPublicSerializer(read_only=True)
    outcome_records = CreatorOutcomeRecordSerializer(many=True, read_only=True)

    class Meta:
        model = CreatorProfile
        fields = '__all__'
