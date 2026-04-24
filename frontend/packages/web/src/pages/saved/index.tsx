import { NextPage } from 'next';
import Head from 'next/head';
import { useAuth } from '@shared/hooks/useAuth';
import { useFeedQuery, useToggleSave } from '@shared/hooks/useFeedQuery';
import { feedApi } from '@shared/lib/api-client';
import { relationshipsApi } from '../../lib/relationships';
import Layout from '../../components/layout/Layout';
import PostCard from '../../components/feed/PostCard';
import InfiniteScrollFeed from '../../components/feed/InfiniteScrollFeed';
import { useRouter } from 'next/router';
import { FiArrowLeft } from 'react-icons/fi';
import { useMemo } from 'react';

const SavedPage: NextPage = () => {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useFeedQuery('saved');
    const toggleSaveMutation = useToggleSave();

    const posts = useMemo(() => {
        if (!data?.pages) return [];
        return data.pages.flatMap((page: any) => page.data || []);
    }, [data]);

    if (authLoading || !user) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    const handleComment = async (postId: string, content: string) => {
        const res = await feedApi.addComment(postId, content);
        return res.data;
    };

    const handleFollow = async (userId: string) => {
        try { await relationshipsApi.followUser(userId); } catch {}
    };

    return (
        <Layout>
            <Head>
                <title>Saved Posts — CoreSetu</title>
                <meta name="description" content="View your saved posts and opportunities on CoreSetu." />
            </Head>

            <div className="max-w-[600px] mx-auto py-2">
                {/* Header */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-stone-200/60 bg-white">
                    <button onClick={() => router.back()} className="text-stone-400 hover:text-stone-600">
                        <FiArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-base font-semibold text-stone-800 font-heading">Saved Posts</h1>
                </div>

                <InfiniteScrollFeed
                    posts={posts}
                    isLoading={isLoading}
                    isFetchingNextPage={isFetchingNextPage}
                    hasNextPage={!!hasNextPage}
                    fetchNextPage={fetchNextPage}
                    emptyMessage="You haven't saved any posts yet. Tap the bookmark icon on any post to save it for later."
                    renderPost={(post) => (
                        <PostCard
                            post={post}
                            currentUser={user}
                            onSave={() => toggleSaveMutation.mutate(post.id)}
                            onComment={handleComment}
                            onFollow={handleFollow}
                            onAuthorClick={(id) => router.push(`/profile/${id}`)}
                        />
                    )}
                />
            </div>
        </Layout>
    );
};

export default SavedPage;
