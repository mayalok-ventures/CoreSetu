from django.conf import settings
from django.db import models


class Notification(models.Model):
    TYPE_CHOICES = [
        ('post_like', 'Post Like'),
        ('post_comment', 'Post Comment'),
        ('video_like', 'Video Like'),
        ('video_comment', 'Video Comment'),
        ('follow_request', 'Follow Request'),
        ('connect_request', 'Connect Request'),
        ('subscribe', 'Subscribe'),
        ('connect_accepted', 'Connect Accepted'),
        ('follow_accepted', 'Follow Accepted'),
        ('system', 'System'),
        ('endorsement_received', 'Endorsement Received'),
        ('skill_verified', 'Skill Verified'),
        ('profile_view_digest', 'Profile View Digest'),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='received_notifications',
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sent_notifications',
    )
    type = models.CharField(max_length=30, choices=TYPE_CHOICES)
    message = models.TextField()
    post_id = models.CharField(max_length=255, blank=True, null=True)
    video_id = models.CharField(max_length=255, blank=True, null=True)
    relationship_id = models.CharField(max_length=255, blank=True, null=True)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.sender} -> {self.recipient}: {self.type}'
