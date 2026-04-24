from django.db.models import Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Job
from .serializers import JobSerializer


class JobListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data.copy()
        job = Job.objects.create(
            title=data.get('title', ''),
            company_name=data.get('companyName', ''),
            company_logo=data.get('companyLogo', ''),
            location=data.get('location', ''),
            type=data.get('type', 'Full-time'),
            salary=data.get('salary', ''),
            tags=data.get('tags', []),
            description=data.get('description', ''),
            posted_by=request.user,
        )
        return Response(JobSerializer(job).data, status=status.HTTP_201_CREATED)

    def get(self, request):
        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 20))
        offset = (page - 1) * limit

        qs = Job.objects.select_related('posted_by')

        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(title__icontains=search) |
                Q(company_name__icontains=search) |
                Q(tags__icontains=search),
            )

        job_type = request.query_params.get('type')
        if job_type and job_type != 'All':
            qs = qs.filter(type=job_type)

        total = qs.count()
        jobs = qs[offset:offset + limit]

        return Response({
            'jobs': JobSerializer(jobs, many=True).data,
            'total': total,
        })


class JobsByUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, userId):
        jobs = Job.objects.filter(posted_by_id=userId).select_related('posted_by')
        return Response(JobSerializer(jobs, many=True).data)


class JobDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            job = Job.objects.select_related('posted_by').get(pk=id)
        except (Job.DoesNotExist, ValueError):
            return Response({'detail': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(JobSerializer(job).data)

    def delete(self, request, id):
        try:
            job = Job.objects.get(pk=id)
        except (Job.DoesNotExist, ValueError):
            return Response({'detail': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)

        if job.posted_by_id != request.user.pk:
            return Response({'detail': 'You can only delete your own jobs'}, status=status.HTTP_403_FORBIDDEN)

        job.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
