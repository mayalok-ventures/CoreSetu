from django.db.models import Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import User
from apps.users.serializers import UserMiniSerializer

from .models import Relationship
from .serializers import RelationshipSerializer


def _serialize_relationship(rel, request):
    data = RelationshipSerializer(rel, context={'request': request}).data
    return data


def _create_notification_safe(recipient_id, sender_id, notif_type, message, relationship_id=None):
    if str(recipient_id) == str(sender_id):
        return
    try:
        from apps.notifications.models import Notification
        Notification.objects.create(
            recipient_id=recipient_id,
            sender_id=sender_id,
            type=notif_type,
            message=message,
            relationship_id=str(relationship_id) if relationship_id else '',
        )
    except Exception:
        pass


class RelationshipListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        following_id = request.data.get('followingId')
        rel_type = request.data.get('type')
        message = request.data.get('message', '')

        if not following_id or not rel_type:
            return Response({'detail': 'followingId and type are required'}, status=status.HTTP_400_BAD_REQUEST)

        if str(request.user.pk) == str(following_id):
            return Response({'detail': 'You cannot follow/connect/subscribe to yourself'}, status=status.HTTP_400_BAD_REQUEST)

        if Relationship.objects.filter(follower=request.user, following_id=following_id, type=rel_type).exists():
            return Response({'detail': 'Relationship already exists'}, status=status.HTTP_409_CONFLICT)

        try:
            following_user = User.objects.get(pk=following_id)
        except (User.DoesNotExist, ValueError):
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        ptype = following_user.profile_type
        if ptype in ('company', 'college'):
            if rel_type != 'follow':
                return Response({'detail': f'You can only Follow a {ptype}'}, status=status.HTTP_400_BAD_REQUEST)
        elif ptype == 'creator':
            if rel_type != 'subscribe':
                return Response({'detail': 'You can only Subscribe to a creator'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            if rel_type != 'connect':
                return Response({'detail': 'You can only Connect with a jobseeker'}, status=status.HTTP_400_BAD_REQUEST)

        rel_status = 'pending' if rel_type == 'connect' else 'accepted'

        rel = Relationship.objects.create(
            follower=request.user,
            following=following_user,
            type=rel_type,
            status=rel_status,
            message=message,
        )

        if rel_status == 'accepted':
            if rel_type == 'follow':
                _create_notification_safe(following_id, request.user.pk, 'follow_request', 'started following you', rel.pk)
            elif rel_type == 'subscribe':
                _create_notification_safe(following_id, request.user.pk, 'subscribe', 'subscribed to your content', rel.pk)
        elif rel_status == 'pending':
            _create_notification_safe(following_id, request.user.pk, 'connect_request', message or 'sent you a connection request', rel.pk)

        rel = Relationship.objects.select_related('follower', 'following').get(pk=rel.pk)
        return Response(_serialize_relationship(rel, request), status=status.HTTP_201_CREATED)

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Relationship.objects.filter(
            Q(follower=request.user) | Q(following=request.user),
        ).select_related('follower', 'following')

        rel_type = request.query_params.get('type')
        if rel_type:
            qs = qs.filter(type=rel_type)

        rel_status = request.query_params.get('status')
        if rel_status:
            qs = qs.filter(status=rel_status)

        total = qs.count()
        relationships = qs.order_by('-created_at')[offset:offset + limit]

        return Response({
            'relationships': [_serialize_relationship(r, request) for r in relationships],
            'total': total,
        })


class RelationshipDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, id):
        try:
            rel = Relationship.objects.select_related('follower', 'following').get(pk=id)
        except (Relationship.DoesNotExist, ValueError):
            return Response({'detail': 'Relationship not found'}, status=status.HTTP_404_NOT_FOUND)

        if rel.following_id != request.user.pk:
            return Response({'detail': 'You can only update relationships where you are the recipient'}, status=status.HTTP_400_BAD_REQUEST)

        new_status = request.data.get('status')
        if new_status:
            rel.status = new_status
            rel.save(update_fields=['status', 'updated_at'])

        if new_status == 'accepted' and rel.type == 'connect':
            _create_notification_safe(rel.follower_id, rel.following_id, 'connect_accepted', 'accepted your connection request', rel.pk)

        return Response(_serialize_relationship(rel, request))

    def delete(self, request, id):
        try:
            rel = Relationship.objects.get(pk=id)
        except (Relationship.DoesNotExist, ValueError):
            return Response({'detail': 'Relationship not found'}, status=status.HTTP_404_NOT_FOUND)

        if rel.follower_id != request.user.pk:
            return Response({'detail': 'You can only remove relationships you initiated'}, status=status.HTTP_400_BAD_REQUEST)

        rel.delete()
        return Response({'message': 'Relationship removed successfully'})


class FollowersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Relationship.objects.filter(
            following=request.user, type='follow', status='accepted',
        ).select_related('follower', 'following').order_by('-created_at')

        total = qs.count()
        relationships = qs[offset:offset + limit]

        return Response({
            'followers': [
                {**_serialize_relationship(r, request), 'user': UserMiniSerializer(r.follower).data}
                for r in relationships
            ],
            'total': total,
        })


class FollowingView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Relationship.objects.filter(
            follower=request.user, type='follow', status='accepted',
        ).select_related('follower', 'following').order_by('-created_at')

        total = qs.count()
        relationships = qs[offset:offset + limit]

        return Response({
            'following': [
                {**_serialize_relationship(r, request), 'user': UserMiniSerializer(r.following).data}
                for r in relationships
            ],
            'total': total,
        })


class PendingRequestsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Relationship.objects.filter(
            following=request.user, type='connect', status='pending',
        ).select_related('follower', 'following').order_by('-created_at')

        total = qs.count()
        relationships = qs[offset:offset + limit]

        return Response({
            'requests': [
                {**_serialize_relationship(r, request), 'user': UserMiniSerializer(r.follower).data}
                for r in relationships
            ],
            'total': total,
        })


class RelationshipStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, userId):
        rel_type = request.query_params.get('type')
        types_to_check = [rel_type] if rel_type else ['follow', 'connect', 'subscribe']

        statuses = []
        for t in types_to_check:
            rel = Relationship.objects.filter(
                follower=request.user, following_id=userId, type=t,
            ).first()
            statuses.append({
                'type': t,
                'status': rel.status if rel else None,
                'relationshipId': str(rel.pk) if rel else None,
                'isInitiator': rel.follower_id == request.user.pk if rel else False,
            })

        return Response({'statuses': statuses})


class FollowUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, userId):
        request._full_data = {'followingId': userId, 'type': 'follow'}
        return RelationshipListCreateView().post(request)


class ConnectUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, userId):
        message = request.data.get('message', '')
        request._full_data = {'followingId': userId, 'type': 'connect', 'message': message}
        return RelationshipListCreateView().post(request)


class SubscribeUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, userId):
        request._full_data = {'followingId': userId, 'type': 'subscribe'}
        return RelationshipListCreateView().post(request)
