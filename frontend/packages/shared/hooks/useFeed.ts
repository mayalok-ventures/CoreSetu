// frontend/packages/shared/hooks/useFeed.ts
import { useState, useEffect, useCallback } from 'react';
import { feedApi } from '../lib/api-client';
import { Post } from '../types/feed';

export const useFeed = (initialPage = 1, limit = 10) => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [page, setPage] = useState(initialPage);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const loadFeed = async (pageNum: number, refresh = false) => {
        setLoading(true);
        try {
            const res = await feedApi.getFeed(pageNum, limit);
            const newPosts = res.data.posts;
            setPosts(prev => refresh ? newPosts : [...prev, ...newPosts]);
            setHasMore(newPosts.length === limit);
        } catch (error) {
            console.error('Failed to load feed', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const refresh = useCallback(() => {
        setRefreshing(true);
        setPage(1);
        loadFeed(1, true);
    }, []);

    const loadMore = useCallback(() => {
        if (!loading && hasMore) {
            setPage(prev => prev + 1);
        }
    }, [loading, hasMore]);

    useEffect(() => {
        loadFeed(page, page === 1);
    }, [page]);

    const updatePostInState = (postId: string, updates: Partial<Post>) => {
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updates } : p));
    };

    const likePost = async (postId: string) => {
        try {
            await feedApi.likePost(postId);
            updatePostInState(postId, { likedByUser: true, likeCount: posts.find(p => p.id === postId)!.likeCount + 1 });
        } catch (error) {
            console.error('Failed to like post', error);
        }
    };

    const unlikePost = async (postId: string) => {
        try {
            await feedApi.unlikePost(postId);
            updatePostInState(postId, { likedByUser: false, likeCount: posts.find(p => p.id === postId)!.likeCount - 1 });
        } catch (error) {
            console.error('Failed to unlike post', error);
        }
    };

    const savePost = async (postId: string) => {
        try {
            await feedApi.savePost(postId);
            updatePostInState(postId, { savedByUser: true });
        } catch (error) {
            console.error('Failed to save post', error);
        }
    };

    const unsavePost = async (postId: string) => {
        try {
            await feedApi.unsavePost(postId);
            updatePostInState(postId, { savedByUser: false });
        } catch (error) {
            console.error('Failed to unsave post', error);
        }
    };

    const addComment = async (postId: string, content: string) => {
        try {
            const res = await feedApi.addComment(postId, content);
            // Optionally update comment count
            updatePostInState(postId, { commentCount: posts.find(p => p.id === postId)!.commentCount + 1 });
            return res.data;
        } catch (error) {
            console.error('Failed to add comment', error);
        }
    };

    return {
        posts,
        loading,
        refreshing,
        hasMore,
        refresh,
        loadMore,
        likePost,
        unlikePost,
        savePost,
        unsavePost,
        addComment,
    };
};