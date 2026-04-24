from rest_framework import serializers

from apps.users.serializers import UserMiniSerializer

from .models import Video, VideoComment


class VideoSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    author = UserMiniSerializer(read_only=True)
    likedByUser = serializers.SerializerMethodField()
    videoUrl = serializers.URLField(source='video_url')
    thumbnailUrl = serializers.URLField(source='thumbnail_url', required=False, allow_blank=True)
    viewCount = serializers.IntegerField(source='view_count', read_only=True)
    likeCount = serializers.IntegerField(source='like_count', read_only=True)
    commentCount = serializers.IntegerField(source='comment_count', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Video
        fields = [
            'id', 'title', 'description', 'videoUrl', 'thumbnailUrl', 'author',
            'viewCount', 'likeCount', 'commentCount', 'duration', 'tags',
            'visibility', 'likedByUser', 'createdAt', 'updatedAt',
        ]
        read_only_fields = ['id', 'author', 'viewCount', 'likeCount', 'commentCount', 'likedByUser', 'createdAt', 'updatedAt']

    def get_id(self, obj):
        return str(obj.pk)

    def get_likedByUser(self, obj):
        liked_video_ids = self.context.get('liked_video_ids')
        if liked_video_ids is not None:
            return obj.pk in liked_video_ids
        return False


class VideoCommentSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    author = UserMiniSerializer(read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = VideoComment
        fields = ['id', 'content', 'author', 'createdAt', 'updatedAt']
        read_only_fields = ['id', 'author', 'createdAt', 'updatedAt']

    def get_id(self, obj):
        return str(obj.pk)
