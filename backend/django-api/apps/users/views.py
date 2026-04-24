import re
import requests

import bcrypt
from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, UserOrganizationMembership
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    UpdateProfileSerializer,
    UserMiniSerializer,
    UserOrganizationMembershipSerializer,
    UserPublicSerializer,
    UserSerializer,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _generate_unique_username(base_name):
    import random
    base = re.sub(r'[^a-z0-9]', '', base_name.lower())[:15]
    if not base:
        base = 'user'
    username = base
    suffix = 1
    while User.objects.filter(username=username).exists():
        random_chunk = str(random.randint(0, 999))
        username = f'{base}{random_chunk}'[:20]
        suffix += 1
        if suffix > 50:
            username = f'{base[:10]}{str(int(timezone.now().timestamp()))[-5:]}'
    return username


def _sign_tokens(user):
    refresh = RefreshToken.for_user(user)
    refresh['email'] = user.email
    return {
        'access_token': str(refresh.access_token),
        'refresh_token': str(refresh),
    }


def _sanitize_user(user):
    serializer = UserSerializer(user)
    data = serializer.data
    data['id'] = str(user.pk)
    return data


def _get_post_count(user_id):
    try:
        from apps.feed.models import Post
        return Post.objects.filter(author_id=user_id).count()
    except Exception:
        return 0


def _get_relationship_counts(user_id):
    try:
        from apps.relationships.models import Relationship
        follower_count = Relationship.objects.filter(
            following_id=user_id, type='follow', status='accepted',
        ).count()
        following_count = Relationship.objects.filter(
            follower_id=user_id, type='follow', status='accepted',
        ).count()
        connection_count = Relationship.objects.filter(
            Q(follower_id=user_id) | Q(following_id=user_id),
            type='connect', status='accepted',
        ).count()
        subscriber_count = Relationship.objects.filter(
            following_id=user_id, type='subscribe', status='accepted',
        ).count()
        return {
            'followerCount': follower_count,
            'followingCount': following_count,
            'connectionCount': connection_count,
            'subscriberCount': subscriber_count,
        }
    except Exception:
        return {
            'followerCount': 0,
            'followingCount': 0,
            'connectionCount': 0,
            'subscriberCount': 0,
        }


def _compute_trust_score(user):
    score = 0

    # Profile completeness (max 25)
    if user.name:
        score += 3
    if user.avatar:
        score += 3
    if user.bio:
        score += 3
    if user.headline:
        score += 2
    if user.location:
        score += 2
    if user.website:
        score += 2
    if user.skills and len(user.skills) > 0:
        score += 3
    if user.experience and len(user.experience) > 0:
        score += 3
    if user.education and len(user.education) > 0:
        score += 2
    if user.banner_image:
        score += 2

    # Verification (max 25)
    v = user.verification or {}
    if v.get('email'):
        score += 5
    if v.get('identity'):
        score += 5
    if v.get('role'):
        score += 5
    if v.get('skills'):
        score += 5
    if v.get('education'):
        score += 5

    # Activity (max 25)
    post_count = _get_post_count(user.pk)
    score += min(post_count * 2, 15)

    try:
        from apps.relationships.models import Relationship
        rel_count = Relationship.objects.filter(
            Q(follower_id=user.pk) | Q(following_id=user.pk),
            status='accepted',
        ).count()
    except Exception:
        rel_count = 0
    score += min(rel_count, 10)

    # Account age (max 25)
    if user.created_at:
        days_old = (timezone.now() - user.created_at).days
        score += min(days_old // 7, 25)

    score = min(score, 100)

    trust_level = 'silver'
    if score >= 70:
        trust_level = 'apex'
    elif score >= 40:
        trust_level = 'gold'

    User.objects.filter(pk=user.pk).update(trust_score=score, trust_level=trust_level)
    user.trust_score = score
    user.trust_level = trust_level

    return {'trustScore': score, 'trustLevel': trust_level}


# ---------------------------------------------------------------------------
# Auth Views
# ---------------------------------------------------------------------------

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        password = serializer.validated_data['password']
        name = serializer.validated_data.get('name', '')
        profile_type = serializer.validated_data.get('profile_type', 'jobseeker')

        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(12)).decode('utf-8')
        username = _generate_unique_username(name or email.split('@')[0])

        user = User.objects.create(
            email=email,
            password=hashed,
            name=name,
            username=username,
            profile_type=profile_type,
            provider='email',
        )

        tokens = _sign_tokens(user)
        return Response({
            'access_token': tokens['access_token'],
            'user': _sanitize_user(user),
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.password:
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

        if not bcrypt.checkpw(password.encode('utf-8'), user.password.encode('utf-8')):
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

        tokens = _sign_tokens(user)
        return Response({
            'access_token': tokens['access_token'],
            'user': _sanitize_user(user),
        })


class GetMeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        trust = _compute_trust_score(user)
        data = _sanitize_user(user)
        data.update(trust)
        return Response(data)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response({'message': 'Logged out'})


class GoogleTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        code = request.data.get('code')
        redirect_uri = request.data.get('redirectUri')

        client_id = getattr(settings, 'GOOGLE_CLIENT_ID', None) or __import__('os').environ.get('GOOGLE_CLIENT_ID')
        client_secret = getattr(settings, 'GOOGLE_CLIENT_SECRET', None) or __import__('os').environ.get('GOOGLE_CLIENT_SECRET')

        if not client_id or not client_secret:
            return Response({'detail': 'Google OAuth not configured'}, status=status.HTTP_400_BAD_REQUEST)

        token_res = requests.post('https://oauth2.googleapis.com/token', data={
            'code': code,
            'client_id': client_id,
            'client_secret': client_secret,
            'redirect_uri': redirect_uri,
            'grant_type': 'authorization_code',
        })
        if not token_res.ok:
            return Response(
                {'detail': f'Google token exchange failed: {token_res.text}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_data = token_res.json()
        google_access_token = token_data.get('access_token')
        if not google_access_token:
            return Response({'detail': 'Google token exchange failed'}, status=status.HTTP_400_BAD_REQUEST)

        user_info_res = requests.get(
            'https://www.googleapis.com/oauth2/v2/userinfo',
            headers={'Authorization': f'Bearer {google_access_token}'},
        )
        if not user_info_res.ok:
            return Response({'detail': 'Failed to fetch Google user info'}, status=status.HTTP_400_BAD_REQUEST)

        profile = user_info_res.json()
        email = profile.get('email')
        name = profile.get('name') or (email.split('@')[0] if email else 'User')
        avatar = profile.get('picture', '')

        user, created = User.objects.get_or_create(
            email__iexact=email,
            defaults={
                'email': email,
                'name': name,
                'avatar': avatar,
                'provider': 'google',
                'username': _generate_unique_username(name),
            },
        )

        tokens = _sign_tokens(user)
        return Response({
            'access_token': tokens['access_token'],
            'user': _sanitize_user(user),
        })


# ---------------------------------------------------------------------------
# User Views
# ---------------------------------------------------------------------------

class UserMeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        post_count = _get_post_count(user.pk)
        counts = _get_relationship_counts(user.pk)
        trust = _compute_trust_score(user)
        data = _sanitize_user(user)
        data['postCount'] = post_count
        data.update(counts)
        data.update(trust)
        return Response(data)

    def put(self, request):
        user = request.user
        serializer = UpdateProfileSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        user.refresh_from_db()
        return Response(_sanitize_user(user))

    def delete(self, request):
        user = request.user
        try:
            from apps.feed.models import Post
            Post.objects.filter(author_id=user.pk).delete()
        except Exception:
            pass
        user.delete()
        return Response({'message': 'Account deleted successfully'})


class UserMeDataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = _sanitize_user(user)

        try:
            from apps.feed.models import Post
            posts = list(
                Post.objects.filter(author_id=user.pk)
                .values('id', 'content', 'created_at', 'updated_at')
            )
        except Exception:
            posts = []

        post_count = len(posts)

        return Response({
            'profile': profile,
            'posts': posts,
            'stats': {
                'postCount': post_count,
                'joinDate': user.created_at,
                'lastActive': user.updated_at,
            },
        })


class UserSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if not q:
            return Response({'users': [], 'total': 0})

        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = User.objects.filter(
            Q(name__icontains=q) | Q(username__icontains=q) | Q(headline__icontains=q),
        )
        total = qs.count()
        users = qs[offset:offset + limit]

        return Response({
            'users': UserSerializer(users, many=True).data,
            'total': total,
        })


class CheckUsernameView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        q = request.query_params.get('q', '')
        if not q or len(q) < 3 or len(q) > 20 or not re.match(r'^[a-z0-9_]+$', q):
            return Response({'available': False, 'reason': 'Invalid format or length'})
        existing = User.objects.filter(username=q).exists()
        return Response({'available': not existing})


class UserPublicProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            user = User.objects.get(pk=id)
        except (User.DoesNotExist, ValueError):
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        post_count = _get_post_count(id)
        counts = _get_relationship_counts(id)
        trust = _compute_trust_score(user)
        member_count = UserOrganizationMembership.objects.filter(
            organization_id=id, status='verified',
        ).count()

        context = {
            'postCount': post_count,
            **counts,
            'memberCount': member_count,
        }
        data = UserPublicSerializer(user, context=context).data
        data['id'] = str(user.pk)
        data.update(trust)
        data['memberCount'] = member_count
        return Response(data)


# ---------------------------------------------------------------------------
# Organization Membership Views
# ---------------------------------------------------------------------------

class LinkOrganizationView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        org_id = request.data.get('organizationId')
        org_name = request.data.get('orgName', '')

        if not org_id:
            return Response({'detail': 'organizationId required'}, status=status.HTTP_400_BAD_REQUEST)

        existing = UserOrganizationMembership.objects.filter(
            user=request.user, organization_id=org_id,
        ).first()
        if existing:
            return Response(UserOrganizationMembershipSerializer(existing).data)

        try:
            org = User.objects.get(pk=org_id)
        except (User.DoesNotExist, ValueError):
            return Response({'detail': 'Organization not found'}, status=status.HTTP_404_NOT_FOUND)

        membership = UserOrganizationMembership.objects.create(
            user=request.user,
            organization=org,
            status='pending',
            org_name=org_name,
        )

        try:
            from apps.notifications.models import Notification
            Notification.objects.create(
                recipient=org,
                sender=request.user,
                type='system',
                message='requested to link their profile to your organization.',
                relationship_id=str(membership.pk),
            )
        except Exception:
            pass

        return Response(UserOrganizationMembershipSerializer(membership).data, status=status.HTTP_201_CREATED)


class UpdateMemberStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, org_id, membership_id):
        if str(request.user.pk) != str(org_id):
            return Response({'detail': 'Not authorized to manage this organization'}, status=status.HTTP_403_FORBIDDEN)

        new_status = request.data.get('status')
        if new_status not in ('verified', 'rejected'):
            return Response({'detail': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            membership = UserOrganizationMembership.objects.get(pk=membership_id, organization_id=org_id)
        except UserOrganizationMembership.DoesNotExist:
            return Response({'detail': 'Membership not found'}, status=status.HTTP_404_NOT_FOUND)

        membership.status = new_status
        membership.save(update_fields=['status', 'updated_at'])

        if new_status == 'verified':
            try:
                from apps.notifications.models import Notification
                Notification.objects.create(
                    recipient=membership.user,
                    sender=request.user,
                    type='system',
                    message='verified your profile link request.',
                    relationship_id=str(membership.pk),
                )
            except Exception:
                pass

        return Response(UserOrganizationMembershipSerializer(membership).data)


class UserMembershipsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        memberships = UserOrganizationMembership.objects.filter(
            user=request.user,
        ).select_related('user', 'organization')
        return Response(UserOrganizationMembershipSerializer(memberships, many=True).data)


class OrganizationMembersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        memberships = UserOrganizationMembership.objects.filter(
            organization=request.user,
        ).select_related('user', 'organization')
        return Response(UserOrganizationMembershipSerializer(memberships, many=True).data)


class PublicOrganizationMembersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        memberships = UserOrganizationMembership.objects.filter(
            organization_id=id, status='verified',
        ).select_related('user', 'organization')
        return Response(UserOrganizationMembershipSerializer(memberships, many=True).data)


class RemoveOrganizationMemberView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, org_id, membership_id):
        if str(request.user.pk) != str(org_id):
            return Response({'detail': 'Not authorized'}, status=status.HTTP_403_FORBIDDEN)

        try:
            membership = UserOrganizationMembership.objects.get(pk=membership_id, organization_id=org_id)
        except UserOrganizationMembership.DoesNotExist:
            return Response({'detail': 'Membership not found'}, status=status.HTTP_404_NOT_FOUND)

        membership.delete()
        return Response({'success': True})
