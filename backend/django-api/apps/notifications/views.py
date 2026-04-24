from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Notification.objects.filter(
            recipient=request.user,
        ).select_related('sender')

        total = qs.count()
        unread_count = qs.filter(read=False).count()
        notifications = qs[offset:offset + limit]

        return Response({
            'notifications': NotificationSerializer(notifications, many=True).data,
            'total': total,
            'unreadCount': unread_count,
        })


class UnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user, read=False,
        ).count()
        return Response({'count': count})


class MarkAsReadView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, id):
        Notification.objects.filter(
            pk=id, recipient=request.user,
        ).update(read=True)
        return Response({'message': 'Marked as read'})


class MarkAllAsReadView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        Notification.objects.filter(
            recipient=request.user, read=False,
        ).update(read=True)
        return Response({'message': 'All marked as read'})
