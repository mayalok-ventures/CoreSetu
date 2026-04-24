from rest_framework import serializers

from .models import Hashtag


class HashtagSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()

    class Meta:
        model = Hashtag
        fields = ['id', 'tag', 'count']

    def get_id(self, obj):
        return str(obj.pk)
