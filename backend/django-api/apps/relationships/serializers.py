from rest_framework import serializers

from apps.users.serializers import UserMiniSerializer
from apps.users.models import User

from .models import Relationship


class RelationshipSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    follower = UserMiniSerializer(read_only=True)
    following = UserMiniSerializer(read_only=True)
    isInitiator = serializers.SerializerMethodField()
    followerId = serializers.PrimaryKeyRelatedField(source='follower', queryset=User.objects.all(), write_only=True, required=False)
    followingId = serializers.PrimaryKeyRelatedField(source='following', queryset=User.objects.all(), write_only=True, required=False)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Relationship
        fields = [
            'id', 'follower', 'following', 'followerId', 'followingId',
            'type', 'status', 'message', 'isInitiator', 'createdAt', 'updatedAt',
        ]
        read_only_fields = ['id', 'follower', 'following', 'isInitiator', 'createdAt', 'updatedAt']

    def get_id(self, obj):
        return str(obj.pk)

    def get_isInitiator(self, obj):
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            return obj.follower_id == request.user.pk
        return False
