import React, { useState, useEffect } from 'react';
import { feedApi } from '@shared/lib/api-client';
import { Comment } from '@shared/types/feed';
import { formatDistanceToNow } from 'date-fns';
import { FiSend, FiChevronDown, FiChevronUp, FiCornerDownRight, FiHeart } from 'react-icons/fi';

interface CommentSectionProps {
    postId: string;
    currentUser: any;
    onComment: (postId: string, content: string) => Promise<any>;
    isPostOwner?: boolean;
}

const CommentSection: React.FC<CommentSectionProps> = ({ postId, currentUser, onComment, isPostOwner }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [replyTo, setReplyTo] = useState<Comment | null>(null);
    const [replyContent, setReplyContent] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [expanded, setExpanded] = useState(false);

    const loadComments = async (pageNum: number = 1) => {
        setLoading(true);
        try {
            const res = await feedApi.getComments(postId, pageNum);
            const newComments = res.data.comments || [];
            setComments(pageNum === 1 ? newComments : [...comments, ...newComments]);
            setTotal(res.data.total || 0);
        } catch { }
        setLoading(false);
    };

    useEffect(() => { loadComments(); }, [postId]);

    const handleReply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setSubmitting(true);
        try {
            const res = await feedApi.addComment(postId, replyContent, replyTo?.id);
            if (res.data) {
                setComments(prev => [...prev, res.data]);
                setTotal(prev => prev + 1);
            }
            setReplyContent('');
            setReplyTo(null);
        } catch { }
        setSubmitting(false);
    };

    const handlePin = async (commentId: string) => {
        try {
            const res = await feedApi.pinComment(commentId);
            setComments(prev =>
                prev.map(c => c.id === commentId ? { ...c, isPinned: res.data.isPinned } : c)
            );
        } catch { }
    };

    const handleLikeComment = async (commentId: string) => {
        const comment = comments.find(c => c.id === commentId);
        if (!comment) return;
        const isLiked = comment.likes?.includes(currentUser.id);
        try {
            if (isLiked) {
                await feedApi.unlikeComment(commentId);
                setComments(prev =>
                    prev.map(c => c.id === commentId
                        ? { ...c, likes: c.likes?.filter(l => l !== currentUser.id), likeCount: Math.max(0, (c.likeCount || 0) - 1) }
                        : c
                    )
                );
            } else {
                await feedApi.likeComment(commentId);
                setComments(prev =>
                    prev.map(c => c.id === commentId
                        ? { ...c, likes: [...(c.likes || []), currentUser.id], likeCount: (c.likeCount || 0) + 1 }
                        : c
                    )
                );
            }
        } catch { }
    };

    const handleDelete = async (commentId: string) => {
        try {
            await feedApi.deleteComment(commentId);
            setComments(prev => prev.filter(c => c.id !== commentId));
            setTotal(prev => prev - 1);
        } catch { }
    };

    // Sort: pinned first, then by date
    const sortedComments = [...comments].sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return 0;
    });

    const displayComments = expanded ? sortedComments : sortedComments.slice(0, 2);

    const initial = (name?: string) => (name?.[0] || 'U').toUpperCase();

    return (
        <div className="border-t border-stone-100">
            {loading ? (
                <div className="flex justify-center py-4">
                    <div className="w-5 h-5 border-2 border-stone-200 border-t-brand-500 rounded-full animate-spin" />
                </div>
            ) : (
                <div>
                    {/* Comments list */}
                    {displayComments.map((comment) => {
                        const isLiked = comment.likes?.includes(currentUser.id);
                        const isOwner = comment.author.id === currentUser.id;
                        return (
                            <div key={comment.id} className="px-4 py-3 border-b border-stone-50 last:border-0">
                                {/* Pinned label */}
                                {comment.isPinned && (
                                    <div className="flex items-center gap-1 text-xs text-brand-600 font-medium mb-1">
                                        📌 Pinned
                                    </div>
                                )}

                                <div className="flex gap-2.5">
                                    <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 mt-0.5">
                                        {comment.author.avatar ? (
                                            <img src={comment.author.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                                                {initial(comment.author.name || comment.author.username)}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-semibold text-stone-800">
                                                {comment.author.name || comment.author.username}
                                            </span>
                                            <span className="text-xs text-stone-400">
                                                {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                            </span>
                                        </div>
                                        <p className="text-sm text-stone-600 mt-0.5 leading-relaxed">{comment.content}</p>

                                        {/* Actions */}
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <button
                                                onClick={() => handleLikeComment(comment.id)}
                                                className="flex items-center gap-1 text-xs text-stone-400 hover:text-stone-600"
                                            >
                                                <FiHeart className={`w-3 h-3 ${isLiked ? 'text-red-500 fill-current' : ''}`} />
                                                {(comment.likeCount || 0) > 0 && <span>{comment.likeCount}</span>}
                                            </button>
                                            <button
                                                onClick={() => setReplyTo(comment)}
                                                className="text-xs text-stone-400 hover:text-stone-600 font-medium"
                                            >
                                                Reply
                                            </button>
                                            {isPostOwner && (
                                                <button
                                                    onClick={() => handlePin(comment.id)}
                                                    className="text-xs text-stone-400 hover:text-brand-600 font-medium"
                                                >
                                                    {comment.isPinned ? 'Unpin' : 'Pin'}
                                                </button>
                                            )}
                                            {isOwner && (
                                                <button
                                                    onClick={() => handleDelete(comment.id)}
                                                    className="text-xs text-stone-400 hover:text-red-500 font-medium"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {/* Show more/less */}
                    {total > 2 && (
                        <button
                            onClick={() => { setExpanded(!expanded); if (!expanded && comments.length < total) { setPage(p => p + 1); loadComments(page + 1); } }}
                            className="w-full py-2.5 flex items-center justify-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-700 hover:bg-stone-50 transition"
                        >
                            {expanded ? (
                                <>Show Less <FiChevronUp className="w-3.5 h-3.5" /></>
                            ) : (
                                <>View all {total} comments <FiChevronDown className="w-3.5 h-3.5" /></>
                            )}
                        </button>
                    )}

                    {/* Reply form */}
                    {replyTo && (
                        <div className="px-4 py-2 bg-stone-50 border-t border-stone-100">
                            <div className="flex items-center gap-2 mb-1.5">
                                <FiCornerDownRight className="w-3.5 h-3.5 text-stone-400" />
                                <span className="text-xs text-stone-500">
                                    Replying to <strong>{replyTo.author.name || replyTo.author.username}</strong>
                                </span>
                                <button onClick={() => { setReplyTo(null); setReplyContent(''); }} className="text-xs text-stone-400 hover:text-stone-600 ml-auto">Cancel</button>
                            </div>
                            <form onSubmit={handleReply} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={replyContent}
                                    onChange={(e) => setReplyContent(e.target.value)}
                                    placeholder="Write a reply..."
                                    className="flex-1 text-sm bg-transparent outline-none placeholder:text-stone-400 text-stone-700"
                                    autoFocus
                                />
                                <button type="submit" disabled={!replyContent.trim() || submitting} className="text-brand-600 disabled:opacity-50 p-1">
                                    <FiSend className="w-4 h-4" />
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CommentSection;
