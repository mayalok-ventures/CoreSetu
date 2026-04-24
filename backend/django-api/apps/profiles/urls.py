from django.urls import path
from . import views

urlpatterns = [
    path('me/resume/status/', views.ResumeStatusView.as_view(), name='resume-status'),
    path('me/resume/generate/', views.GenerateResumeView.as_view(), name='resume-generate'),
    path('me/<str:profile_type>/', views.MeProfileView.as_view(), name='me-profile'),
    path('<str:username>/', views.PublicProfileView.as_view(), name='public-profile'),
]
