import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { profileApi, feedApi, apiClient, jobsApi } from '@shared/lib/api-client';
import Layout from '../../components/layout/Layout';
import TrustBadge from '../../components/profile/TrustBadge';
import VerificationBadges from '../../components/profile/VerificationBadges';
import AvailabilityBadge from '../../components/profile/AvailabilityBadge';
import {
  MetaInfo, SocialLinks as SocialLinksDisplay, SkillsSection, ExperienceSection, EducationSection,
  LanguagesSection, CertificatesSection, ResumeSection, EndorsementsSection,
  InterestTagsSection, CultureSection, HiringRolesSection, FeaturedContentSection,
  SectionCard,
} from '../../components/profile/ProfileSections';
import {
  FiEdit2, FiMapPin, FiLink, FiCalendar, FiGrid, FiBookmark,
  FiX, FiCamera, FiPhone, FiBriefcase, FiBook, FiPlus, FiTrash2,
  FiGithub, FiLinkedin, FiTwitter, FiHash, FiGlobe, FiMail, FiSettings,
  FiPlay, FiAward, FiBookOpen, FiUsers, FiImage, FiMessageCircle,
  FiShield, FiTarget,
} from 'react-icons/fi';
import { format } from 'date-fns';
import { Post } from '@shared/types/feed';
import type { ExperienceEntry, EducationEntry, SocialLinks } from '@shared/types/user';
import PostCard from '../../components/feed/PostCard';

interface EditFormState {
  name: string;
  headline: string;
  bio: string;
  location: string;
  website: string;
  avatar: string;
  bannerImage: string;
  phone: string;
  company: string;
  jobTitle: string;
  skills: string[];
  socialLinks: SocialLinks;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  languages: string[];
  availability: string;
  interestTags: string[];
  careerGoal: string;
  industry: string;
  teamSize: string;
  hiringStatus: string;
  departments: string[];
  affiliations: string[];
  expertiseAreas: string[];
  culture: { environment: string; values: string; benefits: string; vibe: string };
}

const defaultEditForm: EditFormState = {
  name: '', headline: '', bio: '', location: '', website: '', avatar: '', bannerImage: '',
  phone: '', company: '', jobTitle: '',
  skills: [],
  socialLinks: { github: '', linkedin: '', twitter: '' },
  experience: [],
  education: [],
  languages: [],
  availability: 'not_set',
  interestTags: [],
  careerGoal: '',
  industry: '',
  teamSize: '',
  hiringStatus: 'not_set',
  departments: [],
  affiliations: [],
  expertiseAreas: [],
  culture: { environment: '', values: '', benefits: '', vibe: '' },
};

function UserComments({ userId }: { userId: string }) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get(`/feed/user-comments`).then(res => {
      setComments(res.data.comments || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" /></div>;
  if (comments.length === 0) return (
    <div className="text-center py-12">
      <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-stone-100 flex items-center justify-center"><FiMessageCircle className="w-7 h-7 text-stone-300" /></div>
      <p className="text-sm text-stone-400">No comments yet</p>
    </div>
  );

  return (
    <div className="divide-y divide-stone-100">
      {comments.map((c: any) => (
        <div key={c.id} className="px-5 py-4 hover:bg-stone-50/50 transition">
          <p className="text-xs text-stone-400 mb-1">On a post · {new Date(c.createdAt).toLocaleDateString()}</p>
          <p className="text-sm text-stone-700">{c.content}</p>
        </div>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { user, isLoading, updateUser } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState>(defaultEditForm);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [userJobs, setUserJobs] = useState<any[]>([]);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostContent, setEditPostContent] = useState('');
  const [editPostSaving, setEditPostSaving] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user && !isLoading) router.push('/auth/login');
  }, [user, isLoading]);

  useEffect(() => {
    if (user) {
      profileApi.getProfile().then(res => {
        setProfileData(res.data);
        setEditForm({
          name: res.data.name || '',
          headline: res.data.headline || '',
          bio: res.data.bio || '',
          location: res.data.location || '',
          website: res.data.website || '',
          avatar: res.data.avatar || '',
          bannerImage: res.data.bannerImage || '',
          phone: res.data.phone || '',
          company: res.data.company || '',
          jobTitle: res.data.jobTitle || '',
          skills: res.data.skills || [],
          socialLinks: { github: '', linkedin: '', twitter: '', ...(res.data.socialLinks || {}) },
          experience: res.data.experience || [],
          education: res.data.education || [],
          languages: res.data.languages || [],
          availability: res.data.availability || 'not_set',
          interestTags: res.data.interestTags || [],
          careerGoal: res.data.careerGoal || '',
          industry: res.data.industry || '',
          teamSize: res.data.teamSize || '',
          hiringStatus: res.data.hiringStatus || 'not_set',
          departments: res.data.departments || [],
          affiliations: res.data.affiliations || [],
          expertiseAreas: res.data.expertiseAreas || [],
          culture: { environment: '', values: '', benefits: '', vibe: '', ...(res.data.culture || {}) },
        });
      }).catch(console.error);
    }
  }, [user]);

  useEffect(() => {
    if (user && activeTab === 'posts') {
      setPostsLoading(true);
      feedApi.getFeed(1, 50).then(res => {
        setUserPosts(res.data.posts.filter((p: Post) => p.author.id === user.id));
      }).catch(console.error).finally(() => setPostsLoading(false));
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (user) {
      jobsApi.getJobsByUser(user.id).then(res => {
        setUserJobs(Array.isArray(res.data) ? res.data : []);
      }).catch(() => setUserJobs([]));
    }
  }, [user]);

  const handleFileUpload = async (file: File, field: 'avatar' | 'bannerImage') => {
    const setUploading = field === 'avatar' ? setUploadingAvatar : setUploadingBanner;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setEditForm(f => ({ ...f, [field]: res.data.url }));
    } catch (error) {
      console.error('Upload failed', error);
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file, 'avatar');
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      const bannerUrl = res.data.url;
      setEditForm(f => ({ ...f, bannerImage: bannerUrl }));
      // Also save immediately so the banner appears on profile
      const saveRes = await profileApi.updateProfile({ bannerImage: bannerUrl });
      setProfileData(saveRes.data);
      updateUser(saveRes.data);
    } catch (error) {
      console.error('Banner upload failed', error);
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await profileApi.updateProfile(editForm);
      setProfileData(res.data);
      updateUser(res.data);
      setShowEditModal(false);
    } catch (error) {
      console.error('Failed to update profile', error);
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    const skill = skillInput.trim();
    if (skill && !editForm.skills.includes(skill)) {
      setEditForm(f => ({ ...f, skills: [...f.skills, skill] }));
    }
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setEditForm(f => ({ ...f, skills: f.skills.filter(s => s !== skill) }));
  };

  const addExperience = () => {
    setEditForm(f => ({
      ...f,
      experience: [...f.experience, { title: '', company: '', startDate: '', endDate: '', current: false }],
    }));
  };

  const updateExperience = (index: number, field: string, value: any) => {
    setEditForm(f => ({
      ...f,
      experience: f.experience.map((exp, i) => i === index ? { ...exp, [field]: value } : exp),
    }));
  };

  const removeExperience = (index: number) => {
    setEditForm(f => ({ ...f, experience: f.experience.filter((_, i) => i !== index) }));
  };

  const addEducation = () => {
    setEditForm(f => ({
      ...f,
      education: [...f.education, { school: '', degree: '', field: '', year: '' }],
    }));
  };

  const updateEducation = (index: number, field: string, value: string) => {
    setEditForm(f => ({
      ...f,
      education: f.education.map((edu, i) => i === index ? { ...edu, [field]: value } : edu),
    }));
  };

  const removeEducation = (index: number) => {
    setEditForm(f => ({ ...f, education: f.education.filter((_, i) => i !== index) }));
  };

  const handleEditPost = async () => {
    if (!editingPostId || !editPostContent.trim()) return;
    setEditPostSaving(true);
    try {
        await feedApi.updatePost(editingPostId, { content: editPostContent });
        setUserPosts(prev => prev.map(p => p.id === editingPostId ? { ...p, content: editPostContent } : p));
        setEditingPostId(null);
    } catch {} finally { setEditPostSaving(false); }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Delete this post?')) return;
    try {
        await feedApi.deletePost(postId);
        setUserPosts(prev => prev.filter(p => p.id !== postId));
    } catch {}
  };

  const handleLikePost = async (postId: string) => {
    const post = userPosts.find(p => p.id === postId);
    if (!post) return;
    const isLiked = post.likedByUser;
    setUserPosts(prev => prev.map(p => p.id === postId ? { ...p, likedByUser: !isLiked, likeCount: p.likeCount + (isLiked ? -1 : 1) } : p));
    try {
      if (isLiked) await feedApi.unlikePost(postId);
      else await feedApi.likePost(postId);
    } catch {}
  };

  const handleSavePost = async (postId: string) => {
    const post = userPosts.find(p => p.id === postId);
    if (!post) return;
    const isSaved = post.savedByUser;
    setUserPosts(prev => prev.map(p => p.id === postId ? { ...p, savedByUser: !isSaved } : p));
    try {
      if (isSaved) await feedApi.unsavePost(postId);
      else await feedApi.savePost(postId);
    } catch {}
  };

  const handleCommentPost = async (postId: string, content: string, replyTo?: string) => {
    try {
      const res = await feedApi.addComment(postId, content, replyTo);
      setUserPosts(prev => prev.map(p => p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p));
      return res.data;
    } catch {
      return null;
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  const display = profileData || user;
  const initial = (display.name?.[0] || display.email[0]).toUpperCase();
  const pType = display.profileType || 'jobseeker';

  const actionButtons = (
    <div className="flex items-center gap-2">
      <button onClick={() => router.push('/dashboard/verify')} className="px-3 sm:px-5 py-2 text-sm font-medium text-white bg-brand-600 rounded-xl hover:bg-brand-700 transition flex items-center gap-1.5 shadow-sm" title="Verify your identity and skills">
        <FiShield className="w-4 h-4" /> <span className="hidden sm:inline">Verify</span>
      </button>
      <button onClick={() => router.push('/profile/settings')} className="p-2 text-stone-400 border border-stone-200 rounded-xl hover:bg-stone-50 hover:text-stone-600 transition shadow-sm">
        <FiSettings className="w-4 h-4" />
      </button>
      <button onClick={() => setShowEditModal(true)} className="px-3 sm:px-5 py-2 text-sm font-medium text-brand-600 border border-brand-200 rounded-xl hover:bg-brand-50 transition flex items-center gap-1.5 shadow-sm">
        <FiEdit2 className="w-4 h-4" /> <span className="hidden sm:inline">Edit Profile</span><span className="sm:hidden">Edit</span>
      </button>
    </div>
  );

  const metaInfo = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-sm text-stone-400">
      {display.location && <span className="flex items-center gap-1"><FiMapPin className="w-3.5 h-3.5" /> {display.location}</span>}
      {display.phone && <span className="flex items-center gap-1"><FiPhone className="w-3.5 h-3.5" /> {display.phone}</span>}
      {display.website && (
        <a href={display.website.startsWith('http') ? display.website : `https://${display.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-brand-600 hover:underline">
          <FiLink className="w-3.5 h-3.5" /> {display.website.replace(/^https?:\/\//, '')}
        </a>
      )}
      <span className="flex items-center gap-1"><FiCalendar className="w-3.5 h-3.5" /> Joined {display.createdAt ? format(new Date(display.createdAt), 'MMM yyyy') : 'recently'}</span>
    </div>
  );

  const socialLinksEl = display.socialLinks && (display.socialLinks.github || display.socialLinks.linkedin || display.socialLinks.twitter) ? (
    <div className="flex items-center gap-2 mt-3">
      {display.socialLinks.github && (
        <a href={display.socialLinks.github} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900 transition"><FiGithub className="w-4 h-4" /></a>
      )}
      {display.socialLinks.linkedin && (
        <a href={display.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-blue-50 hover:bg-blue-100 flex items-center justify-center text-blue-600 hover:text-blue-700 transition"><FiLinkedin className="w-4 h-4" /></a>
      )}
      {display.socialLinks.twitter && (
        <a href={display.socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-sky-50 hover:bg-sky-100 flex items-center justify-center text-sky-500 hover:text-sky-600 transition"><FiTwitter className="w-4 h-4" /></a>
      )}
    </div>
  ) : null;

  /* ── Banner with upload button ── */
  const gradientMap: Record<string, string> = {
    jobseeker: 'from-stone-800 via-stone-700 to-stone-600',
    company: 'from-slate-800 via-slate-700 to-slate-600',
    college: 'from-zinc-800 via-zinc-700 to-zinc-600',
    creator: 'from-neutral-800 via-neutral-700 to-neutral-600',
  };

  const bannerSection = (
    <div className="relative h-36 sm:h-44 overflow-hidden">
      {display.bannerImage ? (
        <img src={display.bannerImage} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className={`w-full h-full bg-gradient-to-br ${gradientMap[pType]} relative`}>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-4 right-8 w-40 h-40 rounded-full bg-white/30 blur-3xl" />
            <div className="absolute bottom-0 left-10 w-32 h-32 rounded-full bg-white/20 blur-3xl" />
          </div>
        </div>
      )}
      <input type="file" ref={bannerRef} accept="image/*" onChange={handleBannerUpload} className="hidden" />
      <button
        onClick={() => bannerRef.current?.click()}
        disabled={uploadingBanner}
        className="absolute bottom-3 right-3 px-3 py-1.5 text-xs font-medium text-white bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-lg transition flex items-center gap-1.5 z-10"
      >
        <FiCamera className="w-3.5 h-3.5" /> {uploadingBanner ? 'Uploading...' : 'Edit Banner'}
      </button>
    </div>
  );

  const postsTab = (
    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
      <div className="flex border-b border-stone-100">
        <button onClick={() => setActiveTab('posts')} className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition ${activeTab === 'posts' ? 'text-brand-600 border-b-2 border-brand-500' : 'text-stone-400 hover:text-stone-600'}`}>
          <FiGrid className="w-4 h-4" /> Posts
        </button>
        <button onClick={() => setActiveTab('saved')} className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition ${activeTab === 'saved' ? 'text-brand-600 border-b-2 border-brand-500' : 'text-stone-400 hover:text-stone-600'}`}>
          <FiMessageCircle className="w-4 h-4" /> Comments
        </button>
      </div>
      {activeTab === 'posts' && (
        postsLoading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" /></div>
        ) : userPosts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-stone-100 flex items-center justify-center"><FiGrid className="w-7 h-7 text-stone-300" /></div>
            <p className="text-sm text-stone-400">No posts yet</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {userPosts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={user}
                onLike={() => handleLikePost(post.id)}
                onSave={() => handleSavePost(post.id)}
                onComment={handleCommentPost}
                onDelete={handleDeletePost}
                onEdit={() => { setEditingPostId(post.id); setEditPostContent(post.content); }}
              />
            ))}
          </div>
        )
      )}
      {activeTab === 'saved' && (
        <UserComments userId={user.id} />
      )}
    </div>
  );

  /* ── Edit Modal labels by profile type ── */
  const editLabels: Record<string, { title: string; namePh: string; headlinePh: string; bioPh: string; bioLabel: string; skillsLabel: string; skillsPh: string }> = {
    jobseeker: { title: 'Edit Profile', namePh: 'Your name', headlinePh: 'e.g. Full Stack Developer', bioPh: 'About you...', bioLabel: 'Bio', skillsLabel: 'Skills', skillsPh: 'Add a skill and press Enter' },
    company: { title: 'Edit Company Profile', namePh: 'Company name', headlinePh: 'e.g. Leading AI Solutions Provider', bioPh: 'About the company...', bioLabel: 'Company Description', skillsLabel: 'Industry & Specialties', skillsPh: 'Add industry / specialty' },
    college: { title: 'Edit College Profile', namePh: 'Institution name', headlinePh: 'e.g. Top Engineering University', bioPh: 'About the institution...', bioLabel: 'About', skillsLabel: 'Programs & Departments', skillsPh: 'Add a program / department' },
    creator: { title: 'Edit Creator Profile', namePh: 'Your name', headlinePh: 'e.g. Tech Educator & YouTuber', bioPh: 'About you, what you create, what you\'re learning...', bioLabel: 'About / Expertise', skillsLabel: 'Expertise & Topics', skillsPh: 'Add a topic / skill' },
  };
  const labels = editLabels[pType];

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">

        {/* ── JOBSEEKER PROFILE ── */}
        {pType === 'jobseeker' && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              {bannerSection}
              <div className="px-6 pb-6">
                <div className="flex items-end justify-between -mt-14 mb-4 relative z-10">
                  <div className="w-28 h-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-brand-100">
                    {display.avatar ? <img src={display.avatar} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-brand-100 to-brand-50 flex items-center justify-center text-3xl font-bold text-brand-600">{initial}</div>}
                  </div>
                  {actionButtons}
                </div>
                <h1 className="text-2xl font-bold text-stone-900">{display.name || 'User'}</h1>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <TrustBadge trustScore={display.trustScore || 0} trustLevel={display.trustLevel || 'silver'} compact />
                  <AvailabilityBadge availability={display.availability} profileType={pType} />
                </div>
                {display.headline && <p className="text-sm text-stone-500 mt-1">{display.headline}</p>}
                {(display.jobTitle || display.company) && (
                  <p className="text-sm text-stone-400 mt-0.5 flex items-center gap-1"><FiBriefcase className="w-3.5 h-3.5" />{display.jobTitle}{display.jobTitle && display.company ? ' at ' : ''}{display.company}</p>
                )}
                <div className="mt-2"><VerificationBadges verification={display.verification} profileType={pType} /></div>
                {metaInfo}
                {socialLinksEl}
                {display.bio && <p className="mt-4 text-sm text-stone-600 leading-relaxed whitespace-pre-wrap bg-stone-50/50 rounded-xl p-4 border border-stone-100">{display.bio}</p>}
                <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.postCount ?? userPosts.length}</span><span className="text-sm text-stone-400 ml-1">posts</span></div>
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.connectionCount ?? 0}</span><span className="text-sm text-stone-400 ml-1">connections</span></div>
                </div>
              </div>
            </div>
            {display.skills?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2"><FiHash className="w-4 h-4 text-brand-500" /> Skills</h3>
                <div className="flex flex-wrap gap-2">{display.skills.map((s: string, i: number) => <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-brand-50 text-brand-700 border border-brand-100">{s}</span>)}</div>
              </div>
            )}
            {display.experience?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2"><FiBriefcase className="w-4 h-4 text-brand-500" /> Experience</h3>
                <div className="relative pl-6 space-y-5">
                  <div className="absolute left-[7px] top-1 bottom-1 w-0.5 bg-brand-100 rounded-full" />
                  {display.experience.map((exp: ExperienceEntry, i: number) => (
                    <div key={i} className="relative">
                      <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-brand-400 bg-white" />
                      <h4 className="text-sm font-semibold text-stone-800">{exp.title}</h4>
                      <p className="text-sm text-stone-500">{exp.company}</p>
                      <p className="text-xs text-stone-400 mt-0.5">{exp.startDate}{exp.current ? ' — Present' : exp.endDate ? ` — ${exp.endDate}` : ''}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {display.education?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2"><FiBook className="w-4 h-4 text-brand-500" /> Education</h3>
                <div className="space-y-4">
                  {display.education.map((edu: EducationEntry, i: number) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center flex-shrink-0"><FiBook className="w-5 h-5 text-accent-500" /></div>
                      <div>
                        <h4 className="text-sm font-semibold text-stone-800">{edu.school}</h4>
                        <p className="text-sm text-stone-500">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</p>
                        {edu.year && <p className="text-xs text-stone-400 mt-0.5">{edu.year}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── COMPANY PROFILE ── */}
        {pType === 'company' && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              {bannerSection}
              <div className="px-6 pb-6">
                <div className="flex items-end justify-between -mt-14 mb-4 relative z-10">
                  <div className="w-28 h-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-blue-100">
                    {display.avatar ? <img src={display.avatar} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center text-3xl font-bold text-blue-600">{initial}</div>}
                  </div>
                  {actionButtons}
                </div>
                <h1 className="text-2xl font-bold text-stone-900">{display.name || 'Company'}</h1>
                <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">🏢 Company</span>
                {display.headline && <p className="text-sm text-stone-500 mt-1.5">{display.headline}</p>}
                {metaInfo}
                {socialLinksEl}
                {display.bio && (
                  <div className="mt-4 bg-blue-50/50 rounded-xl p-4 border border-blue-100">
                    <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1.5">About the Company</h3>
                    <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{display.bio}</p>
                  </div>
                )}
                <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.postCount ?? userPosts.length}</span><span className="text-sm text-stone-400 ml-1">posts</span></div>
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.followerCount ?? 0}</span><span className="text-sm text-stone-400 ml-1">followers</span></div>
                  <div><span className="text-xl font-bold text-stone-800">{userJobs.length}</span><span className="text-sm text-stone-400 ml-1">jobs posted</span></div>
                </div>
              </div>
            </div>
            {display.skills?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2"><FiGlobe className="w-4 h-4 text-blue-500" /> Industry & Specialties</h3>
                <div className="flex flex-wrap gap-2">{display.skills.map((s: string, i: number) => <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">{s}</span>)}</div>
              </div>
            )}
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-stone-100"><h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2"><FiBriefcase className="w-4 h-4 text-blue-500" /> Open Positions</h3></div>
              {userJobs.length === 0 ? (
                <div className="text-center py-8"><FiBriefcase className="w-8 h-8 text-stone-300 mx-auto mb-2" /><p className="text-sm text-stone-400">No open positions currently</p></div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {userJobs.map((job: any) => (
                    <div key={job.id} className="px-5 py-4">
                      <h4 className="text-sm font-semibold text-stone-800">{job.title}</h4>
                      <p className="text-xs text-stone-400 mt-0.5">{job.location} · {job.type}{job.salary ? ` · ${job.salary}` : ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ── COLLEGE PROFILE ── */}
        {pType === 'college' && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              {bannerSection}
              <div className="px-6 pb-6">
                <div className="flex items-end justify-between -mt-14 mb-4 relative z-10">
                  <div className="w-28 h-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-purple-100">
                    {display.avatar ? <img src={display.avatar} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center text-3xl font-bold text-purple-600">{initial}</div>}
                  </div>
                  {actionButtons}
                </div>
                <h1 className="text-2xl font-bold text-stone-900">{display.name || 'College'}</h1>
                <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200">🎓 College</span>
                {display.headline && <p className="text-sm text-stone-500 mt-1.5">{display.headline}</p>}
                {metaInfo}
                {socialLinksEl}
                {display.bio && (
                  <div className="mt-4 bg-purple-50/50 rounded-xl p-4 border border-purple-100">
                    <h3 className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1.5">About the Institution</h3>
                    <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{display.bio}</p>
                  </div>
                )}
                <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.postCount ?? userPosts.length}</span><span className="text-sm text-stone-400 ml-1">posts</span></div>
                  <div><span className="text-xl font-bold text-stone-800">{profileData?.followerCount ?? 0}</span><span className="text-sm text-stone-400 ml-1">followers</span></div>
                  <div><span className="text-xl font-bold text-stone-800">0</span><span className="text-sm text-stone-400 ml-1">students</span></div>
                </div>
              </div>
            </div>
            {display.skills?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2"><FiAward className="w-4 h-4 text-purple-500" /> Programs & Departments</h3>
                <div className="flex flex-wrap gap-2">{display.skills.map((s: string, i: number) => <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-purple-50 text-purple-700 border border-purple-200">{s}</span>)}</div>
              </div>
            )}
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-stone-100"><h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2"><FiBookOpen className="w-4 h-4 text-purple-500" /> Admissions & Openings</h3></div>
              {userJobs.length === 0 ? (
                <div className="text-center py-8"><FiBookOpen className="w-8 h-8 text-stone-300 mx-auto mb-2" /><p className="text-sm text-stone-400">No current admissions posted</p></div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {userJobs.map((job: any) => (
                    <div key={job.id} className="px-5 py-4">
                      <h4 className="text-sm font-semibold text-stone-800">{job.title}</h4>
                      <p className="text-xs text-stone-400 mt-0.5">{job.location} · {job.type}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {display.education?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2"><FiBook className="w-4 h-4 text-purple-500" /> Education</h3>
                <div className="space-y-4">
                  {display.education.map((edu: EducationEntry, i: number) => (
                    <div key={i}><h4 className="text-sm font-semibold text-stone-800">{edu.school}</h4><p className="text-sm text-stone-500">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</p>{edu.year && <p className="text-xs text-stone-400 mt-0.5">{edu.year}</p>}</div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── CREATOR PROFILE ── */}
        {pType === 'creator' && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              {bannerSection}
              <div className="px-6 pb-6">
                {/* Centered DP */}
                <div className="flex flex-col items-center -mt-16 mb-4 relative z-10">
                  <div className="w-32 h-32 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-orange-100">
                    {display.avatar ? <img src={display.avatar} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center text-4xl font-bold text-orange-600">{initial}</div>}
                  </div>
                </div>
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-stone-900">{display.name || 'Creator'}</h1>
                  <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-orange-50 text-orange-700 border border-orange-200">🎬 Creator</span>
                  {display.headline && <p className="text-sm text-stone-500 mt-1.5">{display.headline}</p>}
                  <div className="flex items-center justify-center gap-2 mt-4">
                    {actionButtons}
                  </div>
                </div>
                <div className="flex justify-center">{metaInfo}</div>
                <div className="flex justify-center">{socialLinksEl}</div>
                {display.bio && <p className="mt-4 text-sm text-stone-600 leading-relaxed whitespace-pre-wrap text-center">{display.bio}</p>}
                <div className="flex items-center justify-center gap-8 mt-5 pt-5 border-t border-stone-100">
                  <div className="text-center"><span className="text-xl font-bold text-stone-800">{profileData?.postCount ?? userPosts.length}</span><span className="text-sm text-stone-400 ml-1">posts</span></div>
                  <div className="text-center"><span className="text-xl font-bold text-stone-800">{profileData?.subscriberCount ?? 0}</span><span className="text-sm text-stone-400 ml-1">subscribers</span></div>
                  <div className="text-center"><span className="text-xl font-bold text-stone-800">0</span><span className="text-sm text-stone-400 ml-1">videos</span></div>
                </div>
              </div>
            </div>
            {display.skills?.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2"><FiHash className="w-4 h-4 text-accent-500" /> Expertise & Topics</h3>
                <div className="flex flex-wrap gap-2">{display.skills.map((s: string, i: number) => <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-orange-50 text-orange-700 border border-orange-200">{s}</span>)}</div>
              </div>
            )}
            <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-stone-100"><h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2"><FiPlay className="w-4 h-4 text-accent-500" /> Videos & Content</h3></div>
              <div className="text-center py-8"><FiPlay className="w-8 h-8 text-stone-300 mx-auto mb-2" /><p className="text-sm text-stone-400">No videos uploaded yet</p></div>
            </div>
          </>
        )}

        {/* Posts Tab — shown for all profile types */}
        {postsTab}
      </div>

      {/* Edit Post Modal */}
      {editingPostId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={() => setEditingPostId(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <button onClick={() => setEditingPostId(null)} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
              <h2 className="text-sm font-semibold text-stone-800">Edit post</h2>
              <button onClick={handleEditPost} disabled={!editPostContent.trim() || editPostSaving} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:text-stone-300">
                {editPostSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
            <div className="p-4">
              <textarea value={editPostContent} onChange={e => setEditPostContent(e.target.value)} rows={5} maxLength={2200} className="w-full text-sm bg-transparent outline-none resize-none placeholder:text-stone-400 text-stone-800" autoFocus />
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal — adapts to profile type */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 sticky top-0 bg-white rounded-t-2xl z-10">
              <h2 className="text-base font-semibold text-stone-800">{labels.title}</h2>
              <button onClick={() => setShowEditModal(false)} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
            </div>

            <div className="px-5 py-4 space-y-6">
              {/* Banner Image */}
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Banner Image</label>
                <div className="relative w-full h-24 rounded-xl overflow-hidden bg-stone-100 group">
                  {editForm.bannerImage ? (
                    <img src={editForm.bannerImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${gradientMap[pType]}`} />
                  )}
                  <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (file) await handleFileUpload(file, 'bannerImage'); }} className="hidden" id="edit-banner-input" />
                  <label htmlFor="edit-banner-input" className="absolute inset-0 bg-black/0 hover:bg-black/30 transition flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer">
                    <FiImage className="w-6 h-6 text-white" />
                  </label>
                </div>
                {editForm.bannerImage && <button onClick={() => setEditForm(f => ({ ...f, bannerImage: '' }))} className="text-xs text-red-500 mt-1">Remove banner</button>}
              </div>

              {/* Avatar */}
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Photo</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-brand-50 flex-shrink-0 relative group">
                    {editForm.avatar ? (
                      <img src={editForm.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-400"><FiCamera className="w-6 h-6" /></div>
                    )}
                    <input type="file" ref={avatarRef} accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    <button onClick={() => avatarRef.current?.click()} className="absolute inset-0 bg-black/0 hover:bg-black/30 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <FiCamera className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  <div>
                    <button onClick={() => avatarRef.current?.click()} disabled={uploadingAvatar} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      {uploadingAvatar ? 'Uploading...' : 'Change photo'}
                    </button>
                    {editForm.avatar && <button onClick={() => setEditForm(f => ({ ...f, avatar: '' }))} className="block text-xs text-red-500 mt-1">Remove</button>}
                  </div>
                </div>
              </div>

              {/* Basic Info */}
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">Basic Info</label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Name</label>
                    <input type="text" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder={labels.namePh} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Headline</label>
                    <input type="text" value={editForm.headline} onChange={e => setEditForm(f => ({ ...f, headline: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder={labels.headlinePh} maxLength={200} />
                  </div>

                  {/* Job Title & Company — only for jobseeker */}
                  {pType === 'jobseeker' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Job Title</label>
                        <input type="text" value={editForm.jobTitle} onChange={e => setEditForm(f => ({ ...f, jobTitle: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="Software Engineer" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">Company</label>
                        <input type="text" value={editForm.company} onChange={e => setEditForm(f => ({ ...f, company: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="Acme Inc." />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">{labels.bioLabel}</label>
                    <textarea value={editForm.bio} onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))} rows={3} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 resize-none" placeholder={labels.bioPh} maxLength={1000} />
                    <p className="text-xs text-stone-400 text-right mt-1">{editForm.bio.length}/1,000</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1">Location</label>
                      <input type="text" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="City, Country" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1">Phone</label>
                      <input type="tel" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="+1 234 567 890" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Website</label>
                    <input type="url" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="https://..." />
                  </div>
                </div>
              </div>

              {/* Skills / Industry / Programs / Expertise — shown for all */}
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">{labels.skillsLabel}</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {editForm.skills.map((skill, i) => (
                    <span key={i} className="flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                      {skill}
                      <button onClick={() => removeSkill(skill)} className="text-brand-400 hover:text-red-500 ml-0.5"><FiX className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={e => setSkillInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                    className="flex-1 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                    placeholder={labels.skillsPh}
                  />
                  <button onClick={addSkill} className="px-3 py-2 text-sm font-medium text-brand-600 border border-brand-200 rounded-xl hover:bg-brand-50">Add</button>
                </div>
              </div>

              {/* Social Links — shown for all */}
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">Social Links</label>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FiGithub className="w-4 h-4 text-stone-400 flex-shrink-0" />
                    <input type="url" value={editForm.socialLinks.github || ''} onChange={e => setEditForm(f => ({ ...f, socialLinks: { ...f.socialLinks, github: e.target.value } }))} className="flex-1 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="https://github.com/username" />
                  </div>
                  <div className="flex items-center gap-2">
                    <FiLinkedin className="w-4 h-4 text-stone-400 flex-shrink-0" />
                    <input type="url" value={editForm.socialLinks.linkedin || ''} onChange={e => setEditForm(f => ({ ...f, socialLinks: { ...f.socialLinks, linkedin: e.target.value } }))} className="flex-1 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="https://linkedin.com/in/username" />
                  </div>
                  <div className="flex items-center gap-2">
                    <FiTwitter className="w-4 h-4 text-stone-400 flex-shrink-0" />
                    <input type="url" value={editForm.socialLinks.twitter || ''} onChange={e => setEditForm(f => ({ ...f, socialLinks: { ...f.socialLinks, twitter: e.target.value } }))} className="flex-1 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" placeholder="https://twitter.com/username" />
                  </div>
                </div>
              </div>

              {/* Experience — only for jobseeker */}
              {pType === 'jobseeker' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Experience</label>
                    <button onClick={addExperience} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
                      <FiPlus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  <div className="space-y-4">
                    {editForm.experience.map((exp, i) => (
                      <div key={i} className="p-4 border border-stone-200 rounded-xl bg-stone-50/50 relative">
                        <button onClick={() => removeExperience(i)} className="absolute top-3 right-3 text-stone-400 hover:text-red-500"><FiTrash2 className="w-3.5 h-3.5" /></button>
                        <div className="space-y-2">
                          <input type="text" value={exp.title} onChange={e => updateExperience(i, 'title', e.target.value)} className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Job Title" />
                          <input type="text" value={exp.company} onChange={e => updateExperience(i, 'company', e.target.value)} className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Company" />
                          <div className="grid grid-cols-2 gap-2">
                            <input type="text" value={exp.startDate} onChange={e => updateExperience(i, 'startDate', e.target.value)} className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Start (e.g. Jan 2023)" />
                            <input type="text" value={exp.endDate || ''} onChange={e => updateExperience(i, 'endDate', e.target.value)} disabled={exp.current} className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500 disabled:opacity-50" placeholder="End date" />
                          </div>
                          <label className="flex items-center gap-2 text-sm text-stone-600 cursor-pointer">
                            <input type="checkbox" checked={exp.current || false} onChange={e => updateExperience(i, 'current', e.target.checked)} className="rounded border-stone-300 text-brand-600 focus:ring-brand-500" />
                            Currently working here
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education — for jobseeker & college */}
              {(pType === 'jobseeker' || pType === 'college') && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Education</label>
                    <button onClick={addEducation} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
                      <FiPlus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  <div className="space-y-4">
                    {editForm.education.map((edu, i) => (
                      <div key={i} className="p-4 border border-stone-200 rounded-xl bg-stone-50/50 relative">
                        <button onClick={() => removeEducation(i)} className="absolute top-3 right-3 text-stone-400 hover:text-red-500"><FiTrash2 className="w-3.5 h-3.5" /></button>
                        <div className="space-y-2">
                          <input type="text" value={edu.school} onChange={e => updateEducation(i, 'school', e.target.value)} className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="School / University" />
                          <div className="grid grid-cols-2 gap-2">
                            <input type="text" value={edu.degree} onChange={e => updateEducation(i, 'degree', e.target.value)} className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Degree" />
                            <input type="text" value={edu.field || ''} onChange={e => updateEducation(i, 'field', e.target.value)} className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Field of study" />
                          </div>
                          <input type="text" value={edu.year || ''} onChange={e => updateEducation(i, 'year', e.target.value)} className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-500" placeholder="Year (e.g. 2020)" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 px-5 py-4 border-t border-stone-100 sticky bottom-0 bg-white rounded-b-2xl">
              <button onClick={() => setShowEditModal(false)} className="px-4 py-2.5 text-sm font-medium text-stone-600 border border-stone-200 rounded-xl hover:bg-stone-50">Cancel</button>
              <button onClick={handleSaveProfile} disabled={saving} className="px-6 py-2.5 text-sm font-semibold text-white bg-brand-600 rounded-xl hover:bg-brand-700 disabled:opacity-50 shadow-sm">{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
