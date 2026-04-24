import axios from 'axios';
import { Post, Comment, FeedResponse, LegacyFeedResponse, CommentsResponse, FeedType, PostInsight, UserMini } from '../types/feed';
import { Video, VideoComment, VideosResponse, VideoCommentsResponse } from '../types/knowledge';
import { Notification, NotificationsResponse } from '../types/notification';
import { Conversation, Message, MessagesResponse, MessageRequest, Poll, SavedReply, AutoReplyConfig, MessagingPrivacy, MessagingAnalytics } from '../types/chat';

const getBaseURL = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return 'https://coresetu.com/api';
  }
  return 'http://localhost:4000';
};

export const apiClient = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 429 && !error.config.__retried) {
      error.config.__retried = true;
      await new Promise(resolve => setTimeout(resolve, 2000));
      return apiClient(error.config);
    }
    if (error.code === 'ECONNABORTED') {
      // Request timeout — backend not reachable
    }
    return Promise.reject(error);
  }
);

export const setAuthToken = (token?: string | null) => {
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

// ─── FEED API ────────────────────────────────────────────────────────

export const feedApi = {
  // New typed feeds
  getHomeFeed: (page = 1, pageSize = 10) =>
    apiClient.get<FeedResponse>('/feed/home', { params: { page, page_size: pageSize } }),

  getFollowingFeed: (page = 1, pageSize = 10) =>
    apiClient.get<FeedResponse>('/feed/following', { params: { page, page_size: pageSize } }),

  getSavedFeed: (page = 1, pageSize = 10) =>
    apiClient.get<FeedResponse>('/feed/saved', { params: { page, page_size: pageSize } }),

  getRecommendedFeed: (page = 1, pageSize = 10) =>
    apiClient.get<FeedResponse>('/feed/recommended', { params: { page, page_size: pageSize } }),

  getTypedFeed: (type: FeedType, page = 1, pageSize = 10) => {
    const endpoints: Record<FeedType, string> = {
      home: '/feed/home',
      following: '/feed/following',
      saved: '/feed/saved',
      recommended: '/feed/recommended',
    };
    return apiClient.get<FeedResponse>(endpoints[type], { params: { page, page_size: pageSize } });
  },

  // Legacy feed (backward compatibility)
  getFeed: (page = 1, limit = 10) =>
    apiClient.get<LegacyFeedResponse>('/feed/posts', { params: { page, limit } }),

  // Post CRUD
  getPost: (postId: string) =>
    apiClient.get<Post>(`/feed/posts/${postId}`),

  createPost: (data: {
    content: string;
    postType?: string;
    title?: string;
    mediaUrls?: string[];
    skillsTagged?: string[];
    usersTagged?: string[];
    location?: string;
    allowComments?: boolean;
    scheduledAt?: string;
    collaboratorIds?: string[];
    tags?: string[];
  }) =>
    apiClient.post<Post>('/feed/posts', data),

  updatePost: (postId: string, data: { content?: string; mediaUrls?: string[]; title?: string; skillsTagged?: string[] }) =>
    apiClient.put<Post>(`/feed/posts/${postId}`, data),

  deletePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}`),

  searchPosts: (query: string) =>
    apiClient.get<{ posts: any[] }>(`/feed/search`, { params: { q: query } }),

  // Post actions
  archivePost: (postId: string) =>
    apiClient.post<{ isArchived: boolean }>(`/feed/posts/${postId}/archive`),

  toggleSave: (postId: string) =>
    apiClient.post<{ is_saved: boolean }>(`/feed/posts/${postId}/toggle-save`),

  markNotInterested: (postId: string, reason?: string) =>
    apiClient.post(`/feed/posts/${postId}/not-interested`, { reason }),

  reportPost: (postId: string, reason: string) =>
    apiClient.post(`/feed/posts/${postId}/report`, { reason }),

  trackView: (postId: string) =>
    apiClient.post(`/feed/posts/${postId}/view`),

  getInsights: (postId: string) =>
    apiClient.get<PostInsight>(`/feed/posts/${postId}/insights`),

  // Legacy like/save (kept for backward compatibility)
  likePost: (postId: string) =>
    apiClient.post(`/feed/posts/${postId}/like`),

  unlikePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}/like`),

  savePost: (postId: string) =>
    apiClient.post(`/feed/posts/${postId}/save`),

  unsavePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}/save`),

  // Comments
  getComments: (postId: string, page = 1, limit = 20) =>
    apiClient.get<CommentsResponse>(`/feed/posts/${postId}/comments`, { params: { page, limit } }),

  addComment: (postId: string, content: string, replyTo?: string) =>
    apiClient.post<Comment>(`/feed/posts/${postId}/comments`, { content, replyTo }),

  deleteComment: (commentId: string) =>
    apiClient.delete(`/feed/comments/${commentId}`),

  pinComment: (commentId: string) =>
    apiClient.post<{ isPinned: boolean }>(`/feed/comments/${commentId}/pin`),

  likeComment: (commentId: string) =>
    apiClient.post(`/feed/comments/${commentId}/like`),

  unlikeComment: (commentId: string) =>
    apiClient.delete(`/feed/comments/${commentId}/like`),

  // Suggestions
  getSuggestedUsers: () =>
    apiClient.get<UserMini[]>('/feed/suggestions/users'),

  getSuggestedPosts: () =>
    apiClient.get<Post[]>('/feed/suggestions/posts'),
};

// ─── PROFILE API ─────────────────────────────────────────────────────

export const profileApi = {
  getProfile: () =>
    apiClient.get('/users/me'),

  updateProfile: (data: any) =>
    apiClient.put('/users/me', data),

  deleteAccount: () =>
    apiClient.delete('/users/me'),

  downloadUserData: () =>
    apiClient.get('/users/me/data'),

  linkToOrganization: (organizationId: string, orgName?: string) =>
    apiClient.put('/users/organizations/link', { organizationId, orgName }),

  updateMemberStatus: (orgId: string, membershipId: string, status: 'verified' | 'rejected') =>
    apiClient.put(`/users/organizations/${orgId}/members/${membershipId}/status`, { status }),

  getMyMemberships: () =>
    apiClient.get('/users/me/memberships'),

  getOrgMembers: () =>
    apiClient.get('/users/organizations/members'),

  getPublicOrgMembers: (id: string) =>
    apiClient.get(`/users/${id}/organization-members`),

  removeOrgMember: (orgId: string, membershipId: string) =>
    apiClient.delete(`/users/organizations/${orgId}/members/${membershipId}`),
};

// ─── KNOWLEDGE API ───────────────────────────────────────────────────

export const knowledgeApi = {
  getVideos: (page = 1, limit = 12, search?: string, tag?: string) =>
    apiClient.get<VideosResponse>('/knowledge/videos', { params: { page, limit, search, tag } }),

  getVideo: (videoId: string) =>
    apiClient.get<Video>(`/knowledge/videos/${videoId}`),

  getSuggestions: (videoId: string, limit = 10) =>
    apiClient.get<any[]>(`/knowledge/videos/${videoId}/suggestions`, { params: { limit } }),

  uploadVideo: (data: { title: string; description?: string; videoUrl: string; thumbnailUrl?: string; duration?: number; tags?: string[] }) =>
    apiClient.post<Video>('/knowledge/videos', data),

  updateVideo: (videoId: string, data: { title?: string; description?: string; tags?: string[] }) =>
    apiClient.put<Video>(`/knowledge/videos/${videoId}`, data),

  deleteVideo: (videoId: string) =>
    apiClient.delete(`/knowledge/videos/${videoId}`),

  likeVideo: (videoId: string) =>
    apiClient.post(`/knowledge/videos/${videoId}/like`),

  unlikeVideo: (videoId: string) =>
    apiClient.delete(`/knowledge/videos/${videoId}/like`),

  getVideoComments: (videoId: string, page = 1, limit = 20) =>
    apiClient.get<VideoCommentsResponse>(`/knowledge/videos/${videoId}/comments`, { params: { page, limit } }),

  addVideoComment: (videoId: string, content: string) =>
    apiClient.post<VideoComment>(`/knowledge/videos/${videoId}/comments`, { content }),

  deleteVideoComment: (commentId: string) =>
    apiClient.delete(`/knowledge/comments/${commentId}`),
};

// ─── JOBS API ────────────────────────────────────────────────────────

export const jobsApi = {
  getJobs: (page = 1, limit = 20, search?: string, type?: string) =>
    apiClient.get<{ jobs: any[], total: number }>('/jobs', { params: { page, limit, search, type } }),

  getJob: (jobId: string) =>
    apiClient.get<any>(`/jobs/${jobId}`),

  createJob: (data: { title: string; companyName: string; companyLogo?: string; location: string; type: string; salary?: string; tags?: string[]; description: string }) =>
    apiClient.post<any>('/jobs', data),

  deleteJob: (jobId: string) =>
    apiClient.delete(`/jobs/${jobId}`),

  getJobsByUser: (userId: string) =>
    apiClient.get<any[]>(`/jobs/user/${userId}`),
};

// ─── NOTIFICATION API ────────────────────────────────────────────────

export const notificationApi = {
    getNotifications: (page = 1, limit = 20) =>
        apiClient.get<NotificationsResponse>('/notifications', { params: { page, limit } }),

    getUnreadCount: () =>
        apiClient.get<{ count: number }>('/notifications/unread-count'),

    markAsRead: (notificationId: string) =>
        apiClient.put(`/notifications/${notificationId}/read`),

    markAllAsRead: () =>
        apiClient.put('/notifications/read-all'),
};

// ─── USER SEARCH API ─────────────────────────────────────────────────

export const userSearchApi = {
    searchUsers: (q: string, page = 1, limit = 20) =>
        apiClient.get<{ users: any[], total: number }>('/users/search', { params: { q, page, limit } }),
};

// ─── CHAT API ────────────────────────────────────────────────────────

export const chatApi = {
    // Conversations
    getConversations: () =>
        apiClient.get<Conversation[]>('/chat/conversations'),
    getConversation: (id: string) =>
        apiClient.get<Conversation>(`/chat/conversations/${id}`),
    createConversation: (data: { type?: string; name?: string; description?: string; memberIds: string[] }) =>
        apiClient.post<Conversation>('/chat/conversations', data),
    updateConversation: (conversationId: string, data: { name?: string; description?: string; avatar?: string; adminOnlyMessages?: boolean }) =>
        apiClient.put(`/chat/conversations/${conversationId}`, data),
    deleteConversation: (conversationId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}`),
    leaveConversation: (conversationId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/leave`),

    // Conversation prefs
    togglePin: (conversationId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/pin`),
    toggleMute: (conversationId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/mute`),
    toggleStar: (conversationId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/star`),
    toggleArchive: (conversationId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/archive`),

    // Participants
    addMember: (conversationId: string, memberId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/members/${memberId}`),
    removeMember: (conversationId: string, memberId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/members/${memberId}`),
    addAdmin: (conversationId: string, adminId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/admins`, { adminId }),
    removeAdmin: (conversationId: string, adminId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/admins/${adminId}`),

    // Messages
    getMessages: (conversationId: string, page = 1, limit = 50) =>
        apiClient.get<MessagesResponse>(`/chat/conversations/${conversationId}/messages`, { params: { page, limit } }),
    sendMessage: (conversationId: string, data: { content?: string; type?: string; fileUrl?: string; fileName?: string; fileSize?: number; metadata?: Record<string, any>; replyToId?: string; mediaDurationSeconds?: number; linkUrl?: string }) =>
        apiClient.post<Message>(`/chat/conversations/${conversationId}/messages`, data),
    getPinnedMessages: (conversationId: string) =>
        apiClient.get<Message[]>(`/chat/conversations/${conversationId}/messages/pinned`),
    searchMessages: (conversationId: string, query: string) =>
        apiClient.get<Message[]>(`/chat/conversations/${conversationId}/messages/search`, { params: { q: query } }),
    getSharedFiles: (conversationId: string) =>
        apiClient.get<Message[]>(`/chat/conversations/${conversationId}/shared-files`),

    // Message actions
    editMessage: (messageId: string, content: string) =>
        apiClient.patch<Message>(`/chat/messages/${messageId}`, { content }),
    deleteMessage: (messageId: string) =>
        apiClient.delete(`/chat/messages/${messageId}`),
    pinMessage: (messageId: string) =>
        apiClient.post<{ isPinned: boolean }>(`/chat/messages/${messageId}/pin`),
    reactToMessage: (messageId: string, emoji: string) =>
        apiClient.post(`/chat/messages/${messageId}/react`, { emoji }),
    forwardMessage: (messageId: string, conversationId: string) =>
        apiClient.post(`/chat/messages/${messageId}/forward`, { conversationId }),
    markMessageAsRead: (messageId: string) =>
        apiClient.put(`/chat/messages/${messageId}/read`),
    markConversationAsRead: (conversationId: string) =>
        apiClient.put(`/chat/conversations/${conversationId}/read`),
    getUnreadCount: (conversationId: string) =>
        apiClient.get<{ count: number }>(`/chat/conversations/${conversationId}/unread-count`),

    // Message requests
    getMessageRequests: () =>
        apiClient.get<MessageRequest[]>('/chat/requests'),
    createMessageRequest: (toUserId: string, message: string) =>
        apiClient.post('/chat/requests', { toUserId, message }),
    acceptMessageRequest: (requestId: string) =>
        apiClient.post<Conversation>(`/chat/requests/${requestId}/accept`),
    declineMessageRequest: (requestId: string) =>
        apiClient.post(`/chat/requests/${requestId}/decline`),
    blockMessageRequest: (requestId: string) =>
        apiClient.post(`/chat/requests/${requestId}/block`),

    // Polls
    createPoll: (conversationId: string, question: string, options: string[]) =>
        apiClient.post(`/chat/conversations/${conversationId}/polls`, { question, options }),
    getPolls: (conversationId: string) =>
        apiClient.get<Poll[]>(`/chat/conversations/${conversationId}/polls`),
    votePoll: (pollId: string, optionId: string) =>
        apiClient.post(`/chat/polls/${pollId}/vote`, { optionId }),
    closePoll: (pollId: string) =>
        apiClient.post(`/chat/polls/${pollId}/close`),

    // Saved replies
    getSavedReplies: () =>
        apiClient.get<SavedReply[]>('/chat/saved-replies'),
    createSavedReply: (title: string, body: string) =>
        apiClient.post<SavedReply>('/chat/saved-replies', { title, body }),
    updateSavedReply: (id: string, title: string, body: string) =>
        apiClient.patch<SavedReply>(`/chat/saved-replies/${id}`, { title, body }),
    deleteSavedReply: (id: string) =>
        apiClient.delete(`/chat/saved-replies/${id}`),

    // Auto reply
    getAutoReply: () =>
        apiClient.get<AutoReplyConfig>('/chat/auto-reply'),
    setAutoReply: (data: { isActive: boolean; message: string; activeFrom?: string; activeUntil?: string }) =>
        apiClient.put('/chat/auto-reply', data),
    deleteAutoReply: () =>
        apiClient.delete('/chat/auto-reply'),

    // Privacy
    getPrivacy: () =>
        apiClient.get<MessagingPrivacy>('/chat/privacy'),
    setPrivacy: (data: { whoCanMessage?: string; showActiveStatus?: boolean; showReadReceipts?: boolean }) =>
        apiClient.put('/chat/privacy', data),

    // Analytics
    getAnalytics: () =>
        apiClient.get<MessagingAnalytics>('/chat/analytics'),
};
