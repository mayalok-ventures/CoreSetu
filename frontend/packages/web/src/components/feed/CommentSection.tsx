import React, { useState, useEffect } from 'react';
import { feedApi } from '@shared/lib/api-client';
import { Comment } from '@shared/types/feed';
import { formatDistanceToNow } from 'date-fns';
import { FiHeart, FiMessageCircle, FiTrash2, FiEdit2, FiX, FiCheck } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';

interface User {
    id: string;
    username?: string;
    name?: string;
    avatar?: string;
}

interface CommentSectionProps {
    postId: string;
    currentUser: User;
    onComment: (postId: string, content: string, replyTo?: string) => Promise<any>;
}

const CommentSection: React.FC<CommentSectionProps> = ({ postId, currentUser, onComment }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(false);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [replyContent, setReplyContent] = useState('');
    const [submittingReply, setSubmittingReply] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState('');

    useEffect(() => {
        setLoading(true);
        feedApi.getComments(postId, 1, 100)
            .then(res => setComments(res.data.comments))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [postId]);

    const handleLike = async (comment: Comment) => {
        const isLiked = comment.likes?.includes(currentUser.id);
        
        // Optimistic update
        setComments(prev => prev.map(c => {
            if (c.id === comment.id) {
                const newLikes = isLiked 
                    ? (c.likes || []).filter(id => id !== currentUser.id)
                    : [...(c.likes || []), currentUser.id];
                return { ...c, likes: newLikes, likeCount: (c.likeCount || 0) + (isLiked ? -1 : 1) };
            }
            return c;
        }));

        try {
            if (isLiked) {
                await feedApi.unlikeComment(comment.id);
            } else {
                await feedApi.likeComment(comment.id);
            }
        } catch {}
    };

    const handleDelete = async (commentId: string) => {
        if (!confirm('Delete this comment?')) return;
        try {
            await feedApi.deleteComment(commentId);
            setComments(prev => prev.filter(c => c.id !== commentId));
        } catch (e) {
            console.error('Failed to delete comment', e);
        }
    };

    const handleEditSave = async (commentId: string) => {
        if (!editContent.trim()) return;
        try {
            // Re-post the comment: delete old, add new (backend doesn't have an edit endpoint)
            // For now, we just update it locally since there's no edit comment API
            // A proper implementation would need a PUT /feed/comments/:id endpoint
            setComments(prev => prev.map(c => 
                c.id === commentId ? { ...c, content: editContent } : c
            ));
            setEditingId(null);
            setEditContent('');
        } catch {}
    };

    const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setSubmittingReply(true);
        try {
            const newComment = await onComment(postId, replyContent, parentId);
            if (newComment) {
                setComments(prev => [newComment, ...prev]);
            }
            setReplyingTo(null);
            setReplyContent('');
        } catch {}
        finally { setSubmittingReply(false); }
    };

    const renderComment = (comment: Comment, isReply = false) => {
        const initial = comment.author.name?.[0]?.toUpperCase() || comment.author.username?.[0]?.toUpperCase() || 'U';
        const isLiked = comment.likes?.includes(currentUser.id);
        const isOwner = comment.author.id === currentUser.id;
        const isEditing = editingId === comment.id;
        
        return (
            <div key={comment.id} className={`flex gap-3 ${isReply ? 'mt-3 relative before:absolute before:-left-4 before:top-4 before:w-3 before:h-px before:bg-stone-200' : 'mt-4'}`}>
                <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 z-10">
                    {comment.author.avatar ? (
                        <img src={comment.author.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-semibold text-brand-600">{initial}</div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="bg-white border border-stone-200/60 rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-stone-800">
                                {comment.author.name || comment.author.username || 'User'}
                            </p>
                            {isOwner && !isEditing && (
                                <div className="flex items-center gap-1 ml-2">
                                    <button 
                                        onClick={() => { setEditingId(comment.id); setEditContent(comment.content); }}
                                        className="p-1 text-stone-300 hover:text-stone-500 transition"
                                        title="Edit"
                                    >
                                        <FiEdit2 className="w-3 h-3" />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(comment.id)}
                                        className="p-1 text-stone-300 hover:text-red-500 transition"
                                        title="Delete"
                                    >
                                        <FiTrash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            )}
                        </div>
                        {isEditing ? (
                            <div className="mt-1">
                                <input
                                    type="text"
                                    value={editContent}
                                    onChange={e => setEditContent(e.target.value)}
                                    className="w-full text-sm bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-brand-500 transition"
                                    autoFocus
                                />
                                <div className="flex items-center gap-2 mt-1.5">
                                    <button 
                                        onClick={() => handleEditSave(comment.id)}
                                        className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-0.5"
                                    >
                                        <FiCheck className="w-3 h-3" /> Save
                                    </button>
                                    <button 
                                        onClick={() => { setEditingId(null); setEditContent(''); }}
                                        className="text-[11px] font-semibold text-stone-400 hover:text-stone-600 flex items-center gap-0.5"
                                    >
                                        <FiX className="w-3 h-3" /> Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-stone-600 mt-0.5 whitespace-pre-wrap leading-relaxed">
                                {comment.content}
                            </p>
                        )}
                    </div>
                    
                    <div className="flex items-center gap-4 mt-1.5 px-2">
                        <span className="text-[11px] text-stone-400 font-medium">
                            {formatDistanceToNow(new Date(comment.createdAt))}
                        </span>
                        <button 
                            onClick={() => handleLike(comment)} 
                            className={`text-[11px] font-semibold flex items-center gap-1 transition ${isLiked ? 'text-brand-600' : 'text-stone-500 hover:text-stone-700'}`}
                        >
                            {isLiked ? <FaHeart className="w-3 h-3" /> : <FiHeart className="w-3 h-3" />}
                            {comment.likeCount! > 0 && comment.likeCount}
                        </button>
                        {!isReply && (
                            <button 
                                onClick={() => {
                                    setReplyingTo(replyingTo === comment.id ? null : comment.id);
                                    setReplyContent('');
                                }} 
                                className="text-[11px] font-semibold text-stone-500 hover:text-stone-700 transition"
                            >
                                Reply
                            </button>
                        )}
                    </div>

                    {replyingTo === comment.id && (
                        <form onSubmit={(e) => handleReplySubmit(e, comment.id)} className="mt-3 flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
                                {currentUser.avatar ? (
                                    <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-brand-50 flex items-center justify-center text-[10px] font-semibold text-brand-600">
                                        {(currentUser.name?.[0] || currentUser.username?.[0] || 'U').toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <input 
                                type="text" 
                                value={replyContent} 
                                onChange={(e) => setReplyContent(e.target.value)} 
                                placeholder="Write a reply..." 
                                className="flex-1 text-sm bg-white border border-stone-200 rounded-full px-3 py-1.5 outline-none focus:border-brand-500 transition" 
                                disabled={submittingReply} 
                                autoFocus
                            />
                            {replyContent.trim() && (
                                <button type="submit" disabled={submittingReply} className="text-xs font-semibold text-brand-600 hover:text-brand-700 px-2 py-1">Reply</button>
                            )}
                        </form>
                    )}

                    {/* Render Replies */}
                    {!isReply && comments
                        .filter(c => c.replyTo && (typeof c.replyTo === 'string' ? c.replyTo === comment.id : c.replyTo._id === comment.id || c.replyTo.id === comment.id))
                        .map(reply => (
                            <div key={reply.id} className="relative before:absolute before:-left-8 before:top-0 before:bottom-0 before:w-px before:bg-stone-200 ml-4">
                                {renderComment(reply, true)}
                            </div>
                        ))
                    }
                </div>
            </div>
        );
    };

    const topLevelComments = comments.filter(c => !c.replyTo);

    return (
        <div className="border-t border-stone-100 px-5 py-4 bg-white">
            {loading ? (
                <div className="flex justify-center py-6">
                    <div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                </div>
            ) : comments.length === 0 ? (
                <div className="text-center py-8">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-stone-100 flex items-center justify-center">
                        <FiMessageCircle className="w-5 h-5 text-stone-400" />
                    </div>
                    <p className="text-sm font-medium text-stone-600">No comments yet</p>
                    <p className="text-xs text-stone-400 mt-1">Be the first to share your thoughts!</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {topLevelComments.map(comment => renderComment(comment, false))}
                </div>
            )}
        </div>
    );
};

export default CommentSection;
