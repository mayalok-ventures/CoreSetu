import React, { useState } from 'react';
import type { Conversation } from '@shared/types/chat';
import ConversationList from './ConversationList';
import ChatWindow from './ChatWindow';
import ContextPanel from './ContextPanel';
import { BiMessageSquareDetail } from 'react-icons/bi';

interface Props {
    conversations: Conversation[];
    isLoading: boolean;
    currentUserId: string;
    activeConversationId?: string;
    onSelectConversation: (id: string) => void;
}

const InboxContainer: React.FC<Props> = ({ 
    conversations, 
    isLoading, 
    currentUserId, 
    activeConversationId, 
    onSelectConversation 
}) => {
    const [showContextPanel, setShowContextPanel] = useState(false);

    const activeConversation = conversations.find(c => c.id === activeConversationId);

    return (
        <div className="flex h-full w-full overflow-hidden bg-white dark:bg-[#1A1A1A]">
            
            {/* Left Column: Conversation List */}
            {/* On mobile, hidden if a conversation is active */}
            <div className={`w-full lg:w-96 flex-shrink-0 lg:block ${activeConversationId ? 'hidden' : 'block'}`}>
                <ConversationList 
                    conversations={conversations}
                    isLoading={isLoading}
                    currentUserId={currentUserId}
                    activeId={activeConversationId}
                    onSelect={onSelectConversation}
                />
            </div>

            {/* Middle Column: Chat Window */}
            {/* On mobile, hidden if NO conversation is active */}
            <div className={`flex-1 flex min-w-0 bg-stone-50/50 dark:bg-[#111111] lg:flex ${activeConversationId ? 'flex' : 'hidden'}`}>
                {activeConversation ? (
                    <div className="flex-1 min-w-0 h-full flex flex-col">
                        {/* Mobile back button (only visible on small screens) */}
                        <div className="lg:hidden p-2 bg-white dark:bg-[#1A1A1A] border-b border-stone-200 dark:border-stone-800">
                            <button 
                                onClick={() => onSelectConversation('')}
                                className="flex items-center text-electric-500 font-medium text-sm gap-1 hover:underline"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                                Back to Inbox
                            </button>
                        </div>

                        <div className="flex-1 min-h-0 relative">
                            <div className="absolute inset-0 flex">
                                <div className={`flex-1 min-w-0 transition-all duration-300 ${showContextPanel && activeConversation ? 'lg:mr-80' : ''}`}>
                                    <ChatWindow 
                                        conversation={activeConversation}
                                        currentUserId={currentUserId}
                                        onTogglePanel={() => setShowContextPanel(!showContextPanel)}
                                    />
                                </div>
                                
                                {/* Right Column: Context Panel (Overlaying or side-by-side depending on screen size) */}
                                {showContextPanel && (
                                    <div className="hidden lg:block absolute right-0 top-0 bottom-0 shadow-lg">
                                        <ContextPanel 
                                            conversation={activeConversation}
                                            currentUserId={currentUserId}
                                            onClose={() => setShowContextPanel(false)}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Mobile Context Panel (Overlay) */}
                        {showContextPanel && (
                            <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex justify-end">
                                <ContextPanel 
                                    conversation={activeConversation}
                                    currentUserId={currentUserId}
                                    onClose={() => setShowContextPanel(false)}
                                />
                            </div>
                        )}
                    </div>
                ) : (
                    /* Empty State Dashboard (Desktop Only) */
                    <div className="flex-1 hidden lg:flex flex-col items-center justify-center p-8 text-center bg-stone-50 dark:bg-[#111111]">
                        <div className="w-24 h-24 mb-6 rounded-3xl bg-electric-50 dark:bg-electric/10 text-electric flex items-center justify-center shadow-inner">
                            <BiMessageSquareDetail className="w-10 h-10" />
                        </div>
                        <h2 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">CoreSetu Messaging</h2>
                        <p className="text-stone-500 dark:text-stone-400 max-w-sm mb-8">
                            Select a conversation from the left to start messaging, or create a new Direct Message or Hiring Room.
                        </p>
                        <button className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-xl transition-colors shadow-sm">
                            New Message
                        </button>
                    </div>
                )}
            </div>
            
        </div>
    );
};

export default InboxContainer;
