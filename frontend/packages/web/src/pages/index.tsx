import { NextPage } from 'next';
import { useAuth } from '@shared/hooks/useAuth';
import { useFeed } from '@shared/hooks/useFeed';
import PostCard from '../components/feed/PostCard';
import CreatePost from '../components/feed/CreatePost';
import Layout from '../components/layout/Layout';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { feedApi, chatApi, apiClient } from '@shared/lib/api-client';
import { FiSearch, FiX } from 'react-icons/fi';

const HomePage: NextPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { posts, loading, hasMore, loadMore, refresh, likePost, unlikePost, savePost, unsavePost, addComment } = useFeed();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [editContent, setEditContent] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [sendPostId, setSendPostId] = useState<string | null>(null);
  const [sendSearch, setSendSearch] = useState('');
  const [sendConversations, setSendConversations] = useState<any[]>([]);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (sendPostId) {
      chatApi.getConversations().then(res => setSendConversations(res.data)).catch(() => {});
    }
  }, [sendPostId]);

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

  const handleDelete = async (postId: string) => {
    if (!confirm('Delete this post?')) return;
    try {
      await feedApi.deletePost(postId);
      refresh();
    } catch (error) {
      console.error('Failed to delete post', error);
    }
  };

  const handleEdit = (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (post) {
      setEditingPost(post);
      setEditContent(post.content);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingPost || !editContent.trim()) return;
    setEditSaving(true);
    try {
      await feedApi.updatePost(editingPost.id, { content: editContent });
      refresh();
      setEditingPost(null);
    } catch (error) {
      console.error('Failed to edit post', error);
    } finally {
      setEditSaving(false);
    }
  };

  const handleSendToChat = async (conversationId: string) => {
    if (!sendPostId) return;
    setSendingTo(conversationId);
    const post = posts.find(p => p.id === sendPostId);
    const url = `${window.location.origin}/feed/posts/${sendPostId}`;
    const text = post ? `${post.content?.substring(0, 100)}...\n${url}` : url;
    try {
      await chatApi.sendMessage(conversationId, { content: text, type: 'text' });
      setSendPostId(null);
      setSendSearch('');
    } catch {}
    finally { setSendingTo(null); }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) { 
      setSearchResults([]); 
      setSearching(false); 
      return; 
    }
    
    setSearching(true);
    try {
      // Search all content types simultaneously
      const [postsRes, usersRes, hashtagsRes] = await Promise.all([
        feedApi.searchPosts(query),
        apiClient.get('/users/search', { params: { q: query } }).catch(() => ({ data: { users: [] } })),
        apiClient.get('/hashtags/search', { params: { q: query } }).catch(() => ({ data: { hashtags: [] } })),
      ]);

      const posts = postsRes.data.posts || [];
      const users = usersRes.data?.users || [];
      const hashtags = hashtagsRes.data?.hashtags || [];

      // Combine all results
      const allResults = [
        ...posts.map(post => ({ type: 'post', ...post })),
        ...users.map((user: any) => ({ type: 'user', ...user })),
        ...hashtags.map((hashtag: any) => ({ type: 'hashtag', ...hashtag }))
      ];

      setSearchResults(allResults);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  return (
    <Layout onCreatePost={() => setShowCreatePost(true)}>
      <div className="max-w-[470px] mx-auto px-0 sm:px-0 py-4">
        {/* Search Bar */}
        <div className="mb-6 bg-white rounded-xl border border-stone-200 p-3 shadow-sm">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search posts, users, hashtags..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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
          {searching && (
            <div className="text-center py-4">
              <div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin mx-auto" />
              <p className="text-sm text-stone-500 mt-2">Searching...</p>
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="mt-4 max-h-64 overflow-y-auto">
              {searchResults.map((result: any) => (
                <div key={`${result.type}-${result.id || result.tag}`}>
                  {result.type === 'post' && (
                    <PostCard
                      key={result.id}
                      post={result}
                      currentUser={user}
                      onLike={() => (result.likedByUser ? unlikePost(result.id) : likePost(result.id))}
                      onSave={() => (result.savedByUser ? unsavePost(result.id) : savePost(result.id))}
                      onComment={addComment}
                      onDelete={handleDelete}
                      onEdit={handleEdit}
                      onSend={setSendPostId}
                      onAuthorClick={(authorId) => router.push(`/profile/${authorId}`)}
                    />
                  )}
                  
                  {result.type === 'user' && (
                    <button
                      key={result.id}
                      onClick={() => router.push(`/profile/${result.id}`)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-stone-50 transition text-left"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                        {result.avatar ? (
                          <img src={result.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                            {(result.name?.[0] || result.username?.[0] || 'U').toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-800">{result.name || result.username || 'User'}</p>
                        {result.headline && <p className="text-xs text-stone-500">{result.headline}</p>}
                      </div>
                      <span className="text-xs text-stone-400">User</span>
                    </button>
                  )}
                  
                  {result.type === 'hashtag' && (
                    <button
                      key={result.tag}
                      onClick={() => handleSearch(`#${result.tag}`)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-stone-50 transition text-left"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 font-bold text-lg">#</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-800">#{result.tag}</p>
                        <p className="text-xs text-stone-500">{result.count} posts</p>
                      </div>
                      <span className="text-xs text-stone-400">Hashtag</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Regular Feed (show when not searching or no search results) */}
        {(!searchQuery || searchResults.length === 0) && (
          <>
            {/* Empty state */}
            {!loading && posts.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                  <svg className="w-8 h-8 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-light text-stone-900 mb-2">No Posts Yet</h3>
                <p className="text-sm text-stone-500 mb-6">Create your first post to get started.</p>
                <button
                  onClick={() => setShowCreatePost(true)}
                  className="text-sm font-semibold text-brand-500 hover:text-brand-700"
                >
                  Share your first post
                </button>
              </div>
            )}

            {/* Posts */}
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={user}
                onLike={() => (post.likedByUser ? unlikePost(post.id) : likePost(post.id))}
                onSave={() => (post.savedByUser ? unsavePost(post.id) : savePost(post.id))}
                onComment={addComment}
                onDelete={handleDelete}
                onEdit={handleEdit}
                onSend={setSendPostId}
                onAuthorClick={(authorId) => router.push(`/profile/${authorId}`)}
              />
            ))}

            {/* Load More */}
            {hasMore && posts.length > 0 && (
              <div className="flex justify-center py-6">
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className="text-sm text-brand-500 font-semibold hover:text-brand-700 disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                  ) : (
                    'Load more posts'
                  )}
                </button>
              </div>
            )}

            {/* Loading spinner for initial load */}
            {loading && posts.length === 0 && (
              <div className="flex justify-center py-20">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <CreatePost
          onClose={() => setShowCreatePost(false)}
          onPostCreated={() => { setShowCreatePost(false); refresh(); }}
        />
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={() => setEditingPost(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <button onClick={() => setEditingPost(null)} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
              <h2 className="text-sm font-semibold text-stone-800">Edit post</h2>
              <button onClick={handleSaveEdit} disabled={!editContent.trim() || editSaving} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:text-stone-300">
                {editSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
            <div className="p-4">
              <textarea value={editContent} onChange={e => setEditContent(e.target.value)} rows={5} maxLength={2200} className="w-full text-sm bg-transparent outline-none resize-none placeholder:text-stone-400 text-stone-800" autoFocus />
            </div>
          </div>
        </div>
      )}

      {/* Send to Chat Modal */}
      {sendPostId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={() => setSendPostId(null)}>
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <h2 className="text-sm font-semibold text-stone-800">Send to</h2>
              <button onClick={() => setSendPostId(null)} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {sendConversations.map(conv => {
                const other = conv.type === 'community' ? null : conv.members?.find((m: any) => m.id !== user?.id);
                const name = conv.type === 'community' ? (conv.name || 'Community') : (other?.name || other?.username || 'Chat');
                return (
                  <button key={conv.id} onClick={() => handleSendToChat(conv.id)} disabled={sendingTo === conv.id}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition text-left disabled:opacity-50">
                    <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600 flex-shrink-0">
                      {name[0].toUpperCase()}
                    </div>
                    <p className="text-sm font-medium text-stone-800 truncate">{name}</p>
                    {sendingTo === conv.id && <div className="w-4 h-4 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin ml-auto" />}
                  </button>
                );
              })}
              {sendConversations.length === 0 && (
                <p className="text-center text-sm text-stone-400 py-8">No conversations yet</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default HomePage;
