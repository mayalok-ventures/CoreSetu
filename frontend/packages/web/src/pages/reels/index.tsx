import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { feedApi, chatApi, apiClient } from '@shared/lib/api-client';
import {
  FiArrowLeft, FiHeart, FiMessageCircle, FiSend, FiBookmark,
  FiVolumeX, FiVolume2, FiMoreHorizontal, FiX, FiRefreshCw,
} from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import { Post } from '@shared/types/feed';

const isVideoUrl = (url?: string) =>
  !!url && /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);

interface ReelItem extends Post {
  mediaUrl: string;
}

function ReelPlayer({
  reel,
  isActive,
  currentUser,
  onLike,
  onSave,
  onShare,
  onComment,
}: {
  reel: ReelItem;
  isActive: boolean;
  currentUser: any;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  onComment: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playCount, setPlayCount] = useState(0);
  const [ended, setEnded] = useState(false);
  const [liked, setLiked] = useState(reel.likedByUser);
  const [saved, setSaved] = useState(reel.savedByUser);
  const [likeAnim, setLikeAnim] = useState(false);
  const [likeCount, setLikeCount] = useState(reel.likeCount ?? 0);
  const MAX_PLAYS = 2;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive && !ended) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isActive, ended]);

  const handleEnded = () => {
    setPlayCount(prev => {
      const next = prev + 1;
      if (next >= MAX_PLAYS) {
        setEnded(true);
      } else {
        videoRef.current?.play().catch(() => {});
      }
      return next;
    });
  };

  const handleReplay = () => {
    setPlayCount(0);
    setEnded(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleDoubleTap = () => {
    if (!liked) {
      setLiked(true);
      setLikeCount(c => c + 1);
      onLike();
    }
    setLikeAnim(true);
    setTimeout(() => setLikeAnim(false), 700);
  };

  const handleLikeBtn = () => {
    setLiked(!liked);
    setLikeCount(c => liked ? c - 1 : c + 1);
    onLike();
  };

  const handleSaveBtn = () => {
    setSaved(!saved);
    onSave();
  };

  const initial = (reel.author.name?.[0] || reel.author.username?.[0] || 'U').toUpperCase();

  return (
    <div className="relative w-full h-full bg-black flex-shrink-0 snap-start">
      {/* Video */}
      <video
        ref={videoRef}
        src={reel.mediaUrl}
        className="w-full h-full object-cover"
        muted={muted}
        playsInline
        onEnded={handleEnded}
        onDoubleClick={handleDoubleTap}
        loop={false}
      />

      {/* Try Again overlay */}
      {ended && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10">
          <button
            onClick={handleReplay}
            className="flex flex-col items-center gap-2 text-white"
          >
            <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
              <FiRefreshCw className="w-7 h-7" />
            </div>
            <span className="text-sm font-semibold">Try Again</span>
          </button>
        </div>
      )}

      {/* Like animation */}
      {likeAnim && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <FaHeart className="w-24 h-24 text-white drop-shadow-2xl animate-ping" />
        </div>
      )}

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

      {/* Author info (bottom-left) */}
      <div className="absolute bottom-24 left-4 right-16 z-10 pointer-events-none">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-full ring-2 ring-white overflow-hidden flex-shrink-0">
            {reel.author.avatar ? (
              <img src={reel.author.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-brand-100 flex items-center justify-center text-sm font-bold text-brand-600">{initial}</div>
            )}
          </div>
          <span className="text-white text-sm font-semibold drop-shadow">{reel.author.name || reel.author.username}</span>
        </div>
        {reel.content && (
          <p className="text-white text-sm leading-relaxed line-clamp-2 drop-shadow">{reel.content}</p>
        )}
      </div>

      {/* Action buttons (right side) */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5 z-10">
        <button onClick={handleLikeBtn} className="flex flex-col items-center gap-1">
          {liked ? (
            <FaHeart className="w-7 h-7 text-red-500 drop-shadow" />
          ) : (
            <FiHeart className="w-7 h-7 text-white drop-shadow" />
          )}
          <span className="text-white text-xs font-medium drop-shadow">{likeCount > 0 ? likeCount : ''}</span>
        </button>

        <button onClick={onComment} className="flex flex-col items-center gap-1">
          <FiMessageCircle className="w-7 h-7 text-white drop-shadow" />
          <span className="text-white text-xs font-medium drop-shadow">{reel.commentCount > 0 ? reel.commentCount : ''}</span>
        </button>

        <button onClick={onShare} className="flex flex-col items-center gap-1">
          <FiSend className="w-7 h-7 text-white drop-shadow" />
          <span className="text-white text-xs font-medium drop-shadow">Share</span>
        </button>

        <button onClick={handleSaveBtn} className="flex flex-col items-center gap-1">
          {saved ? (
            <FiBookmark className="w-7 h-7 text-brand-400 fill-current drop-shadow" />
          ) : (
            <FiBookmark className="w-7 h-7 text-white drop-shadow" />
          )}
        </button>

        <button onClick={() => setMuted(!muted)} className="flex flex-col items-center gap-1">
          {muted ? (
            <FiVolumeX className="w-7 h-7 text-white drop-shadow" />
          ) : (
            <FiVolume2 className="w-7 h-7 text-white drop-shadow" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function ReelsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const startPostId = (router.query.start as string) || null;
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [inlineComment, setInlineComment] = useState('');
  const [sendReelId, setSendReelId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastReelRef = useRef<HTMLDivElement | null>(null);

  const loadReels = useCallback(async (pg: number = 1) => {
    try {
      const res = await feedApi.getFeed(pg, 20);
      const allPosts: Post[] = res.data.posts || [];
      const videoPosts = allPosts
        .filter(p => p.mediaUrls?.some(isVideoUrl))
        .map(p => ({ ...p, mediaUrl: p.mediaUrls!.find(isVideoUrl)! })) as ReelItem[];
      if (pg === 1) {
        setReels(videoPosts);
      } else {
        setReels(prev => {
          const existingIds = new Set(prev.map(r => r.id));
          return [...prev, ...videoPosts.filter(v => !existingIds.has(v.id))];
        });
      }
      setHasMore(res.data.hasMore);
    } catch {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReels(1);
  }, [loadReels]);

  // Auto-scroll to the specific reel if start param is provided
  useEffect(() => {
    if (!startPostId || reels.length === 0 || !containerRef.current) return;
    const idx = reels.findIndex(r => r.id === startPostId);
    if (idx > 0) {
      setTimeout(() => {
        containerRef.current?.scrollTo({ top: idx * window.innerHeight, behavior: 'instant' });
        setCurrentIndex(idx);
      }, 100);
    }
  }, [startPostId, reels.length]);

  // Infinite scroll via IntersectionObserver on last reel
  useEffect(() => {
    if (!hasMore || loading) return;
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          const nextPage = page + 1;
          setPage(nextPage);
          loadReels(nextPage);
        }
      },
      { threshold: 0.5 }
    );
    if (lastReelRef.current) {
      observerRef.current.observe(lastReelRef.current);
    }
    return () => observerRef.current?.disconnect();
  }, [reels, hasMore, loading, page, loadReels]);

  // Track which reel is in view via scroll
  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const idx = Math.round(container.scrollTop / window.innerHeight);
    setCurrentIndex(idx);
  };

  const handleLike = async (reel: ReelItem) => {
    try {
      if (reel.likedByUser) await feedApi.unlikePost(reel.id);
      else await feedApi.likePost(reel.id);
    } catch {}
  };

  const handleSave = async (reel: ReelItem) => {
    try {
      if (reel.savedByUser) await feedApi.unsavePost(reel.id);
      else await feedApi.savePost(reel.id);
    } catch {}
  };

  const handleShare = (reelId: string) => {
    setSendReelId(reelId);
    chatApi.getConversations().then(res => setConversations(res.data)).catch(() => {});
  };

  const handleSendReel = async (conversationId: string) => {
    if (!sendReelId) return;
    const reel = reels.find(r => r.id === sendReelId);
    await chatApi.sendMessage(conversationId, {
      content: reel?.content?.substring(0, 150) || '',
      type: 'post_share',
      metadata: {
        postId: sendReelId,
        authorName: reel?.author?.name || reel?.author?.username || 'User',
        authorAvatar: reel?.author?.avatar || '',
        mediaUrl: reel?.mediaUrl || '',
        content: reel?.content?.substring(0, 150) || '',
      },
    });
    setSendReelId(null);
  };

  const handleAddComment = async () => {
    if (!showComments || !inlineComment.trim()) return;
    await feedApi.addComment(showComments, inlineComment).catch(() => {});
    setInlineComment('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white gap-4">
        <span className="text-5xl">🎬</span>
        <p className="text-lg font-semibold">No Reels Yet</p>
        <p className="text-sm text-white/60">Post a video to see it here</p>
        <button onClick={() => router.back()} className="mt-4 px-6 py-2 rounded-full bg-white/10 text-sm font-medium hover:bg-white/20 transition">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50">
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="absolute top-4 left-4 z-50 p-2 rounded-full bg-black/40 text-white backdrop-blur-sm"
      >
        <FiArrowLeft className="w-5 h-5" />
      </button>

      {/* Reel label */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
        <span className="text-white text-sm font-bold drop-shadow">Reels</span>
      </div>

      {/* Scrollable reel container */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory"
        style={{ scrollbarWidth: 'none' }}
        onScroll={handleScroll}
      >
        {reels.map((reel, idx) => (
          <div
            key={reel.id}
            className="w-full snap-start"
            style={{ height: '100dvh' }}
            ref={idx === reels.length - 1 ? lastReelRef : undefined}
          >
            <ReelPlayer
              reel={reel}
              isActive={idx === currentIndex}
              currentUser={user}
              onLike={() => handleLike(reel)}
              onSave={() => handleSave(reel)}
              onShare={() => handleShare(reel.id)}
              onComment={() => setShowComments(reel.id)}
            />
          </div>
        ))}

        {/* Loading more indicator */}
        {hasMore && (
          <div className="w-full h-16 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Comment drawer */}
      {showComments && (
        <div className="absolute inset-0 z-60 flex flex-col" onClick={() => setShowComments(null)}>
          <div className="flex-1" />
          <div
            className="bg-white rounded-t-2xl p-4 max-h-[60vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-stone-800">Comments</h3>
              <button onClick={() => setShowComments(null)}>
                <FiX className="w-5 h-5 text-stone-500" />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <input
                type="text"
                value={inlineComment}
                onChange={e => setInlineComment(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddComment(); }}
                placeholder="Add a comment..."
                className="flex-1 rounded-full border border-stone-300 py-2 px-4 text-sm focus:outline-none focus:border-brand-500"
                autoFocus
              />
              <button
                onClick={handleAddComment}
                disabled={!inlineComment.trim()}
                className="text-sm font-semibold text-brand-600 disabled:text-stone-300"
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share to chat modal */}
      {sendReelId && (
        <div className="absolute inset-0 z-60 bg-black/60 flex items-center justify-center p-4" onClick={() => setSendReelId(null)}>
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <h2 className="text-sm font-semibold text-stone-800">Share Reel</h2>
              <button onClick={() => setSendReelId(null)} className="text-stone-400 hover:text-stone-600">
                <FiX className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto">
              {conversations.length === 0 ? (
                <p className="text-center text-sm text-stone-400 py-8">No conversations yet</p>
              ) : (
                conversations.map(conv => {
                  const other = conv.type === 'community' ? null : conv.members?.find((m: any) => m.id !== user?.id);
                  const name = conv.type === 'community' ? (conv.name || 'Community') : (other?.name || other?.username || 'Chat');
                  return (
                    <button key={conv.id} onClick={() => handleSendReel(conv.id)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition text-left">
                      <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600 flex-shrink-0">
                        {name[0].toUpperCase()}
                      </div>
                      <p className="text-sm font-medium text-stone-800 truncate">{name}</p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
