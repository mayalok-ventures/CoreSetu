import React, { useState } from 'react';
import { PostInsight } from '@shared/types/feed';
import { usePostInsights } from '@shared/hooks/useFeedQuery';
import { FiX, FiEye, FiUsers, FiBookmark, FiSend, FiShare2, FiMessageCircle, FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';

interface PostInsightsProps {
    postId: string;
    onClose: () => void;
}

const PostInsightsDrawer: React.FC<PostInsightsProps> = ({ postId, onClose }) => {
    const { data: insights, isLoading } = usePostInsights(postId);

    const perfLabel = (val: number) => {
        if (val > 0) return { text: `+${val}%`, icon: <FiTrendingUp className="w-4 h-4" />, color: 'text-green-600' };
        if (val < 0) return { text: `${val}%`, icon: <FiTrendingDown className="w-4 h-4" />, color: 'text-red-500' };
        return { text: '0%', icon: <FiMinus className="w-4 h-4" />, color: 'text-stone-400' };
    };

    return (
        <div className="fixed inset-0 z-50" onClick={onClose}>
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/30" />

            {/* Drawer (right on desktop, bottom sheet on mobile) */}
            <div
                className="fixed right-0 top-0 h-full bg-white shadow-xl w-full max-w-sm md:rounded-none animate-slide-right
                           md:max-w-sm max-md:bottom-0 max-md:top-auto max-md:right-0 max-md:left-0 max-md:max-w-full max-md:h-auto max-md:max-h-[80vh] max-md:rounded-t-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
                    <h2 className="text-base font-semibold text-stone-800 font-heading">Post Insights</h2>
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-600 p-1">
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-5 overflow-y-auto">
                    {isLoading ? (
                        <div className="space-y-4">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="flex items-center justify-between">
                                    <div className="w-28 h-4 skeleton-shimmer rounded" />
                                    <div className="w-14 h-6 skeleton-shimmer rounded" />
                                </div>
                            ))}
                        </div>
                    ) : insights ? (
                        <div className="space-y-1">
                            {/* Performance vs Average */}
                            {insights.performance_vs_avg !== 0 && (() => {
                                const perf = perfLabel(insights.performance_vs_avg);
                                return (
                                    <div className="mb-5 p-4 rounded-xl bg-stone-50 border border-stone-100">
                                        <p className="text-xs text-stone-400 uppercase tracking-wider mb-1">Performance vs. your average</p>
                                        <div className={`flex items-center gap-2 text-lg font-semibold ${perf.color}`}>
                                            {perf.icon}
                                            <span>{perf.text}</span>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Stats grid */}
                            <div className="grid grid-cols-2 gap-3">
                                <StatBox icon={<FiEye />} label="Total Views" value={insights.total_views} />
                                <StatBox icon={<FiUsers />} label="Unique Viewers" value={insights.unique_viewers} />
                                <StatBox icon={<FiBookmark />} label="Saves" value={insights.saves} />
                                <StatBox icon={<FiSend />} label="Applications" value={insights.applications} />
                                <StatBox icon={<FiShare2 />} label="Shares" value={insights.shares} />
                                <StatBox icon={<FiMessageCircle />} label="Comments" value={insights.comments_count} />
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-sm text-stone-400 py-8">No insights available yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

function StatBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return (
        <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <div className="flex items-center gap-2 text-stone-400 mb-2">
                {icon}
                <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
            </div>
            <p className="text-2xl font-bold text-stone-800 font-heading">{value.toLocaleString()}</p>
        </div>
    );
}

export default PostInsightsDrawer;
