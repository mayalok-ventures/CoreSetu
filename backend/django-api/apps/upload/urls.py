from django.urls import path

from . import views

urlpatterns = [
    path('', views.ImageUploadView.as_view()),
    path('video', views.VideoUploadView.as_view()),
]
