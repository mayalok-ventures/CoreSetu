import React, { useState, useEffect } from 'react';
import { knowledgeApi } from '@shared/lib/api-client';
import { VideoComment } from '@shared/types/knowledge';
import { formatDistanceToNow } from 'date-fns';

interface VideoCommentSectionProps {
    videoId: string;
}

const VideoCommentSection: React.FC<VideoCommentSectionProps> = ({ videoId }) => {
    const [comments, setComments] = useState<VideoComment[]>([]);
    const [loading, setLoading] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setLoading(true);
        knowledgeApi.getVideoComments(videoId, 1, 50)
            .then(res => setComments(res.data.comments))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [videoId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        setSubmitting(true);
        try {
            const res = await knowledgeApi.addVideoComment(videoId, newComment);
            setComments(prev => [res.data, ...prev]);
            setNewComment('');
        } catch (error) {
            console.error('Failed to add comment', error);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            <h3 className="text-base font-semibold text-stone-800">{comments.length} Comments</h3>

            {/* Add comment */}
            <form onSubmit={handleSubmit} className="flex items-start gap-3">
                <div className="flex-1">
                    <input
                        type="text"
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="w-full border-b border-stone-300 bg-transparent py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none"
                        disabled={submitting}
                    />
                </div>
                {newComment.trim() && (
                    <div className="flex items-center gap-2 pt-1">
                        <button type="button" onClick={() => setNewComment('')} className="text-sm text-stone-500 hover:text-stone-700 px-3 py-1.5 rounded-full">Cancel</button>
                        <button type="submit" disabled={submitting} className="text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 px-4 py-1.5 rounded-full disabled:opacity-50">Comment</button>
                    </div>
                )}
            </form>

            {/* Comments list */}
            {loading ? (
                <div className="flex justify-center py-6">
                    <div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                </div>
            ) : (
                <div className="space-y-4">
                    {comments.map(comment => {
                        const initial = comment.author.name?.[0]?.toUpperCase() || comment.author.username?.[0]?.toUpperCase() || 'U';
                        return (
                            <div key={comment.id} className="flex gap-3">
                                <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                                    {comment.author.avatar ? (
                                        <img src={comment.author.avatar} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-semibold text-brand-600">{initial}</div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-stone-800">{comment.author.name || comment.author.username || 'User'}</span>
                                        <span className="text-xs text-stone-400">{formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                                    </div>
                                    <p className="text-sm text-stone-700 mt-0.5">{comment.content}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default VideoCommentSection;
