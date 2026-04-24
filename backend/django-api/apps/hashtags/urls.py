from django.urls import path

from . import views

urlpatterns = [
    path('', views.CreateHashtagView.as_view()),
    path('trending', views.TrendingHashtagsView.as_view()),
    path('search', views.SearchHashtagsView.as_view()),
    path('<str:tag>', views.HashtagDetailView.as_view()),
]
