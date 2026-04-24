import React from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { BiCheck, BiCheckDouble, BiPin, BiVolumeMute } from 'react-icons/bi';
import type { Conversation, ChatUser } from '@shared/types/chat';

interface Props {
    conversation: Conversation;
    currentUserId: string;
    isSelected: boolean;
    onClick: () => void;
}

const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isToday(d)) return format(d, 'h:mm a');
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMM d');
};

const ConversationItem: React.FC<Props> = ({ conversation, currentUserId, isSelected, onClick }) => {
    const isDirect = conversation.type === 'direct';
    
    // Determine display info
    let displayAvatar = conversation.avatar;
    let displayName = conversation.name;
    let isGroup = !isDirect;
    
    if (isDirect) {
        const otherUser = conversation.members.find((m: ChatUser) => m.id !== currentUserId);
        if (otherUser) {
            displayAvatar = displayAvatar || otherUser.avatar;
            displayName = displayName || otherUser.name || 'User';
        }
    }

    const unreadCount = conversation.unreadCount || 0;
    const isUnread = unreadCount > 0;

    return (
        <button 
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left border-b border-stone-100 dark:border-stone-800/50 
                ${isSelected ? 'bg-electric-50 dark:bg-electric-900/10' : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'}
            `}
        >
            <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden bg-stone-200 dark:bg-stone-700">
                    {displayAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={displayAvatar} alt={displayName} className="w-full h-full object-cover" />
                    ) : (
                        <div className="text-stone-500 font-bold text-lg uppercase">{displayName?.[0] || '#'}</div>
                    )}
                </div>
                {/* Could add online indicator mapping here if we passed it down */}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={`text-[15px] truncate ${isUnread ? 'font-bold text-stone-900 dark:text-white' : 'font-medium text-stone-800 dark:text-stone-200'}`}>
                        {displayName}
                    </h3>
                    <span className={`text-[11px] whitespace-nowrap ml-2 ${isUnread ? 'text-electric-600 dark:text-electric-400 font-bold' : 'text-stone-500 dark:text-stone-400'}`}>
                        {formatTime(conversation.lastMessageAt)}
                    </span>
                </div>
                
                <div className="flex items-center justify-between gap-2">
                    <p className={`text-[13px] truncate ${isUnread ? 'font-medium text-stone-900 dark:text-stone-200' : 'text-stone-500 dark:text-stone-400'}`}>
                        {conversation.lastMessageText || 'No messages yet'}
                    </p>
                    
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                        {conversation.isMuted && <BiVolumeMute className="w-3.5 h-3.5 text-stone-400" />}
                        {conversation.isPinned && <BiPin className="w-3.5 h-3.5 text-stone-400" />}
                        {unreadCount > 0 && (
                            <span className="bg-electric-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center shadow-sm">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </button>
    );
};

export default ConversationItem;
