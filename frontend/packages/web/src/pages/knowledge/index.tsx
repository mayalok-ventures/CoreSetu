import { NextPage } from 'next';
import { useAuth } from '@shared/hooks/useAuth';
import { useKnowledge } from '@shared/hooks/useKnowledge';
import VideoCard from '../../components/knowledge/VideoCard';
import UploadVideo from '../../components/knowledge/UploadVideo';
import Layout from '../../components/layout/Layout';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { FiSearch, FiUpload, FiX } from 'react-icons/fi';

const POPULAR_TAGS = ['JavaScript', 'React', 'Python', 'Design', 'DevOps', 'AI', 'Career', 'Tutorial'];

const KnowledgePage: NextPage = () => {
    const { user, isLoading: authLoading } = useAuth();
    const { videos, loading, hasMore, loadMore, refresh, search, setSearch, tag, setTag } = useKnowledge();
    const [showUpload, setShowUpload] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const profileType = user?.profileType || 'jobseeker';
    const canUploadVideos = profileType === 'creator';
    const router = useRouter();

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) {
        router.push('/auth/login');
        return null;
    }

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearch(searchInput);
    };

    return (
        <Layout>
            <div className="max-w-6xl mx-auto px-4 py-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-xl font-bold text-stone-800">Knowledge</h1>
                    {canUploadVideos && (
                        <button
                            onClick={() => setShowUpload(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition"
                        >
                            <FiUpload className="w-4 h-4" />
                            Upload
                        </button>
                    )}
                </div>

                {/* Search */}
                <form onSubmit={handleSearch} className="relative mb-4">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        placeholder="Search videos..."
                        className="w-full rounded-full border border-stone-300 bg-white py-2.5 pl-10 pr-10 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    {searchInput && (
                        <button type="button" onClick={() => { setSearchInput(''); setSearch(''); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                            <FiX className="w-4 h-4" />
                        </button>
                    )}
                </form>

                {/* Tags */}
                <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
                    <button
                        onClick={() => setTag('')}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${!tag ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}
                    >
                        All
                    </button>
                    {POPULAR_TAGS.map(t => (
                        <button
                            key={t}
                            onClick={() => setTag(tag === t ? '' : t)}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${tag === t ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>

                {/* Video Grid */}
                {!loading && videos.length === 0 && (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                            <FiUpload className="w-8 h-8 text-stone-400" />
                        </div>
                        <h3 className="text-2xl font-light text-stone-900 mb-2">No Videos Yet</h3>
                        <p className="text-sm text-stone-500 mb-6">Be the first to share knowledge with the community.</p>
                        {canUploadVideos ? (
                            <button onClick={() => setShowUpload(true)} className="text-sm font-semibold text-brand-500 hover:text-brand-700">
                                Upload your first video
                            </button>
                        ) : (
                            <p className="text-xs text-stone-400 mt-2">Only Creator profiles can upload videos.</p>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
                    {videos.map(video => (
                        <VideoCard key={video.id} video={video} onClick={() => router.push(`/knowledge/${video.id}`)} />
                    ))}
                </div>

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-8">
                        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                )}

                {/* Load More */}
                {hasMore && videos.length > 0 && !loading && (
                    <div className="flex justify-center py-6">
                        <button onClick={loadMore} className="text-sm text-brand-500 font-semibold hover:text-brand-700">Load more videos</button>
                    </div>
                )}
            </div>

            {showUpload && canUploadVideos && <UploadVideo onClose={() => setShowUpload(false)} onVideoCreated={() => { setShowUpload(false); refresh(); }} />}
        </Layout>
    );
};

export default KnowledgePage;
