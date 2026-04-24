from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import User
from apps.verification.models import CandidateProfile
from apps.verification.api.serializers import CandidatePublicProfileSerializer

class PublicTrustProfileView(APIView):
    """
    Retrieves the public trust profile for a given user by username.
    Accessible to anyone without authentication.
    """
    permission_classes = [AllowAny]

    def get(self, request, username):
        # Find the user by username
        user = get_object_or_404(User, username=username, is_active=True)
        
        # Ensure it's a candidate profile
        if user.profile_type not in ['jobseeker', 'candidate']:
            return Response(
                {"error": "This user does not have a candidate profile."}, 
                status=status.HTTP_404_NOT_FOUND
            )

        # Retrieve the CandidateProfile verification record
        try:
            profile = CandidateProfile.objects.get(user=user)
        except CandidateProfile.DoesNotExist:
            return Response(
                {"error": "Verification profile not found."}, 
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = CandidatePublicProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)
