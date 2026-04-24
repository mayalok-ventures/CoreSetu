import { NextPage } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { usePostQuery, useToggleSave } from '@shared/hooks/useFeedQuery';
import { feedApi } from '@shared/lib/api-client';
import { relationshipsApi } from '../../lib/relationships';
import Layout from '../../components/layout/Layout';
import PostCard from '../../components/feed/PostCard';
import PostCardSkeleton from '../../components/feed/PostCardSkeleton';
import { FiArrowLeft } from 'react-icons/fi';

const PostDetailPage: NextPage = () => {
    const router = useRouter();
    const { postId } = router.query;
    const { user, isLoading: authLoading } = useAuth();
    const { data: post, isLoading: postLoading } = usePostQuery(postId as string);
    const toggleSaveMutation = useToggleSave();

    if (authLoading || !user) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    const handleComment = async (pid: string, content: string) => {
        const res = await feedApi.addComment(pid, content);
        return res.data;
    };

    const handleFollow = async (userId: string) => {
        try { await relationshipsApi.followUser(userId); } catch {}
    };

    const pageTitle = post?.title || post?.content?.substring(0, 60) || 'Post on CoreSetu';

    return (
        <Layout>
            <Head>
                <title>{pageTitle} — CoreSetu</title>
                <meta name="description" content={post?.content?.substring(0, 160) || 'View this post on CoreSetu.'} />
            </Head>

            <div className="max-w-[600px] mx-auto py-2">
                {/* Back button */}
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-stone-500 hover:text-stone-700 transition"
                >
                    <FiArrowLeft className="w-4 h-4" />
                    Back to Feed
                </button>

                {/* Post */}
                {postLoading ? (
                    <PostCardSkeleton />
                ) : post ? (
                    <PostCard
                        post={post}
                        currentUser={user}
                        onSave={() => toggleSaveMutation.mutate(post.id)}
                        onComment={handleComment}
                        onDelete={async (id) => {
                            await feedApi.deletePost(id);
                            router.push('/');
                        }}
                        onFollow={handleFollow}
                        onAuthorClick={(id) => router.push(`/profile/${id}`)}
                    />
                ) : (
                    <div className="text-center py-20">
                        <p className="text-sm text-stone-500">Post not found.</p>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default PostDetailPage;
