import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { profileApi, userSearchApi } from '@shared/lib/api-client';
import Layout from '../../components/layout/Layout';
import { FiArrowLeft, FiUser, FiBriefcase, FiBookOpen, FiPlay, FiShield, FiEye, FiMail, FiPhone, FiCheck, FiBell, FiLock, FiGlobe, FiMoon, FiSun, FiDownload, FiTrash2, FiLogOut, FiHelpCircle, FiInfo, FiBookmark, FiSearch, FiX } from 'react-icons/fi';

type ProfileType = 'jobseeker' | 'company' | 'college' | 'creator';

const PROFILE_TYPES: { type: ProfileType; label: string; icon: any; description: string }[] = [
  { type: 'jobseeker', label: 'Jobseeker', icon: FiUser, description: 'Find jobs & build your career' },
  { type: 'company', label: 'Company', icon: FiBriefcase, description: 'Post jobs & find talent' },
  { type: 'college', label: 'College', icon: FiBookOpen, description: 'Share programs & connect students' },
  { type: 'creator', label: 'Creator', icon: FiPlay, description: 'Create content & grow audience' },
];

export default function SettingsPage() {
  const { user, isLoading, updateUser, logout } = useAuth();
  const router = useRouter();
  const [profileType, setProfileType] = useState<ProfileType>('jobseeker');
  const [showEmail, setShowEmail] = useState(true);
  const [showPhone, setShowPhone] = useState(true);
  const [profilePublic, setProfilePublic] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [twoFactorAuth, setTwoFactorAuth] = useState(false);
  const [dataSharing, setDataSharing] = useState(false);
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle'|'loading'|'available'|'taken'|'invalid'>('idle');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [memberships, setMemberships] = useState<any[]>([]);
  const [orgMembers, setOrgMembers] = useState<any[]>([]);
  const [orgSearchQuery, setOrgSearchQuery] = useState('');
  const [orgSearchResults, setOrgSearchResults] = useState<any[]>([]);
  const [searchingOrgs, setSearchingOrgs] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (!user && !isLoading) router.push('/auth/login');
  }, [user, isLoading]);

  // Only set profileType from user data on first load, not after every save
  useEffect(() => {
    if (user && !initialized.current) {
      initialized.current = true;
      setProfileType(user.profileType || 'jobseeker');
      setUsername(user.username || '');
      // Load saved settings from user profile
      profileApi.getProfile().then(res => {
        const s = res.data.settings || {};
        if (s.profilePublic !== undefined) setProfilePublic(s.profilePublic);
        if (s.showEmail !== undefined) setShowEmail(s.showEmail);
        if (s.showPhone !== undefined) setShowPhone(s.showPhone);
        if (s.pushNotifications !== undefined) setPushNotifications(s.pushNotifications);
        if (s.emailNotifications !== undefined) setEmailNotifications(s.emailNotifications);
        if (s.darkMode !== undefined) setDarkMode(s.darkMode);
      }).catch(() => {});

      // Fetch memberships
      if (user.profileType === 'company' || user.profileType === 'college') {
        profileApi.getOrgMembers().then(res => setOrgMembers(res.data)).catch(() => {});
      } else {
        profileApi.getMyMemberships().then(res => setMemberships(res.data)).catch(() => {});
      }
    }
  }, [user]);

  useEffect(() => {
    if (!username || username === user?.username) {
        setUsernameStatus('idle');
        return;
    }
    if (username.length < 3 || username.length > 20 || !/^[a-z0-9_]+$/.test(username)) {
        setUsernameStatus('invalid');
        return;
    }
    setUsernameStatus('loading');
    const timer = setTimeout(async () => {
        try {
            const { apiClient } = await import('@shared/lib/api-client');
            const res = await apiClient.get(`/users/check-username?q=${username}`);
            setUsernameStatus(res.data.available ? 'available' : 'taken');
        } catch {
            setUsernameStatus('invalid');
        }
    }, 500);
    return () => clearTimeout(timer);
  }, [username, user]);

  const handleSave = async () => {
    if (usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'loading') return;
    setSaving(true);
    try {
      const res = await profileApi.updateProfile({
        profileType,
        ...(username !== user?.username ? { username } : {}),
        settings: {
          profilePublic, showEmail, showPhone,
          pushNotifications, emailNotifications,
          darkMode,
        }
      });
      updateUser(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings', error);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  const handleDeleteAccount = async () => {
    try {
      await profileApi.deleteAccount();
      logout();
      router.push('/auth/login');
    } catch (error) {
      console.error('Failed to delete account', error);
    }
  };

  const handleDownloadData = async () => {
    try {
      const response = await profileApi.downloadUserData();
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `coresetu-data-${user?.email}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download data', error);
    }
  };

  const handleSearchOrgs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setOrgSearchQuery(q);
    if (q.length < 2) {
      setOrgSearchResults([]);
      return;
    }
    setSearchingOrgs(true);
    try {
      const res = await userSearchApi.searchUsers(q, 1, 5);
      // Filter only companies and colleges
      const orgs = res.data.users.filter((u: any) => u.profileType === 'company' || u.profileType === 'college');
      setOrgSearchResults(orgs);
    } catch {} finally { setSearchingOrgs(false); }
  };

  const handleLinkOrg = async (orgId: string, orgName: string) => {
    try {
      const res = await profileApi.linkToOrganization(orgId, orgName);
      setMemberships(prev => [...prev.filter(m => m.organizationId !== orgId), res.data]);
      setOrgSearchQuery('');
      setOrgSearchResults([]);
    } catch {}
  };

  const handleUpdateMember = async (membershipId: string, status: 'verified' | 'rejected') => {
    try {
      if (!user) return;
      await profileApi.updateMemberStatus(user.id, membershipId, status);
      setOrgMembers(prev => prev.map(m => m._id === membershipId ? { ...m, status } : m));
    } catch {}
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <button onClick={() => router.push('/profile')} className="p-2 rounded-xl text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition">
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-stone-800">Settings</h1>
        </div>

        {/* Profile Type */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-1 flex items-center gap-2">
            <FiUser className="w-4 h-4 text-brand-500" /> Profile Type
          </h2>
          <p className="text-xs text-stone-400 mb-4">Choose how your profile appears and what features you can access.</p>
          <div className="grid grid-cols-2 gap-3">
            {PROFILE_TYPES.map(({ type, label, icon: Icon, description }) => (
              <button
                key={type}
                onClick={() => setProfileType(type)}
                className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                  profileType === type
                    ? 'border-brand-500 bg-brand-50/50 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/50'
                }`}
              >
                {profileType === type && (
                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center">
                    <FiCheck className="w-3 h-3 text-white" />
                  </div>
                )}
                <Icon className={`w-6 h-6 mb-2 ${profileType === type ? 'text-brand-600' : 'text-stone-400'}`} />
                <h3 className={`text-sm font-semibold ${profileType === type ? 'text-brand-700' : 'text-stone-700'}`}>{label}</h3>
                <p className="text-xs text-stone-400 mt-0.5">{description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Profile Info */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiUser className="w-4 h-4 text-brand-500" /> Basic Info
          </h2>
          <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Username</label>
                <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-medium">@</span>
                    <input 
                        type="text" 
                        value={username} 
                        onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                        className={`block w-full rounded-xl border pl-8 pr-10 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                            usernameStatus === 'invalid' || usernameStatus === 'taken' 
                                ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20 text-red-900 bg-red-50/50' 
                                : usernameStatus === 'available'
                                ? 'border-green-300 focus:border-green-500 focus:ring-green-500/20 text-green-900 bg-green-50/50'
                                : 'border-stone-300 focus:border-brand-500 focus:ring-brand-500/20 text-stone-900 bg-white'
                        }`}
                        placeholder="your_username"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {usernameStatus === 'loading' && <div className="w-4 h-4 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />}
                        {usernameStatus === 'available' && <FiCheck className="w-4 h-4 text-green-600" />}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <FiShield className="w-4 h-4 text-red-500" />}
                    </div>
                </div>
                {usernameStatus === 'invalid' && <p className="mt-1.5 text-xs text-red-600">Username must be 3-20 characters long and contain only lowercase letters, numbers, or underscores.</p>}
                {usernameStatus === 'taken' && <p className="mt-1.5 text-xs text-red-600">This username is already taken.</p>}
                {usernameStatus === 'available' && <p className="mt-1.5 text-xs text-green-600">This username is available!</p>}
                {usernameStatus === 'idle' && <p className="mt-1.5 text-xs text-stone-400">This is your unique identifier used for mentions and your public profile URL.</p>}
            </div>
          </div>
        </div>

        {/* Organization Memberships */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiBriefcase className="w-4 h-4 text-brand-500" /> Organization & Memberships
          </h2>
          {profileType === 'company' || profileType === 'college' ? (
            <div className="space-y-4">
              <p className="text-xs text-stone-500">Manage users who claim to work or study at your organization.</p>
              {orgMembers.length === 0 ? (
                <p className="text-sm text-stone-400 italic">No member requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {orgMembers.map(m => (
                    <div key={m._id} className="flex items-center justify-between p-3 rounded-xl border border-stone-100 bg-stone-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold text-xs overflow-hidden">
                          {m.userId.avatar ? <img src={m.userId.avatar} className="w-full h-full object-cover" /> : m.userId.name?.[0] || 'U'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-stone-800">{m.userId.name || m.userId.username}</p>
                          <p className="text-[10px] text-stone-400 capitalize">{m.status} • {m.role}</p>
                        </div>
                      </div>
                      {m.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleUpdateMember(m._id, 'verified')} className="p-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200"><FiCheck className="w-4 h-4" /></button>
                          <button onClick={() => handleUpdateMember(m._id, 'rejected')} className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200"><FiX className="w-4 h-4" /></button>
                        </div>
                      )}
                      {m.status === 'verified' && <span className="text-xs font-semibold text-green-600 px-2 py-1 bg-green-50 rounded-lg">Verified</span>}
                      {m.status === 'rejected' && <span className="text-xs font-semibold text-red-600 px-2 py-1 bg-red-50 rounded-lg">Rejected</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-stone-500">Link your profile to an organization to get a verified badge on your profile.</p>
              
              {/* Current memberships */}
              {memberships.length > 0 && (
                <div className="space-y-2 mb-4">
                  <p className="text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Your Links</p>
                  {memberships.map(m => (
                    <div key={m._id} className="flex items-center justify-between p-3 rounded-xl border border-stone-100 bg-stone-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold text-xs overflow-hidden">
                          {m.organizationId?.avatar ? <img src={m.organizationId.avatar} className="w-full h-full object-cover" /> : m.orgName?.[0] || 'C'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-stone-800">{m.orgName || m.organizationId?.name || 'Organization'}</p>
                          <p className="text-[10px] text-stone-400 capitalize">{m.status}</p>
                        </div>
                      </div>
                      {m.status === 'verified' && <FiCheck className="w-5 h-5 text-green-500" />}
                      {m.status === 'pending' && <FiShield className="w-4 h-4 text-orange-400" />}
                    </div>
                  ))}
                </div>
              )}

              {/* Request link */}
              <div className="relative">
                <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500 transition-all">
                  <div className="pl-3"><FiSearch className="text-stone-400 w-4 h-4" /></div>
                  <input
                    type="text"
                    value={orgSearchQuery}
                    onChange={handleSearchOrgs}
                    placeholder="Search for your company or college..."
                    className="w-full py-2.5 px-3 text-sm outline-none"
                  />
                  {searchingOrgs && <div className="pr-3"><div className="w-4 h-4 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" /></div>}
                </div>
                {orgSearchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto">
                    {orgSearchResults.map(org => (
                      <button
                        key={org.id}
                        onClick={() => handleLinkOrg(org.id, org.name || org.username)}
                        className="w-full flex items-center justify-between p-3 hover:bg-stone-50 transition text-left border-b border-stone-50 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-xs overflow-hidden">
                            {org.avatar ? <img src={org.avatar} className="w-full h-full object-cover" /> : org.name?.[0] || 'O'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-stone-800">{org.name || org.username}</p>
                            <p className="text-[10px] text-stone-400 capitalize">{org.profileType}</p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-1 rounded-lg">Request Link</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Visibility */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiEye className="w-4 h-4 text-brand-500" /> Visibility
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700">Profile Visibility</p>
                <p className="text-xs text-stone-400">Make your profile visible to everyone</p>
              </div>
              <button
                onClick={() => setProfilePublic(!profilePublic)}
                className={`relative w-11 h-6 rounded-full transition-colors ${profilePublic ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${profilePublic ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700 flex items-center gap-1.5"><FiMail className="w-3.5 h-3.5 text-stone-400" /> Show Email</p>
                <p className="text-xs text-stone-400">Display your email on your profile</p>
              </div>
              <button
                onClick={() => setShowEmail(!showEmail)}
                className={`relative w-11 h-6 rounded-full transition-colors ${showEmail ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${showEmail ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700 flex items-center gap-1.5"><FiPhone className="w-3.5 h-3.5 text-stone-400" /> Show Phone</p>
                <p className="text-xs text-stone-400">Display your phone on your profile</p>
              </div>
              <button
                onClick={() => setShowPhone(!showPhone)}
                className={`relative w-11 h-6 rounded-full transition-colors ${showPhone ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${showPhone ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiBell className="w-4 h-4 text-brand-500" /> Notifications
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700">Push Notifications</p>
                <p className="text-xs text-stone-400">Receive notifications on your device</p>
              </div>
              <button
                onClick={() => setPushNotifications(!pushNotifications)}
                className={`relative w-11 h-6 rounded-full transition-colors ${pushNotifications ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${pushNotifications ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700">Email Notifications</p>
                <p className="text-xs text-stone-400">Receive updates via email</p>
              </div>
              <button
                onClick={() => setEmailNotifications(!emailNotifications)}
                className={`relative w-11 h-6 rounded-full transition-colors ${emailNotifications ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${emailNotifications ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiGlobe className="w-4 h-4 text-brand-500" /> Appearance
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700 flex items-center gap-1.5">
                  {darkMode ? <FiMoon className="w-3.5 h-3.5 text-stone-400" /> : <FiSun className="w-3.5 h-3.5 text-stone-400" />}
                  Dark Mode
                </p>
                <p className="text-xs text-stone-400">Switch between light and dark themes</p>
              </div>
              <button
                onClick={() => {
                    const newVal = !darkMode;
                    setDarkMode(newVal);
                    localStorage.setItem('darkMode', String(newVal));
                    if (newVal) document.documentElement.classList.add('dark');
                    else document.documentElement.classList.remove('dark');
                }}
                className={`relative w-11 h-6 rounded-full transition-colors ${darkMode ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${darkMode ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiLock className="w-4 h-4 text-brand-500" /> Security
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700">Two-Factor Authentication</p>
                <p className="text-xs text-stone-400">Add an extra layer of security to your account</p>
              </div>
              <button
                onClick={() => setTwoFactorAuth(!twoFactorAuth)}
                className={`relative w-11 h-6 rounded-full transition-colors ${twoFactorAuth ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${twoFactorAuth ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-700">Data Sharing</p>
                <p className="text-xs text-stone-400">Share your data with third-party services</p>
              </div>
              <button
                onClick={() => setDataSharing(!dataSharing)}
                className={`relative w-11 h-6 rounded-full transition-colors ${dataSharing ? 'bg-brand-500' : 'bg-stone-300'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${dataSharing ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Saved Content */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiBookmark className="w-4 h-4 text-brand-500" /> Saved Content
          </h2>
          <button
            onClick={() => router.push('/profile?tab=saved')}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-stone-700 bg-stone-50 hover:bg-stone-100 rounded-xl transition"
          >
            <FiBookmark className="w-4 h-4 text-stone-400" />
            View Saved Posts
          </button>
        </div>

        {/* Data Management */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiDownload className="w-4 h-4 text-brand-500" /> Data Management
          </h2>
          <div className="space-y-3">
            <button
              onClick={handleDownloadData}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-stone-700 bg-stone-50 hover:bg-stone-100 rounded-xl transition"
            >
              <FiDownload className="w-4 h-4 text-stone-400" />
              Download Your Data
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition"
            >
              <FiTrash2 className="w-4 h-4" />
              Delete Account
            </button>
          </div>
        </div>

        {/* Help & Support */}
        <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
            <FiHelpCircle className="w-4 h-4 text-brand-500" /> Help & Support
          </h2>
          <div className="space-y-3">
            <a href="#" className="block flex items-center gap-3 px-4 py-3 text-sm text-stone-700 bg-stone-50 hover:bg-stone-100 rounded-xl transition">
              <FiInfo className="w-4 h-4 text-stone-400" />
              Help Center
            </a>
            <a href="#" className="block flex items-center gap-3 px-4 py-3 text-sm text-stone-700 bg-stone-50 hover:bg-stone-100 rounded-xl transition">
              <FiShield className="w-4 h-4 text-stone-400" />
              Privacy Policy
            </a>
            <a href="#" className="block flex items-center gap-3 px-4 py-3 text-sm text-stone-700 bg-stone-50 hover:bg-stone-100 rounded-xl transition">
              <FiInfo className="w-4 h-4 text-stone-400" />
              Terms of Service
            </a>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full py-3.5 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-2xl transition flex items-center justify-center gap-2"
        >
          <FiLogOut className="w-4 h-4" />
          Sign Out
        </button>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3.5 text-sm font-semibold text-white bg-brand-600 rounded-2xl hover:bg-brand-700 disabled:opacity-50 transition shadow-sm flex items-center justify-center gap-2"
        >
          {saving ? 'Saving...' : saved ? (
            <><FiCheck className="w-4 h-4" /> Saved!</>
          ) : (
            'Save Changes'
          )}
        </button>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setShowLogoutConfirm(false)}>
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <FiLogOut className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-stone-800 mb-1">Sign Out?</h3>
              <p className="text-sm text-stone-500">Are you sure you want to sign out of your account?</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 text-sm font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setShowDeleteConfirm(false)}>
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <FiTrash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-stone-800 mb-1">Delete Account?</h3>
              <p className="text-sm text-stone-500">This action cannot be undone. All your data will be permanently deleted.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 text-sm font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
