import React from 'react';
import type { Conversation, Message, ChatUser } from '@shared/types/chat';
import { BiX, BiPin, BiFile, BiImage, BiBadgeCheck } from 'react-icons/bi';

interface Props {
    conversation: Conversation;
    currentUserId: string;
    onClose: () => void;
}

const ContextPanel: React.FC<Props> = ({ conversation, currentUserId, onClose }) => {
    const isDirect = conversation.type === 'direct';
    
    const otherUser = isDirect 
        ? conversation.members.find((m: ChatUser) => m.id !== currentUserId) 
        : null;

    return (
        <div className="w-80 flex-shrink-0 bg-stone-50 dark:bg-[#1A1A1A] border-l border-stone-200 dark:border-stone-800 flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-stone-200 dark:border-stone-800 sticky top-0 bg-stone-50 dark:bg-[#1A1A1A] z-10">
                <h3 className="font-bold text-stone-900 dark:text-white">Details</h3>
                <button onClick={onClose} className="p-1 hover:bg-stone-200 dark:hover:bg-stone-800 rounded-full text-stone-500 transition-colors">
                    <BiX className="w-5 h-5" />
                </button>
            </div>

            {/* Profile Info */}
            <div className="p-6 flex flex-col items-center text-center border-b border-stone-200 dark:border-stone-800">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-stone-200 dark:bg-stone-700 mb-4 ring-4 ring-white dark:ring-stone-800 shadow-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={isDirect ? otherUser?.avatar : conversation.avatar} alt="Profile" className="w-full h-full object-cover" />
                </div>
                <h2 className="text-lg font-bold text-stone-900 dark:text-white flex items-center justify-center gap-1">
                    {isDirect ? otherUser?.name : conversation.name}
                    {isDirect && otherUser?.trustLevel && (
                        <BiBadgeCheck className={`w-5 h-5 ${otherUser.trustLevel === 'apex' ? 'text-amber-500' : 'text-blue-500'}`} />
                    )}
                </h2>
                {isDirect && otherUser?.headline && (
                    <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 px-4">{otherUser.headline}</p>
                )}
                {!isDirect && (
                    <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">{conversation.members.length} members</p>
                )}
            </div>

            {/* Actions Quick Links */}
            <div className="p-4 flex gap-2 border-b border-stone-200 dark:border-stone-800">
                <button className="flex-1 flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 flex items-center justify-center">
                        <BiPin className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-stone-600 dark:text-stone-400">Pinned</span>
                </button>
                <button className="flex-1 flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 flex items-center justify-center">
                        <BiFile className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-stone-600 dark:text-stone-400">Files</span>
                </button>
                <button className="flex-1 flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 flex items-center justify-center">
                        <BiImage className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-stone-600 dark:text-stone-400">Media</span>
                </button>
            </div>

            {/* Privacy & Support */}
            <div className="p-4 space-y-1">
                <button className="w-full text-left px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors">
                    Search in conversation
                </button>
                <button className="w-full text-left px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors">
                    Mute notifications
                </button>
                <button className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors">
                    {isDirect ? 'Block user' : 'Leave group'}
                </button>
                <button className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors">
                    Report
                </button>
            </div>
        </div>
    );
};

export default ContextPanel;
