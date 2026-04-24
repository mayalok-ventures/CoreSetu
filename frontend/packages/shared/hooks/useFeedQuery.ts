import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { feedApi } from '../lib/api-client';
import { FeedType, Post, FeedResponse, PostInsight, UserMini } from '../types/feed';

// ─── FEED QUERIES ────────────────────────────────────────────────────

export function useFeedQuery(feedType: FeedType) {
    return useInfiniteQuery({
        queryKey: ['feed', feedType],
        queryFn: async ({ pageParam = 1 }) => {
            const res = await feedApi.getTypedFeed(feedType, pageParam, 10);
            return res.data;
        },
        getNextPageParam: (lastPage: FeedResponse) =>
            lastPage.pagination.has_next
                ? lastPage.pagination.page + 1
                : undefined,
        initialPageParam: 1,
        staleTime: 1000 * 60 * 5, // 5 min
    });
}

export function usePostQuery(postId: string) {
    return useQuery({
        queryKey: ['post', postId],
        queryFn: async () => {
            const res = await feedApi.getPost(postId);
            return res.data;
        },
        enabled: !!postId,
    });
}

export function usePostInsights(postId: string) {
    return useQuery({
        queryKey: ['post-insights', postId],
        queryFn: async () => {
            const res = await feedApi.getInsights(postId);
            return res.data as PostInsight;
        },
        enabled: !!postId,
    });
}

export function useSuggestedUsers() {
    return useQuery({
        queryKey: ['suggested-users'],
        queryFn: async () => {
            const res = await feedApi.getSuggestedUsers();
            return res.data as UserMini[];
        },
        staleTime: 1000 * 60 * 10, // 10 min
    });
}

// ─── MUTATIONS ───────────────────────────────────────────────────────

export function useToggleSave() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (postId: string) => feedApi.toggleSave(postId),
        onMutate: async (postId) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['feed'] });
            // Snapshot previous data for rollback
            const previousData = queryClient.getQueriesData({ queryKey: ['feed'] });
            // Optimistic update — toggle savedByUser across all feed caches
            queryClient.setQueriesData({ queryKey: ['feed'] }, (old: any) => {
                if (!old?.pages) return old;
                return {
                    ...old,
                    pages: old.pages.map((page: FeedResponse) => ({
                        ...page,
                        data: page.data.map((post: Post) =>
                            post.id === postId
                                ? {
                                    ...post,
                                    savedByUser: !post.savedByUser,
                                    saveCount: post.savedByUser
                                        ? Math.max(0, (post.saveCount || 0) - 1)
                                        : (post.saveCount || 0) + 1,
                                }
                                : post
                        ),
                    })),
                };
            });
            return { previousData };
        },
        onError: (_err, _postId, context) => {
            // Rollback
            if (context?.previousData) {
                for (const [key, data] of context.previousData) {
                    queryClient.setQueryData(key, data);
                }
            }
        },
    });
}

export function useMarkNotInterested() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ postId, reason }: { postId: string; reason?: string }) =>
            feedApi.markNotInterested(postId, reason),
        onMutate: async ({ postId }) => {
            await queryClient.cancelQueries({ queryKey: ['feed'] });
            // Remove post from all feed caches
            queryClient.setQueriesData({ queryKey: ['feed'] }, (old: any) => {
                if (!old?.pages) return old;
                return {
                    ...old,
                    pages: old.pages.map((page: FeedResponse) => ({
                        ...page,
                        data: page.data.filter((post: Post) => post.id !== postId),
                    })),
                };
            });
        },
    });
}

export function useTrackView() {
    return useMutation({
        mutationFn: (postId: string) => feedApi.trackView(postId),
    });
}

export function useCreatePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: Parameters<typeof feedApi.createPost>[0]) =>
            feedApi.createPost(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['feed'] });
        },
    });
}

export function useDeletePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (postId: string) => feedApi.deletePost(postId),
        onMutate: async (postId) => {
            await queryClient.cancelQueries({ queryKey: ['feed'] });
            queryClient.setQueriesData({ queryKey: ['feed'] }, (old: any) => {
                if (!old?.pages) return old;
                return {
                    ...old,
                    pages: old.pages.map((page: FeedResponse) => ({
                        ...page,
                        data: page.data.filter((post: Post) => post.id !== postId),
                    })),
                };
            });
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['feed'] });
        },
    });
}

export function useArchivePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (postId: string) => feedApi.archivePost(postId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['feed'] });
        },
    });
}

export function usePinComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (commentId: string) => feedApi.pinComment(commentId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['comments'] });
        },
    });
}
