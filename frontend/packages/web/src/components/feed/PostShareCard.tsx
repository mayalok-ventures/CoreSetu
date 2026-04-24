import React from 'react';
import Link from 'next/link';
import { FiImage, FiPlay, FiExternalLink } from 'react-icons/fi';

interface PostShareCardProps {
  postId: string;
  authorName?: string;
  authorAvatar?: string;
  content?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  /** If true, render as a compact bubble inside chat */
  compact?: boolean;
}

const PostShareCard: React.FC<PostShareCardProps> = ({
  postId,
  authorName,
  authorAvatar,
  content,
  mediaUrl,
  mediaType,
  compact = true,
}) => {
  const initial = (authorName?.[0] || 'U').toUpperCase();
  const isVideo = mediaType === 'video' || (mediaUrl && /\.(mp4|webm|mov|ogg)(\?|$)/i.test(mediaUrl));

  return (
    <Link
      href={`/?post=${postId}`}
      className={`block rounded-2xl overflow-hidden border border-stone-200 bg-white shadow-sm hover:shadow-md transition-shadow ${compact ? 'max-w-[260px]' : 'w-full'}`}
    >
      {/* Media thumbnail */}
      {mediaUrl && (
        <div className="relative w-full aspect-[4/3] bg-stone-100 overflow-hidden">
          {isVideo ? (
            <div className="w-full h-full flex items-center justify-center bg-stone-900">
              <video
                src={mediaUrl}
                className="w-full h-full object-cover opacity-70"
                muted
                preload="metadata"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow">
                  <FiPlay className="w-5 h-5 text-stone-700 ml-0.5" />
                </div>
              </div>
            </div>
          ) : (
            <img src={mediaUrl} alt="" className="w-full h-full object-cover" />
          )}
        </div>
      )}

      {/* No media placeholder */}
      {!mediaUrl && (
        <div className="w-full aspect-[4/3] bg-gradient-to-br from-stone-50 to-stone-100 flex items-center justify-center">
          <FiImage className="w-8 h-8 text-stone-300" />
        </div>
      )}

      {/* Author + caption */}
      <div className="p-3 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          {authorAvatar ? (
            <img src={authorAvatar} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center text-[10px] font-bold text-brand-600 flex-shrink-0">
              {initial}
            </div>
          )}
          <span className="text-xs font-semibold text-stone-700 truncate">{authorName || 'User'}</span>
          <FiExternalLink className="w-3 h-3 text-stone-400 ml-auto flex-shrink-0" />
        </div>
        {content && (
          <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">{content}</p>
        )}
      </div>
    </Link>
  );
};

export default PostShareCard;
