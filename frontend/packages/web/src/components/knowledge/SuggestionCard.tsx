import React from 'react';
import { Video } from '@shared/types/knowledge';
import { formatDistanceToNow } from 'date-fns';
import { FiPlay } from 'react-icons/fi';

interface SuggestionCardProps {
    video: Video;
    onClick: () => void;
}

const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const formatViewCount = (count: number): string => {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M views`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K views`;
    return `${count} views`;
};

const SuggestionCard = ({ video, onClick }: SuggestionCardProps) => {
    return (
        <div onClick={onClick} className="flex gap-3 cursor-pointer group">
            {/* Thumbnail */}
            <div className="relative w-40 min-w-[160px] aspect-video rounded-lg overflow-hidden bg-stone-200 flex-shrink-0">
                {video.thumbnailUrl ? (
                    <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center">
                        <FiPlay className="w-6 h-6 text-white/80" />
                    </div>
                )}
                {video.duration > 0 && (
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] font-medium px-1 py-0.5 rounded">
                        {formatDuration(video.duration)}
                    </span>
                )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 py-0.5">
                <h4 className="text-sm font-medium text-stone-800 leading-snug line-clamp-2 group-hover:text-brand-600 transition-colors">{video.title}</h4>
                <p className="text-xs text-stone-500 mt-1">{video.author.name || video.author.username || 'User'}</p>
                <p className="text-xs text-stone-400">
                    {formatViewCount(video.viewCount)} · {formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}
                </p>
            </div>
        </div>
    );
};

export default SuggestionCard;
