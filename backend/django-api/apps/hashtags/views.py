from django.db.models import F
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Hashtag
from .serializers import HashtagSerializer


class TrendingHashtagsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hashtags = Hashtag.objects.order_by('-count')[:10]
        return Response(HashtagSerializer(hashtags, many=True).data)


class SearchHashtagsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        q = request.query_params.get('q', '')
        if not q:
            return Response([])
        hashtags = Hashtag.objects.filter(
            tag__icontains=q,
        ).order_by('-count')[:20]
        return Response(HashtagSerializer(hashtags, many=True).data)


class HashtagDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, tag):
        try:
            hashtag = Hashtag.objects.get(tag=tag.lower())
        except Hashtag.DoesNotExist:
            return Response({'detail': 'Hashtag not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(HashtagSerializer(hashtag).data)


class CreateHashtagView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        tag = request.data.get('tag', '').lower()
        if not tag:
            return Response({'detail': 'tag is required'}, status=status.HTTP_400_BAD_REQUEST)

        hashtag, created = Hashtag.objects.get_or_create(tag=tag, defaults={'count': 1})
        if not created:
            Hashtag.objects.filter(pk=hashtag.pk).update(count=F('count') + 1)
            hashtag.refresh_from_db()

        return Response(HashtagSerializer(hashtag).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
