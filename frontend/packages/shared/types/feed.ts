// frontend/packages/shared/types/feed.ts
import { User } from './user';
export type { User };

export interface Post {
    id: string;
    content: string;
    mediaUrls: string[];
    author: User;
    likeCount: number;
    commentCount: number;
    createdAt: string; // ISO date
    updatedAt: string;
    likedByUser?: boolean;
    savedByUser?: boolean;
}

export interface Comment {
    id: string;
    content: string;
    author: User;
    createdAt: string;
    replyTo?: any; // can be id or populated object
    likes?: string[];
    likeCount?: number;
}

export interface Like {
    id: string;
    user: User;
    postId: string;
}

export interface FeedResponse {
    posts: Post[];
    total: number;
}

export interface CommentsResponse {
    comments: Comment[];
    total: number;
}