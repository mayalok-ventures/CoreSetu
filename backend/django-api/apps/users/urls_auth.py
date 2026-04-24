from django.urls import path

from . import views

urlpatterns = [
    path('register', views.RegisterView.as_view()),
    path('login', views.LoginView.as_view()),
    path('me', views.GetMeView.as_view()),
    path('logout', views.LogoutView.as_view()),
    path('google/token', views.GoogleTokenView.as_view()),
]
