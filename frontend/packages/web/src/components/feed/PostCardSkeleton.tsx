import React from 'react';

/** Skeleton loader matching PostCard dimensions. Uses shimmer animation. */
const PostCardSkeleton: React.FC = () => {
    return (
        <article className="bg-white border-b border-stone-200/60 overflow-hidden animate-fade-in">
            {/* Header skeleton */}
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full skeleton-shimmer" />
                    <div className="space-y-1.5">
                        <div className="w-28 h-3.5 rounded skeleton-shimmer" />
                        <div className="w-20 h-2.5 rounded skeleton-shimmer" />
                    </div>
                </div>
                <div className="w-6 h-6 rounded skeleton-shimmer" />
            </div>

            {/* Content skeleton */}
            <div className="px-4 pb-3 space-y-2">
                <div className="w-full h-3 rounded skeleton-shimmer" />
                <div className="w-4/5 h-3 rounded skeleton-shimmer" />
                <div className="w-3/5 h-3 rounded skeleton-shimmer" />
            </div>

            {/* Skill tags skeleton */}
            <div className="px-4 pb-3 flex gap-2">
                <div className="w-16 h-5 rounded-full skeleton-shimmer" />
                <div className="w-14 h-5 rounded-full skeleton-shimmer" />
                <div className="w-20 h-5 rounded-full skeleton-shimmer" />
            </div>

            {/* Media skeleton */}
            <div className="w-full aspect-[16/10] skeleton-shimmer" />

            {/* Actions skeleton */}
            <div className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg skeleton-shimmer" />
                    <div className="w-20 h-3 rounded skeleton-shimmer" />
                    <div className="w-8 h-8 rounded-lg skeleton-shimmer" />
                </div>
                <div className="w-8 h-8 rounded-lg skeleton-shimmer" />
            </div>
        </article>
    );
};

export default PostCardSkeleton;
