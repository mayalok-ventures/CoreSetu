from django.urls import path

from . import views

urlpatterns = [
    path('', views.JobListCreateView.as_view()),
    path('user/<str:userId>', views.JobsByUserView.as_view()),
    path('<int:id>', views.JobDetailView.as_view()),
]
