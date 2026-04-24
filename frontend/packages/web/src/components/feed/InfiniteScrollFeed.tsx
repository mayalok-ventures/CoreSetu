import React, { useRef, useEffect, useCallback } from 'react';
import { Post, FeedType } from '@shared/types/feed';
import PostCardSkeleton from './PostCardSkeleton';

interface InfiniteScrollFeedProps {
    posts: Post[];
    isLoading: boolean;
    isFetchingNextPage: boolean;
    hasNextPage: boolean;
    fetchNextPage: () => void;
    renderPost: (post: Post) => React.ReactNode;
    emptyMessage?: string;
    emptyCta?: React.ReactNode;
}

const InfiniteScrollFeed: React.FC<InfiniteScrollFeedProps> = ({
    posts,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    renderPost,
    emptyMessage = 'No posts to show. Follow companies and recruiters to see their updates here.',
    emptyCta,
}) => {
    const sentinelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
                    fetchNextPage();
                }
            },
            { rootMargin: '200px' }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    // Initial loading
    if (isLoading && posts.length === 0) {
        return (
            <div className="space-y-0">
                <PostCardSkeleton />
                <PostCardSkeleton />
                <PostCardSkeleton />
            </div>
        );
    }

    // Empty state
    if (!isLoading && posts.length === 0) {
        return (
            <div className="text-center py-20 px-6">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                    <svg className="w-8 h-8 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                    </svg>
                </div>
                <p className="text-sm text-stone-500 max-w-xs mx-auto leading-relaxed">{emptyMessage}</p>
                {emptyCta && <div className="mt-6">{emptyCta}</div>}
            </div>
        );
    }

    return (
        <div>
            {/* Posts */}
            {posts.map(post => (
                <div key={post.id} className="animate-fade-in">
                    {renderPost(post)}
                </div>
            ))}

            {/* Loading more skeletons */}
            {isFetchingNextPage && (
                <div className="space-y-0">
                    <PostCardSkeleton />
                    <PostCardSkeleton />
                    <PostCardSkeleton />
                </div>
            )}

            {/* Sentinel for infinite scroll */}
            <div ref={sentinelRef} className="h-1" />

            {/* End of feed */}
            {!hasNextPage && posts.length > 0 && (
                <div className="text-center py-12 px-6">
                    <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-stone-100 flex items-center justify-center">
                        <svg className="w-5 h-5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <p className="text-sm font-medium text-stone-500">You&apos;re up to date.</p>
                    <p className="text-xs text-stone-400 mt-1">Check back later for new opportunities.</p>
                </div>
            )}
        </div>
    );
};

export default InfiniteScrollFeed;
