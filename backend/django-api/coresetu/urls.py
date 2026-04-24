from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

from apps.verification.api.views.profile_views import PublicTrustProfileView


def health_check(request):
    return JsonResponse({'status': 'ok'})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('health/', health_check),
    path('auth/', include('apps.users.urls_auth')),
    path('users/', include('apps.users.urls')),
    path('feed/', include('apps.feed.urls')),
    path('chat/', include('apps.messaging.urls')),
    path('relationships/', include('apps.relationships.urls')),
    path('notifications/', include('apps.notifications.urls')),
    path('hashtags/', include('apps.hashtags.urls')),
    path('jobs/', include('apps.jobs.urls')),
    path('knowledge/', include('apps.knowledge.urls')),
    path('upload/', include('apps.upload.urls')),
    path('profiles/', include('apps.profiles.urls')),
    path('api/verify/', include('apps.verification.urls')),
    path('api/profile/<str:username>/', PublicTrustProfileView.as_view(), name='public-trust-profile'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
