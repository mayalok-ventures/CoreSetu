import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { chatApi, userSearchApi } from '@shared/lib/api-client';
import { Conversation, Message } from '@shared/types/chat';
import { format, isToday, isYesterday } from 'date-fns';
import { FiArrowLeft, FiSend, FiPaperclip, FiImage, FiMoreVertical, FiUsers, FiUserPlus, FiLogOut, FiTrash2, FiX, FiSearch, FiFile, FiDownload, FiCheck, FiCornerUpLeft, FiShield, FiEdit } from 'react-icons/fi';
import { BiCheck, BiCheckDouble } from 'react-icons/bi';

// WhatsApp-like message status component
const MessageStatus = ({ status, isOwn }: { status?: string; isOwn: boolean }) => {
    if (!isOwn) return null;
    
    switch (status) {
        case 'sent':
            return <BiCheck className="w-4 h-4 text-white/70" />;
        case 'delivered':
            return <BiCheckDouble className="w-4 h-4 text-white/70" />;
        case 'read':
            return <BiCheckDouble className="w-4 h-4 text-sky-400 drop-shadow-sm" />;
        default:
            return <BiCheck className="w-4 h-4 text-white/70" />;
    }
};

interface UserResult {
    id: string;
    _id?: string;
    name?: string;
    email: string;
    avatar?: string;
}

export default function ConversationPage() {
    const router = useRouter();
    const { id } = router.query;
    const { user, isLoading: authLoading } = useAuth();
    const [conversation, setConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [messageText, setMessageText] = useState('');
    const [sending, setSending] = useState(false);
    const [showInfo, setShowInfo] = useState(false);
    const [showAddMember, setShowAddMember] = useState(false);
    const [memberSearch, setMemberSearch] = useState('');
    const [memberResults, setMemberResults] = useState<UserResult[]>([]);
    const [showMenu, setShowMenu] = useState(false);
    const [showAdminMenu, setShowAdminMenu] = useState(false);
    const [showEditGroup, setShowEditGroup] = useState(false);
    const [groupName, setGroupName] = useState('');
    const [groupDescription, setGroupDescription] = useState('');
    const [adminOnlyMessages, setAdminOnlyMessages] = useState(false);
    const [imagePreview, setImagePreview] = useState<{ file: File; url: string } | null>(null);
    const [imageCaption, setImageCaption] = useState('');
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!id || typeof id !== 'string' || !user) return;
        setLoading(true);
        Promise.all([
            chatApi.getConversation(id),
            chatApi.getMessages(id),
        ]).then(([convRes, msgRes]) => {
            setConversation(convRes.data);
            setMessages(msgRes.data.messages.reverse());
        }).catch(() => router.push('/chat'))
          .finally(() => setLoading(false));
    }, [id, user]);

    // Poll for new messages every 3 seconds
    useEffect(() => {
        if (!id || typeof id !== 'string' || !user) return;
        const interval = setInterval(async () => {
            try {
                const [convRes, msgRes] = await Promise.all([
                    chatApi.getConversation(id as string),
                    chatApi.getMessages(id as string)
                ]);
                
                setConversation(convRes.data);
                const serverMessages = msgRes.data.messages.reverse();
                
                // Mark entire conversation as read (batch operation)
                const hasUnread = serverMessages.some(msg => 
                    msg.sender.id !== user.id && msg.status !== 'read'
                );
                if (hasUnread) {
                    chatApi.markConversationAsRead(id as string).catch(() => {});
                }
                
                // Merge: keep temp messages that haven't appeared on server yet
                setMessages((prev: Message[]) => {
                    const tempMessages = prev.filter(m => m.id.startsWith('temp-'));
                    if (tempMessages.length === 0) return serverMessages;
                    const serverIds = new Set(serverMessages.map(m => m.id));
                    const pendingTemps = tempMessages.filter(t => !serverIds.has(t.id));
                    return [...serverMessages, ...pendingTemps];
                });
            } catch {}
        }, 5000);
        return () => clearInterval(interval);
    }, [id, user]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!messageText.trim() || !conversation || sending) return;
        setSending(true);
        try {
            const replyPrefix = replyTo ? `> ${replyTo.sender.name || replyTo.sender.email}: ${replyTo.content?.substring(0, 50) || '📷'}\n\n` : '';
            const fullContent = replyPrefix + messageText.trim();
            
            // Create temporary message with 'sent' status
            const tempMessage: Message = {
                id: 'temp-' + Date.now(),
                conversation: conversation.id,
                sender: user!,
                content: fullContent,
                type: 'text',
                status: 'sent',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            
            // Add message immediately to UI
            setMessages((prev: Message[]) => [...prev, tempMessage]);
            setMessageText('');
            setReplyTo(null);
            
            // Send to backend
            const res = await chatApi.sendMessage(conversation.id, { content: fullContent, type: 'text' });
            
            // Replace temp message with real one from server
            setMessages((prev: Message[]) => prev.map(m => m.id === tempMessage.id ? res.data : m));
            
        } catch {}
        finally { setSending(false); }
    };

    const handleFileUpload = async (file: File, type: 'image' | 'file') => {
        if (!conversation) return;
        const formData = new FormData();
        formData.append('file', file);
        try {
            const { apiClient } = await import('@shared/lib/api-client');
            const uploadRes = await apiClient.post('/upload', formData);
            await chatApi.sendMessage(conversation.id, {
                type,
                fileUrl: uploadRes.data.url,
                fileName: file.name,
                fileSize: file.size,
            });
            const messagesRes = await chatApi.getMessages(conversation.id);
            setMessages(messagesRes.data.messages.reverse());
        } catch {}
    };

    const handleSendImage = async () => {
        if (!imagePreview || !conversation) return;
        setSending(true);
        try {
            const formData = new FormData();
            formData.append('file', imagePreview.file);
            const { apiClient } = await import('@shared/lib/api-client');
            const uploadRes = await apiClient.post('/upload', formData);
            await chatApi.sendMessage(conversation.id, {
                type: 'image',
                fileUrl: uploadRes.data.url,
                content: imageCaption || undefined,
            });
            setImagePreview(null);
            setImageCaption('');
            const msgRes = await chatApi.getMessages(conversation.id);
            setMessages(msgRes.data.messages.reverse());
        } catch {}
        finally { setSending(false); }
    };

    // Admin helper functions
    const isUserAdmin = () => {
        if (!conversation || !user) return false;
        return conversation.admins?.some((a: UserResult | string) => {
            if (typeof a === 'string') return a === user.id;
            return (a.id || a._id) === user.id;
        });
    };

    const isCreator = () => {
        if (!conversation || !user) return false;
        return conversation.createdBy === user.id;
    };

    const handleUpdateGroup = async () => {
        if (!conversation || !isUserAdmin()) return;
        try {
            await chatApi.updateConversation(conversation.id, {
                name: groupName,
                description: groupDescription,
                adminOnlyMessages,
            });
            setShowEditGroup(false);
            const convRes = await chatApi.getConversation(conversation.id);
            setConversation(convRes.data);
        } catch {}
    };

    const handleAddAdmin = async (memberId: string) => {
        if (!conversation || !isUserAdmin()) return;
        try {
            await chatApi.addAdmin(conversation.id, memberId);
            const convRes = await chatApi.getConversation(conversation.id);
            setConversation(convRes.data);
        } catch {}
    };

    const handleRemoveAdmin = async (memberId: string) => {
        if (!conversation || !isCreator()) return;
        try {
            await chatApi.removeAdmin(conversation.id, memberId);
            const convRes = await chatApi.getConversation(conversation.id);
            setConversation(convRes.data);
        } catch {}
    };

    const handleMemberSearch = async (q: string) => {
        setMemberSearch(q);
        if (q.trim().length < 2) { setMemberResults([]); return; }
        try {
            const res = await userSearchApi.searchUsers(q);
            const existingIds = conversation?.members.map(m => m.id) || [];
            setMemberResults(res.data.users.filter((u: UserResult) => !existingIds.includes(u.id)));
        } catch { setMemberResults([]); }
    };

    const handleAddMember = async (memberId: string) => {
        if (!conversation) return;
        try {
            const res = await chatApi.addMember(conversation.id, memberId);
            setConversation(res.data);
            setShowAddMember(false);
            setMemberSearch('');
            setMemberResults([]);
        } catch {}
    };

    const handleRemoveMember = async (memberId: string) => {
        if (!conversation) return;
        try {
            const res = await chatApi.removeMember(conversation.id, memberId);
            setConversation(res.data);
        } catch {}
    };

    const handleLeave = async () => {
        if (!conversation || !confirm('Leave this conversation?')) return;
        try {
            await chatApi.leaveConversation(conversation.id);
            router.push('/chat');
        } catch {}
    };

    const handleDeleteMessage = async (messageId: string) => {
        try {
            await chatApi.deleteMessage(messageId);
            setMessages((prev: Message[]) => prev.filter(m => m.id !== messageId));
        } catch {}
    };

    const formatMessageTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return format(date, 'HH:mm');
    };

    const formatDateSeparator = (dateStr: string) => {
        const date = new Date(dateStr);
        if (isToday(date)) return 'Today';
        if (isYesterday(date)) return 'Yesterday';
        return format(date, 'MMM d, yyyy');
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }
    if (!user) { router.push('/auth/login'); return null; }
    if (!conversation) return null;

    const isAdmin = conversation.admins.some(a => a.id === user.id);
    const isCommunity = conversation.type === 'community';
    const otherUser = !isCommunity ? conversation.members.find(m => m.id !== user.id) : null;
    const chatName = isCommunity ? (conversation.name || 'Community') : (otherUser?.name || otherUser?.email || 'Chat');
    const chatInitial = chatName[0].toUpperCase();

    const getDateKey = (dateStr: string) => new Date(dateStr).toDateString();

    return (
        <div className="min-h-screen bg-surface-50 flex flex-col">
            {/* Chat Header */}
            <header className="fixed top-0 left-0 right-0 bg-white border-b border-stone-200 z-50">
                <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
                    <button onClick={() => router.push('/chat')} className="p-1.5 rounded-lg text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition">
                        <FiArrowLeft className="w-5 h-5" />
                    </button>
                    <button onClick={() => isCommunity ? setShowInfo(!showInfo) : otherUser && router.push(`/profile/${otherUser.id}`)} className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                            {otherUser?.avatar || conversation.avatar ? (
                                <img src={(otherUser?.avatar || conversation.avatar)!} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <div className={`w-full h-full flex items-center justify-center text-sm font-bold ${isCommunity ? 'bg-green-50 text-green-600' : 'bg-brand-50 text-brand-600'}`}>
                                    {isCommunity ? <FiUsers className="w-4 h-4" /> : chatInitial}
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-stone-800 truncate">{chatName}</p>
                            {isCommunity && <p className="text-[11px] text-stone-400">{conversation.members.length} members</p>}
                        </div>
                    </button>
                    <div className="relative">
                        <button onClick={() => setShowMenu(!showMenu)} className="p-2 rounded-lg text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition">
                            <FiMoreVertical className="w-5 h-5" />
                        </button>
                        {showMenu && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                                <div className="absolute right-0 top-10 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-20 min-w-[180px]">
                                    {isCommunity && (
                                        <button onClick={() => { setShowInfo(!showInfo); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiUsers className="w-4 h-4" /> Group info
                                        </button>
                                    )}
                                    {isCommunity && isAdmin && (
                                        <button onClick={() => { setShowAddMember(true); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiUserPlus className="w-4 h-4" /> Add member
                                        </button>
                                    )}
                                    {isCommunity && isAdmin && (
                                        <button onClick={() => { setGroupName(conversation.name || ''); setGroupDescription(conversation.description || ''); setAdminOnlyMessages(conversation.adminOnlyMessages || false); setShowEditGroup(true); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50">
                                            <FiEdit className="w-4 h-4" /> Edit group
                                        </button>
                                    )}
                                    <button onClick={() => { handleLeave(); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                                        <FiLogOut className="w-4 h-4" /> Leave
                                    </button>
                                    {isCreator() && (
                                        <button onClick={async () => {
                                            if (!confirm('Are you sure you want to delete this community? This cannot be undone.')) return;
                                            try { await chatApi.deleteConversation(conversation.id); router.push('/chat'); } catch {}
                                            setShowMenu(false);
                                        }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 border-t border-red-100">
                                            <FiTrash2 className="w-4 h-4" /> Delete group
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Community Info Panel */}
            {showInfo && isCommunity && (
                <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setShowInfo(false)}>
                    <div className="absolute right-0 top-0 bottom-0 w-80 bg-white shadow-xl overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b border-stone-200">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-base font-semibold text-stone-800">Community Info</h3>
                                <div className="flex items-center gap-2">
                                    {isAdmin && (
                                        <button onClick={() => { setGroupName(conversation.name || ''); setGroupDescription(conversation.description || ''); setAdminOnlyMessages(conversation.adminOnlyMessages || false); setShowEditGroup(true); }}
                                            className="text-xs text-brand-600 hover:text-brand-700 font-medium">
                                            Edit
                                        </button>
                                    )}
                                    <button onClick={() => setShowInfo(false)} className="text-stone-400 hover:text-stone-600"><FiX className="w-5 h-5" /></button>
                                </div>
                            </div>
                            <div className="text-center">
                                <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-3 overflow-hidden">
                                    {conversation.avatar ? (
                                        <img src={conversation.avatar} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <FiUsers className="w-8 h-8 text-green-600" />
                                    )}
                                </div>
                                {isAdmin && (
                                    <>
                                        <input type="file" accept="image/*" className="hidden" id="community-dp-input"
                                            onChange={async (e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                try {
                                                    const { apiClient } = await import('@shared/lib/api-client');
                                                    const formData = new FormData();
                                                    formData.append('file', file);
                                                    const uploadRes = await apiClient.post('/upload', formData);
                                                    await chatApi.updateConversation(conversation.id, { avatar: uploadRes.data.url });
                                                    const convRes = await chatApi.getConversation(conversation.id);
                                                    setConversation(convRes.data);
                                                } catch {}
                                            }}
                                        />
                                        <button onClick={() => document.getElementById('community-dp-input')?.click()}
                                            className="text-xs text-brand-600 hover:text-brand-700 mt-1 font-medium">
                                            Change Photo
                                        </button>
                                    </>
                                )}
                                <h4 className="text-lg font-semibold text-stone-800">{conversation.name}</h4>
                                {conversation.description && <p className="text-sm text-stone-500 mt-1">{conversation.description}</p>}
                            </div>
                        </div>
                        <div className="p-4">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-semibold text-stone-700">{conversation.members.length} members</h4>
                                {isAdmin && (
                                    <button onClick={() => setShowAddMember(true)} className="text-brand-600 hover:text-brand-700">
                                        <FiUserPlus className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            {conversation.members.map(m => (
                                <div key={m.id} className="flex items-center gap-3 py-2">
                                    <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 cursor-pointer hover:opacity-80 transition" onClick={() => router.push(`/profile/${m.id}`)}>
                                        {m.avatar ? (
                                            <img src={m.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                                                {(m.name?.[0] || m.email[0]).toUpperCase()}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-stone-800 truncate cursor-pointer hover:text-brand-600 transition" onClick={() => router.push(`/profile/${m.id}`)}>{m.name || m.email}</p>
                                        {conversation.admins.some(a => a.id === m.id) && (
                                            <span className="text-[10px] text-green-600 font-medium">Admin</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => router.push(`/profile/${m.id}`)} className="text-stone-400 hover:text-brand-600 transition p-1">
                                            <FiUsers className="w-4 h-4" />
                                        </button>
                                        {isAdmin && m.id !== user.id && (
                                            <button onClick={() => handleRemoveMember(m.id)} className="text-stone-400 hover:text-red-500 transition p-1">
                                                <FiX className="w-4 h-4" />
                                            </button>
                                        )}
                                        {isAdmin && m.id !== user.id && !conversation.admins.some(a => a.id === m.id) && (
                                            <button onClick={() => handleAddAdmin(m.id)} className="text-stone-400 hover:text-green-500 transition p-1" title="Make Admin">
                                                <FiShield className="w-4 h-4" />
                                            </button>
                                        )}
                                        {isCreator() && m.id !== user.id && conversation.admins.some(a => a.id === m.id) && (
                                            <button onClick={() => handleRemoveAdmin(m.id)} className="text-stone-400 hover:text-orange-500 transition p-1" title="Remove Admin">
                                                <FiShield className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Group Modal */}
            {showEditGroup && (
                <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setShowEditGroup(false)}>
                    <div className="bg-white rounded-xl w-full max-w-sm p-4 shadow-xl" onClick={e => e.stopPropagation()}>
                        <h3 className="text-sm font-semibold text-stone-800 mb-3">Edit Community</h3>
                        <input type="text" value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Community name" className="w-full rounded-lg border border-stone-300 py-2 px-3 text-sm mb-2 focus:border-brand-500 focus:outline-none" />
                        <input type="text" value={groupDescription} onChange={e => setGroupDescription(e.target.value)} placeholder="Description" className="w-full rounded-lg border border-stone-300 py-2 px-3 text-sm mb-3 focus:border-brand-500 focus:outline-none" />
                        <label className="flex items-center gap-2 text-sm text-stone-700 mb-4 cursor-pointer">
                            <input type="checkbox" checked={adminOnlyMessages} onChange={e => setAdminOnlyMessages(e.target.checked)} className="rounded border-stone-300 text-brand-600 focus:ring-brand-500" />
                            Only admins can send messages
                        </label>
                        <div className="flex gap-2">
                            <button onClick={() => setShowEditGroup(false)} className="flex-1 py-2 text-sm text-stone-600 bg-stone-100 rounded-lg hover:bg-stone-200">Cancel</button>
                            <button onClick={handleUpdateGroup} className="flex-1 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700">Save</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Member Modal */}
            {showAddMember && (
                <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setShowAddMember(false)}>
                    <div className="bg-white rounded-xl w-full max-w-sm p-4 shadow-xl" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-stone-800">Add member</h3>
                            <button onClick={() => { setShowAddMember(false); setMemberSearch(''); setMemberResults([]); }} className="text-stone-400 hover:text-stone-600">
                                <FiX className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="relative">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                                type="text"
                                value={memberSearch}
                                onChange={e => handleMemberSearch(e.target.value)}
                                placeholder="Search users..."
                                className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                autoFocus
                            />
                        </div>
                        {memberResults.length > 0 && (
                            <div className="mt-2 max-h-48 overflow-y-auto">
                                {memberResults.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => handleAddMember(u.id)}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-stone-50 transition text-left"
                                    >
                                        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                                            {u.avatar ? (
                                                <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600">
                                                    {(u.name?.[0] || u.email[0]).toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm text-stone-800">{u.name || u.email}</p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Messages Area */}
            <main className="flex-1 pt-14 pb-16 overflow-y-auto">
                <div className="max-w-3xl mx-auto px-4 py-4">
                    {messages.length === 0 && (
                        <div className="text-center py-12">
                            <p className="text-sm text-stone-400">No messages yet. Say hello! 👋</p>
                        </div>
                    )}
                    {messages.map((msg, i) => {
                        const isOwn = msg.sender.id === user.id;
                        const showDateSep = i === 0 || getDateKey(messages[i - 1].createdAt) !== getDateKey(msg.createdAt);
                        const showSenderName = isCommunity && !isOwn && (i === 0 || messages[i - 1].sender.id !== msg.sender.id);

                        return (
                            <div key={msg.id}>
                                {showDateSep && (
                                    <div className="flex items-center justify-center my-4">
                                        <span className="bg-white/80 text-[11px] text-stone-400 font-medium px-3 py-1 rounded-full shadow-sm border border-stone-100">
                                            {formatDateSeparator(msg.createdAt)}
                                        </span>
                                    </div>
                                )}
                                <div className={`flex mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`group relative max-w-[75%] ${isOwn ? 'order-1' : ''}`}>
                                        {showSenderName && (
                                            <p className="text-[11px] text-brand-600 font-medium mb-0.5 px-1 cursor-pointer hover:text-brand-700 transition" onClick={() => router.push(`/profile/${msg.sender.id}`)}>{msg.sender.name || msg.sender.email}</p>
                                        )}
                                        <div className={`rounded-2xl px-3 py-2 ${isOwn ? 'bg-brand-600 text-white rounded-br-md' : 'bg-white text-stone-800 border border-stone-200 rounded-bl-md'}`}>
                                            {msg.type === 'image' && msg.fileUrl && (
                                                <img src={msg.fileUrl} alt="" className="max-w-full rounded-lg mb-1 max-h-64 object-cover" />
                                            )}
                                            {msg.type === 'file' && msg.fileUrl && (
                                                <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 p-2 rounded-lg mb-1 ${isOwn ? 'bg-brand-700/30' : 'bg-stone-50'}`}>
                                                    <FiFile className="w-8 h-8 flex-shrink-0" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className={`text-xs font-medium truncate ${isOwn ? 'text-white' : 'text-stone-800'}`}>{msg.fileName || 'File'}</p>
                                                        {msg.fileSize && <p className={`text-[10px] ${isOwn ? 'text-white/70' : 'text-stone-400'}`}>{formatFileSize(msg.fileSize)}</p>}
                                                    </div>
                                                    <FiDownload className="w-4 h-4 flex-shrink-0" />
                                                </a>
                                            )}
                                            {msg.content && (
                                                <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                                            )}
                                            <div className={`flex items-center justify-end gap-1 mt-0.5 ${isOwn ? 'flex-row' : 'flex-row-reverse'}`}>
                                                <p className={`text-[10px] ${isOwn ? 'text-white/60' : 'text-stone-400'}`}>{formatMessageTime(msg.createdAt)}</p>
                                                <MessageStatus status={msg.status} isOwn={isOwn} />
                                            </div>
                                        </div>
                                        {isOwn && (
                                            <button
                                                onClick={() => handleDeleteMessage(msg.id)}
                                                className="absolute -left-8 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                                            >
                                                <FiTrash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setReplyTo(msg)}
                                            className={`absolute ${isOwn ? '-left-14' : '-right-8'} top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-300 hover:text-stone-500 opacity-0 group-hover:opacity-100 transition`}
                                            title="Reply"
                                        >
                                            <FiCornerUpLeft className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>
            </main>

            {/* Image Preview Modal */}
            {imagePreview && (
                <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4">
                    <button onClick={() => setImagePreview(null)} className="absolute top-4 right-4 text-white/70 hover:text-white"><FiX className="w-6 h-6" /></button>
                    <img src={imagePreview.url} alt="Preview" className="max-w-full max-h-[60vh] object-contain rounded-xl" />
                    <div className="mt-4 w-full max-w-lg flex items-center gap-2">
                        <input
                            type="text" value={imageCaption} onChange={e => setImageCaption(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleSendImage(); }}
                            placeholder="Add a caption..."
                            className="flex-1 rounded-full border border-white/20 bg-white/10 text-white py-2.5 px-4 text-sm placeholder:text-white/50 focus:outline-none focus:border-white/40"
                            autoFocus
                        />
                        <button onClick={handleSendImage} disabled={sending} className="p-2.5 bg-brand-600 text-white rounded-full hover:bg-brand-700 disabled:opacity-50">
                            <FiSend className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {/* Message Input */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 z-40">
                {replyTo && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-stone-50 border-b border-stone-200">
                        <div className="flex-1 min-w-0 border-l-2 border-brand-500 pl-2">
                            <p className="text-xs font-medium text-brand-600">{replyTo.sender.name || replyTo.sender.email}</p>
                            <p className="text-xs text-stone-500 truncate">{replyTo.content || (replyTo.type === 'image' ? '📷 Photo' : '📎 File')}</p>
                        </div>
                        <button onClick={() => setReplyTo(null)} className="text-stone-400 hover:text-stone-600 flex-shrink-0"><FiX className="w-4 h-4" /></button>
                    </div>
                )}
                <div className="max-w-3xl mx-auto px-4 py-2 flex items-end gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={e => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'file'); e.target.value = ''; }}
                    />
                    <input
                        type="file"
                        ref={imageInputRef}
                        accept="image/*"
                        className="hidden"
                        onChange={e => { const file = e.target.files?.[0]; if (file) { setImagePreview({ file, url: URL.createObjectURL(file) }); setImageCaption(''); } e.target.value = ''; }}
                    />
                    <button onClick={() => fileInputRef.current?.click()} className="p-2 text-stone-400 hover:text-stone-600 transition flex-shrink-0">
                        <FiPaperclip className="w-5 h-5" />
                    </button>
                    <button onClick={() => imageInputRef.current?.click()} className="p-2 text-stone-400 hover:text-stone-600 transition flex-shrink-0">
                        <FiImage className="w-5 h-5" />
                    </button>
                    <input
                        type="text"
                        value={messageText}
                        onChange={e => setMessageText(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                        placeholder="Type a message..."
                        className="flex-1 rounded-full border border-stone-300 bg-stone-50 py-2.5 px-4 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!messageText.trim() || sending}
                        className="p-2.5 bg-brand-600 text-white rounded-full hover:bg-brand-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                    >
                        <FiSend className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}
