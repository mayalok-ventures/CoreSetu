import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { jobsApi } from '@shared/lib/api-client';
import Layout from '../../components/layout/Layout';
import { FiSearch, FiX, FiMapPin, FiBriefcase, FiClock, FiDollarSign, FiPlus, FiBookmark } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';

const JOB_TYPES = ['All', 'Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];

interface Job {
    id: string;
    title: string;
    company: { name: string; logo: string | null; id: string };
    location: string;
    type: string;
    salary: string;
    tags: string[];
    createdAt: string;
    applicants: number;
}

export default function JobsPage() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const [searchInput, setSearchInput] = useState('');
    const [activeType, setActiveType] = useState('All');
    const [savedJobs, setSavedJobs] = useState<Record<string, boolean>>({});
    const [showPostJob, setShowPostJob] = useState(false);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [jobsLoading, setJobsLoading] = useState(true);
    const [posting, setPosting] = useState(false);

    // Job form state
    const [jobForm, setJobForm] = useState({
        title: '',
        companyName: '',
        location: '',
        type: 'Full-time',
        salary: '',
        tags: '',
        description: '',
    });

    const profileType = user?.profileType || 'jobseeker';
    const canPostJobs = profileType === 'company' || profileType === 'college';

    // Fetch jobs from API
    useEffect(() => {
        if (!user) return;
        setJobsLoading(true);
        const search = searchInput.trim() || undefined;
        const type = activeType !== 'All' ? activeType : undefined;
        jobsApi.getJobs(1, 50, search, type)
            .then(res => setJobs(res.data.jobs || []))
            .catch(console.error)
            .finally(() => setJobsLoading(false));
    }, [user, searchInput, activeType]);

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }
    if (!user) { router.push('/auth/login'); return null; }

    const toggleSave = (jobId: string) => {
        setSavedJobs(prev => ({ ...prev, [jobId]: !prev[jobId] }));
    };

    const handlePostJob = async () => {
        if (!jobForm.title.trim() || !jobForm.companyName.trim() || !jobForm.location.trim() || !jobForm.description.trim()) return;
        setPosting(true);
        try {
            const tags = jobForm.tags.split(',').map(t => t.trim()).filter(Boolean);
            await jobsApi.createJob({
                title: jobForm.title,
                companyName: jobForm.companyName,
                location: jobForm.location,
                type: jobForm.type,
                salary: jobForm.salary,
                tags,
                description: jobForm.description,
            });
            setShowPostJob(false);
            setJobForm({ title: '', companyName: '', location: '', type: 'Full-time', salary: '', tags: '', description: '' });
            // Refresh jobs list
            const res = await jobsApi.getJobs(1, 50);
            setJobs(res.data.jobs || []);
        } catch (error) {
            console.error('Failed to post job', error);
        } finally {
            setPosting(false);
        }
    };

    return (
        <Layout>
            <div className="max-w-3xl mx-auto px-4 py-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <h1 className="text-xl font-bold text-stone-800">Jobs</h1>
                    {canPostJobs && (
                        <button
                            onClick={() => {
                                setJobForm(f => ({ ...f, companyName: user.name || '' }));
                                setShowPostJob(true);
                            }}
                            className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition"
                        >
                            <FiPlus className="w-4 h-4" />
                            Post a Job
                        </button>
                    )}
                </div>

                {/* Search */}
                <div className="relative mb-4">
                    <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        placeholder="Search jobs, companies, skills..."
                        className="w-full rounded-full border border-stone-300 bg-white py-2.5 pl-10 pr-10 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    {searchInput && (
                        <button onClick={() => setSearchInput('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                            <FiX className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Type Filters */}
                <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
                    {JOB_TYPES.map(type => (
                        <button
                            key={type}
                            onClick={() => setActiveType(type)}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${activeType === type ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}
                        >
                            {type}
                        </button>
                    ))}
                </div>

                {/* Job List */}
                {jobsLoading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                ) : jobs.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                            <FiBriefcase className="w-8 h-8 text-stone-400" />
                        </div>
                        <h3 className="text-2xl font-light text-stone-900 mb-2">No Jobs Yet</h3>
                        <p className="text-sm text-stone-500 mb-6">Be the first to post a job for the community.</p>
                        {canPostJobs ? (
                            <button onClick={() => setShowPostJob(true)} className="text-sm font-semibold text-brand-500 hover:text-brand-700">
                                Post your first job
                            </button>
                        ) : (
                            <p className="text-xs text-stone-400 mt-2">Only Company and College profiles can post jobs.</p>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {jobs.map(job => (
                            <div
                                key={job.id}
                                onClick={() => router.push(`/jobs/${job.id}`)}
                                className="bg-white border border-stone-200 rounded-xl p-4 hover:border-stone-300 hover:shadow-sm transition cursor-pointer group"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-stone-100 flex items-center justify-center">
                                        {job.company.logo ? (
                                            <img src={job.company.logo} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-lg font-bold text-stone-400">{job.company.name[0]}</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h3 className="text-sm font-semibold text-stone-800 group-hover:text-brand-600 transition-colors leading-snug">{job.title}</h3>
                                                <p className="text-sm text-stone-500 mt-0.5">{job.company.name}</p>
                                            </div>
                                            <button
                                                onClick={e => { e.stopPropagation(); toggleSave(job.id); }}
                                                className={`p-1.5 rounded-lg transition flex-shrink-0 ${savedJobs[job.id] ? 'text-brand-600' : 'text-stone-300 hover:text-stone-500'}`}
                                            >
                                                <FiBookmark className={`w-4 h-4 ${savedJobs[job.id] ? 'fill-current' : ''}`} />
                                            </button>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-stone-400">
                                            <span className="flex items-center gap-1"><FiMapPin className="w-3 h-3" />{job.location}</span>
                                            <span className="flex items-center gap-1"><FiBriefcase className="w-3 h-3" />{job.type}</span>
                                            {job.salary && <span className="flex items-center gap-1"><FiDollarSign className="w-3 h-3" />{job.salary}</span>}
                                            <span className="flex items-center gap-1"><FiClock className="w-3 h-3" />{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
                                        </div>
                                        {job.tags?.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                                                {job.tags.map(tag => (
                                                    <span key={tag} className="text-[11px] font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">{tag}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mt-3 pt-3 border-t border-stone-100">
                                    <span className="text-[11px] text-stone-400">{job.applicants} applicants</span>
                                    <span className="text-xs font-medium text-brand-600 group-hover:text-brand-700">View Details →</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Post Job Modal — fixed: centered, scrollable, visible submit button */}
            {showPostJob && (
                <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowPostJob(false)}>
                    <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl my-auto" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 sticky top-0 bg-white rounded-t-xl z-10">
                            <h2 className="text-base font-semibold text-stone-800">Post a Job</h2>
                            <button onClick={() => setShowPostJob(false)} className="text-stone-400 hover:text-stone-600">
                                <FiX className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Job Title <span className="text-red-400">*</span></label>
                                <input type="text" value={jobForm.title} onChange={e => setJobForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Senior Frontend Developer" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Company Name <span className="text-red-400">*</span></label>
                                <input type="text" value={jobForm.companyName} onChange={e => setJobForm(f => ({ ...f, companyName: e.target.value }))} placeholder="e.g. TechCorp" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-stone-700 mb-1">Location <span className="text-red-400">*</span></label>
                                    <input type="text" value={jobForm.location} onChange={e => setJobForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Remote" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-stone-700 mb-1">Job Type</label>
                                    <select value={jobForm.type} onChange={e => setJobForm(f => ({ ...f, type: e.target.value }))} className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 appearance-none">
                                        <option>Full-time</option>
                                        <option>Part-time</option>
                                        <option>Contract</option>
                                        <option>Internship</option>
                                        <option>Remote</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Salary Range</label>
                                <input type="text" value={jobForm.salary} onChange={e => setJobForm(f => ({ ...f, salary: e.target.value }))} placeholder="e.g. $100k – $140k" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Skills / Tags</label>
                                <input type="text" value={jobForm.tags} onChange={e => setJobForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. React, Node.js, Python (comma separated)" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Description <span className="text-red-400">*</span></label>
                                <textarea rows={4} value={jobForm.description} onChange={e => setJobForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the role, responsibilities, requirements..." className="w-full rounded-lg border border-stone-300 bg-white py-2.5 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none" />
                            </div>
                        </div>
                        <div className="px-5 py-4 border-t border-stone-200 flex items-center justify-end gap-3 sticky bottom-0 bg-white rounded-b-xl">
                            <button onClick={() => setShowPostJob(false)} className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-800 transition">Cancel</button>
                            <button
                                onClick={handlePostJob}
                                disabled={posting || !jobForm.title.trim() || !jobForm.companyName.trim() || !jobForm.location.trim() || !jobForm.description.trim()}
                                className="px-5 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition disabled:opacity-50"
                            >
                                {posting ? 'Posting...' : 'Post Job'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
}
