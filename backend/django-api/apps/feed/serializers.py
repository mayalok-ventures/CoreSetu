from rest_framework import serializers

from apps.users.serializers import UserMiniSerializer

from .models import Bookmark, Comment, Post, PostInsight


# ─── helpers ─────────────────────────────────────────────────────────

_CAMEL_TO_SNAKE = {
    'postType': 'post_type',
    'mediaUrls': 'media_urls',
    'skillsTagged': 'skills_tagged',
    'usersTagged': 'users_tagged',
    'allowComments': 'allow_comments',
    'replyTo': 'reply_to',
}


def _normalise_keys(data):
    """Accept both camelCase and snake_case input; return snake_case dict."""
    if not isinstance(data, dict):
        return data
    out = {}
    for key, value in data.items():
        out[_CAMEL_TO_SNAKE.get(key, key)] = value
    return out


# ─── Post output ─────────────────────────────────────────────────────


class PostSerializer(serializers.ModelSerializer):
    author = UserMiniSerializer(read_only=True)

    postType = serializers.CharField(source='post_type', read_only=True)
    mediaUrls = serializers.JSONField(source='media_urls', read_only=True)
    likeCount = serializers.IntegerField(source='like_count', read_only=True)
    commentCount = serializers.IntegerField(source='comment_count', read_only=True)
    viewCount = serializers.IntegerField(source='view_count', read_only=True)
    saveCount = serializers.IntegerField(source='save_count', read_only=True)
    applyCount = serializers.IntegerField(source='apply_count', read_only=True)
    skillsTagged = serializers.JSONField(source='skills_tagged', read_only=True)
    usersTagged = serializers.JSONField(source='users_tagged', read_only=True)
    isArchived = serializers.BooleanField(source='is_archived', read_only=True)
    allowComments = serializers.BooleanField(source='allow_comments', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    likedByUser = serializers.SerializerMethodField()
    savedByUser = serializers.SerializerMethodField()
    userIsFollowingAuthor = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'author', 'content', 'postType', 'title', 'mediaUrls',
            'likeCount', 'commentCount', 'viewCount', 'saveCount',
            'applyCount', 'hashtags', 'mentions', 'skillsTagged',
            'usersTagged', 'location', 'isArchived', 'allowComments',
            'createdAt', 'updatedAt',
            'likedByUser', 'savedByUser', 'userIsFollowingAuthor',
        ]
        read_only_fields = ['id', 'createdAt', 'updatedAt']

    def get_likedByUser(self, obj):
        return getattr(obj, '_liked_by_user', False)

    def get_savedByUser(self, obj):
        return getattr(obj, '_saved_by_user', False)

    def get_userIsFollowingAuthor(self, obj):
        return getattr(obj, '_user_is_following_author', False)


# ─── Post input ──────────────────────────────────────────────────────


class CreatePostSerializer(serializers.Serializer):
    content = serializers.CharField(required=True)
    post_type = serializers.ChoiceField(
        choices=Post.POST_TYPE_CHOICES, default='portfolio',
    )
    title = serializers.CharField(max_length=200, required=False, default='')
    media_urls = serializers.ListField(
        child=serializers.URLField(), required=False, default=list,
    )
    skills_tagged = serializers.ListField(
        child=serializers.CharField(), required=False, default=list,
    )
    users_tagged = serializers.ListField(
        child=serializers.CharField(), required=False, default=list,
    )
    location = serializers.CharField(max_length=100, required=False, default='')
    allow_comments = serializers.BooleanField(required=False, default=True)

    def to_internal_value(self, data):
        return super().to_internal_value(_normalise_keys(data))


class UpdatePostSerializer(serializers.Serializer):
    content = serializers.CharField(required=False)
    media_urls = serializers.ListField(
        child=serializers.URLField(), required=False,
    )
    title = serializers.CharField(max_length=200, required=False)
    skills_tagged = serializers.ListField(
        child=serializers.CharField(), required=False,
    )

    def to_internal_value(self, data):
        return super().to_internal_value(_normalise_keys(data))


# ─── Comment output ──────────────────────────────────────────────────


class CommentSerializer(serializers.ModelSerializer):
    author = UserMiniSerializer(read_only=True)

    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)
    replyTo = serializers.PrimaryKeyRelatedField(source='reply_to', read_only=True)
    likeCount = serializers.IntegerField(source='like_count', read_only=True)
    isPinned = serializers.BooleanField(source='is_pinned', read_only=True)

    class Meta:
        model = Comment
        fields = [
            'id', 'content', 'author', 'post', 'replyTo', 'likes',
            'likeCount', 'isPinned', 'createdAt', 'updatedAt',
        ]
        read_only_fields = ['id', 'createdAt', 'updatedAt']


# ─── Comment input ───────────────────────────────────────────────────


class CreateCommentSerializer(serializers.Serializer):
    content = serializers.CharField(required=True)
    reply_to = serializers.IntegerField(required=False, allow_null=True)

    def to_internal_value(self, data):
        return super().to_internal_value(_normalise_keys(data))


# ─── Insights ────────────────────────────────────────────────────────


class PostInsightSerializer(serializers.ModelSerializer):
    performance_vs_avg = serializers.SerializerMethodField()

    class Meta:
        model = PostInsight
        fields = [
            'total_views', 'unique_viewers', 'saves', 'applications',
            'shares', 'comments_count', 'performance_vs_avg',
        ]

    def get_performance_vs_avg(self, obj):
        return getattr(obj, '_performance_vs_avg', 0)
