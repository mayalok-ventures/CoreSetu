import { User } from './user';

export interface Notification {
    id: string;
    recipient: string;
    sender: User;
    type: 'post_like' | 'post_comment' | 'video_like' | 'video_comment' | 'connect_request' | 'connect_accepted' | 'follow_request' | 'subscribe';
    message: string;
    postId?: string;
    videoId?: string;
    relationshipId?: string;
    read: boolean;
    createdAt: string;
}

export interface NotificationsResponse {
    notifications: Notification[];
    total: number;
    unreadCount: number;
}
