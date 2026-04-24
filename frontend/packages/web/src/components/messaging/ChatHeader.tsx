import React from 'react';
import { BiPhone, BiVideo, BiSearch, BiDotsVerticalRounded, BiInfoCircle } from 'react-icons/bi';
import type { Conversation, ChatUser } from '@shared/types/chat';
import TypingIndicator from './TypingIndicator';

interface Props {
    conversation: Conversation;
    currentUserId: string;
    onlineUsers: Set<string>;
    typingUsers: Set<string>;
    onTogglePanel: () => void;
}

const ChatHeader: React.FC<Props> = ({ conversation, currentUserId, onlineUsers, typingUsers, onTogglePanel }) => {
    const isDirect = conversation.type === 'direct';
    
    // Determine the main display entity (the other user or the group)
    let displayAvatar = conversation.avatar;
    let displayName = conversation.name;
    let isOnline = false;
    let typingNames: string[] = [];
    
    if (isDirect) {
        const otherUser = conversation.members.find((m: ChatUser) => m.id !== currentUserId);
        if (otherUser) {
            displayAvatar = displayAvatar || otherUser.avatar;
            displayName = displayName || otherUser.name || 'User';
            isOnline = onlineUsers.has(otherUser.id);
            if (typingUsers.has(otherUser.id)) typingNames.push(otherUser.name?.split(' ')[0] || 'User');
        }
    } else {
        // Group logic
        typingNames = Array.from(typingUsers)
            .filter(id => id !== currentUserId)
            .map(id => conversation.members.find(m => m.id === id)?.name?.split(' ')[0] || 'Member');
        // If it's a hiring room, maybe compute online count, but for now simple display
    }

    return (
        <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-[#1A1A1A] border-b border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-4">
                <div className="relative">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-stone-200 dark:bg-stone-700">
                        {displayAvatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={displayAvatar} alt={displayName} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-500 font-bold text-xl uppercase">
                                {displayName?.[0] || '#'}
                            </div>
                        )}
                    </div>
                    {isDirect && (
                        <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#1A1A1A] 
                            ${isOnline ? 'bg-green-500' : 'bg-stone-400'}`} 
                        />
                    )}
                </div>
                
                <div>
                    <h2 className="text-lg font-bold text-stone-900 dark:text-white leading-tight">
                        {displayName}
                        {conversation.type === 'hiring_room' && (
                            <span className="ml-2 text-[10px] uppercase tracking-wider bg-electric-500/10 text-electric-500 px-2 py-0.5 rounded-full">Hiring Room</span>
                        )}
                    </h2>
                    
                    <div className="h-5">
                        {typingNames.length > 0 ? (
                            <TypingIndicator usernames={typingNames} />
                        ) : (
                            <p className="text-sm text-stone-500 dark:text-stone-400">
                                {isDirect ? (isOnline ? 'Active now' : 'Offline') : `${conversation.members.length} members`}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-2 text-stone-500 dark:text-stone-400">
                <button className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors hidden sm:block">
                    <BiPhone className="w-5 h-5" />
                </button>
                <button className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors hidden sm:block">
                    <BiVideo className="w-5 h-5" />
                </button>
                <button className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors hidden sm:block">
                    <BiSearch className="w-5 h-5" />
                </button>
                <button onClick={onTogglePanel} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors text-electric-500">
                    <BiInfoCircle className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

export default ChatHeader;
