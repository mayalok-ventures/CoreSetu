import React, { useState } from 'react';
import { Post } from '@shared/types/feed';
import { formatDistanceToNow } from 'date-fns';
import { FiHeart, FiMessageCircle, FiShare2, FiBookmark, FiMoreHorizontal, FiTrash2, FiEdit2, FiSend } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import CommentSection from './CommentSection';

interface User {
    id: string;
    username?: string;
    name?: string;
    avatar?: string;
}

interface PostCardProps {
    post: Post;
    currentUser: User;
    onLike: () => void;
    onSave: () => void;
    onComment: (postId: string, content: string) => Promise<any>;
    onDelete?: (postId: string) => void;
    onEdit?: (postId: string) => void;
    onSend?: (postId: string) => void;
    onAuthorClick?: (authorId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onLike, onSave, onComment, onDelete, onEdit, onSend, onAuthorClick }) => {
    const [showComments, setShowComments] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [likeAnimation, setLikeAnimation] = useState(false);
    const [inlineComment, setInlineComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);
    const [shareToast, setShareToast] = useState(false);
    const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
    const [expanded, setExpanded] = useState(false);

    const isOwner = currentUser.id === post.author.id;

    const handleDoubleTapLike = () => {
        if (!post.likedByUser) onLike();
        setLikeAnimation(true);
        setTimeout(() => setLikeAnimation(false), 800);
    };

    const handleInlineComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inlineComment.trim()) return;
        setSubmittingComment(true);
        await onComment(post.id, inlineComment);
        setInlineComment('');
        setSubmittingComment(false);
    };

    const handleShare = async () => {
        const url = window.location.origin + `/feed/posts/${post.id}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: `Post by ${post.author.name || post.author.username || 'User'}`, text: post.content, url });
            } else {
                await navigator.clipboard.writeText(post.content + '\n\n' + url);
                setShareToast(true);
                setTimeout(() => setShareToast(false), 2000);
            }
        } catch {}
    };

    const initial = post.author.name?.[0]?.toUpperCase() || post.author.username?.[0]?.toUpperCase() || 'U';

    return (
        <article className="group bg-white border-b border-stone-200/60 mb-0 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3">
                <button onClick={() => onAuthorClick?.(post.author.id)} className="flex items-center gap-3 hover:opacity-80 transition">
                    <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-brand-100">
                        {post.author.avatar ? (
                            <img src={post.author.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                                {initial}
                            </div>
                        )}
                    </div>
                    <div className="text-left">
                        <p className="text-sm font-semibold text-stone-800 leading-tight">{post.author.name || post.author.username}</p>
                        <p className="text-xs text-stone-400">{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</p>
                    </div>
                </button>
                <div className="relative">
                    <button onClick={() => setShowMenu(!showMenu)} className="text-stone-400 hover:text-stone-600 p-1 rounded-lg hover:bg-stone-100 transition">
                        <FiMoreHorizontal className="w-5 h-5" />
                    </button>
                    {showMenu && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                            <div className="absolute right-0 top-9 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-20 min-w-[140px]">
                                {isOwner && (
                                    <>
                                        <button onClick={() => { onEdit?.(post.id); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiEdit2 className="w-4 h-4" /> Edit
                                        </button>
                                        <button onClick={() => { onDelete?.(post.id); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                                            <FiTrash2 className="w-4 h-4" /> Delete
                                        </button>
                                    </>
                                )}
                                <button onClick={handleShare} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                    <FiShare2 className="w-4 h-4" /> Share
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="relative" onDoubleClick={handleDoubleTapLike}>
                {post.mediaUrls && post.mediaUrls.length > 0 && post.mediaUrls[0] !== '' ? (
                    <div className="relative">
                        <img src={post.mediaUrls[currentMediaIndex]} alt="" className="w-full object-contain bg-stone-100" />
                        {/* Carousel arrows */}
                        {post.mediaUrls.length > 1 && (
                            <>
                                {currentMediaIndex > 0 && (
                                    <button onClick={(e) => { e.stopPropagation(); setCurrentMediaIndex(prev => prev - 1); }} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 shadow flex items-center justify-center text-stone-600 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity">
                                        ‹
                                    </button>
                                )}
                                {currentMediaIndex < post.mediaUrls.length - 1 && (
                                    <button onClick={(e) => { e.stopPropagation(); setCurrentMediaIndex(prev => prev + 1); }} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 shadow flex items-center justify-center text-stone-600 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity">
                                        ›
                                    </button>
                                )}
                                {/* Dots */}
                                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                                    {post.mediaUrls.map((_, i) => (
                                        <div key={i} className={`w-1.5 h-1.5 rounded-full transition ${i === currentMediaIndex ? 'bg-brand-500' : 'bg-white/60'}`} />
                                    ))}
                                </div>
                            </>
                        )}
                        {post.content && (
                            <div className="px-4 py-3">
                                <p className={`text-sm text-stone-800 whitespace-pre-wrap ${!expanded ? 'line-clamp-2' : ''}`}>
                                    <span className="font-semibold">{post.author.name || post.author.username}</span>{' '}
                                    {post.content}
                                </p>
                                {!expanded && post.content.length > 80 && (
                                    <button onClick={() => setExpanded(true)} className="text-sm text-stone-400 hover:text-stone-600 mt-0.5">
                                        more
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="px-4 py-4">
                        <p className={`text-[15px] text-stone-800 whitespace-pre-wrap leading-relaxed ${!expanded ? 'line-clamp-2' : ''}`}>
                            {post.content}
                        </p>
                        {!expanded && post.content.length > 100 && (
                            <button onClick={() => setExpanded(true)} className="text-sm text-stone-400 hover:text-stone-600 mt-1">
                                Read more
                            </button>
                        )}
                    </div>
                )}
                {likeAnimation && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <FaHeart className="w-16 h-16 text-brand-500 drop-shadow-lg animate-ping" />
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="px-4 py-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                        <button onClick={onLike} className="p-2 rounded-lg hover:bg-stone-50 transition active:scale-110">
                            {post.likedByUser ? (
                                <FaHeart className="w-5 h-5 text-accent-500" />
                            ) : (
                                <FiHeart className="w-5 h-5 text-stone-500 hover:text-stone-700" />
                            )}
                        </button>
                        <button onClick={() => setShowComments(!showComments)} className="p-2 rounded-lg hover:bg-stone-50 transition">
                            <FiMessageCircle className="w-5 h-5 text-stone-500 hover:text-stone-700" />
                        </button>
                        <button onClick={() => onSend?.(post.id)} className="p-2 rounded-lg hover:bg-stone-50 transition">
                            <FiSend className="w-5 h-5 text-stone-500 hover:text-stone-700" />
                        </button>
                    </div>
                    <button onClick={onSave} className="p-2 rounded-lg hover:bg-stone-50 transition">
                        {post.savedByUser ? (
                            <FiBookmark className="w-5 h-5 text-brand-600 fill-current" />
                        ) : (
                            <FiBookmark className="w-5 h-5 text-stone-500 hover:text-stone-700" />
                        )}
                    </button>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-3 mt-1 px-2">
                    {post.likeCount > 0 && (
                        <span className="text-xs font-semibold text-stone-700">{post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}</span>
                    )}
                    {post.commentCount > 0 && !showComments && (
                        <button onClick={() => setShowComments(true)} className="text-xs text-stone-400 hover:text-stone-600">
                            {post.commentCount} comment{post.commentCount !== 1 ? 's' : ''}
                        </button>
                    )}
                </div>
            </div>

            {/* Inline comment */}
            <div className="px-4 py-2 border-t border-stone-100">
                <form onSubmit={handleInlineComment} className="flex items-center gap-2">
                    <input type="text" value={inlineComment} onChange={(e) => setInlineComment(e.target.value)} placeholder="Write a comment..." className="flex-1 text-sm bg-transparent outline-none placeholder:text-stone-400 text-stone-700" disabled={submittingComment} />
                    {inlineComment.trim() && (
                        <button type="submit" disabled={submittingComment} className="text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50 px-2 py-1">Post</button>
                    )}
                </form>
            </div>

            {showComments && <CommentSection postId={post.id} currentUser={currentUser} onComment={onComment} />}

            {shareToast && (
                <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">
                    Link copied!
                </div>
            )}
        </article>
    );
};

export default PostCard;
