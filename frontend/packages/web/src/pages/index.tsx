import { NextPage } from 'next';
import Head from 'next/head';
import { useAuth } from '@shared/hooks/useAuth';
import FeedContainer from '../components/feed/FeedContainer';
import CreatePost from '../components/feed/CreatePost';
import SuggestedProfiles from '../components/feed/SuggestedProfiles';
import Layout from '../components/layout/Layout';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { FiSearch, FiX, FiShield, FiBookmark, FiBriefcase, FiUsers } from 'react-icons/fi';
import { feedApi, apiClient } from '@shared/lib/api-client';
import { relationshipsApi } from '../lib/relationships';
import PostCard from '../components/feed/PostCard';

const HomePage: NextPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const router = useRouter();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.push('/auth/login');
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const [postsRes, usersRes, hashtagsRes] = await Promise.all([
        feedApi.searchPosts(query),
        apiClient.get('/users/search', { params: { q: query } }).catch(() => ({ data: { users: [] } })),
        apiClient.get('/hashtags/search', { params: { q: query } }).catch(() => ({ data: { hashtags: [] } })),
      ]);
      const posts = postsRes.data.posts || [];
      const users = usersRes.data?.users || [];
      const hashtags = hashtagsRes.data?.hashtags || [];
      setSearchResults([
        ...users.map((u: any) => ({ type: 'user', ...u })),
        ...hashtags.map((h: any) => ({ type: 'hashtag', ...h })),
        ...posts.map((p: any) => ({ type: 'post', ...p })),
      ]);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleFollow = async (userId: string) => {
    try { await relationshipsApi.followUser(userId); } catch {}
  };

  const trustIcon = (level?: string) => {
    switch (level) {
      case 'apex': return 'text-electric-500';
      case 'gold': return 'text-trustGold-500';
      default: return 'text-stone-400';
    }
  };

  return (
    <Layout onCreatePost={() => setShowCreatePost(true)}>
      <Head>
        <title>CoreSetu — Trust Intelligence Feed</title>
        <meta name="description" content="Your personalized feed of trusted professionals, verified candidates, and career opportunities." />
      </Head>

      <div className="max-w-7xl mx-auto px-0 lg:px-4">
        <div className="flex gap-6">
          {/* ─── LEFT SIDEBAR (Desktop ≥1024px) ─── */}
          <aside className="hidden lg:block w-[260px] flex-shrink-0 sticky top-[72px] self-start">
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              {/* User card */}
              <div className="bg-gradient-to-r from-brand-600 to-brand-700 h-16 relative" />
              <div className="px-4 pb-4 -mt-5">
                <button onClick={() => router.push('/profile')} className="block">
                  <div className={`w-14 h-14 rounded-full overflow-hidden border-2 border-white ${user.avatar ? '' : 'bg-brand-50 flex items-center justify-center text-lg font-bold text-brand-600'}`}>
                    {user.avatar ? (
                      <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (user.name?.[0] || user.username?.[0] || 'U').toUpperCase()
                    )}
                  </div>
                </button>
                <h3 className="text-sm font-semibold text-stone-800 mt-2">{user.name || user.username}</h3>
                <p className="text-xs text-stone-400">{(user as any).headline || (user as any).profileType || 'Professional'}</p>

                {/* Trust score */}
                <div className="flex items-center gap-1.5 mt-2">
                  <FiShield className={`w-3.5 h-3.5 ${trustIcon((user as any).trustLevel)}`} />
                  <span className="text-xs font-medium text-stone-500 capitalize">
                    {(user as any).trustLevel || 'Silver'} Trust
                  </span>
                </div>
              </div>

              {/* Quick links */}
              <div className="border-t border-stone-100 px-2 py-2">
                <button onClick={() => router.push('/saved')} className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-stone-600 hover:bg-stone-50 rounded-lg transition">
                  <FiBookmark className="w-4 h-4" /> Saved Posts
                </button>
                <button onClick={() => router.push('/jobs')} className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-stone-600 hover:bg-stone-50 rounded-lg transition">
                  <FiBriefcase className="w-4 h-4" /> Job Board
                </button>
                <button onClick={() => router.push('/profile')} className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-stone-600 hover:bg-stone-50 rounded-lg transition">
                  <FiUsers className="w-4 h-4" /> My Network
                </button>
              </div>
            </div>
          </aside>

          {/* ─── CENTER FEED ─── */}
          <main className="flex-1 max-w-[600px] mx-auto lg:mx-0 min-w-0">
            {/* Search Bar */}
            <div className="bg-white border-b border-stone-200/60 p-3">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => handleSearch(e.target.value)}
                  placeholder="Search posts, people, skills..."
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {searchQuery && (
                  <button
                    onClick={() => { setSearchQuery(''); setSearchResults([]); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Search Results */}
              {(searching || searchResults.length > 0) && searchQuery && (
                <div className="mt-3 max-h-72 overflow-y-auto">
                  {searching && (
                    <div className="flex items-center justify-center py-6">
                      <div className="w-5 h-5 border-2 border-stone-200 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                  )}
                  {searchResults.map((result, i) => (
                    <div key={`${result.type}-${result.id || result.tag}-${i}`}>
                      {result.type === 'user' && (
                        <button
                          onClick={() => router.push(`/profile/${result.id}`)}
                          className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-stone-50 transition text-left"
                        >
                          <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                            {result.avatar ? <img src={result.avatar} alt="" className="w-full h-full object-cover" /> : (result.name?.[0] || 'U').toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-stone-800 truncate">{result.name || result.username}</p>
                            {result.headline && <p className="text-xs text-stone-400 truncate">{result.headline}</p>}
                          </div>
                          <span className="text-[10px] text-stone-400 uppercase font-medium">User</span>
                        </button>
                      )}
                      {result.type === 'hashtag' && (
                        <button
                          onClick={() => handleSearch(`#${result.tag}`)}
                          className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-stone-50 transition text-left"
                        >
                          <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-lg flex-shrink-0">#</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-stone-800">#{result.tag}</p>
                            <p className="text-xs text-stone-400">{result.count} posts</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Feed Container */}
            {(!searchQuery || searchResults.length === 0) && (
              <FeedContainer
                currentUser={user}
                onCreatePost={() => setShowCreatePost(true)}
              />
            )}
          </main>

          {/* ─── RIGHT SIDEBAR (Desktop ≥1280px) ─── */}
          <aside className="hidden xl:block w-[280px] flex-shrink-0 sticky top-[72px] self-start space-y-4">
            <SuggestedProfiles onFollow={handleFollow} />

            {/* Trending Skills / Info card */}
            <div className="bg-white rounded-xl border border-stone-200 p-4">
              <h3 className="text-sm font-semibold text-stone-800 font-heading mb-3">Platform Highlights</h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600">
                    <FiShield className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-stone-700">Verified Trust Scores</p>
                    <p className="text-xs text-stone-400">Every profile is verified</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <FiBriefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-stone-700">Smart Matching</p>
                    <p className="text-xs text-stone-400">AI-powered skill alignment</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-2">
              <p className="text-xs text-stone-300 leading-relaxed">
                CoreSetu Trust Intelligence Platform
                <br />
                © {new Date().getFullYear()} CoreSetu. All rights reserved.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <CreatePost
          onClose={() => setShowCreatePost(false)}
          onPostCreated={() => { setShowCreatePost(false); }}
        />
      )}
    </Layout>
  );
};

export default HomePage;
