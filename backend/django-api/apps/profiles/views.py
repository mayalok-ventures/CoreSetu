from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.utils import timezone
from apps.users.models import User
from .models import (
    CandidateProfile, CollegeProfile, CompanyProfile, CreatorProfile, ProfileView
)
from .serializers import (
    CandidateProfileSerializer, CollegeProfileSerializer,
    CompanyProfileSerializer, CreatorProfileSerializer
)

class PublicProfileView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, username):
        user = get_object_or_404(User, username=username)
        # Track view if user is authenticated and not viewing own profile
        if request.user.is_authenticated and request.user != user:
            ProfileView.objects.update_or_create(
                viewed_user=user,
                viewer=request.user,
                view_date=timezone.now().date(),
                defaults={'viewer_role': request.user.profile_type}
            )
        
        # Mapping User.profile_type to specific profile models
        p_type = user.profile_type # candidate, college, company, creator, etc.
        
        if p_type == 'jobseeker' or p_type == 'candidate':
            profile = get_object_or_404(
                CandidateProfile.objects.select_related('user').prefetch_related(
                    'skills__skill', 'experiences__company_profile',
                    'education__institution_profile', 'portfolio__skills_used',
                    'endorsements__endorser', 'endorsements__skills_endorsed'
                ),
                user=user
            )
            serializer = CandidateProfileSerializer(profile)
        elif p_type == 'college':
            profile = get_object_or_404(
                CollegeProfile.objects.select_related('user').prefetch_related('programmes'),
                user=user
            )
            serializer = CollegeProfileSerializer(profile)
        elif p_type == 'company':
            profile = get_object_or_404(
                CompanyProfile.objects.select_related('user').prefetch_related(
                    'benefits', 'culture_photos', 'hired_showcase', 'hired_showcase__candidate'
                ),
                user=user
            )
            serializer = CompanyProfileSerializer(profile)
        elif p_type == 'creator':
            profile = get_object_or_404(
                CreatorProfile.objects.select_related('user').prefetch_related('outcome_records'),
                user=user
            )
            serializer = CreatorProfileSerializer(profile)
        else:
            return Response({'error': 'Profile not found or user type invalid'}, status=status.HTTP_404_NOT_FOUND)

        if hasattr(profile, 'is_active') and not profile.is_active:
            return Response({'error': 'This account has been deactivated.'}, status=status.HTTP_410_GONE)

        data = serializer.data
        data['profile_type'] = p_type if p_type != 'jobseeker' else 'candidate'
        return Response(data)


class MeProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, profile_type):
        user = request.user
        if profile_type == 'candidate':
            profile, _ = CandidateProfile.objects.get_or_create(user=user)
            serializer = CandidateProfileSerializer(profile)
        elif profile_type == 'college':
            profile, _ = CollegeProfile.objects.get_or_create(user=user)
            serializer = CollegeProfileSerializer(profile)
        elif profile_type == 'company':
            profile, _ = CompanyProfile.objects.get_or_create(user=user)
            serializer = CompanyProfileSerializer(profile)
        elif profile_type == 'creator':
            profile, _ = CreatorProfile.objects.get_or_create(user=user)
            serializer = CreatorProfileSerializer(profile)
        else:
            return Response({'error': 'Invalid profile type'}, status=status.HTTP_400_BAD_REQUEST)
            
        return Response(serializer.data)


class ResumeStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            profile = CandidateProfile.objects.get(user=request.user)
            return Response({
                'status': 'ready' if profile.resume_last_generated else 'pending',
                'resume_url': request.user.resume_url or None,
                'last_generated': profile.resume_last_generated,
            })
        except CandidateProfile.DoesNotExist:
            return Response({'status': 'pending', 'resume_url': None, 'last_generated': None})


class GenerateResumeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from .tasks import generate_candidate_resume_pdf
        generate_candidate_resume_pdf.delay(request.user.id)
        return Response({'status': 'pending'}, status=status.HTTP_202_ACCEPTED)
