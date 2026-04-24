from django.urls import path

from . import views

urlpatterns = [
    # Feed endpoints
    path('home', views.HomeFeedView.as_view()),
    path('following', views.FollowingFeedView.as_view()),
    path('saved', views.SavedFeedView.as_view()),
    path('recommended', views.RecommendedFeedView.as_view()),
    path('suggestions/users', views.SuggestedUsersView.as_view()),
    path('suggestions/posts', views.SuggestedPostsView.as_view()),

    # Posts CRUD
    path('posts', views.PostListCreateView.as_view()),
    path('posts/user/<int:userId>', views.UserPostsView.as_view()),
    path('posts/<int:id>', views.PostDetailView.as_view()),
    path('search', views.SearchPostsView.as_view()),

    # Post actions
    path('posts/<int:id>/archive', views.ArchivePostView.as_view()),
    path('posts/<int:id>/toggle-save', views.ToggleSaveView.as_view()),
    path('posts/<int:id>/not-interested', views.NotInterestedView.as_view()),
    path('posts/<int:id>/report', views.ReportPostView.as_view()),
    path('posts/<int:id>/view', views.TrackViewView.as_view()),
    path('posts/<int:id>/insights', views.PostInsightsView.as_view()),

    # Likes
    path('posts/<int:id>/like', views.PostLikeView.as_view()),

    # Saves
    path('posts/<int:id>/save', views.PostSaveView.as_view()),

    # Comments
    path('posts/<int:id>/comments', views.PostCommentListCreateView.as_view()),
    path('user-comments', views.UserCommentsView.as_view()),
    path('comments/<int:id>', views.CommentDeleteView.as_view()),
    path('comments/<int:id>/pin', views.PinCommentView.as_view()),
    path('comments/<int:id>/like', views.CommentLikeView.as_view()),
]
