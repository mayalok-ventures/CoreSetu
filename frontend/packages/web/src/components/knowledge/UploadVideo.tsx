import React, { useState, useRef } from 'react';
import { apiClient, knowledgeApi } from '@shared/lib/api-client';
import { FiX, FiUpload, FiImage } from 'react-icons/fi';

interface UploadVideoProps {
    onClose: () => void;
    onVideoCreated: () => void;
}

const UploadVideo: React.FC<UploadVideoProps> = ({ onClose, onVideoCreated }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [thumbnailUrl, setThumbnailUrl] = useState('');
    const [tags, setTags] = useState('');
    const [duration, setDuration] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [videoPreview, setVideoPreview] = useState('');
    const videoRef = useRef<HTMLInputElement>(null);
    const thumbRef = useRef<HTMLInputElement>(null);

    const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setUploadProgress(0);

        // Get duration from video
        const videoEl = document.createElement('video');
        videoEl.preload = 'metadata';
        videoEl.onloadedmetadata = () => {
            setDuration(Math.round(videoEl.duration));
            URL.revokeObjectURL(videoEl.src);
        };
        videoEl.src = URL.createObjectURL(file);
        setVideoPreview(URL.createObjectURL(file));

        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await apiClient.post('/upload/video', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (e) => {
                    if (e.total) setUploadProgress(Math.round((e.loaded / e.total) * 100));
                },
            });
            setVideoUrl(res.data.url);
        } catch (error) {
            console.error('Video upload failed', error);
            setVideoPreview('');
        } finally {
            setUploading(false);
        }
    };

    const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await apiClient.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setThumbnailUrl(res.data.url);
        } catch (error) {
            console.error('Thumbnail upload failed', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !videoUrl) return;
        setSubmitting(true);
        try {
            await knowledgeApi.uploadVideo({
                title,
                description,
                videoUrl,
                thumbnailUrl,
                duration,
                tags: tags.split(',').map(t => t.trim()).filter(Boolean),
            });
            onVideoCreated();
            onClose();
        } catch (error) {
            console.error('Failed to create video', error);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100 sticky top-0 bg-white rounded-t-2xl z-10">
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
                    <h2 className="text-sm font-semibold text-stone-800">Upload Video</h2>
                    <button onClick={handleSubmit} disabled={!title.trim() || !videoUrl || submitting} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:text-stone-300">
                        {submitting ? 'Publishing...' : 'Publish'}
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    {/* Video Upload */}
                    {!videoPreview ? (
                        <div
                            onClick={() => videoRef.current?.click()}
                            className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50/30 transition"
                        >
                            <FiUpload className="w-8 h-8 mx-auto text-stone-400 mb-3" />
                            <p className="text-sm font-medium text-stone-600">Click to upload video</p>
                            <p className="text-xs text-stone-400 mt-1">MP4, WebM, MOV up to 100MB</p>
                        </div>
                    ) : (
                        <div className="relative rounded-xl overflow-hidden bg-black">
                            <video src={videoPreview} className="w-full max-h-48 object-contain" controls />
                            {uploading && (
                                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
                                    <div className="w-48 h-2 bg-white/20 rounded-full overflow-hidden">
                                        <div className="h-full bg-brand-500 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                                    </div>
                                    <span className="text-white text-xs mt-2">{uploadProgress}%</span>
                                </div>
                            )}
                            {!uploading && (
                                <button type="button" onClick={() => { setVideoPreview(''); setVideoUrl(''); }} className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70">
                                    <FiX className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}
                    <input type="file" ref={videoRef} accept="video/mp4,video/webm,video/quicktime" onChange={handleVideoUpload} className="hidden" />

                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Title *</label>
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Add a title..." maxLength={200} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Description</label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Tell viewers about your video..." rows={3} maxLength={5000} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none" />
                    </div>

                    {/* Thumbnail */}
                    <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Thumbnail</label>
                        <div className="flex items-center gap-3">
                            {thumbnailUrl ? (
                                <div className="relative w-32 aspect-video rounded-lg overflow-hidden">
                                    <img src={thumbnailUrl} alt="" className="w-full h-full object-cover" />
                                    <button type="button" onClick={() => setThumbnailUrl('')} className="absolute top-1 right-1 bg-black/50 text-white p-0.5 rounded-full"><FiX className="w-3 h-3" /></button>
                                </div>
                            ) : (
                                <button type="button" onClick={() => thumbRef.current?.click()} className="flex items-center gap-2 px-3 py-2 text-sm text-stone-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition border border-stone-200">
                                    <FiImage className="w-4 h-4" />
                                    <span>Upload thumbnail</span>
                                </button>
                            )}
                        </div>
                        <input type="file" ref={thumbRef} accept="image/*" onChange={handleThumbnailUpload} className="hidden" />
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Tags</label>
                        <input type="text" value={tags} onChange={e => setTags(e.target.value)} placeholder="javascript, tutorial, react (comma-separated)" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UploadVideo;
