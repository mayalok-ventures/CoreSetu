import React, { useState, useRef, useEffect } from 'react';
import { Post, TrustTier } from '@shared/types/feed';
import { useRouter } from 'next/router';
import { formatDistanceToNow } from 'date-fns';
import { FiBookmark, FiMessageCircle, FiShare2, FiMoreHorizontal, FiTrash2, FiEdit2, FiArchive, FiEyeOff, FiFlag, FiBarChart2, FiMapPin, FiSend } from 'react-icons/fi';
import CarouselViewer from './CarouselViewer';
import VideoPlayer from './VideoPlayer';
import CommentSection from './CommentSection';

const isVideoUrl = (url?: string) =>
    !!url && /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);

interface User {
    id: string;
    username?: string;
    name?: string;
    avatar?: string;
    trustLevel?: TrustTier;
    profileType?: string;
    headline?: string;
}

interface PostCardProps {
    post: Post;
    currentUser: User;
    onSave: () => void;
    onComment: (postId: string, content: string) => Promise<any>;
    onDelete?: (postId: string) => void;
    onEdit?: (postId: string) => void;
    onArchive?: (postId: string) => void;
    onNotInterested?: (postId: string) => void;
    onReport?: (postId: string) => void;
    onViewInsights?: (postId: string) => void;
    onFollow?: (userId: string) => void;
    onAuthorClick?: (authorId: string) => void;
    onSend?: (postId: string) => void;
}

/** Trust score badge ring color for avatar */
function getTrustRingClass(tier?: TrustTier): string {
    switch (tier) {
        case 'gold': return 'trust-ring-gold';
        case 'apex': return 'trust-ring-apex';
        default: return 'trust-ring-silver';
    }
}

/** Post type label configuration */
const POST_TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
    job_listing: { label: 'Job Listing', icon: '📋', color: 'bg-blue-50 text-blue-600 border-blue-200' },
    achievement: { label: 'Achievement', icon: '🏆', color: 'bg-amber-50 text-amber-600 border-amber-200' },
    portfolio: { label: 'Portfolio', icon: '💼', color: 'bg-purple-50 text-purple-600 border-purple-200' },
    video_pitch: { label: 'Video Pitch', icon: '🎬', color: 'bg-red-50 text-red-600 border-red-200' },
    company_update: { label: 'Company Update', icon: '📣', color: 'bg-green-50 text-green-600 border-green-200' },
    institution_update: { label: 'Institution Update', icon: '🎓', color: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
};

const PostCard: React.FC<PostCardProps> = ({
    post, currentUser, onSave, onComment, onDelete, onEdit, onArchive,
    onNotInterested, onReport, onViewInsights, onFollow, onAuthorClick, onSend,
}) => {
    const router = useRouter();
    const [showComments, setShowComments] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [inlineComment, setInlineComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);
    const [shareToast, setShareToast] = useState(false);
    const viewTrackerRef = useRef<HTMLDivElement>(null);
    const hasTrackedView = useRef(false);

    const isOwner = currentUser.id === post.author.id;
    const authorTrust = (post.author as any).trustLevel || 'silver';
    const authorProfile = (post.author as any).profileType || 'jobseeker';
    const postTypeConfig = post.postType ? POST_TYPE_CONFIG[post.postType] : null;
    const hasMedia = post.mediaUrls && post.mediaUrls.length > 0 && post.mediaUrls[0] !== '';
    const firstMedia = post.mediaUrls?.[0];
    const isVideo = isVideoUrl(firstMedia);
    const imageUrls = hasMedia ? post.mediaUrls.filter(u => !isVideoUrl(u)) : [];

    const initial = post.author.name?.[0]?.toUpperCase() || post.author.username?.[0]?.toUpperCase() || 'U';

    const handleInlineComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inlineComment.trim()) return;
        setSubmittingComment(true);
        await onComment(post.id, inlineComment);
        setInlineComment('');
        setSubmittingComment(false);
    };

    const handleShare = async () => {
        const url = window.location.origin + `/feed/${post.id}`;
        try {
            if (navigator.share) {
                await navigator.share({
                    title: post.title || `Post by ${post.author.name || post.author.username || 'User'}`,
                    text: post.content?.substring(0, 100),
                    url,
                });
            } else {
                await navigator.clipboard.writeText(url);
                setShareToast(true);
                setTimeout(() => setShareToast(false), 2000);
            }
        } catch {}
    };

    return (
        <article className="group bg-white border-b border-stone-200/60 overflow-hidden">
            {/* ─── Header ─── */}
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                        onClick={() => onAuthorClick?.(post.author.id)}
                        className={`w-10 h-10 rounded-full overflow-hidden flex-shrink-0 ${getTrustRingClass(authorTrust as TrustTier)}`}
                    >
                        {post.author.avatar ? (
                            <img src={post.author.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                                {initial}
                            </div>
                        )}
                    </button>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => onAuthorClick?.(post.author.id)}
                                className="text-sm font-semibold text-stone-800 truncate hover:underline"
                            >
                                {post.author.name || post.author.username}
                            </button>
                            {!isOwner && !post.userIsFollowingAuthor && onFollow && (
                                <button
                                    onClick={() => onFollow(post.author.id)}
                                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex-shrink-0"
                                >
                                    Follow
                                </button>
                            )}
                        </div>
                        <p className="text-xs text-stone-400 truncate">
                            {(post.author as any).headline || authorProfile}
                            <span className="mx-1">•</span>
                            {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                        </p>
                    </div>
                </div>

                {/* ⋮ Menu */}
                <div className="relative flex-shrink-0">
                    <button onClick={() => setShowMenu(!showMenu)} className="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg hover:bg-stone-100 transition">
                        <FiMoreHorizontal className="w-5 h-5" />
                    </button>
                    {showMenu && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                            <div className="absolute right-0 top-9 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-20 min-w-[180px]">
                                {isOwner ? (
                                    <>
                                        <button onClick={() => { onEdit?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiEdit2 className="w-4 h-4" /> Edit
                                        </button>
                                        <button onClick={() => { onArchive?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiArchive className="w-4 h-4" /> {post.isArchived ? 'Unarchive' : 'Archive'}
                                        </button>
                                        <button onClick={() => { onViewInsights?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiBarChart2 className="w-4 h-4" /> View Insights
                                        </button>
                                        <div className="border-t border-stone-100 my-1" />
                                        <button onClick={() => { onDelete?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                                            <FiTrash2 className="w-4 h-4" /> Delete
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button onClick={() => { onNotInterested?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiEyeOff className="w-4 h-4" /> Not Interested
                                        </button>
                                        <button onClick={() => { onReport?.(post.id); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiFlag className="w-4 h-4" /> Report
                                        </button>
                                    </>
                                )}
                                <button onClick={() => { handleShare(); setShowMenu(false); }} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                    <FiShare2 className="w-4 h-4" /> Share
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* ─── Post Type Badge ─── */}
            {postTypeConfig && (
                <div className="px-4 pb-2">
                    <span className={`post-type-badge border ${postTypeConfig.color}`}>
                        <span>{postTypeConfig.icon}</span> {postTypeConfig.label}
                    </span>
                </div>
            )}

            {/* ─── Title ─── */}
            {post.title && (
                <div className="px-4 pb-1">
                    <h3 className="text-base font-semibold text-stone-900 font-heading leading-tight">{post.title}</h3>
                </div>
            )}

            {/* ─── Body ─── */}
            {post.content && (
                <div className="px-4 pb-2">
                    <p className={`text-sm text-stone-700 whitespace-pre-wrap leading-relaxed ${!expanded ? 'line-clamp-3' : ''}`}>
                        {post.content}
                    </p>
                    {!expanded && post.content.length > 150 && (
                        <button onClick={() => setExpanded(true)} className="text-sm text-brand-600 hover:text-brand-700 font-medium mt-0.5">
                            See more
                        </button>
                    )}
                </div>
            )}

            {/* ─── Skill Tags ─── */}
            {post.skillsTagged && post.skillsTagged.length > 0 && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                    {post.skillsTagged.map((skill, i) => (
                        <span
                            key={i}
                            className="text-xs bg-brand-50 text-brand-600 px-2.5 py-0.5 rounded-full font-medium cursor-pointer hover:bg-brand-100 transition"
                        >
                            {skill}
                        </span>
                    ))}
                </div>
            )}

            {/* ─── Location ─── */}
            {post.location && (
                <div className="px-4 pb-2">
                    <span className="text-xs text-stone-400 flex items-center gap-1">
                        <FiMapPin className="w-3 h-3" /> {post.location}
                    </span>
                </div>
            )}

            {/* ─── Media ─── */}
            {hasMedia && (
                <div ref={viewTrackerRef}>
                    {isVideo ? (
                        <VideoPlayer src={firstMedia!} />
                    ) : imageUrls.length > 1 ? (
                        <CarouselViewer urls={imageUrls} />
                    ) : (
                        <img src={firstMedia} alt="" className="w-full object-contain bg-stone-100 max-h-[500px]" />
                    )}
                </div>
            )}

            {/* ─── Action Bar ─── */}
            <div className="px-4 py-2.5 border-t border-stone-100">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                        <button onClick={onSave} className="flex items-center gap-1.5 p-2 rounded-lg hover:bg-stone-50 transition active:scale-95" title="Save">
                            <FiBookmark className={`w-5 h-5 ${post.savedByUser ? 'text-brand-600 fill-current' : 'text-stone-500'}`} />
                            {(post.saveCount || 0) > 0 && (
                                <span className="text-xs font-medium text-stone-500">{post.saveCount}</span>
                            )}
                        </button>
                        <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-1.5 p-2 rounded-lg hover:bg-stone-50 transition" title="Comment">
                            <FiMessageCircle className="w-5 h-5 text-stone-500" />
                            {post.commentCount > 0 && (
                                <span className="text-xs font-medium text-stone-500">{post.commentCount}</span>
                            )}
                        </button>
                        <button onClick={() => onSend?.(post.id)} className="p-2 rounded-lg hover:bg-stone-50 transition" title="Share">
                            <FiSend className="w-5 h-5 text-stone-500" />
                        </button>
                    </div>

                    {/* Apply button (job listings only) */}
                    {post.postType === 'job_listing' && (
                        <button className="text-xs font-semibold bg-brand-600 text-white px-4 py-1.5 rounded-lg hover:bg-brand-700 transition active:scale-95">
                            Apply
                        </button>
                    )}
                </div>
            </div>

            {/* ─── Inline Comment ─── */}
            <div className="px-4 py-2 border-t border-stone-100">
                <form onSubmit={handleInlineComment} className="flex items-center gap-2">
                    <input
                        type="text"
                        value={inlineComment}
                        onChange={(e) => setInlineComment(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1 text-sm bg-transparent outline-none placeholder:text-stone-400 text-stone-700"
                        disabled={submittingComment || post.allowComments === false}
                    />
                    {inlineComment.trim() && (
                        <button type="submit" disabled={submittingComment} className="text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50 px-2 py-1">
                            Post
                        </button>
                    )}
                </form>
            </div>

            {/* ─── Comment Section ─── */}
            {showComments && <CommentSection postId={post.id} currentUser={currentUser} onComment={onComment} />}

            {/* Share toast */}
            {shareToast && (
                <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50 animate-fade-in">
                    Link copied to clipboard.
                </div>
            )}
        </article>
    );
};

export default PostCard;
