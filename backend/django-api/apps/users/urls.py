from django.urls import path

from . import views

urlpatterns = [
    path('', views.UserMeView.as_view()),
    path('me', views.UserMeView.as_view()),
    path('me/data', views.UserMeDataView.as_view()),
    path('me/memberships', views.UserMembershipsView.as_view()),
    path('search', views.UserSearchView.as_view()),
    path('check-username', views.CheckUsernameView.as_view()),
    path('organizations/link', views.LinkOrganizationView.as_view()),
    path('organizations/members', views.OrganizationMembersView.as_view()),
    path('organizations/<str:org_id>/members/<int:membership_id>/status', views.UpdateMemberStatusView.as_view()),
    path('organizations/<str:org_id>/members/<int:membership_id>', views.RemoveOrganizationMemberView.as_view()),
    path('<str:id>', views.UserPublicProfileView.as_view()),
    path('<str:id>/organization-members', views.PublicOrganizationMembersView.as_view()),
]
