from django.urls import path

from . import views

urlpatterns = [
    # Conversations
    path('conversations', views.ConversationListCreateView.as_view()),
    path('conversations/<int:id>', views.ConversationDetailView.as_view()),
    path('conversations/<int:id>/leave', views.LeaveConversationView.as_view()),

    # Conversation prefs
    path('conversations/<int:id>/pin', views.PinConversationView.as_view()),
    path('conversations/<int:id>/mute', views.MuteConversationView.as_view()),
    path('conversations/<int:id>/star', views.StarConversationView.as_view()),
    path('conversations/<int:id>/archive', views.ArchiveConversationView.as_view()),

    # Participants
    path('conversations/<int:id>/members/<str:memberId>', views.MemberView.as_view()),
    path('conversations/<int:id>/admins', views.AddAdminView.as_view()),
    path('conversations/<int:id>/admins/<str:adminId>', views.RemoveAdminView.as_view()),

    # Messages
    path('conversations/<int:id>/messages', views.MessageListCreateView.as_view()),
    path('conversations/<int:id>/messages/pinned', views.PinnedMessagesView.as_view()),
    path('conversations/<int:id>/messages/search', views.SearchMessagesView.as_view()),
    path('conversations/<int:id>/shared-files', views.SharedFilesView.as_view()),
    path('conversations/<int:id>/unread-count', views.UnreadCountView.as_view()),
    path('conversations/<int:id>/read', views.MarkConversationReadView.as_view()),

    # Message actions
    path('messages/<int:id>', views.MessageActionView.as_view()),
    path('messages/<int:id>/pin', views.PinMessageView.as_view()),
    path('messages/<int:id>/react', views.ReactToMessageView.as_view()),
    path('messages/<int:id>/forward', views.ForwardMessageView.as_view()),
    path('messages/<int:id>/read', views.MarkMessageReadView.as_view()),

    # Message requests
    path('requests', views.MessageRequestListCreateView.as_view()),
    path('requests/<int:id>/accept', views.AcceptMessageRequestView.as_view()),
    path('requests/<int:id>/decline', views.DeclineMessageRequestView.as_view()),
    path('requests/<int:id>/block', views.BlockMessageRequestView.as_view()),

    # Polls
    path('conversations/<int:id>/polls', views.PollListCreateView.as_view()),
    path('polls/<int:id>/vote', views.PollVoteView.as_view()),
    path('polls/<int:id>/close', views.PollCloseView.as_view()),

    # Saved replies
    path('saved-replies', views.SavedReplyListCreateView.as_view()),
    path('saved-replies/<int:id>', views.SavedReplyDetailView.as_view()),

    # Auto reply
    path('auto-reply', views.AutoReplyView.as_view()),

    # Privacy
    path('privacy', views.PrivacyView.as_view()),

    # Analytics
    path('analytics', views.AnalyticsView.as_view()),
]
