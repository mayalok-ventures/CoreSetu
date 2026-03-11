import React from 'react';
import { Video } from '@shared/types/knowledge';
import { formatDistanceToNow } from 'date-fns';
import { FiPlay } from 'react-icons/fi';

interface VideoCardProps {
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

const VideoCard: React.FC<VideoCardProps> = ({ video, onClick }) => {
    const initial = video.author.name?.[0]?.toUpperCase() || video.author.username?.[0]?.toUpperCase() || 'U';

    return (
        <div onClick={onClick} className="cursor-pointer group">
            {/* Thumbnail */}
            <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-200">
                {video.thumbnailUrl ? (
                    <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center">
                        <FiPlay className="w-10 h-10 text-white/80" />
                    </div>
                )}
                {/* Duration badge */}
                {video.duration > 0 && (
                    <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-medium px-1.5 py-0.5 rounded">
                        {formatDuration(video.duration)}
                    </span>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200" />
            </div>

            {/* Info */}
            <div className="flex gap-3 mt-3">
                <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                    {video.author.avatar ? (
                        <img src={video.author.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                            {initial}
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-stone-800 leading-snug line-clamp-2">{video.title}</h3>
                    <p className="text-xs text-stone-500 mt-1">{video.author.name || video.author.username || 'User'}</p>
                    <p className="text-xs text-stone-400">
                        {formatViewCount(video.viewCount)} · {formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default VideoCard;
