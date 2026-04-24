import React, { useState } from 'react';
import type { Conversation } from '@shared/types/chat';
import ConversationItem from './ConversationItem';
import ConversationItemSkeleton from './ConversationItemSkeleton';

interface Props {
    conversations: Conversation[];
    isLoading: boolean;
    currentUserId: string;
    activeId: string | undefined;
    onSelect: (id: string) => void;
}

export type FilterType = 'all' | 'unread' | 'hiring_rooms';

const ConversationList: React.FC<Props> = ({ conversations, isLoading, currentUserId, activeId, onSelect }) => {
    const [filter, setFilter] = useState<FilterType>('all');

    const filtered = conversations.filter(c => {
        if (filter === 'unread') return (c.unreadCount || 0) > 0;
        if (filter === 'hiring_rooms') return c.type === 'hiring_room';
        return true;
    });

    const getFilterClass = (f: FilterType) => {
        const isActive = filter === f;
        return `px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
            isActive 
                ? 'bg-electric-500 text-white shadow-sm' 
                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
        }`;
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-[#1A1A1A] border-r border-stone-200 dark:border-stone-800">
            {/* Header & Filters */}
            <div className="p-4 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center justify-between mb-4">
                    <h1 className="text-xl font-bold text-stone-900 dark:text-white">Messages</h1>
                    {/* Add new conversation button placeholder */}
                    <button className="text-electric-500 hover:bg-electric-50 dark:hover:bg-electric-900/20 p-1.5 rounded-full transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>
                
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                    <button onClick={() => setFilter('all')} className={getFilterClass('all')}>All</button>
                    <button onClick={() => setFilter('unread')} className={getFilterClass('unread')}>Unread</button>
                    <button onClick={() => setFilter('hiring_rooms')} className={getFilterClass('hiring_rooms')}>Hiring Rooms</button>
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
                {isLoading && conversations.length === 0 ? (
                    <>
                        <ConversationItemSkeleton />
                        <ConversationItemSkeleton />
                        <ConversationItemSkeleton />
                        <ConversationItemSkeleton />
                    </>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-stone-400 text-sm">
                        No conversations found.
                    </div>
                ) : (
                    filtered.map(conv => (
                        <ConversationItem 
                            key={conv.id}
                            conversation={conv}
                            currentUserId={currentUserId}
                            isSelected={conv.id === activeId}
                            onClick={() => onSelect(conv.id)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default ConversationList;
