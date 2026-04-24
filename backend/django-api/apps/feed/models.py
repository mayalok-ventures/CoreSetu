from django.conf import settings
from django.db import models


class Post(models.Model):
    POST_TYPE_CHOICES = [
        ('job_listing', 'Job Listing'),
        ('achievement', 'Achievement'),
        ('portfolio', 'Portfolio'),
        ('video_pitch', 'Video Pitch'),
        ('company_update', 'Company Update'),
        ('institution_update', 'Institution Update'),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posts',
    )
    content = models.TextField()
    post_type = models.CharField(max_length=30, choices=POST_TYPE_CHOICES, default='portfolio')
    title = models.CharField(max_length=200, blank=True, default='')
    media_urls = models.JSONField(default=list, blank=True)
    like_count = models.IntegerField(default=0)
    comment_count = models.IntegerField(default=0)
    view_count = models.IntegerField(default=0)
    save_count = models.IntegerField(default=0)
    apply_count = models.IntegerField(default=0)
    hashtags = models.JSONField(default=list, blank=True)
    mentions = models.JSONField(default=list, blank=True)
    skills_tagged = models.JSONField(default=list, blank=True)
    users_tagged = models.JSONField(default=list, blank=True)
    location = models.CharField(max_length=100, blank=True, default='')
    is_archived = models.BooleanField(default=False)
    allow_comments = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['author', '-created_at']),
            models.Index(fields=['post_type']),
            models.Index(fields=['is_archived']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f'{self.author} - {self.post_type} ({self.pk})'


class Comment(models.Model):
    content = models.TextField()
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feed_comments',
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    reply_to = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='replies',
    )
    likes = models.JSONField(default=list, blank=True)
    like_count = models.IntegerField(default=0)
    is_pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Comment by {self.author} on {self.post_id}'


class Like(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feed_likes',
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')

    def __str__(self):
        return f'{self.user} likes {self.post_id}'


class Bookmark(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookmarks',
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')

    def __str__(self):
        return f'{self.user} bookmarked {self.post_id}'


class PostInterest(models.Model):
    REASON_CHOICES = [
        ('irrelevant', 'Irrelevant'),
        ('seen_too_much', 'Seen Too Much'),
        ('spam', 'Spam'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='post_interests',
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='interests')
    reason = models.CharField(max_length=30, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')

    def __str__(self):
        return f'{self.user} not interested in {self.post_id}'


class PostView(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='post_views',
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='views')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')

    def __str__(self):
        return f'{self.user} viewed {self.post_id}'


class PostInsight(models.Model):
    post = models.OneToOneField(Post, on_delete=models.CASCADE, related_name='insight')
    total_views = models.IntegerField(default=0)
    unique_viewers = models.IntegerField(default=0)
    saves = models.IntegerField(default=0)
    applications = models.IntegerField(default=0)
    shares = models.IntegerField(default=0)
    comments_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Insight for {self.post_id}'
