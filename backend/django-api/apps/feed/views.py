import re

from django.db.models import F, Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import User
from apps.users.serializers import UserMiniSerializer

from .models import Bookmark, Comment, Like, Post, PostInsight, PostInterest, PostView
from .serializers import (
    CommentSerializer,
    CreateCommentSerializer,
    CreatePostSerializer,
    PostInsightSerializer,
    PostSerializer,
    UpdatePostSerializer,
)
from .services import get_followed_user_ids, get_not_interested_post_ids, score_post


def _create_notification_safe(recipient_id, sender_id, notif_type, message, post_id=None):
    if str(recipient_id) == str(sender_id):
        return
    try:
        from apps.notifications.models import Notification
        Notification.objects.create(
            recipient_id=recipient_id,
            sender_id=sender_id,
            type=notif_type,
            message=message,
            post_id=str(post_id) if post_id else '',
        )
    except Exception:
        pass


def _extract_hashtags(content):
    return re.findall(r'#(\w+)', content)


def _extract_mentions(content):
    return re.findall(r'@(\w+)', content)


def _update_hashtag_counts(hashtags):
    try:
        from apps.hashtags.models import Hashtag
        for tag in hashtags:
            obj, created = Hashtag.objects.get_or_create(tag=tag.lower(), defaults={'count': 1})
            if not created:
                Hashtag.objects.filter(pk=obj.pk).update(count=F('count') + 1)
    except Exception:
        pass


def _annotate_posts(posts, user):
    if not posts:
        return posts
    post_ids = [p.pk for p in posts]
    saved_ids = set(
        Bookmark.objects.filter(user=user, post_id__in=post_ids).values_list('post_id', flat=True)
    )
    liked_ids = set(
        Like.objects.filter(user=user, post_id__in=post_ids).values_list('post_id', flat=True)
    )
    followed_ids = get_followed_user_ids(user.pk)
    for p in posts:
        p._saved_by_user = p.pk in saved_ids
        p._liked_by_user = p.pk in liked_ids
        p._user_is_following_author = p.author_id in followed_ids
    return posts


def _serialize_posts(posts, user):
    posts = _annotate_posts(list(posts), user)
    return PostSerializer(posts, many=True).data


# ─── FEED ENDPOINTS ──────────────────────────────────────────────────


class HomeFeedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))

        followed_ids = get_followed_user_ids(request.user.pk)
        not_interested_ids = get_not_interested_post_ids(request.user.pk)

        qs = Post.objects.filter(is_archived=False).select_related('author')
        if not_interested_ids:
            qs = qs.exclude(pk__in=not_interested_ids)

        window_size = max(page_size * 5, 100)
        all_posts = list(qs.order_by('-created_at')[:window_size])

        scored = sorted(all_posts, key=lambda p: score_post(p, followed_ids), reverse=True)
        total = len(scored)
        start = (page - 1) * page_size
        paginated = scored[start:start + page_size]

        data = _serialize_posts(paginated, request.user)
        return Response({
            'success': True,
            'data': data,
            'pagination': {'page': page, 'total': total, 'has_next': page * page_size < total},
        })


class FollowingFeedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))

        followed_ids = get_followed_user_ids(request.user.pk)
        not_interested_ids = get_not_interested_post_ids(request.user.pk)

        if not followed_ids:
            return Response({
                'success': True,
                'data': [],
                'pagination': {'page': page, 'total': 0, 'has_next': False},
            })

        qs = Post.objects.filter(
            author_id__in=followed_ids, is_archived=False,
        ).select_related('author')
        if not_interested_ids:
            qs = qs.exclude(pk__in=not_interested_ids)

        total = qs.count()
        offset = (page - 1) * page_size
        posts = list(qs.order_by('-created_at')[offset:offset + page_size])

        data = _serialize_posts(posts, request.user)
        return Response({
            'success': True,
            'data': data,
            'pagination': {'page': page, 'total': total, 'has_next': page * page_size < total},
        })


class SavedFeedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))
        offset = (page - 1) * page_size

        bm_qs = Bookmark.objects.filter(user=request.user).order_by('-created_at')
        total = bm_qs.count()
        bookmarks = list(bm_qs[offset:offset + page_size])
        post_ids = [b.post_id for b in bookmarks]

        posts_map = {
            p.pk: p
            for p in Post.objects.filter(pk__in=post_ids, is_archived=False).select_related('author')
        }
        ordered = [posts_map[pid] for pid in post_ids if pid in posts_map]

        data = _serialize_posts(ordered, request.user)
        return Response({
            'success': True,
            'data': data,
            'pagination': {'page': page, 'total': total, 'has_next': page * page_size < total},
        })


class RecommendedFeedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))
        offset = (page - 1) * page_size

        followed_ids = get_followed_user_ids(request.user.pk)
        not_interested_ids = get_not_interested_post_ids(request.user.pk)

        exclude_authors = list(followed_ids) + [request.user.pk]
        qs = Post.objects.filter(is_archived=False).exclude(
            author_id__in=exclude_authors,
        ).select_related('author')
        if not_interested_ids:
            qs = qs.exclude(pk__in=not_interested_ids)

        qs = qs.order_by('-save_count', '-created_at')
        total = qs.count()
        posts = list(qs[offset:offset + page_size])

        data = _serialize_posts(posts, request.user)
        return Response({
            'success': True,
            'data': data,
            'pagination': {'page': page, 'total': total, 'has_next': page * page_size < total},
        })


class SuggestedUsersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        limit = int(request.query_params.get('limit', 5))
        followed_ids = get_followed_user_ids(request.user.pk)
        exclude_ids = list(followed_ids) + [request.user.pk]

        recent_posts = (
            Post.objects.filter(is_archived=False)
            .exclude(author_id__in=exclude_ids)
            .select_related('author')
            .order_by('-created_at')[:50]
        )

        seen = set()
        users = []
        for post in recent_posts:
            aid = post.author_id
            if aid in seen:
                continue
            seen.add(aid)
            users.append(UserMiniSerializer(post.author).data)
            if len(users) >= limit:
                break

        return Response(users)


class SuggestedPostsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        limit = int(request.query_params.get('limit', 5))
        followed_ids = get_followed_user_ids(request.user.pk)
        not_interested_ids = get_not_interested_post_ids(request.user.pk)

        exclude_authors = list(followed_ids) + [request.user.pk]
        qs = Post.objects.filter(is_archived=False).exclude(
            author_id__in=exclude_authors,
        ).select_related('author')
        if not_interested_ids:
            qs = qs.exclude(pk__in=not_interested_ids)

        posts = list(qs.order_by('-save_count', '-view_count')[:limit])
        data = _serialize_posts(posts, request.user)
        return Response(data)


# ─── POSTS CRUD ──────────────────────────────────────────────────────


class PostListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CreatePostSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        hashtags = _extract_hashtags(data['content'])
        mentions = _extract_mentions(data['content'])

        post = Post.objects.create(
            author=request.user,
            content=data['content'],
            post_type=data.get('post_type', 'portfolio'),
            title=data.get('title', ''),
            media_urls=data.get('media_urls', []),
            skills_tagged=data.get('skills_tagged', []),
            users_tagged=data.get('users_tagged', []),
            location=data.get('location', ''),
            allow_comments=data.get('allow_comments', True),
            hashtags=hashtags,
            mentions=mentions,
        )

        _update_hashtag_counts(hashtags)
        PostInsight.objects.create(post=post)

        post = Post.objects.select_related('author').get(pk=post.pk)
        _annotate_posts([post], request.user)
        return Response(PostSerializer(post).data, status=status.HTTP_201_CREATED)

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 10))
        offset = (page - 1) * limit

        qs = Post.objects.filter(is_archived=False).select_related('author')
        total = qs.count()
        posts = list(qs.order_by('-created_at')[offset:offset + limit])

        data = _serialize_posts(posts, request.user)
        return Response({'posts': data, 'total': total})


class UserPostsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, userId):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 50))
        offset = (page - 1) * limit

        qs = Post.objects.filter(
            author_id=userId, is_archived=False,
        ).select_related('author')
        total = qs.count()
        posts = list(qs.order_by('-created_at')[offset:offset + limit])

        data = _serialize_posts(posts, request.user)
        return Response({'posts': data, 'total': total})


class PostDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            post = Post.objects.select_related('author').get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        _annotate_posts([post], request.user)
        return Response(PostSerializer(post).data)

    def put(self, request, id):
        try:
            post = Post.objects.select_related('author').get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.pk:
            return Response({'detail': 'You can only edit your own posts'}, status=status.HTTP_403_FORBIDDEN)

        serializer = UpdatePostSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        for field in ('content', 'media_urls', 'title', 'skills_tagged'):
            if field in data:
                setattr(post, field, data[field])
        post.save()

        post = Post.objects.select_related('author').get(pk=id)
        _annotate_posts([post], request.user)
        return Response(PostSerializer(post).data)

    def delete(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.pk:
            return Response({'detail': 'You can only delete your own posts'}, status=status.HTTP_403_FORBIDDEN)

        Comment.objects.filter(post=post).delete()
        Like.objects.filter(post=post).delete()
        Bookmark.objects.filter(post=post).delete()
        PostInterest.objects.filter(post=post).delete()
        PostView.objects.filter(post=post).delete()
        PostInsight.objects.filter(post=post).delete()
        post.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SearchPostsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        q = request.query_params.get('q', '')
        if not q:
            return Response({'posts': []})

        qs = Post.objects.filter(
            is_archived=False,
        ).filter(
            Q(content__icontains=q)
            | Q(title__icontains=q)
            | Q(hashtags__contains=[q.lstrip('#')])
            | Q(mentions__contains=[q.lstrip('@')])
            | Q(skills_tagged__contains=[q])
        ).select_related('author').order_by('-created_at')[:20]

        posts = list(qs)
        data = _serialize_posts(posts, request.user)
        return Response({'posts': data})


# ─── POST ACTIONS ────────────────────────────────────────────────────


class ArchivePostView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.pk:
            return Response({'detail': 'You can only archive your own posts'}, status=status.HTTP_403_FORBIDDEN)

        post.is_archived = not post.is_archived
        post.save(update_fields=['is_archived', 'updated_at'])
        return Response({'isArchived': post.is_archived})


class ToggleSaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        existing = Bookmark.objects.filter(user=request.user, post=post).first()
        if existing:
            existing.delete()
            Post.objects.filter(pk=id).update(save_count=F('save_count') - 1)
            PostInsight.objects.filter(post=post).update(saves=F('saves') - 1)
            return Response({'is_saved': False})
        else:
            Bookmark.objects.create(user=request.user, post=post)
            Post.objects.filter(pk=id).update(save_count=F('save_count') + 1)
            PostInsight.objects.filter(post=post).update(saves=F('saves') + 1)
            return Response({'is_saved': True})


class NotInterestedView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        reason = request.data.get('reason', '')
        PostInterest.objects.get_or_create(
            user=request.user, post_id=id, defaults={'reason': reason},
        )
        return Response({'message': 'Marked as not interested'})


class ReportPostView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        PostInterest.objects.get_or_create(
            user=request.user, post_id=id, defaults={'reason': 'spam'},
        )
        return Response({'message': 'Post reported'})


class TrackViewView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        _, created = PostView.objects.get_or_create(user=request.user, post_id=id)
        if created:
            Post.objects.filter(pk=id).update(view_count=F('view_count') + 1)
            PostInsight.objects.filter(post_id=id).update(
                total_views=F('total_views') + 1,
                unique_viewers=F('unique_viewers') + 1,
            )
        return Response({'message': 'View tracked'})


class PostInsightsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.pk:
            return Response({'detail': 'You can only view insights for your own posts'}, status=status.HTTP_403_FORBIDDEN)

        try:
            insight = PostInsight.objects.get(post=post)
        except PostInsight.DoesNotExist:
            insight = PostInsight(post=post)

        all_insights = PostInsight.objects.filter(
            post__author=request.user,
        )
        avg_views = 0
        if all_insights.exists():
            from django.db.models import Avg
            avg_views = all_insights.aggregate(avg=Avg('total_views'))['avg'] or 0

        performance = 0
        if avg_views > 0:
            performance = round(((insight.total_views - avg_views) / avg_views) * 100)
        insight._performance_vs_avg = performance

        return Response(PostInsightSerializer(insight).data)


# ─── LIKES ───────────────────────────────────────────────────────────


class PostLikeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if Like.objects.filter(user=request.user, post=post).exists():
            return Response({'message': 'Liked'})

        Like.objects.create(user=request.user, post=post)
        Post.objects.filter(pk=id).update(like_count=F('like_count') + 1)
        _create_notification_safe(post.author_id, request.user.pk, 'post_like', 'liked your post', id)
        return Response({'message': 'Liked'})

    def delete(self, request, id):
        deleted, _ = Like.objects.filter(user=request.user, post_id=id).delete()
        if deleted:
            Post.objects.filter(pk=id).update(like_count=F('like_count') - 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── SAVES ───────────────────────────────────────────────────────────


class PostSaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if Bookmark.objects.filter(user=request.user, post=post).exists():
            return Response({'message': 'Saved'})

        Bookmark.objects.create(user=request.user, post=post)
        Post.objects.filter(pk=id).update(save_count=F('save_count') + 1)
        return Response({'message': 'Saved'})

    def delete(self, request, id):
        deleted, _ = Bookmark.objects.filter(user=request.user, post_id=id).delete()
        if deleted:
            Post.objects.filter(pk=id).update(save_count=F('save_count') - 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── COMMENTS ────────────────────────────────────────────────────────


class PostCommentListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            post = Post.objects.get(pk=id)
        except (Post.DoesNotExist, ValueError):
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if not post.allow_comments:
            return Response({'detail': 'Comments are disabled on this post'}, status=status.HTTP_403_FORBIDDEN)

        serializer = CreateCommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        comment = Comment.objects.create(
            content=data['content'],
            author=request.user,
            post=post,
            reply_to_id=data.get('reply_to'),
        )
        Post.objects.filter(pk=id).update(comment_count=F('comment_count') + 1)
        PostInsight.objects.filter(post=post).update(comments_count=F('comments_count') + 1)

        _create_notification_safe(post.author_id, request.user.pk, 'post_comment', 'commented on your post', id)

        comment = Comment.objects.select_related('author').get(pk=comment.pk)
        return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    def get(self, request, id):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Comment.objects.filter(post_id=id).select_related('author').order_by('-is_pinned', '-created_at')
        total = qs.count()
        comments = qs[offset:offset + limit]

        return Response({
            'comments': CommentSerializer(comments, many=True).data,
            'total': total,
        })


class UserCommentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        comments = Comment.objects.filter(
            author=request.user,
        ).select_related('author').order_by('-created_at')[:50]

        return Response({
            'comments': CommentSerializer(comments, many=True).data,
        })


class CommentDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, id):
        try:
            comment = Comment.objects.select_related('author').get(pk=id)
        except (Comment.DoesNotExist, ValueError):
            return Response({'detail': 'Comment not found'}, status=status.HTTP_404_NOT_FOUND)

        if comment.author_id != request.user.pk:
            return Response({'detail': 'You can only delete your own comments'}, status=status.HTTP_403_FORBIDDEN)

        post_id = comment.post_id
        comment.delete()
        Post.objects.filter(pk=post_id).update(comment_count=F('comment_count') - 1)
        PostInsight.objects.filter(post_id=post_id).update(comments_count=F('comments_count') - 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PinCommentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            comment = Comment.objects.get(pk=id)
        except (Comment.DoesNotExist, ValueError):
            return Response({'detail': 'Comment not found'}, status=status.HTTP_404_NOT_FOUND)

        try:
            post = Post.objects.get(pk=comment.post_id)
        except Post.DoesNotExist:
            return Response({'detail': 'Post not found'}, status=status.HTTP_404_NOT_FOUND)

        if post.author_id != request.user.pk:
            return Response({'detail': 'Only the post author can pin/unpin comments'}, status=status.HTTP_403_FORBIDDEN)

        comment.is_pinned = not comment.is_pinned
        comment.save(update_fields=['is_pinned', 'updated_at'])
        return Response({'isPinned': comment.is_pinned})


class CommentLikeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            comment = Comment.objects.get(pk=id)
        except (Comment.DoesNotExist, ValueError):
            return Response({'detail': 'Comment not found'}, status=status.HTTP_404_NOT_FOUND)

        user_id_str = str(request.user.pk)
        if user_id_str in [str(uid) for uid in comment.likes]:
            return Response({'message': 'Comment liked'})

        comment.likes.append(user_id_str)
        comment.like_count = F('like_count') + 1
        comment.save(update_fields=['likes', 'like_count', 'updated_at'])

        _create_notification_safe(comment.author_id, request.user.pk, 'post_like', 'liked your comment', comment.post_id)
        return Response({'message': 'Comment liked'})

    def delete(self, request, id):
        try:
            comment = Comment.objects.get(pk=id)
        except (Comment.DoesNotExist, ValueError):
            return Response(status=status.HTTP_204_NO_CONTENT)

        user_id_str = str(request.user.pk)
        likes = [str(uid) for uid in comment.likes]
        if user_id_str in likes:
            likes.remove(user_id_str)
            comment.likes = likes
            comment.like_count = max(0, (comment.like_count or 0) - 1)
            comment.save(update_fields=['likes', 'like_count', 'updated_at'])
        return Response(status=status.HTTP_204_NO_CONTENT)
