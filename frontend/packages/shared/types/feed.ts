import { User } from './user';
export type { User };

// ─── ENUMS / UNION TYPES ─────────────────────────────────────────────

export type TrustTier = 'silver' | 'gold' | 'apex';
export type PostType = 'job_listing' | 'achievement' | 'portfolio' | 'video_pitch' | 'company_update' | 'institution_update';
export type UserRole = 'jobseeker' | 'company' | 'college' | 'creator';
export type FeedType = 'home' | 'following' | 'saved' | 'recommended';

// ─── CORE INTERFACES ─────────────────────────────────────────────────

export interface UserMini {
    id: string;
    name?: string;
    username?: string;
    avatar?: string;
    headline?: string;
    profileType?: UserRole;
    trustLevel?: TrustTier;
    trustScore?: number;
}

export interface PostMedia {
    url: string;
    type: 'image' | 'video';
    order: number;
    altText?: string;
}

export interface Post {
    id: string;
    content: string;
    postType?: PostType;
    title?: string;
    mediaUrls: string[];
    author: User;
    likeCount: number;
    commentCount: number;
    viewCount: number;
    saveCount: number;
    applyCount: number;
    skillsTagged?: string[];
    usersTagged?: string[];
    location?: string;
    isArchived?: boolean;
    allowComments?: boolean;
    hashtags?: string[];
    createdAt: string;
    updatedAt: string;
    likedByUser?: boolean;
    savedByUser?: boolean;
    userIsFollowingAuthor?: boolean;
}

export interface Comment {
    id: string;
    content: string;
    author: User;
    createdAt: string;
    replyTo?: any;
    likes?: string[];
    likeCount?: number;
    isPinned?: boolean;
}

export interface Like {
    id: string;
    user: User;
    postId: string;
}

export interface FeedResponse {
    success: boolean;
    data: Post[];
    pagination: {
        page: number;
        total: number;
        has_next: boolean;
    };
}

// Legacy format (kept for backward compatibility with existing useFeed hook)
export interface LegacyFeedResponse {
    posts: Post[];
    total: number;
}

export interface CommentsResponse {
    comments: Comment[];
    total: number;
}

export interface PostInsight {
    total_views: number;
    unique_viewers: number;
    saves: number;
    applications: number;
    shares: number;
    comments_count: number;
    performance_vs_avg: number;
}