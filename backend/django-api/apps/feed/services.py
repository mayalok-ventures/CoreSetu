from django.utils import timezone

from apps.relationships.models import Relationship

from .models import PostInterest


def get_followed_user_ids(user_id):
    return set(
        Relationship.objects.filter(
            follower_id=user_id,
            type='follow',
            status='accepted',
        ).values_list('following_id', flat=True)
    )


def get_not_interested_post_ids(user_id):
    return set(
        PostInterest.objects.filter(
            user_id=user_id,
        ).values_list('post_id', flat=True)
    )


def score_post(post, followed_ids_set):
    score = 0.0

    # Recency: max 50 pts, decay over 72h
    age_seconds = (timezone.now() - post.created_at).total_seconds()
    age_hours = age_seconds / 3600
    score += max(0, 50 - (age_hours / 72) * 50)

    # Engagement
    score += min((post.save_count or 0) * 3, 30)
    score += min((post.view_count or 0) * 0.1, 20)
    score += min((post.comment_count or 0) * 2, 20)

    # Follow boost
    if post.author_id in followed_ids_set:
        score *= 2

    return score
