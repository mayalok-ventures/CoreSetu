from rest_framework import serializers

from apps.users.serializers import UserMiniSerializer

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    sender = UserMiniSerializer(read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)
    postId = serializers.CharField(source='post_id', read_only=True)
    videoId = serializers.CharField(source='video_id', read_only=True)
    relationshipId = serializers.CharField(source='relationship_id', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'sender', 'type', 'message', 'read',
            'postId', 'videoId', 'relationshipId',
            'createdAt', 'updatedAt',
        ]

    def get_id(self, obj):
        return str(obj.pk)
