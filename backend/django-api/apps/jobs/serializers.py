from rest_framework import serializers

from .models import Job


class JobSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    company = serializers.SerializerMethodField()
    companyName = serializers.CharField(source='company_name')
    companyLogo = serializers.URLField(source='company_logo', required=False, allow_blank=True)
    postedBy = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Job
        fields = [
            'id', 'title', 'companyName', 'companyLogo', 'location', 'type',
            'salary', 'tags', 'description', 'postedBy', 'applicants',
            'company', 'createdAt', 'updatedAt',
        ]
        read_only_fields = ['id', 'postedBy', 'company', 'createdAt', 'updatedAt']

    def get_id(self, obj):
        return str(obj.pk)

    def get_postedBy(self, obj):
        if obj.posted_by:
            return str(obj.posted_by_id)
        return None

    def get_company(self, obj):
        return {
            'name': obj.company_name,
            'logo': obj.company_logo or None,
            'id': str(obj.posted_by_id),
        }
