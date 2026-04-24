from django.urls import path

from . import views

urlpatterns = [
    path('', views.RelationshipListCreateView.as_view()),
    path('followers', views.FollowersView.as_view()),
    path('following', views.FollowingView.as_view()),
    path('pending-requests', views.PendingRequestsView.as_view()),
    path('status/<str:userId>', views.RelationshipStatusView.as_view()),
    path('<int:id>', views.RelationshipDetailView.as_view()),
    path('<str:userId>/follow', views.FollowUserView.as_view()),
    path('<str:userId>/connect', views.ConnectUserView.as_view()),
    path('<str:userId>/subscribe', views.SubscribeUserView.as_view()),
]
