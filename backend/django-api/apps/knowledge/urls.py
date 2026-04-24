from django.urls import path

from . import views

urlpatterns = [
    path('videos', views.VideoListCreateView.as_view()),
    path('videos/<int:id>', views.VideoDetailView.as_view()),
    path('videos/<int:id>/like', views.VideoLikeView.as_view()),
    path('videos/<int:id>/comments', views.VideoCommentListCreateView.as_view()),
    path('videos/<int:id>/suggestions', views.VideoSuggestionsView.as_view()),
    path('comments/<int:id>', views.CommentDeleteView.as_view()),
]
