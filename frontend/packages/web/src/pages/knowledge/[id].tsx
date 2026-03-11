import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { useAuth } from '@shared/hooks/useAuth';
import { knowledgeApi } from '@shared/lib/api-client';
import { Video } from '@shared/types/knowledge';
import VideoCommentSection from '../../components/knowledge/VideoCommentSection';
import SuggestionCard from '../../components/knowledge/SuggestionCard';
import Layout from '../../components/layout/Layout';
import { formatDistanceToNow } from 'date-fns';
import { FiThumbsUp, FiThumbsDown, FiShare2, FiMoreHorizontal, FiTrash2 } from 'react-icons/fi';

const formatViewCount = (count: number): string => {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return `${count}`;
};

export default function WatchPage() {
    const router = useRouter();
    const { id } = router.query;
    const { user, isLoading: authLoading } = useAuth();
    const [video, setVideo] = useState<Video | null>(null);
    const [suggestions, setSuggestions] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFullDesc, setShowFullDesc] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [shareToast, setShareToast] = useState(false);

    useEffect(() => {
        if (!id || typeof id !== 'string') return;
        setLoading(true);
        knowledgeApi.getVideo(id)
            .then(res => setVideo(res.data))
            .catch(() => router.push('/knowledge'))
            .finally(() => setLoading(false));
    }, [id]);

    useEffect(() => {
        if (!id || typeof id !== 'string') return;
        knowledgeApi.getSuggestions(id)
            .then(res => setSuggestions(res.data))
            .catch(() => setSuggestions([]));
    }, [id]);

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) { router.push('/auth/login'); return null; }
    if (!video) return null;

    const isOwner = user.id === video.author.id;
    const initial = video.author.name?.[0]?.toUpperCase() || video.author.email[0].toUpperCase();

    const handleLike = async () => {
        if (video.likedByUser) {
            await knowledgeApi.unlikeVideo(video.id);
            setVideo(prev => prev ? { ...prev, likedByUser: false, likeCount: prev.likeCount - 1 } : null);
        } else {
            await knowledgeApi.likeVideo(video.id);
            setVideo(prev => prev ? { ...prev, likedByUser: true, likeCount: prev.likeCount + 1 } : null);
        }
    };

    const handleShare = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: video.title, url });
            } else {
                await navigator.clipboard.writeText(url);
                setShareToast(true);
                setTimeout(() => setShareToast(false), 2000);
            }
        } catch {}
    };

    const handleDelete = async () => {
        if (!confirm('Delete this video?')) return;
        try {
            await knowledgeApi.deleteVideo(video.id);
            router.push('/knowledge');
        } catch (error) {
            console.error('Failed to delete video', error);
        }
    };

    return (
        <Layout>
            <div className="max-w-5xl mx-auto px-4 py-4">
                {/* Video Player */}
                <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
                    <video
                        src={video.videoUrl}
                        controls
                        autoPlay
                        className="w-full h-full"
                    />
                </div>

                {/* Title */}
                <h1 className="text-lg font-semibold text-stone-900 mt-4 leading-snug">{video.title}</h1>

                {/* Stats & Actions */}
                <div className="flex flex-wrap items-center justify-between mt-2 gap-3">
                    <span className="text-sm text-stone-500">
                        {formatViewCount(video.viewCount)} views · {formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}
                    </span>
                    <div className="flex items-center gap-1">
                        <button onClick={handleLike} className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition ${video.likedByUser ? 'bg-brand-50 text-brand-600' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>
                            <FiThumbsUp className={`w-4 h-4 ${video.likedByUser ? 'fill-current' : ''}`} />
                            {video.likeCount > 0 && formatViewCount(video.likeCount)}
                        </button>
                        <button className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 transition">
                            <FiThumbsDown className="w-4 h-4" />
                        </button>
                        <button onClick={handleShare} className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 transition">
                            <FiShare2 className="w-4 h-4" />
                            Share
                        </button>
                        {isOwner && (
                            <div className="relative">
                                <button onClick={() => setShowMenu(!showMenu)} className="p-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 transition">
                                    <FiMoreHorizontal className="w-4 h-4" />
                                </button>
                                {showMenu && (
                                    <>
                                        <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                                        <div className="absolute right-0 top-10 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-20 min-w-[140px]">
                                            <button onClick={() => { handleDelete(); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                                                <FiTrash2 className="w-4 h-4" /> Delete
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Author & Description */}
                <div className="mt-4 bg-stone-100 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <button onClick={() => router.push(`/profile/${video.author.id}`)} className="flex items-center gap-3 hover:opacity-80 transition">
                            <div className="w-10 h-10 rounded-full overflow-hidden">
                                {video.author.avatar ? (
                                    <img src={video.author.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">{initial}</div>
                                )}
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-stone-800">{video.author.name || video.author.email}</p>
                            </div>
                        </button>
                    </div>
                    {video.description && (
                        <div className="mt-3">
                            <p className={`text-sm text-stone-700 whitespace-pre-wrap ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                {video.description}
                            </p>
                            {video.description.length > 200 && (
                                <button onClick={() => setShowFullDesc(!showFullDesc)} className="text-sm font-medium text-stone-500 hover:text-stone-700 mt-1">
                                    {showFullDesc ? 'Show less' : 'Show more'}
                                </button>
                            )}
                        </div>
                    )}
                    {video.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                            {video.tags.map(t => (
                                <span key={t} className="text-xs text-brand-600 bg-brand-50 px-2 py-1 rounded-full">#{t}</span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Comments */}
                <div className="mt-6">
                    <VideoCommentSection videoId={video.id} />
                </div>

                {/* Suggestions */}
                {suggestions.length > 0 && (
                    <div className="mt-8">
                        <h3 className="text-base font-semibold text-stone-800 mb-4">Up next</h3>
                        <div className="flex flex-col gap-3">
                            {suggestions.map(s => (
                                <SuggestionCard
                                    key={s.id}
                                    video={s}
                                    onClick={() => router.push(`/knowledge/${s.id}`)}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {shareToast && (
                <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">
                    Link copied!
                </div>
            )}
        </Layout>
    );
}
