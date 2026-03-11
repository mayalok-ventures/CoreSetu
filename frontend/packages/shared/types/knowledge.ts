import { User } from './user';

export interface Video {
    id: string;
    title: string;
    description: string;
    videoUrl: string;
    thumbnailUrl: string;
    author: User;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    duration: number;
    tags: string[];
    visibility: string;
    createdAt: string;
    updatedAt: string;
    likedByUser?: boolean;
}

export interface VideoComment {
    id: string;
    content: string;
    author: User;
    likeCount: number;
    createdAt: string;
}

export interface VideosResponse {
    videos: Video[];
    total: number;
}

export interface VideoCommentsResponse {
    comments: VideoComment[];
    total: number;
}