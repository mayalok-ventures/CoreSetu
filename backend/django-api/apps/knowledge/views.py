from django.db.models import F, Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Video, VideoComment, VideoLike
from .serializers import VideoCommentSerializer, VideoSerializer


def _create_notification_safe(recipient_id, sender_id, notif_type, message, video_id=None):
    if str(recipient_id) == str(sender_id):
        return
    try:
        from apps.notifications.models import Notification
        Notification.objects.create(
            recipient_id=recipient_id,
            sender_id=sender_id,
            type=notif_type,
            message=message,
            video_id=str(video_id) if video_id else '',
        )
    except Exception:
        pass


def _get_liked_video_ids(user, video_ids):
    return set(
        VideoLike.objects.filter(
            user=user, video_id__in=video_ids,
        ).values_list('video_id', flat=True)
    )


class VideoListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data
        video = Video.objects.create(
            title=data.get('title', ''),
            description=data.get('description', ''),
            video_url=data.get('videoUrl', ''),
            thumbnail_url=data.get('thumbnailUrl', ''),
            author=request.user,
            duration=data.get('duration', 0),
            tags=data.get('tags', []),
            visibility=data.get('visibility', 'public'),
        )
        video = Video.objects.select_related('author').get(pk=video.pk)
        return Response(
            VideoSerializer(video, context={'liked_video_ids': set()}).data,
            status=status.HTTP_201_CREATED,
        )

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 10))
        offset = (page - 1) * limit

        qs = Video.objects.select_related('author')

        search = request.query_params.get('search')
        if search:
            qs = qs.filter(title__icontains=search)

        tag = request.query_params.get('tag')
        if tag:
            qs = qs.filter(tags__contains=tag)

        total = qs.count()
        videos = list(qs[offset:offset + limit])
        liked_ids = _get_liked_video_ids(request.user, [v.pk for v in videos])

        return Response({
            'videos': VideoSerializer(videos, many=True, context={'liked_video_ids': liked_ids}).data,
            'total': total,
        })


class VideoDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            video = Video.objects.select_related('author').get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        Video.objects.filter(pk=id).update(view_count=F('view_count') + 1)
        video.view_count += 1

        liked_ids = _get_liked_video_ids(request.user, [video.pk])
        return Response(VideoSerializer(video, context={'liked_video_ids': liked_ids}).data)

    def put(self, request, id):
        try:
            video = Video.objects.select_related('author').get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        if video.author_id != request.user.pk:
            return Response({'detail': 'You can only edit your own videos'}, status=status.HTTP_403_FORBIDDEN)

        data = request.data
        for field, attr in [('title', 'title'), ('description', 'description'),
                            ('videoUrl', 'video_url'), ('thumbnailUrl', 'thumbnail_url'),
                            ('duration', 'duration'), ('tags', 'tags'), ('visibility', 'visibility')]:
            if field in data:
                setattr(video, attr, data[field])
        video.save()

        video = Video.objects.select_related('author').get(pk=id)
        liked_ids = _get_liked_video_ids(request.user, [video.pk])
        return Response(VideoSerializer(video, context={'liked_video_ids': liked_ids}).data)

    def delete(self, request, id):
        try:
            video = Video.objects.select_related('author').get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        if video.author_id != request.user.pk:
            return Response({'detail': 'You can only delete your own videos'}, status=status.HTTP_403_FORBIDDEN)

        VideoComment.objects.filter(video=video).delete()
        VideoLike.objects.filter(video=video).delete()
        video.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class VideoLikeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            video = Video.objects.get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        if VideoLike.objects.filter(user=request.user, video=video).exists():
            return Response({'message': 'Liked'})

        VideoLike.objects.create(user=request.user, video=video)
        Video.objects.filter(pk=id).update(like_count=F('like_count') + 1)

        _create_notification_safe(video.author_id, request.user.pk, 'video_like', 'liked your video', id)
        return Response({'message': 'Liked'})

    def delete(self, request, id):
        deleted, _ = VideoLike.objects.filter(user=request.user, video_id=id).delete()
        if deleted:
            Video.objects.filter(pk=id).update(like_count=F('like_count') - 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VideoCommentListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            video = Video.objects.get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        comment = VideoComment.objects.create(
            content=request.data.get('content', ''),
            author=request.user,
            video=video,
        )
        Video.objects.filter(pk=id).update(comment_count=F('comment_count') + 1)

        _create_notification_safe(video.author_id, request.user.pk, 'video_comment', 'commented on your video', id)

        comment = VideoComment.objects.select_related('author').get(pk=comment.pk)
        return Response(VideoCommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    def get(self, request, id):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = VideoComment.objects.filter(video_id=id).select_related('author')
        total = qs.count()
        comments = qs[offset:offset + limit]

        return Response({
            'comments': VideoCommentSerializer(comments, many=True).data,
            'total': total,
        })


class CommentDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, id):
        try:
            comment = VideoComment.objects.select_related('author').get(pk=id)
        except (VideoComment.DoesNotExist, ValueError):
            return Response({'detail': 'Comment not found'}, status=status.HTTP_404_NOT_FOUND)

        if comment.author_id != request.user.pk:
            return Response({'detail': 'You can only delete your own comments'}, status=status.HTTP_403_FORBIDDEN)

        video_id = comment.video_id
        comment.delete()
        Video.objects.filter(pk=video_id).update(comment_count=F('comment_count') - 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VideoSuggestionsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        limit = int(request.query_params.get('limit', 10))

        try:
            video = Video.objects.get(pk=id)
        except (Video.DoesNotExist, ValueError):
            return Response({'detail': 'Video not found'}, status=status.HTTP_404_NOT_FOUND)

        if video.tags:
            tag_matches = list(
                Video.objects.filter(
                    tags__overlap=video.tags,
                ).exclude(pk=video.pk).select_related('author').order_by('-view_count', '-created_at')[:limit]
            )

            if len(tag_matches) < limit:
                exclude_ids = [video.pk] + [v.pk for v in tag_matches]
                remaining = list(
                    Video.objects.exclude(
                        pk__in=exclude_ids,
                    ).select_related('author').order_by('-view_count', '-created_at')[:limit - len(tag_matches)]
                )
                videos = tag_matches + remaining
            else:
                videos = tag_matches
        else:
            videos = list(
                Video.objects.exclude(
                    pk=video.pk,
                ).select_related('author').order_by('-view_count', '-created_at')[:limit]
            )

        liked_ids = _get_liked_video_ids(request.user, [v.pk for v in videos])
        return Response(VideoSerializer(videos, many=True, context={'liked_video_ids': liked_ids}).data)
