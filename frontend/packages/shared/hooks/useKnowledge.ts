import { useState, useEffect, useCallback } from 'react';
import { knowledgeApi } from '../lib/api-client';
import { Video } from '../types/knowledge';

export const useKnowledge = (initialPage = 1, limit = 12) => {
    const [videos, setVideos] = useState<Video[]>([]);
    const [page, setPage] = useState(initialPage);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [tag, setTag] = useState('');

    const loadVideos = async (pageNum: number, refresh = false) => {
        setLoading(true);
        try {
            const res = await knowledgeApi.getVideos(pageNum, limit, search || undefined, tag || undefined);
            const newVideos = res.data.videos;
            setVideos(prev => refresh ? newVideos : [...prev, ...newVideos]);
            setHasMore(newVideos.length === limit);
        } catch (error) {
            console.error('Failed to load videos', error);
        } finally {
            setLoading(false);
        }
    };

    const refresh = useCallback(() => {
        setPage(1);
        loadVideos(1, true);
    }, [search, tag]);

    const loadMore = useCallback(() => {
        if (!loading && hasMore) {
            setPage(prev => prev + 1);
        }
    }, [loading, hasMore]);

    useEffect(() => {
        loadVideos(page, page === 1);
    }, [page]);

    useEffect(() => {
        setPage(1);
        loadVideos(1, true);
    }, [search, tag]);

    const likeVideo = async (videoId: string) => {
        try {
            await knowledgeApi.likeVideo(videoId);
            setVideos(prev => prev.map(v => v.id === videoId ? { ...v, likedByUser: true, likeCount: v.likeCount + 1 } : v));
        } catch (error) {
            console.error('Failed to like video', error);
        }
    };

    const unlikeVideo = async (videoId: string) => {
        try {
            await knowledgeApi.unlikeVideo(videoId);
            setVideos(prev => prev.map(v => v.id === videoId ? { ...v, likedByUser: false, likeCount: v.likeCount - 1 } : v));
        } catch (error) {
            console.error('Failed to unlike video', error);
        }
    };

    return {
        videos,
        loading,
        hasMore,
        search,
        tag,
        setSearch,
        setTag,
        refresh,
        loadMore,
        likeVideo,
        unlikeVideo,
    };
};
