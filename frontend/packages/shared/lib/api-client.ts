import axios from 'axios';
import { Post, Comment, FeedResponse, CommentsResponse } from '../types/feed';
import { Video, VideoComment, VideosResponse, VideoCommentsResponse } from '../types/knowledge';
import { Notification, NotificationsResponse } from '../types/notification';
import { Conversation, Message, MessagesResponse } from '../types/chat';

const getBaseURL = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return 'http://coreset-api-alb-2142716096.ap-south-1.elb.amazonaws.com';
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
    // If rate limited (429), retry once after 2s delay
    if (error?.response?.status === 429 && !error.config.__retried) {
      error.config.__retried = true;
      await new Promise(resolve => setTimeout(resolve, 2000));
      return apiClient(error.config);
    }
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout - backend not reachable');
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

// Feed API methods
export const feedApi = {
  getFeed: (page = 1, limit = 10) =>
    apiClient.get<FeedResponse>('/feed/posts', { params: { page, limit } }),

  getPost: (postId: string) =>
    apiClient.get<Post>(`/feed/posts/${postId}`),

  createPost: (data: { content: string; mediaUrls?: string[] }) =>
    apiClient.post<Post>('/feed/posts', data),

  updatePost: (postId: string, data: { content?: string; mediaUrls?: string[] }) =>
    apiClient.put<Post>(`/feed/posts/${postId}`, data),

  deletePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}`),

  searchPosts: (query: string) =>
    apiClient.get<{ posts: any[] }>(`/feed/search`, { params: { q: query } }),

  likePost: (postId: string) =>
    apiClient.post(`/feed/posts/${postId}/like`),

  unlikePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}/like`),

  getComments: (postId: string, page = 1, limit = 20) =>
    apiClient.get<CommentsResponse>(`/feed/posts/${postId}/comments`, { params: { page, limit } }),

  addComment: (postId: string, content: string, replyTo?: string) =>
    apiClient.post<Comment>(`/feed/posts/${postId}/comments`, { content, replyTo }),

  deleteComment: (commentId: string) =>
    apiClient.delete(`/feed/comments/${commentId}`),

  likeComment: (commentId: string) =>
    apiClient.post(`/feed/comments/${commentId}/like`),

  unlikeComment: (commentId: string) =>
    apiClient.delete(`/feed/comments/${commentId}/like`),

  savePost: (postId: string) =>
    apiClient.post(`/feed/posts/${postId}/save`),

  unsavePost: (postId: string) =>
    apiClient.delete(`/feed/posts/${postId}/save`),
};

// Profile API methods
export const profileApi = {
  getProfile: () =>
    apiClient.get('/users/me'),

  updateProfile: (data: any) =>
    apiClient.put('/users/me', data),

  deleteAccount: () =>
    apiClient.delete('/users/me'),

  downloadUserData: () =>
    apiClient.get('/users/me/data'),
};

// Knowledge API methods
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

// Jobs API methods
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

// Notification API methods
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

// User Search API methods
export const userSearchApi = {
    searchUsers: (q: string, page = 1, limit = 20) =>
        apiClient.get<{ users: any[], total: number }>('/users/search', { params: { q, page, limit } }),
};

// Chat API methods
export const chatApi = {
    getConversations: () =>
        apiClient.get<Conversation[]>('/chat/conversations'),

    getConversation: (id: string) =>
        apiClient.get<Conversation>(`/chat/conversations/${id}`),

    createConversation: (data: { type?: string; name?: string; description?: string; memberIds: string[] }) =>
        apiClient.post<Conversation>('/chat/conversations', data),

    getMessages: (conversationId: string, page = 1, limit = 50) =>
        apiClient.get<MessagesResponse>(`/chat/conversations/${conversationId}/messages`, { params: { page, limit } }),

    sendMessage: (conversationId: string, data: { content?: string; type?: string; fileUrl?: string; fileName?: string; fileSize?: number }) =>
        apiClient.post<Message>(`/chat/conversations/${conversationId}/messages`, data),

    addMember: (conversationId: string, memberId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/members/${memberId}`),

    removeMember: (conversationId: string, memberId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/members/${memberId}`),

    deleteMessage: (messageId: string) =>
        apiClient.delete(`/chat/messages/${messageId}`),

    markMessageAsRead: (messageId: string) =>
        apiClient.put(`/chat/messages/${messageId}/read`),

    markConversationAsRead: (conversationId: string) =>
        apiClient.put(`/chat/conversations/${conversationId}/read`),

    getUnreadCount: (conversationId: string) =>
        apiClient.get<{ count: number }>(`/chat/conversations/${conversationId}/unread-count`),

    leaveConversation: (conversationId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/leave`),

    deleteConversation: (conversationId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}`),

    updateConversation: (conversationId: string, data: { name?: string; description?: string; avatar?: string; adminOnlyMessages?: boolean }) =>
        apiClient.put(`/chat/conversations/${conversationId}`, data),

    addAdmin: (conversationId: string, adminId: string) =>
        apiClient.post(`/chat/conversations/${conversationId}/admins`, { adminId }),

    removeAdmin: (conversationId: string, adminId: string) =>
        apiClient.delete(`/chat/conversations/${conversationId}/admins/${adminId}`),
};
