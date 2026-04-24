import React, { useState, useRef, useEffect } from 'react';
import type { Message, AllowedReaction } from '@shared/types/chat';
import MessageBubble from './MessageBubble';
import MessageDateDivider from './MessageDateDivider';
import MessageBubbleSkeleton from './MessageBubbleSkeleton';
import MessageContextMenu from './MessageContextMenu';
import { format, isSameDay } from 'date-fns';

interface Props {
    messages: Message[];
    isLoading: boolean;
    currentUserId: string;
    hasMore: boolean;
    onLoadMore: () => void;
    onReact: (messageId: string, emoji: AllowedReaction) => void;
    onReply: (message: Message) => void;
    onEdit: (message: Message) => void;
    onDelete: (message: Message) => void;
    onPin: (message: Message) => void;
    onForward: (message: Message) => void;
}

const MessageList: React.FC<Props> = ({
    messages, isLoading, currentUserId, hasMore, onLoadMore,
    onReact, onReply, onEdit, onDelete, onPin, onForward
}) => {
    const listRef = useRef<HTMLDivElement>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, message: Message } | null>(null);

    // Auto-scroll to bottom on new message if already at bottom
    // Reverse messages for display (newest at bottom)
    const reversedMessages = [...messages].reverse();

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        if (e.currentTarget.scrollTop === 0 && hasMore && !isLoading) {
            onLoadMore();
        }
    };

    const handleContextMenu = (e: React.MouseEvent, message: Message) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY, message });
    };

    if (isLoading && messages.length === 0) {
        return (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <MessageBubbleSkeleton />
                <MessageBubbleSkeleton isOwn />
                <MessageBubbleSkeleton />
                <MessageBubbleSkeleton isOwn />
            </div>
        );
    }

    return (
        <div ref={listRef} onScroll={handleScroll} className="flex-1 overflow-y-auto p-4 bg-stone-50/50 dark:bg-[#111111] scroll-smooth">
            {hasMore && (
                <div className="flex justify-center py-4">
                    {isLoading ? <div className="w-5 h-5 border-2 border-electric-500 border-t-transparent rounded-full animate-spin" /> 
                              : <button onClick={onLoadMore} className="text-xs text-electric-500 hover:underline">Load history...</button>}
                </div>
            )}

            {reversedMessages.map((msg, index) => {
                const prevMsg = index > 0 ? reversedMessages[index - 1] : null;
                const showDate = !prevMsg || !isSameDay(new Date(msg.createdAt), new Date(prevMsg.createdAt));
                
                // Show avatar only if it's the last message in a consecutive block from the same user
                const nextMsg = index < reversedMessages.length - 1 ? reversedMessages[index + 1] : null;
                const isLastInGroup = !nextMsg || nextMsg.sender.id !== msg.sender.id || !isSameDay(new Date(nextMsg.createdAt), new Date(msg.createdAt));

                return (
                    <React.Fragment key={msg.id}>
                        {showDate && <MessageDateDivider dateStr={msg.createdAt} />}
                        <MessageBubble
                            message={msg}
                            currentUserId={currentUserId}
                            onReact={(emoji) => onReact(msg.id, emoji)}
                            onContextMenu={(e) => handleContextMenu(e, msg)}
                            showAvatar={isLastInGroup}
                        />
                    </React.Fragment>
                );
            })}

            {contextMenu && (
                <MessageContextMenu
                    message={contextMenu.message}
                    position={{ x: contextMenu.x, y: contextMenu.y }}
                    isOwn={contextMenu.message.sender.id === currentUserId}
                    onClose={() => setContextMenu(null)}
                    onReply={() => onReply(contextMenu.message)}
                    onEdit={() => onEdit(contextMenu.message)}
                    onDelete={() => onDelete(contextMenu.message)}
                    onPin={() => onPin(contextMenu.message)}
                    onForward={() => onForward(contextMenu.message)}
                />
            )}
        </div>
    );
};

export default MessageList;
