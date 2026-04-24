from django.conf import settings
from django.db import models


class Conversation(models.Model):
    TYPE_CHOICES = [
        ('direct', 'Direct'),
        ('community', 'Community'),
        ('hiring_room', 'Hiring Room'),
    ]

    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='direct')
    name = models.CharField(max_length=100, blank=True, default='')
    description = models.CharField(max_length=300, blank=True, default='')
    avatar = models.URLField(max_length=2048, blank=True, default='')
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through='ConversationParticipant',
        related_name='conversations',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='created_conversations',
    )
    last_message_text = models.CharField(max_length=500, blank=True, default='')
    last_message_at = models.DateTimeField(null=True, blank=True)
    admin_only_messages = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_message_at', '-created_at']

    def __str__(self):
        return f'{self.type}: {self.name or self.id}'


class ConversationParticipant(models.Model):
    ROLE_CHOICES = [
        ('member', 'Member'),
        ('admin', 'Admin'),
    ]

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name='participants',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='chat_participations',
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')
    is_pinned = models.BooleanField(default=False)
    is_muted = models.BooleanField(default=False)
    is_starred = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    last_read_at = models.DateTimeField(null=True, blank=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('conversation', 'user')

    def __str__(self):
        return f'{self.user_id} in {self.conversation_id}'


class Message(models.Model):
    TYPE_CHOICES = [
        ('text', 'Text'),
        ('image', 'Image'),
        ('file', 'File'),
        ('post_share', 'Post Share'),
        ('voice', 'Voice'),
        ('link_preview', 'Link Preview'),
        ('system', 'System'),
    ]

    STATUS_CHOICES = [
        ('sent', 'Sent'),
        ('delivered', 'Delivered'),
        ('read', 'Read'),
    ]

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name='messages',
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='sent_messages',
    )
    content = models.TextField(blank=True, default='')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='text')
    metadata = models.JSONField(default=dict, blank=True)
    file_url = models.URLField(max_length=2048, blank=True, default='')
    file_name = models.CharField(max_length=255, blank=True, default='')
    file_size = models.IntegerField(null=True, blank=True)
    media_thumbnail_url = models.URLField(max_length=2048, blank=True, default='')
    media_duration_seconds = models.IntegerField(null=True, blank=True)
    voice_transcript = models.TextField(blank=True, default='')
    link_url = models.URLField(max_length=2048, blank=True, default='')
    link_title = models.CharField(max_length=255, blank=True, default='')
    link_description = models.CharField(max_length=500, blank=True, default='')
    link_image_url = models.URLField(max_length=2048, blank=True, default='')
    reply_to = models.ForeignKey(
        'self', null=True, blank=True, on_delete=models.SET_NULL,
        related_name='replies',
    )
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='sent')
    is_edited = models.BooleanField(default=False)
    edited_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='deleted_messages',
    )
    is_pinned = models.BooleanField(default=False)
    reactions = models.JSONField(default=list)
    read_by = models.JSONField(default=list)
    read_receipts = models.JSONField(default=list)
    is_scheduled = models.BooleanField(default=False)
    scheduled_for = models.DateTimeField(null=True, blank=True)
    is_sent = models.BooleanField(default=True)
    translated_body = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['conversation', '-created_at']),
            models.Index(fields=['conversation', 'is_pinned']),
        ]

    def __str__(self):
        return f'Message {self.id} in {self.conversation_id}'


class MessageRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
        ('blocked', 'Blocked'),
    ]

    from_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='sent_msg_requests',
    )
    to_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='received_msg_requests',
    )
    initial_message = models.TextField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Request {self.from_user_id} -> {self.to_user_id} ({self.status})'


class Poll(models.Model):
    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name='polls',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
    )
    question = models.CharField(max_length=300)
    options = models.JSONField(default=list)
    is_closed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.question


class SavedReply(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='saved_replies',
    )
    title = models.CharField(max_length=100)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class AutoReply(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='auto_reply',
    )
    is_active = models.BooleanField(default=False)
    message = models.TextField(blank=True, default='')
    active_from = models.CharField(max_length=5, blank=True, default='')
    active_until = models.CharField(max_length=5, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'AutoReply for {self.owner_id}'


class MessagingPrivacy(models.Model):
    PERMISSION_CHOICES = [
        ('everyone', 'Everyone'),
        ('connections', 'Connections'),
        ('verified_recruiters', 'Verified Recruiters'),
        ('nobody', 'Nobody'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='messaging_privacy',
    )
    who_can_message = models.CharField(max_length=30, choices=PERMISSION_CHOICES, default='everyone')
    show_active_status = models.BooleanField(default=True)
    show_read_receipts = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Privacy for {self.user_id}'


class ConversationAnalytics(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='messaging_analytics',
    )
    avg_response_time_minutes = models.FloatField(default=0)
    total_conversations = models.IntegerField(default=0)
    messages_sent_this_week = models.IntegerField(default=0)
    messages_received_this_week = models.IntegerField(default=0)
    last_calculated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Analytics for {self.user_id}'
