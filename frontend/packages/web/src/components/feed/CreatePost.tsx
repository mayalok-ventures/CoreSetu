import React, { useState, useRef } from 'react';
import { FiX, FiImage, FiMapPin, FiChevronRight, FiChevronLeft, FiLoader, FiCamera } from 'react-icons/fi';
import { feedApi } from '@shared/lib/api-client';
import { apiClient } from '@shared/lib/api-client';
import { PostType } from '@shared/types/feed';

interface CreatePostProps {
    onClose: () => void;
    onPostCreated: () => void;
}

type Step = 'type' | 'content' | 'preview';

const POST_TYPES: { key: PostType; label: string; icon: string; description: string }[] = [
    { key: 'portfolio', label: 'Post', icon: '📝', description: 'Share an update, article, or thought' },
    { key: 'job_listing', label: 'Job Listing', icon: '📋', description: 'Post a job opportunity' },
    { key: 'achievement', label: 'Achievement', icon: '🏆', description: 'Celebrate a milestone or win' },
    { key: 'video_pitch', label: 'Video Pitch', icon: '🎬', description: 'Share a 60s video introduction' },
    { key: 'company_update', label: 'Company Update', icon: '📣', description: 'Share company news or announcements' },
    { key: 'institution_update', label: 'Institution Update', icon: '🎓', description: 'Share academic updates or events' },
];

const CreatePost: React.FC<CreatePostProps> = ({ onClose, onPostCreated }) => {
    const [step, setStep] = useState<Step>('type');
    const [postType, setPostType] = useState<PostType>('portfolio');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [mediaUrls, setMediaUrls] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [skillInput, setSkillInput] = useState('');
    const [skills, setSkills] = useState<string[]>([]);
    const [location, setLocation] = useState('');
    const [allowComments, setAllowComments] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const handleSelectType = (type: PostType) => {
        setPostType(type);
        setStep('content');
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setUploading(true);
        const uploaded: string[] = [];
        for (const file of Array.from(files)) {
            const formData = new FormData();
            formData.append('file', file);
            try {
                const res = await apiClient.post('/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                if (res.data?.url) uploaded.push(res.data.url);
            } catch { }
        }
        setMediaUrls(prev => [...prev, ...uploaded]);
        setUploading(false);
    };

    const removeMedia = (index: number) => {
        setMediaUrls(prev => prev.filter((_, i) => i !== index));
    };

    const addSkill = () => {
        const s = skillInput.trim();
        if (s && !skills.includes(s)) {
            setSkills(prev => [...prev, s]);
            setSkillInput('');
        }
    };

    const handleSkillKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addSkill();
        }
    };

    const removeSkill = (skill: string) => {
        setSkills(prev => prev.filter(s => s !== skill));
    };

    const handleSubmit = async () => {
        if (!content.trim()) return;
        setSubmitting(true);
        try {
            await feedApi.createPost({
                content,
                postType,
                title: title || undefined,
                mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
                skillsTagged: skills.length > 0 ? skills : undefined,
                location: location || undefined,
                allowComments,
            });
            onPostCreated();
        } catch { }
        setSubmitting(false);
    };

    const selectedTypeMeta = POST_TYPES.find(t => t.key === postType);

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl animate-slide-up" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                        {step !== 'type' && (
                            <button
                                onClick={() => setStep(step === 'preview' ? 'content' : 'type')}
                                className="text-stone-400 hover:text-stone-600 p-1"
                            >
                                <FiChevronLeft className="w-5 h-5" />
                            </button>
                        )}
                        <h2 className="text-sm font-semibold text-stone-800 font-heading">
                            {step === 'type' ? 'Select Post Type' : step === 'content' ? 'Create Post' : 'Preview'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-600 p-1">
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* ─── STEP 1: Type Selection ─── */}
                {step === 'type' && (
                    <div className="p-4 max-h-[60vh] overflow-y-auto">
                        <div className="grid grid-cols-2 gap-3">
                            {POST_TYPES.map((type) => (
                                <button
                                    key={type.key}
                                    onClick={() => handleSelectType(type.key)}
                                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-stone-200 hover:border-brand-300 hover:bg-brand-50 transition group text-center"
                                >
                                    <span className="text-2xl">{type.icon}</span>
                                    <span className="text-sm font-semibold text-stone-700 group-hover:text-brand-600">{type.label}</span>
                                    <span className="text-xs text-stone-400 leading-tight">{type.description}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* ─── STEP 2: Content ─── */}
                {step === 'content' && (
                    <div className="max-h-[70vh] overflow-y-auto">
                        {/* Type badge */}
                        <div className="px-5 pt-3 pb-2">
                            <span className="text-xs bg-stone-100 text-stone-600 px-2.5 py-1 rounded-full font-medium">
                                {selectedTypeMeta?.icon} {selectedTypeMeta?.label}
                            </span>
                        </div>

                        {/* Title (optional, for job listings/achievements) */}
                        {(postType === 'job_listing' || postType === 'achievement' || postType === 'company_update' || postType === 'institution_update') && (
                            <div className="px-5 pt-2">
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Title (optional)"
                                    maxLength={200}
                                    className="w-full text-base font-semibold bg-transparent outline-none placeholder:text-stone-300 text-stone-800 font-heading"
                                />
                            </div>
                        )}

                        {/* Content */}
                        <div className="px-5 py-2">
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder={
                                    postType === 'job_listing' ? 'Describe the role, requirements, and ideal candidate...' :
                                    postType === 'achievement' ? 'Share what you achieved...' :
                                    'Share an update...'
                                }
                                rows={6}
                                maxLength={2200}
                                className="w-full text-sm bg-transparent outline-none resize-none placeholder:text-stone-400 text-stone-700 leading-relaxed"
                                autoFocus
                            />
                            <p className="text-xs text-stone-300 text-right">{content.length}/2200</p>
                        </div>

                        {/* Media upload */}
                        {mediaUrls.length > 0 && (
                            <div className="px-5 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
                                {mediaUrls.map((url, i) => (
                                    <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                                        <img src={url} alt="" className="w-full h-full object-cover" />
                                        <button
                                            onClick={() => removeMedia(i)}
                                            className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center text-white text-xs"
                                        >×</button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Skill tags */}
                        <div className="px-5 pb-3">
                            <div className="flex flex-wrap gap-1.5 mb-2">
                                {skills.map((skill, i) => (
                                    <span key={i} className="text-xs bg-brand-50 text-brand-600 px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1">
                                        {skill}
                                        <button onClick={() => removeSkill(skill)} className="text-brand-400 hover:text-brand-600">×</button>
                                    </span>
                                ))}
                            </div>
                            <input
                                type="text"
                                value={skillInput}
                                onChange={(e) => setSkillInput(e.target.value)}
                                onKeyDown={handleSkillKeyDown}
                                placeholder="Add skills (press Enter)"
                                className="w-full text-xs bg-transparent outline-none placeholder:text-stone-300 text-stone-600 py-1"
                            />
                        </div>

                        {/* Location */}
                        <div className="px-5 pb-3">
                            <div className="flex items-center gap-2 text-stone-400">
                                <FiMapPin className="w-3.5 h-3.5" />
                                <input
                                    type="text"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    placeholder="Add location"
                                    className="flex-1 text-xs bg-transparent outline-none placeholder:text-stone-300 text-stone-600 py-1"
                                />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between px-5 py-3 border-t border-stone-100">
                            <div className="flex items-center gap-2">
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/*,video/*"
                                    multiple
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                                <button
                                    onClick={() => fileRef.current?.click()}
                                    disabled={uploading}
                                    className="p-2 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition disabled:opacity-50"
                                >
                                    {uploading ? <FiLoader className="w-5 h-5 animate-spin" /> : <FiImage className="w-5 h-5" />}
                                </button>
                                <button
                                    onClick={() => fileRef.current?.click()}
                                    disabled={uploading}
                                    className="p-2 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition disabled:opacity-50"
                                >
                                    <FiCamera className="w-5 h-5" />
                                </button>
                            </div>
                            <button
                                onClick={() => setStep('preview')}
                                disabled={!content.trim()}
                                className="flex items-center gap-1 text-sm font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-4 py-2 rounded-lg transition disabled:opacity-50"
                            >
                                Preview <FiChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}

                {/* ─── STEP 3: Preview ─── */}
                {step === 'preview' && (
                    <div className="max-h-[70vh] overflow-y-auto">
                        <div className="p-5">
                            <p className="text-xs text-stone-400 uppercase tracking-wider mb-3">This is how your post will appear</p>

                            {/* Preview card */}
                            <div className="border border-stone-200 rounded-xl overflow-hidden">
                                {/* Header */}
                                <div className="flex items-center gap-3 px-4 py-3">
                                    <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                                        You
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-stone-800">You</p>
                                        <p className="text-xs text-stone-400">Just now</p>
                                    </div>
                                </div>

                                {/* Post type badge */}
                                {selectedTypeMeta && postType !== 'portfolio' && (
                                    <div className="px-4 pb-2">
                                        <span className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                                            {selectedTypeMeta.icon} {selectedTypeMeta.label}
                                        </span>
                                    </div>
                                )}

                                {/* Title */}
                                {title && (
                                    <div className="px-4 pb-1">
                                        <h3 className="text-base font-semibold text-stone-900 font-heading">{title}</h3>
                                    </div>
                                )}

                                {/* Content */}
                                <div className="px-4 pb-3">
                                    <p className="text-sm text-stone-700 whitespace-pre-wrap">{content}</p>
                                </div>

                                {/* Skills */}
                                {skills.length > 0 && (
                                    <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                                        {skills.map((s, i) => (
                                            <span key={i} className="text-xs bg-brand-50 text-brand-600 px-2.5 py-0.5 rounded-full font-medium">{s}</span>
                                        ))}
                                    </div>
                                )}

                                {/* Location */}
                                {location && (
                                    <div className="px-4 pb-2 text-xs text-stone-400 flex items-center gap-1">
                                        <FiMapPin className="w-3 h-3" /> {location}
                                    </div>
                                )}

                                {/* Media preview */}
                                {mediaUrls.length > 0 && (
                                    <div className="flex gap-1 overflow-x-auto">
                                        {mediaUrls.map((url, i) => (
                                            <img key={i} src={url} alt="" className="w-full h-48 object-cover flex-shrink-0" />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Submit */}
                        <div className="flex items-center justify-between px-5 py-3 border-t border-stone-100">
                            <label className="flex items-center gap-2 text-xs text-stone-500">
                                <input
                                    type="checkbox"
                                    checked={allowComments}
                                    onChange={(e) => setAllowComments(e.target.checked)}
                                    className="rounded text-brand-600 focus:ring-brand-500"
                                />
                                Allow comments
                            </label>
                            <button
                                onClick={handleSubmit}
                                disabled={submitting || !content.trim()}
                                className="text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-5 py-2 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
                            >
                                {submitting && <FiLoader className="w-4 h-4 animate-spin" />}
                                {submitting ? 'Publishing...' : 'Publish'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CreatePost;
