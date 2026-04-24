import os
import secrets

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

ALLOWED_IMAGE_TYPES = {'image/jpeg', 'image/png', 'image/gif', 'image/webp'}
ALLOWED_IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.gif', '.webp'}
MAX_IMAGE_SIZE = 5 * 1024 * 1024

ALLOWED_VIDEO_TYPES = {'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'}
ALLOWED_VIDEO_EXTS = {'.mp4', '.webm', '.mov', '.avi'}
MAX_VIDEO_SIZE = 100 * 1024 * 1024


class ImageUploadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'detail': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        if file.size > MAX_IMAGE_SIZE:
            return Response({'detail': 'File too large. Max 5MB'}, status=status.HTTP_400_BAD_REQUEST)

        ext = os.path.splitext(file.name)[1].lower()
        if ext not in ALLOWED_IMAGE_EXTS or file.content_type not in ALLOWED_IMAGE_TYPES:
            return Response(
                {'detail': 'Only image files (JPG, PNG, GIF, WebP) are allowed'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        filename = f'{secrets.token_hex(16)}{ext}'
        upload_dir = os.path.join(settings.MEDIA_ROOT, 'uploads', 'images')
        os.makedirs(upload_dir, exist_ok=True)

        filepath = os.path.join(upload_dir, filename)
        with open(filepath, 'wb+') as dest:
            for chunk in file.chunks():
                dest.write(chunk)

        url = f'{settings.MEDIA_URL}uploads/images/{filename}'

        return Response({
            'url': url,
            'filename': filename,
            'originalName': file.name,
            'size': file.size,
            'mimetype': file.content_type,
        })


class VideoUploadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'detail': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        if file.size > MAX_VIDEO_SIZE:
            return Response({'detail': 'File too large. Max 100MB'}, status=status.HTTP_400_BAD_REQUEST)

        ext = os.path.splitext(file.name)[1].lower()
        if ext not in ALLOWED_VIDEO_EXTS or file.content_type not in ALLOWED_VIDEO_TYPES:
            return Response(
                {'detail': 'Only video files are allowed (mp4, webm, mov, avi)'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        filename = f'{secrets.token_hex(16)}{ext}'
        upload_dir = os.path.join(settings.MEDIA_ROOT, 'uploads', 'videos')
        os.makedirs(upload_dir, exist_ok=True)

        filepath = os.path.join(upload_dir, filename)
        with open(filepath, 'wb+') as dest:
            for chunk in file.chunks():
                dest.write(chunk)

        url = f'{settings.MEDIA_URL}uploads/videos/{filename}'

        return Response({
            'url': url,
            'filename': filename,
        })
