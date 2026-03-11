import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { apiClient, feedApi, jobsApi, chatApi } from '@shared/lib/api-client';
import Layout from '../../components/layout/Layout';
import { FollowButton, ConnectButton, SubscribeButton } from '../../components/relationships';
import {
  FiMapPin, FiLink, FiCalendar, FiArrowLeft, FiPhone, FiGithub, FiLinkedin, FiTwitter,
  FiBriefcase, FiBookOpen, FiUsers, FiMail, FiPlay, FiGrid, FiStar, FiBell,
  FiMessageCircle, FiUserPlus, FiGlobe, FiHash, FiAward, FiBook,
} from 'react-icons/fi';
import { format } from 'date-fns';
import { Post } from '@shared/types/feed';
import { User } from '@shared/types/user';
import PostCard from '../../components/feed/PostCard';

type ProfileType = 'jobseeker' | 'company' | 'college' | 'creator';

interface ProfileData extends User {
  connectionCount?: number;
  followerCount?: number;
  experience?: Record<string, any>[];
  education?: Record<string, any>[];
  socialLinks?: Record<string, string>;
  [key: string]: any;
}

export default function PublicProfilePage() {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [userJobs, setUserJobs] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    if (user && id === user.id) { router.replace('/profile'); return; }
    setLoading(true);
    Promise.all([
      apiClient.get(`/users/${id}`),
      feedApi.getFeed(1, 50),
      jobsApi.getJobsByUser(id as string).catch(() => ({ data: [] })),
    ]).then(([profileRes, feedRes, jobsRes]) => {
      setProfile(profileRes.data);
      setUserPosts(feedRes.data.posts.filter((p: Post) => p.author.id === id));
      setUserJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [id, user]);

  const handleMessage = async (profileId: string) => {
    try {
      const res = await chatApi.createConversation({ memberIds: [profileId] });
      router.push(`/chat/${res.data.id}`);
    } catch {
      router.push('/chat');
    }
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

  const handleConnectChange = (status: 'none' | 'pending' | 'connected') => {
      setProfile((prev: ProfileData | null) => {
          if (!prev) return prev;
          let diff = 0;
          // We won't perfectly track whether they were pending before, but we assume 
          // switching to connected adds 1, switching to none removes 1 if they were connected.
          if (status === 'connected') diff = 1;
          else if (status === 'none' && prev.connectionCount > 0) diff = -1;
          return { ...prev, connectionCount: Math.max(0, (prev.connectionCount || 0) + diff) };
      });
  };

  const handleFollowChange = (isFollowing: boolean) => {
      setProfile((prev: ProfileData | null) => {
          if (!prev) return prev;
          return { ...prev, followerCount: Math.max(0, (prev.followerCount || 0) + (isFollowing ? 1 : -1)) };
      });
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

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" /></div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="text-center py-20">
          <p className="text-stone-500">User not found</p>
          <button onClick={() => router.push('/')} className="mt-4 text-sm text-brand-600 hover:underline">Go home</button>
        </div>
      </Layout>
    );
  }

  const profileType: ProfileType = profile.profileType || 'jobseeker';
  const initial = (profile.name?.[0] || profile.email[0]).toUpperCase();

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700 mb-4">
          <FiArrowLeft className="w-4 h-4" /> Back
        </button>

        {profileType === 'jobseeker' && (
          <JobseekerProfile profile={profile} initial={initial} userPosts={userPosts} currentUser={user} onMessage={() => handleMessage(profile.id)} handlers={{ handleLikePost, handleSavePost, handleCommentPost, handleConnectChange, handleFollowChange }} />
        )}
        {profileType === 'company' && (
          <CompanyProfile profile={profile} initial={initial} userPosts={userPosts} userJobs={userJobs} currentUser={user} onMessage={() => handleMessage(profile.id)} handlers={{ handleLikePost, handleSavePost, handleCommentPost, handleConnectChange, handleFollowChange }} />
        )}
        {profileType === 'college' && (
          <CollegeProfile profile={profile} initial={initial} userPosts={userPosts} userJobs={userJobs} currentUser={user} onMessage={() => handleMessage(profile.id)} handlers={{ handleLikePost, handleSavePost, handleCommentPost, handleConnectChange, handleFollowChange }} />
        )}
        {profileType === 'creator' && (
          <CreatorProfile profile={profile} initial={initial} userPosts={userPosts} currentUser={user} onMessage={() => handleMessage(profile.id)} handlers={{ handleLikePost, handleSavePost, handleCommentPost, handleConnectChange, handleFollowChange }} />
        )}
      </div>
    </Layout>
  );
}

/* ── Shared Components ── */

const gradientMap: Record<string, string> = {
  jobseeker: 'from-stone-800 via-stone-700 to-stone-600',
  company: 'from-slate-800 via-slate-700 to-slate-600',
  college: 'from-zinc-800 via-zinc-700 to-zinc-600',
  creator: 'from-neutral-800 via-neutral-700 to-neutral-600',
};

function Banner({ profile, type }: { profile: ProfileData; type: string }) {
  const heightClass = 'h-48 sm:h-56';
  return (
    <div className={`${heightClass} w-full overflow-hidden relative`}>
      {profile.bannerImage ? (
        <img src={profile.bannerImage} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className={`w-full h-full bg-gradient-to-br ${gradientMap[type]} relative`}>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-4 right-8 w-40 h-40 rounded-full bg-white/30 blur-3xl" />
            <div className="absolute bottom-0 left-10 w-32 h-32 rounded-full bg-white/20 blur-3xl" />
          </div>
        </div>
      )}
    </div>
  );
}

function SocialLinks({ socialLinks }: { socialLinks?: Record<string, string> }) {
  if (!socialLinks || (!socialLinks.github && !socialLinks.linkedin && !socialLinks.twitter)) return null;
  return (
    <div className="flex items-center gap-2 mt-4">
      {socialLinks.github && (
        <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-full bg-stone-100 text-stone-600 hover:text-stone-900 hover:bg-stone-200 transition-colors">
          <FiGithub className="w-4 h-4" />
        </a>
      )}
      {socialLinks.linkedin && (
        <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-full bg-stone-100 text-stone-600 hover:text-brand-600 hover:bg-stone-200 transition-colors">
          <FiLinkedin className="w-4 h-4" />
        </a>
      )}
      {socialLinks.twitter && (
        <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-full bg-stone-100 text-stone-600 hover:text-blue-500 hover:bg-stone-200 transition-colors">
          <FiTwitter className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

function MetaInfo({ profile }: { profile: ProfileData }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-stone-500 font-medium">
      {profile.location && <span className="flex items-center gap-1.5"><FiMapPin className="w-4 h-4" /> {profile.location}</span>}
      {profile.website && (
        <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-brand-600 hover:text-brand-700 hover:underline">
          <FiLink className="w-4 h-4" /> {profile.website.replace(/^https?:\/\//, '')}
        </a>
      )}
      {profile.phone && <span className="flex items-center gap-1.5"><FiPhone className="w-4 h-4" /> {profile.phone}</span>}
      <span className="flex items-center gap-1.5"><FiCalendar className="w-4 h-4" /> Joined {profile.createdAt ? format(new Date(profile.createdAt), 'MMM yyyy') : 'recently'}</span>
    </div>
  );
}

function ExperienceSection({ experience }: { experience?: Record<string, any>[] }) {
  if (!experience || experience.length === 0) return null;
  return (
    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-6">
      <h2 className="text-lg font-semibold text-stone-900 mb-5">Experience</h2>
      <div className="space-y-6">
        {experience.map((exp: Record<string, any>, i: number) => (
          <div key={i} className="flex gap-4">
             <div className="w-12 h-12 shrink-0 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400 border border-stone-100">
               <FiBriefcase className="w-5 h-5" />
             </div>
             <div>
                <h3 className="text-base font-bold text-stone-900">{exp.title}</h3>
                <p className="text-sm font-medium text-stone-700">{exp.company}</p>
                <p className="text-sm text-stone-500 mt-0.5">
                  {exp.startDate}{' — '}{exp.current ? 'Present' : exp.endDate || ''}
                </p>
                {exp.description && <p className="text-sm text-stone-600 mt-2 leading-relaxed">{exp.description}</p>}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EducationSection({ education }: { education?: Record<string, any>[] }) {
  if (!education || education.length === 0) return null;
  return (
    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-6">
      <h2 className="text-lg font-semibold text-stone-900 mb-5">Education</h2>
      <div className="space-y-6">
        {education.map((edu: Record<string, any>, i: number) => (
          <div key={i} className="flex gap-4">
             <div className="w-12 h-12 shrink-0 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400 border border-stone-100">
               <FiBookOpen className="w-5 h-5" />
             </div>
             <div>
                <h3 className="text-base font-bold text-stone-900">{edu.school}</h3>
                <p className="text-sm font-medium text-stone-700">
                  {edu.degree}{edu.field ? `, ${edu.field}` : ''}
                </p>
                {edu.year && <p className="text-sm text-stone-500 mt-0.5">{edu.year}</p>}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsSection({ skills, label, colorClass }: { skills: string[]; label?: string; colorClass?: string }) {
  if (!skills || skills.length === 0) return null;
  const badgeClass = colorClass || "bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200/50";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-6">
      <h2 className="text-lg font-semibold text-stone-900 mb-4">{label || 'Skills'}</h2>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill: string, i: number) => (
          <span key={i} className={`px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors cursor-default ${badgeClass}`}>
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}

function PostsSection({ posts, currentUser, handlers }: { posts: Post[], currentUser: User | null, handlers: Record<string, Function> }) {
  if (posts.length === 0) return null;
  return (
    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm pt-6 pb-2">
      <div className="px-6 mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-stone-900">Activity</h2>
      </div>
      <div className="border-t border-stone-100 divide-y divide-stone-100">
        {posts.map(post => (
          <PostCard
            key={post.id}
            post={post}
            currentUser={currentUser}
            onLike={() => handlers.handleLikePost(post.id)}
            onSave={() => handlers.handleSavePost(post.id)}
            onComment={handlers.handleCommentPost}
          />
        ))}
      </div>
    </div>
  );
}

/* ── 1. JOBSEEKER PROFILE ── */
function JobseekerProfile({ profile, initial, userPosts, currentUser, onMessage, handlers }: { profile: ProfileData; initial: string; userPosts: Post[]; currentUser: User | null; onMessage: () => void; handlers: Record<string, Function> }) {
  return (
    <>
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
        <Banner profile={profile} type="jobseeker" />

        <div className="px-6 pb-6">
          {/* Round DP to the left — z-10 to stay above banner */}
          <div className="flex items-end justify-between -mt-12 mb-4 relative z-10">
            <div className="w-24 h-24 rounded-full border-4 border-white bg-white overflow-hidden shadow-md">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-brand-50 flex items-center justify-center text-2xl font-bold text-brand-600">{initial}</div>
              )}
            </div>
            {/* Connect & Message button */}
            <div className="flex items-center gap-2">
              <ConnectButton userId={profile.id} onConnectChange={handlers.handleConnectChange} />
              <button onClick={onMessage} className="px-4 py-2 text-sm font-medium text-brand-600 border border-brand-200 rounded-xl hover:bg-brand-50 transition flex items-center gap-1.5">
                <FiMessageCircle className="w-4 h-4" /> Message
              </button>
            </div>
          </div>

          <h1 className="text-xl font-bold text-stone-900">{profile.name || 'User'}</h1>
          {profile.headline && <p className="text-sm text-stone-500 mt-0.5">{profile.headline}</p>}
          {(profile.jobTitle || profile.company) && (
            <p className="text-sm text-stone-500 mt-0.5 flex items-center gap-1">
              <FiBriefcase className="w-3.5 h-3.5" />
              {profile.jobTitle}{profile.jobTitle && profile.company && ' at '}{profile.company}
            </p>
          )}

          <MetaInfo profile={profile} />
          <SocialLinks socialLinks={profile.socialLinks} />

          {profile.bio && <p className="mt-4 text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>}

          <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
            <div><span className="text-lg font-bold text-stone-800">{profile.postCount ?? userPosts.length}</span> <span className="text-sm text-stone-400">posts</span></div>
            <div><span className="text-lg font-bold text-stone-800">{profile.connectionCount ?? 0}</span> <span className="text-sm text-stone-400">connections</span></div>
          </div>
        </div>
      </div>

      <SkillsSection skills={profile.skills} />
      <ExperienceSection experience={profile.experience} />
      <EducationSection education={profile.education} />
      <PostsSection posts={userPosts} currentUser={currentUser} handlers={handlers} />
    </>
  );
}

/* ── 2. COMPANY PROFILE ── */
function CompanyProfile({ profile, initial, userPosts, userJobs, currentUser, onMessage, handlers }: { profile: ProfileData; initial: string; userPosts: Post[]; userJobs: Record<string, any>[]; currentUser: User | null; onMessage: () => void; handlers: Record<string, Function> }) {
  return (
    <>
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
        <Banner profile={profile} type="company" />

        <div className="px-6 pb-6">
          {/* Round company logo DP — z-10 to stay above banner */}
          <div className="flex items-end justify-between -mt-14 mb-4 relative z-10">
            <div className="w-28 h-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-blue-100">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center text-3xl font-bold text-blue-600">{initial}</div>
              )}
            </div>
            {/* Follow & Contact HR button */}
            <div className="flex items-center gap-2">
              <FollowButton userId={profile.id} onFollowChange={handlers.handleFollowChange} />
              <button onClick={onMessage} className="px-4 py-2 text-sm font-medium text-blue-600 border border-blue-200 rounded-xl hover:bg-blue-50 transition flex items-center gap-1.5">
                <FiMail className="w-4 h-4" /> Contact HR
              </button>
            </div>
          </div>

          <h1 className="text-xl font-bold text-stone-900">{profile.name || 'Company'}</h1>
          <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            🏢 Company
          </span>
          {profile.headline && <p className="text-sm text-stone-500 mt-1.5">{profile.headline}</p>}

          <MetaInfo profile={profile} />
          <SocialLinks socialLinks={profile.socialLinks} />

          {profile.bio && (
            <div className="mt-4 bg-blue-50/50 rounded-xl p-4 border border-blue-100">
              <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1.5">About the Company</h3>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
            </div>
          )}

          {/* Company stats */}
          <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
            <div><span className="text-lg font-bold text-stone-800">{profile.postCount ?? userPosts.length}</span> <span className="text-sm text-stone-400">posts</span></div>
            <div><span className="text-lg font-bold text-stone-800">{profile.followerCount ?? 0}</span> <span className="text-sm text-stone-400">followers</span></div>
            <div><span className="text-lg font-bold text-stone-800">{userJobs.length}</span> <span className="text-sm text-stone-400">jobs posted</span></div>
          </div>
        </div>
      </div>

      {/* Company Info Cards */}
      {profile.skills && profile.skills.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 p-5">
          <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
            <FiGlobe className="w-4 h-4 text-blue-500" /> Industry & Specialties
          </h3>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill: string, i: number) => (
              <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Open Positions — live data */}
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2">
            <FiBriefcase className="w-4 h-4 text-blue-500" /> Open Positions
          </h3>
        </div>
        {userJobs.length === 0 ? (
          <div className="text-center py-8">
            <FiBriefcase className="w-8 h-8 text-stone-300 mx-auto mb-2" />
            <p className="text-sm text-stone-400">No open positions currently</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {userJobs.map((job: Record<string, any>) => (
              <div key={job.id} className="px-5 py-4">
                <h4 className="text-sm font-semibold text-stone-800">{job.title}</h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-stone-400">
                  <span className="flex items-center gap-1"><FiMapPin className="w-3 h-3" />{job.location}</span>
                  <span className="flex items-center gap-1"><FiBriefcase className="w-3 h-3" />{job.type}</span>
                  {job.salary && <span className="flex items-center gap-1">{job.salary}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <PostsSection posts={userPosts} currentUser={currentUser} handlers={handlers} />
    </>
  );
}

/* ── 3. COLLEGE PROFILE ── */
function CollegeProfile({ profile, initial, userPosts, userJobs, currentUser, onMessage, handlers }: { profile: ProfileData; initial: string; userPosts: Post[]; userJobs: Record<string, any>[]; currentUser: User | null; onMessage: () => void; handlers: Record<string, Function> }) {
  return (
    <>
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
        <Banner profile={profile} type="college" />

        <div className="px-6 pb-6">
          {/* Circle DP with college logo — z-10 to stay above banner */}
          <div className="flex items-end justify-between -mt-14 mb-4 relative z-10">
            <div className="w-28 h-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-purple-100">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center text-3xl font-bold text-purple-600">{initial}</div>
              )}
            </div>
            {/* Follow & Contact Admission button */}
            <div className="flex items-center gap-2">
              <FollowButton userId={profile.id} onFollowChange={handlers.handleFollowChange} />
              <button onClick={onMessage} className="px-4 py-2 text-sm font-medium text-purple-600 border border-purple-200 rounded-xl hover:bg-purple-50 transition flex items-center gap-1.5">
                <FiMail className="w-4 h-4" /> Contact Admission
              </button>
            </div>
          </div>

          <h1 className="text-xl font-bold text-stone-900">{profile.name || 'College'}</h1>
          <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            🎓 College
          </span>
          {profile.headline && <p className="text-sm text-stone-500 mt-1.5">{profile.headline}</p>}

          <MetaInfo profile={profile} />
          <SocialLinks socialLinks={profile.socialLinks} />

          {profile.bio && (
            <div className="mt-4 bg-purple-50/50 rounded-xl p-4 border border-purple-100">
              <h3 className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1.5">About the Institution</h3>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
            </div>
          )}

          {/* College stats */}
          <div className="flex items-center gap-6 mt-5 pt-5 border-t border-stone-100">
            <div><span className="text-lg font-bold text-stone-800">{profile.postCount ?? userPosts.length}</span> <span className="text-sm text-stone-400">posts</span></div>
            <div><span className="text-lg font-bold text-stone-800">{profile.followerCount ?? 0}</span> <span className="text-sm text-stone-400">followers</span></div>
            <div><span className="text-lg font-bold text-stone-800">0</span> <span className="text-sm text-stone-400">students</span></div>
          </div>
        </div>
      </div>

      {/* Programs & Courses */}
      {profile.skills && profile.skills.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 p-5">
          <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
            <FiAward className="w-4 h-4 text-purple-500" /> Programs & Departments
          </h3>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill: string, i: number) => (
              <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Admissions & Openings — live data */}
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2">
            <FiBookOpen className="w-4 h-4 text-purple-500" /> Admissions & Openings
          </h3>
        </div>
        {userJobs.length === 0 ? (
          <div className="text-center py-8">
            <FiBookOpen className="w-8 h-8 text-stone-300 mx-auto mb-2" />
            <p className="text-sm text-stone-400">No current admissions posted</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {userJobs.map((job: Record<string, any>) => (
              <div key={job.id} className="px-5 py-4">
                <h4 className="text-sm font-semibold text-stone-800">{job.title}</h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-stone-400">
                  <span className="flex items-center gap-1"><FiMapPin className="w-3 h-3" />{job.location}</span>
                  <span className="flex items-center gap-1"><FiBriefcase className="w-3 h-3" />{job.type}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EducationSection education={profile.education} />
      <PostsSection posts={userPosts} currentUser={currentUser} handlers={handlers} />
    </>
  );
}

/* ── 4. CREATOR PROFILE ── */
function CreatorProfile({ profile, initial, userPosts, currentUser, onMessage, handlers }: { profile: ProfileData; initial: string; userPosts: Post[]; currentUser: User | null; onMessage: () => void; handlers: Record<string, Function> }) {
  return (
    <>
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden">
        <Banner profile={profile} type="creator" />

        <div className="px-6 pb-6">
          {/* Circle DP centered — z-10 to stay above banner */}
          <div className="flex flex-col items-center -mt-16 mb-4 relative z-10">
            <div className="w-32 h-32 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg ring-2 ring-orange-100">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center text-4xl font-bold text-orange-600">{initial}</div>
              )}
            </div>
          </div>

          <div className="text-center">
            <h1 className="text-xl font-bold text-stone-900">{profile.name || 'Creator'}</h1>
            <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-orange-50 text-orange-700 border border-orange-200">
              🎬 Creator
            </span>
            {profile.headline && <p className="text-sm text-stone-500 mt-1.5">{profile.headline}</p>}

            {/* Subscribe & Message centered */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <SubscribeButton userId={profile.id} />
              <button onClick={onMessage} className="px-5 py-2 text-sm font-medium text-orange-600 border border-orange-200 rounded-xl hover:bg-orange-50 transition flex items-center gap-1.5">
                <FiMessageCircle className="w-4 h-4" /> Message
              </button>
            </div>
          </div>

          <div className="flex justify-center mt-3">
            <MetaInfo profile={profile} />
          </div>

          <div className="flex justify-center mt-3">
            <SocialLinks socialLinks={profile.socialLinks} />
          </div>

          {profile.bio && (
            <p className="mt-4 text-sm text-stone-600 leading-relaxed whitespace-pre-wrap text-center">{profile.bio}</p>
          )}

          {/* Creator stats */}
          <div className="flex items-center justify-center gap-8 mt-5 pt-5 border-t border-stone-100">
            <div className="text-center"><span className="text-lg font-bold text-stone-800">{profile.postCount ?? userPosts.length}</span> <span className="text-sm text-stone-400">posts</span></div>
            <div className="text-center"><span className="text-lg font-bold text-stone-800">{profile.subscriberCount ?? 0}</span> <span className="text-sm text-stone-400">subscribers</span></div>
            <div className="text-center"><span className="text-lg font-bold text-stone-800">0</span> <span className="text-sm text-stone-400">videos</span></div>
          </div>
        </div>
      </div>

      {/* Expertise & Topics */}
      {profile.skills && profile.skills.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 p-5">
          <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
            <FiHash className="w-4 h-4 text-accent-500" /> Expertise & Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill: string, i: number) => (
              <span key={i} className="px-3 py-1 text-xs font-medium rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Content / Videos placeholder */}
      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm mt-4 overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2">
            <FiPlay className="w-4 h-4 text-accent-500" /> Videos & Content
          </h3>
        </div>
        <div className="text-center py-8">
          <FiPlay className="w-8 h-8 text-stone-300 mx-auto mb-2" />
          <p className="text-sm text-stone-400">No videos uploaded yet</p>
        </div>
      </div>

      <PostsSection posts={userPosts} currentUser={currentUser} handlers={handlers} />
    </>
  );
}
