from rest_framework import serializers

from apps.users.serializers import UserMiniSerializer

from .models import (
    AutoReply,
    Conversation,
    ConversationAnalytics,
    ConversationParticipant,
    Message,
    MessageRequest,
    MessagingPrivacy,
    Poll,
    SavedReply,
)


# ─── helpers ─────────────────────────────────────────────────────────

_CAMEL_TO_SNAKE = {
    'fileUrl': 'file_url',
    'fileName': 'file_name',
    'fileSize': 'file_size',
    'mediaDurationSeconds': 'media_duration_seconds',
    'mediaThumbnailUrl': 'media_thumbnail_url',
    'linkUrl': 'link_url',
    'replyToId': 'reply_to_id',
    'memberIds': 'member_ids',
}


def _normalise_keys(data):
    """Accept both camelCase and snake_case input; return snake_case dict."""
    if not isinstance(data, dict):
        return data
    out = {}
    for key, value in data.items():
        out[_CAMEL_TO_SNAKE.get(key, key)] = value
    return out


# ─── Message output ─────────────────────────────────────────────────


class MessageSerializer(serializers.ModelSerializer):
    sender = UserMiniSerializer(read_only=True)
    replyTo = serializers.SerializerMethodField()

    fileUrl = serializers.URLField(source='file_url', read_only=True)
    fileName = serializers.CharField(source='file_name', read_only=True)
    fileSize = serializers.IntegerField(source='file_size', read_only=True)
    mediaThumbnailUrl = serializers.URLField(source='media_thumbnail_url', read_only=True)
    mediaDurationSeconds = serializers.IntegerField(source='media_duration_seconds', read_only=True)
    voiceTranscript = serializers.CharField(source='voice_transcript', read_only=True)
    linkUrl = serializers.URLField(source='link_url', read_only=True)
    linkTitle = serializers.CharField(source='link_title', read_only=True)
    linkDescription = serializers.CharField(source='link_description', read_only=True)
    linkImageUrl = serializers.URLField(source='link_image_url', read_only=True)
    isEdited = serializers.BooleanField(source='is_edited', read_only=True)
    editedAt = serializers.DateTimeField(source='edited_at', read_only=True)
    isDeleted = serializers.BooleanField(source='is_deleted', read_only=True)
    deletedAt = serializers.DateTimeField(source='deleted_at', read_only=True)
    isPinned = serializers.BooleanField(source='is_pinned', read_only=True)
    readBy = serializers.JSONField(source='read_by', read_only=True)
    readReceipts = serializers.JSONField(source='read_receipts', read_only=True)
    isScheduled = serializers.BooleanField(source='is_scheduled', read_only=True)
    scheduledFor = serializers.DateTimeField(source='scheduled_for', read_only=True)
    isSent = serializers.BooleanField(source='is_sent', read_only=True)
    translatedBody = serializers.JSONField(source='translated_body', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Message
        fields = [
            'id', 'conversation', 'sender', 'content', 'type', 'metadata',
            'fileUrl', 'fileName', 'fileSize',
            'mediaThumbnailUrl', 'mediaDurationSeconds', 'voiceTranscript',
            'linkUrl', 'linkTitle', 'linkDescription', 'linkImageUrl',
            'replyTo', 'status', 'isEdited', 'editedAt',
            'isDeleted', 'deletedAt', 'isPinned',
            'reactions', 'readBy', 'readReceipts',
            'isScheduled', 'scheduledFor', 'isSent',
            'translatedBody', 'createdAt', 'updatedAt',
        ]
        read_only_fields = fields

    def get_replyTo(self, obj):
        if not obj.reply_to_id:
            return None
        try:
            reply = obj.reply_to
        except Message.DoesNotExist:
            return None
        if reply is None:
            return None
        sender_name = ''
        if reply.sender:
            sender_name = reply.sender.name or reply.sender.email or 'User'
        body_preview = 'This message was deleted' if reply.is_deleted else (reply.content or '')[:60]
        return {
            'id': reply.id,
            'senderName': sender_name,
            'bodyPreview': body_preview,
            'messageType': reply.type,
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.is_deleted:
            data['content'] = None
            data['body'] = None
        return data


# ─── Conversation participant output ────────────────────────────────


class ConversationParticipantSerializer(serializers.ModelSerializer):
    user = UserMiniSerializer(read_only=True)

    isPinned = serializers.BooleanField(source='is_pinned', read_only=True)
    isMuted = serializers.BooleanField(source='is_muted', read_only=True)
    isStarred = serializers.BooleanField(source='is_starred', read_only=True)
    isArchived = serializers.BooleanField(source='is_archived', read_only=True)
    lastReadAt = serializers.DateTimeField(source='last_read_at', read_only=True)
    joinedAt = serializers.DateTimeField(source='joined_at', read_only=True)

    class Meta:
        model = ConversationParticipant
        fields = ['id', 'user', 'role', 'isPinned', 'isMuted', 'isStarred', 'isArchived', 'lastReadAt', 'joinedAt']
        read_only_fields = fields


# ─── Conversation output ────────────────────────────────────────────


class ConversationListSerializer(serializers.ModelSerializer):
    members = UserMiniSerializer(many=True, read_only=True)
    admins = serializers.SerializerMethodField()
    unreadCount = serializers.SerializerMethodField()
    isPinned = serializers.SerializerMethodField()
    isMuted = serializers.SerializerMethodField()
    isStarred = serializers.SerializerMethodField()
    isArchived = serializers.SerializerMethodField()

    createdBy = serializers.PrimaryKeyRelatedField(source='created_by', read_only=True)
    lastMessageText = serializers.CharField(source='last_message_text', read_only=True)
    lastMessageAt = serializers.DateTimeField(source='last_message_at', read_only=True)
    adminOnlyMessages = serializers.BooleanField(source='admin_only_messages', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Conversation
        fields = [
            'id', 'type', 'name', 'description', 'avatar',
            'members', 'admins', 'createdBy',
            'lastMessageText', 'lastMessageAt',
            'adminOnlyMessages',
            'unreadCount', 'isPinned', 'isMuted', 'isStarred', 'isArchived',
            'createdAt', 'updatedAt',
        ]
        read_only_fields = fields

    def _get_participant(self, obj):
        user = self.context.get('request')
        if user:
            user = user.user
        if not user:
            return None
        participant = getattr(obj, '_current_participant', None)
        if participant is not None:
            return participant
        try:
            return obj.participants.get(user=user)
        except ConversationParticipant.DoesNotExist:
            return None

    def get_admins(self, obj):
        admin_participants = obj.participants.filter(role='admin').select_related('user')
        return UserMiniSerializer([p.user for p in admin_participants], many=True).data

    def get_unreadCount(self, obj):
        return getattr(obj, '_unread_count', 0)

    def get_isPinned(self, obj):
        p = self._get_participant(obj)
        return p.is_pinned if p else False

    def get_isMuted(self, obj):
        p = self._get_participant(obj)
        return p.is_muted if p else False

    def get_isStarred(self, obj):
        p = self._get_participant(obj)
        return p.is_starred if p else False

    def get_isArchived(self, obj):
        p = self._get_participant(obj)
        return p.is_archived if p else False


class ConversationDetailSerializer(ConversationListSerializer):
    participants = serializers.SerializerMethodField()

    class Meta(ConversationListSerializer.Meta):
        fields = ConversationListSerializer.Meta.fields + ['participants']

    def get_participants(self, obj):
        qs = obj.participants.select_related('user').all()
        return ConversationParticipantSerializer(qs, many=True).data


# ─── Message input ──────────────────────────────────────────────────


class SendMessageSerializer(serializers.Serializer):
    content = serializers.CharField(required=False, default='', allow_blank=True)
    type = serializers.CharField(required=False, default='text')
    file_url = serializers.URLField(required=False, allow_blank=True, default='')
    file_name = serializers.CharField(required=False, allow_blank=True, default='')
    file_size = serializers.IntegerField(required=False, allow_null=True, default=None)
    metadata = serializers.DictField(required=False, default=dict)
    reply_to_id = serializers.IntegerField(required=False, allow_null=True, default=None)
    media_duration_seconds = serializers.IntegerField(required=False, allow_null=True, default=None)
    media_thumbnail_url = serializers.URLField(required=False, allow_blank=True, default='')
    link_url = serializers.URLField(required=False, allow_blank=True, default='')

    def to_internal_value(self, data):
        return super().to_internal_value(_normalise_keys(data))


# ─── Conversation input ─────────────────────────────────────────────


class CreateConversationSerializer(serializers.Serializer):
    type = serializers.CharField(required=False, default='direct')
    name = serializers.CharField(required=False, default='', allow_blank=True)
    description = serializers.CharField(required=False, default='', allow_blank=True)
    member_ids = serializers.ListField(child=serializers.CharField(), required=True)

    def to_internal_value(self, data):
        return super().to_internal_value(_normalise_keys(data))


# ─── Poll output ────────────────────────────────────────────────────


class PollSerializer(serializers.ModelSerializer):
    options = serializers.SerializerMethodField()
    totalVotes = serializers.SerializerMethodField()
    myVoteOptionId = serializers.SerializerMethodField()

    createdBy = serializers.PrimaryKeyRelatedField(source='created_by', read_only=True)
    isClosed = serializers.BooleanField(source='is_closed', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = Poll
        fields = ['id', 'conversation', 'createdBy', 'question', 'options', 'isClosed', 'totalVotes', 'myVoteOptionId', 'createdAt']
        read_only_fields = fields

    def _get_user_id(self):
        request = self.context.get('request')
        return str(request.user.id) if request else None

    def get_options(self, obj):
        user_id = self._get_user_id()
        total_votes = sum(len(o.get('votes', [])) for o in obj.options)
        result = []
        for o in obj.options:
            votes = o.get('votes', [])
            vote_count = len(votes)
            result.append({
                'id': o.get('id'),
                'text': o.get('text'),
                'voteCount': vote_count,
                'votePercentage': round((vote_count / total_votes) * 100) if total_votes > 0 else 0,
                'votedByMe': user_id in [str(v) for v in votes] if user_id else False,
            })
        return result

    def get_totalVotes(self, obj):
        return sum(len(o.get('votes', [])) for o in obj.options)

    def get_myVoteOptionId(self, obj):
        user_id = self._get_user_id()
        if not user_id:
            return None
        for o in obj.options:
            if user_id in [str(v) for v in o.get('votes', [])]:
                return o.get('id')
        return None


# ─── Saved reply output ─────────────────────────────────────────────


class SavedReplySerializer(serializers.ModelSerializer):
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = SavedReply
        fields = ['id', 'title', 'body', 'createdAt']
        read_only_fields = ['id', 'createdAt']


# ─── Message request output ─────────────────────────────────────────


class MessageRequestSerializer(serializers.ModelSerializer):
    fromUser = UserMiniSerializer(source='from_user', read_only=True)
    toUser = serializers.PrimaryKeyRelatedField(source='to_user', read_only=True)
    initialMessage = serializers.CharField(source='initial_message', read_only=True)
    resolvedAt = serializers.DateTimeField(source='resolved_at', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = MessageRequest
        fields = ['id', 'fromUser', 'toUser', 'initialMessage', 'status', 'resolvedAt', 'createdAt', 'updatedAt']
        read_only_fields = fields


# ─── Messaging privacy output ───────────────────────────────────────


class MessagingPrivacySerializer(serializers.ModelSerializer):
    whoCanMessage = serializers.CharField(source='who_can_message')
    showActiveStatus = serializers.BooleanField(source='show_active_status')
    showReadReceipts = serializers.BooleanField(source='show_read_receipts')
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = MessagingPrivacy
        fields = ['id', 'whoCanMessage', 'showActiveStatus', 'showReadReceipts', 'createdAt']
        read_only_fields = ['id', 'createdAt']


# ─── Auto-reply output ──────────────────────────────────────────────


class AutoReplySerializer(serializers.ModelSerializer):
    isActive = serializers.BooleanField(source='is_active')
    activeFrom = serializers.CharField(source='active_from', required=False, allow_blank=True)
    activeUntil = serializers.CharField(source='active_until', required=False, allow_blank=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = AutoReply
        fields = ['id', 'isActive', 'message', 'activeFrom', 'activeUntil', 'createdAt', 'updatedAt']
        read_only_fields = ['id', 'createdAt', 'updatedAt']


# ─── Conversation analytics output ──────────────────────────────────


class ConversationAnalyticsSerializer(serializers.ModelSerializer):
    avgResponseTimeMinutes = serializers.FloatField(source='avg_response_time_minutes', read_only=True)
    totalConversations = serializers.IntegerField(source='total_conversations', read_only=True)
    messagesSentThisWeek = serializers.IntegerField(source='messages_sent_this_week', read_only=True)
    messagesReceivedThisWeek = serializers.IntegerField(source='messages_received_this_week', read_only=True)
    lastCalculated = serializers.DateTimeField(source='last_calculated', read_only=True)

    class Meta:
        model = ConversationAnalytics
        fields = [
            'id', 'avgResponseTimeMinutes', 'totalConversations',
            'messagesSentThisWeek', 'messagesReceivedThisWeek',
            'lastCalculated',
        ]
        read_only_fields = fields
