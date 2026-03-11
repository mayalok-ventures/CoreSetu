import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { chatApi, userSearchApi } from '@shared/lib/api-client';
import { Conversation } from '@shared/types/chat';
import Layout from '../../components/layout/Layout';
import { formatDistanceToNow } from 'date-fns';
import { FiSearch, FiEdit, FiUsers, FiX, FiMessageCircle } from 'react-icons/fi';

// Unread count badge component
const UnreadBadge = ({ count }: { count: number }) => {
    if (count === 0) return null;
    return (
        <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
            {count > 99 ? '99+' : count}
        </span>
    );
};

export default function ChatPage() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [unreadCounts, setUnreadCounts] = useState<{ [key: string]: number }>({});
    const [loading, setLoading] = useState(true);
    const [showNewChat, setShowNewChat] = useState(false);
    const [showNewCommunity, setShowNewCommunity] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [searching, setSearching] = useState(false);
    const [communityName, setCommunityName] = useState('');
    const [communityDesc, setCommunityDesc] = useState('');
    const [selectedMembers, setSelectedMembers] = useState<any[]>([]);

    useEffect(() => {
        if (!user) return;
        setLoading(true);
        chatApi.getConversations()
            .then(async res => {
                setConversations(res.data);
                
                // Get unread counts for all conversations
                const counts: { [key: string]: number } = {};
                await Promise.all(
                    res.data.map(async conv => {
                        try {
                            const unreadRes = await chatApi.getUnreadCount(conv.id);
                            counts[conv.id] = unreadRes.data.count;
                        } catch {
                            counts[conv.id] = 0;
                        }
                    })
                );
                setUnreadCounts(counts);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [user]);

    const handleUserSearch = async (q: string) => {
        setSearchQuery(q);
        if (q.trim().length < 2) { setSearchResults([]); return; }
        setSearching(true);
        try {
            const res = await userSearchApi.searchUsers(q);
            setSearchResults(res.data.users.filter((u: any) => u.id !== user?.id));
        } catch { setSearchResults([]); }
        finally { setSearching(false); }
    };

    const startDirectChat = async (otherUserId: string) => {
        try {
            const res = await chatApi.createConversation({ memberIds: [otherUserId] });
            setShowNewChat(false);
            setSearchQuery('');
            setSearchResults([]);
            router.push(`/chat/${res.data.id}`);
        } catch {}
    };

    const createCommunity = async () => {
        if (!communityName.trim() || selectedMembers.length === 0) return;
        try {
            const res = await chatApi.createConversation({
                type: 'community',
                name: communityName,
                description: communityDesc,
                memberIds: selectedMembers.map(m => m.id),
            });
            setShowNewCommunity(false);
            setCommunityName('');
            setCommunityDesc('');
            setSelectedMembers([]);
            setSearchQuery('');
            setSearchResults([]);
            router.push(`/chat/${res.data.id}`);
        } catch {}
    };

    const toggleMember = (u: any) => {
        setSelectedMembers(prev =>
            prev.some(m => m.id === u.id) ? prev.filter(m => m.id !== u.id) : [...prev, u]
        );
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }
    if (!user) { router.push('/auth/login'); return null; }

    const getConversationDisplay = (conv: Conversation) => {
        if (conv.type === 'community') {
            return {
                name: conv.name || 'Community',
                avatar: conv.avatar,
                initial: (conv.name || 'C')[0].toUpperCase(),
            };
        }
        const other = conv.members.find(m => m.id !== user.id);
        return {
            name: other?.name || other?.username || 'Unknown',
            avatar: other?.avatar,
            initial: (other?.name?.[0] || other?.username?.[0] || 'U').toUpperCase(),
        };
    };

    return (
        <Layout>
            <div className="max-w-2xl mx-auto px-4 py-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h1 className="text-xl font-bold text-stone-800">Chats</h1>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => { setShowNewCommunity(true); setShowNewChat(false); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 text-stone-700 text-sm font-medium rounded-lg hover:bg-stone-200 transition"
                        >
                            <FiUsers className="w-4 h-4" />
                            <span className="hidden sm:inline">Community</span>
                        </button>
                        <button
                            onClick={() => { setShowNewChat(true); setShowNewCommunity(false); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition"
                        >
                            <FiEdit className="w-4 h-4" />
                            <span className="hidden sm:inline">New Chat</span>
                        </button>
                    </div>
                </div>

                {/* New Chat Modal */}
                {showNewChat && (
                    <div className="mb-4 bg-white border border-stone-200 rounded-xl p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-stone-800">Start a conversation</h3>
                            <button onClick={() => { setShowNewChat(false); setSearchQuery(''); setSearchResults([]); }} className="text-stone-400 hover:text-stone-600">
                                <FiX className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="relative">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => handleUserSearch(e.target.value)}
                                placeholder="Search users by name or username..."
                                className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                autoFocus
                            />
                        </div>
                        {searching && <p className="text-xs text-stone-400 mt-2">Searching...</p>}
                        {searchResults.length > 0 && (
                            <div className="mt-2 max-h-48 overflow-y-auto">
                                {searchResults.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => startDirectChat(u.id)}
                                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-stone-50 transition text-left"
                                    >
                                        <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                                            {u.avatar ? (
                                                <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                                                    {(u.name?.[0] || u.username?.[0] || 'U').toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-stone-800">{u.name || u.username || 'User'}</p>
                                            {u.username && <p className="text-xs text-stone-400">@{u.username}</p>}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* New Community Modal */}
                {showNewCommunity && (
                    <div className="mb-4 bg-white border border-stone-200 rounded-xl p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-stone-800">Create a community</h3>
                            <button onClick={() => { setShowNewCommunity(false); setSearchQuery(''); setSearchResults([]); setSelectedMembers([]); setCommunityName(''); setCommunityDesc(''); }} className="text-stone-400 hover:text-stone-600">
                                <FiX className="w-4 h-4" />
                            </button>
                        </div>
                        <input
                            type="text"
                            value={communityName}
                            onChange={e => setCommunityName(e.target.value)}
                            placeholder="Community name"
                            className="w-full rounded-lg border border-stone-300 bg-white py-2 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 mb-2"
                        />
                        <input
                            type="text"
                            value={communityDesc}
                            onChange={e => setCommunityDesc(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full rounded-lg border border-stone-300 bg-white py-2 px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 mb-3"
                        />
                        {selectedMembers.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mb-3">
                                {selectedMembers.map(m => (
                                    <span key={m.id} className="flex items-center gap-1 bg-brand-50 text-brand-700 text-xs font-medium px-2 py-1 rounded-full">
                                        {m.name || m.username || 'User'}
                                        <button onClick={() => toggleMember(m)} className="hover:text-brand-900"><FiX className="w-3 h-3" /></button>
                                    </span>
                                ))}
                            </div>
                        )}
                        <div className="relative mb-2">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => handleUserSearch(e.target.value)}
                                placeholder="Search users to add..."
                                className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            />
                        </div>
                        {searchResults.length > 0 && (
                            <div className="max-h-36 overflow-y-auto mb-3">
                                {searchResults.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => toggleMember(u)}
                                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition text-left ${selectedMembers.some(m => m.id === u.id) ? 'bg-brand-50' : 'hover:bg-stone-50'}`}
                                    >
                                        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                                            {u.avatar ? (
                                                <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                                                    {(u.name?.[0] || u.username?.[0] || 'U').toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm text-stone-800">{u.name || u.username || 'User'}</p>
                                        {selectedMembers.some(m => m.id === u.id) && (
                                            <span className="ml-auto text-brand-600 text-xs font-medium">Added</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                        <button
                            onClick={createCommunity}
                            disabled={!communityName.trim() || selectedMembers.length === 0}
                            className="w-full py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Create Community ({selectedMembers.length} members)
                        </button>
                    </div>
                )}

                {/* Conversation List */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                ) : conversations.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-stone-300 flex items-center justify-center">
                            <FiMessageCircle className="w-8 h-8 text-stone-400" />
                        </div>
                        <h3 className="text-2xl font-light text-stone-900 mb-2">No Conversations</h3>
                        <p className="text-sm text-stone-500 mb-6">Start a new chat or create a community.</p>
                        <button onClick={() => setShowNewChat(true)} className="text-sm font-semibold text-brand-500 hover:text-brand-700">
                            Start your first chat
                        </button>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100 overflow-hidden">
                        {conversations.map(conv => {
                            const display = getConversationDisplay(conv);
                            return (
                                <button
                                    key={conv.id}
                                    onClick={() => router.push(`/chat/${conv.id}`)}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition text-left"
                                >
                                    <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                                        {display.avatar ? (
                                            <img src={display.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className={`w-full h-full flex items-center justify-center text-sm font-bold ${conv.type === 'community' ? 'bg-green-50 text-green-600' : 'bg-brand-50 text-brand-600'}`}>
                                                {conv.type === 'community' ? <FiUsers className="w-5 h-5" /> : display.initial}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <p className={`text-sm font-semibold truncate ${unreadCounts[conv.id] > 0 ? 'text-stone-900 font-bold' : 'text-stone-800'}`}>
                                                {display.name}
                                            </p>
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                {unreadCounts[conv.id] > 0 && <UnreadBadge count={unreadCounts[conv.id]} />}
                                                {conv.lastMessageAt && (
                                                    <span className="text-[11px] text-stone-400">
                                                        {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: false })}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {conv.lastMessageText && (
                                            <p className={`text-xs truncate mt-0.5 ${unreadCounts[conv.id] > 0 ? 'text-stone-700 font-medium' : 'text-stone-500'}`}>
                                                {conv.lastMessageText}
                                            </p>
                                        )}
                                        {conv.type === 'community' && (
                                            <p className="text-[11px] text-stone-400 mt-0.5">{conv.members.length} members</p>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </Layout>
    );
}
