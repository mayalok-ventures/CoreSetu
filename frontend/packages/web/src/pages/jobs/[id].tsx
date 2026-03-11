import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { jobsApi } from '@shared/lib/api-client';
import Layout from '../../components/layout/Layout';
import { formatDistanceToNow } from 'date-fns';
import {
    FiArrowLeft, FiMapPin, FiBriefcase, FiClock, FiDollarSign,
    FiBookmark, FiShare2, FiExternalLink, FiUsers, FiCheckCircle,
} from 'react-icons/fi';

export default function JobDetailPage() {
    const router = useRouter();
    const { id } = router.query;
    const { user, isLoading: authLoading } = useAuth();
    const [job, setJob] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saved, setSaved] = useState(false);
    const [applied, setApplied] = useState(false);
    const [shareToast, setShareToast] = useState(false);

    useEffect(() => {
        if (!id || typeof id !== 'string') return;
        setLoading(true);
        jobsApi.getJob(id)
            .then(res => setJob(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [id]);

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }
    if (!user) { router.push('/auth/login'); return null; }

    if (loading) {
        return (
            <Layout>
                <div className="max-w-3xl mx-auto px-4 py-4">
                    <div className="flex justify-center py-20">
                        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                </div>
            </Layout>
        );
    }

    if (!job) {
        return (
            <Layout>
                <div className="max-w-3xl mx-auto px-4 py-4">
                    <button onClick={() => router.push('/jobs')} className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 mb-4 transition">
                        <FiArrowLeft className="w-4 h-4" />
                        Back to Jobs
                    </button>
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                            <FiBriefcase className="w-8 h-8 text-stone-400" />
                        </div>
                        <h3 className="text-2xl font-light text-stone-900 mb-2">Job Not Found</h3>
                        <p className="text-sm text-stone-500">This job may have been removed or doesn't exist yet.</p>
                    </div>
                </div>
            </Layout>
        );
    }

    const companyName = job.company?.name || job.companyName || 'Company';
    const companyLogo = job.company?.logo || job.companyLogo || null;
    const initial = companyName[0].toUpperCase();

    const handleShare = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: job.title, url });
            } else {
                await navigator.clipboard.writeText(url);
                setShareToast(true);
                setTimeout(() => setShareToast(false), 2000);
            }
        } catch {}
    };

    return (
        <Layout>
            <div className="max-w-3xl mx-auto px-4 py-4">
                {/* Back */}
                <button onClick={() => router.push('/jobs')} className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 mb-4 transition">
                    <FiArrowLeft className="w-4 h-4" />
                    Back to Jobs
                </button>

                {/* Header Card */}
                <div className="bg-white border border-stone-200 rounded-xl p-5">
                    <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-stone-100 flex items-center justify-center">
                            {companyLogo ? (
                                <img src={companyLogo} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-xl font-bold text-stone-400">{initial}</span>
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h1 className="text-lg font-semibold text-stone-900 leading-snug">{job.title}</h1>
                            <p className="text-sm text-stone-500 mt-0.5">{companyName}</p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs text-stone-400">
                                <span className="flex items-center gap-1"><FiMapPin className="w-3.5 h-3.5" />{job.location}</span>
                                <span className="flex items-center gap-1"><FiBriefcase className="w-3.5 h-3.5" />{job.type}</span>
                                {job.salary && <span className="flex items-center gap-1"><FiDollarSign className="w-3.5 h-3.5" />{job.salary}</span>}
                                <span className="flex items-center gap-1"><FiClock className="w-3.5 h-3.5" />{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
                                <span className="flex items-center gap-1"><FiUsers className="w-3.5 h-3.5" />{job.applicants || 0} applicants</span>
                            </div>
                            {job.tags?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-3">
                                    {job.tags.map((tag: string) => (
                                        <span key={tag} className="text-[11px] font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">{tag}</span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-stone-100">
                        <button
                            onClick={() => setApplied(true)}
                            disabled={applied}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition ${applied ? 'bg-green-50 text-green-600 cursor-default' : 'bg-brand-600 text-white hover:bg-brand-700'}`}
                        >
                            {applied ? <><FiCheckCircle className="w-4 h-4" /> Applied</> : <><FiExternalLink className="w-4 h-4" /> Apply Now</>}
                        </button>
                        <button
                            onClick={() => setSaved(!saved)}
                            className={`p-2.5 rounded-lg border transition ${saved ? 'border-brand-200 bg-brand-50 text-brand-600' : 'border-stone-200 text-stone-500 hover:bg-stone-50'}`}
                        >
                            <FiBookmark className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                        </button>
                        <button
                            onClick={handleShare}
                            className="p-2.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 transition"
                        >
                            <FiShare2 className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Description */}
                {job.description && (
                    <div className="bg-white border border-stone-200 rounded-xl p-5 mt-3">
                        <h2 className="text-sm font-semibold text-stone-800 mb-3">About the Role</h2>
                        <p className="text-sm text-stone-600 whitespace-pre-wrap leading-relaxed">{job.description}</p>
                    </div>
                )}

                {/* Company Info */}
                <div className="bg-white border border-stone-200 rounded-xl p-5 mt-3 mb-4">
                    <h2 className="text-sm font-semibold text-stone-800 mb-3">About {companyName}</h2>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-stone-100 flex items-center justify-center">
                            {companyLogo ? (
                                <img src={companyLogo} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-sm font-bold text-stone-400">{initial}</span>
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-stone-800">{companyName}</p>
                            <p className="text-xs text-stone-400">{job.location}</p>
                        </div>
                    </div>
                </div>
            </div>

            {shareToast && (
                <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">
                    Link copied!
                </div>
            )}
        </Layout>
    );
}
