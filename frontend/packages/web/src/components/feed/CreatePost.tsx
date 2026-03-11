import React, { useState, useRef } from 'react';
import { feedApi, apiClient } from '@shared/lib/api-client';
import { FiX, FiImage, FiUpload } from 'react-icons/fi';

interface CreatePostProps {
    onClose: () => void;
    onPostCreated: () => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ onClose, onPostCreated }) => {
    const [content, setContent] = useState('');
    const [mediaUrl, setMediaUrl] = useState('');
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [preview, setPreview] = useState('');
    const fileRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setPreview(URL.createObjectURL(file));
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await apiClient.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setMediaUrl(res.data.url);
        } catch (error) {
            console.error('Upload failed', error);
            setPreview('');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) return;
        setSubmitting(true);
        try {
            const mediaUrls = mediaUrl ? [mediaUrl] : [];
            await feedApi.createPost({ content, mediaUrls });
            onPostCreated();
            onClose();
        } catch (error) {
            console.error('Failed to create post', error);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
                    <h2 className="text-sm font-semibold text-stone-800">Create post</h2>
                    <button onClick={handleSubmit} disabled={!content.trim() || submitting} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:text-stone-300">
                        {submitting ? 'Posting...' : 'Share'}
                    </button>
                </div>

                <div className="p-4">
                    <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="What's on your mind?" rows={5} maxLength={2200} className="w-full text-sm bg-transparent outline-none resize-none placeholder:text-stone-400 text-stone-800" disabled={submitting} autoFocus />
                    <div className="flex items-center justify-between text-xs text-stone-400 mt-1">
                        <span>{content.length}/2,200</span>
                    </div>
                </div>

                {/* Image preview */}
                {preview && (
                    <div className="px-4 pb-3 relative">
                        <img src={preview} alt="Preview" className="w-full max-h-64 object-cover rounded-xl" />
                        {uploading && (
                            <div className="absolute inset-4 flex items-center justify-center bg-black/30 rounded-xl">
                                <div className="w-6 h-6 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                            </div>
                        )}
                        <button onClick={() => { setPreview(''); setMediaUrl(''); }} className="absolute top-6 right-6 bg-black/50 text-white p-1 rounded-full hover:bg-black/70">
                            <FiX className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* Upload area */}
                <div className="px-4 pb-4 flex items-center gap-2">
                    <input type="file" ref={fileRef} accept="image/*" onChange={handleFileUpload} className="hidden" />
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex items-center gap-2 px-3 py-2 text-sm text-stone-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition">
                        <FiImage className="w-5 h-5" />
                        <span>{uploading ? 'Uploading...' : 'Add image'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CreatePost;
