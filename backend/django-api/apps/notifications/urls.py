from django.urls import path

from . import views

urlpatterns = [
    path('', views.NotificationListView.as_view()),
    path('unread-count', views.UnreadCountView.as_view()),
    path('read-all', views.MarkAllAsReadView.as_view()),
    path('<int:id>/read', views.MarkAsReadView.as_view()),
]
