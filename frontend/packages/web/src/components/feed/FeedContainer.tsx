import React, { useState, useMemo } from 'react';
import { FeedType, Post } from '@shared/types/feed';
import { useFeedQuery, useToggleSave, useMarkNotInterested, useTrackView, useDeletePost, useArchivePost } from '@shared/hooks/useFeedQuery';
import { feedApi } from '@shared/lib/api-client';
import { relationshipsApi } from '../../lib/relationships';
import PostCard from './PostCard';
import InfiniteScrollFeed from './InfiniteScrollFeed';
import PostInsightsDrawer from './PostInsights';
import { useRouter } from 'next/router';

interface FeedContainerProps {
    currentUser: any;
    onCreatePost?: () => void;
}

const FEED_TABS: { key: FeedType; label: string }[] = [
    { key: 'home', label: 'Home' },
    { key: 'following', label: 'Following' },
    { key: 'recommended', label: 'Discover' },
    { key: 'saved', label: 'Saved' },
];

const FeedContainer: React.FC<FeedContainerProps> = ({ currentUser, onCreatePost }) => {
    const [activeTab, setActiveTab] = useState<FeedType>('home');
    const [insightsPostId, setInsightsPostId] = useState<string | null>(null);
    const router = useRouter();

    const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useFeedQuery(activeTab);
    const toggleSaveMutation = useToggleSave();
    const notInterestedMutation = useMarkNotInterested();
    const trackViewMutation = useTrackView();
    const deletePostMutation = useDeletePost();
    const archiveMutation = useArchivePost();

    const posts = useMemo(() => {
        if (!data?.pages) return [];
        return data.pages.flatMap((page: any) => page.data || []);
    }, [data]);

    const handleSave = (postId: string) => {
        toggleSaveMutation.mutate(postId);
    };

    const handleComment = async (postId: string, content: string) => {
        const res = await feedApi.addComment(postId, content);
        return res.data;
    };

    const handleDelete = (postId: string) => {
        if (confirm('Are you sure you want to delete this post?')) {
            deletePostMutation.mutate(postId);
        }
    };

    const handleArchive = (postId: string) => {
        archiveMutation.mutate(postId);
    };

    const handleNotInterested = (postId: string) => {
        notInterestedMutation.mutate({ postId });
    };

    const handleFollow = async (userId: string) => {
        try {
            await relationshipsApi.followUser(userId);
        } catch {}
    };

    const emptyMessages: Record<FeedType, string> = {
        home: 'Your feed is empty. Follow companies, recruiters, and candidates to see their updates.',
        following: 'You\'re not following anyone yet. Explore and follow professionals to see their content.',
        recommended: 'No recommendations available right now. We\'re learning your preferences.',
        saved: 'You haven\'t saved any posts yet. Save posts to review them later.',
    };

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="sticky top-14 bg-white/90 backdrop-blur-md z-20 border-b border-stone-200/60">
                <div className="flex gap-1 px-4 py-2 overflow-x-auto scrollbar-hide">
                    {FEED_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`feed-tab whitespace-nowrap flex-shrink-0 ${activeTab === tab.key ? 'feed-tab-active' : 'feed-tab-inactive'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Feed */}
            <InfiniteScrollFeed
                posts={posts}
                isLoading={isLoading}
                isFetchingNextPage={isFetchingNextPage}
                hasNextPage={!!hasNextPage}
                fetchNextPage={fetchNextPage}
                emptyMessage={emptyMessages[activeTab]}
                emptyCta={
                    activeTab === 'home' ? (
                        <button
                            onClick={onCreatePost}
                            className="text-sm font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-5 py-2 rounded-full transition"
                        >
                            Share your first post
                        </button>
                    ) : (activeTab === 'following' ? (
                        <button
                            onClick={() => router.push('/jobs')}
                            className="text-sm font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-5 py-2 rounded-full transition"
                        >
                            Explore Opportunities
                        </button>
                    ) : undefined)
                }
                renderPost={(post: Post) => (
                    <PostCard
                        post={post}
                        currentUser={currentUser}
                        onSave={() => handleSave(post.id)}
                        onComment={handleComment}
                        onDelete={handleDelete}
                        onEdit={(id) => {/* handled by parent through editingPost state */}}
                        onArchive={handleArchive}
                        onNotInterested={handleNotInterested}
                        onViewInsights={setInsightsPostId}
                        onFollow={handleFollow}
                        onAuthorClick={(id) => router.push(`/profile/${id}`)}
                    />
                )}
            />

            {/* Post Insights Drawer */}
            {insightsPostId && (
                <PostInsightsDrawer
                    postId={insightsPostId}
                    onClose={() => setInsightsPostId(null)}
                />
            )}
        </div>
    );
};

export default FeedContainer;
