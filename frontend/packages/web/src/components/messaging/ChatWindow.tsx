import React, { useState } from 'react';
import type { Conversation, Message } from '@shared/types/chat';
import { useMessages, useChatSocket, useTypingIndicator, useMessageMutations } from '@shared/hooks/useChat';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageComposer from './MessageComposer';

interface Props {
    conversation: Conversation;
    currentUserId: string;
    onTogglePanel: () => void;
}

const ChatWindow: React.FC<Props> = ({ conversation, currentUserId, onTogglePanel }) => {
    // Hooks
    const { messages, isLoading, hasMore, loadMore, sendMessage } = useMessages(conversation.id);
    const { onlineUsers, typingUsers } = useChatSocket(conversation.id);
    const { startTyping, stopTyping } = useTypingIndicator(conversation.id);
    const mutations = useMessageMutations(conversation.id);

    // Local state for composer context
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const [editMessage, setEditMessage] = useState<Message | null>(null);

    const handleSend = async (content: string, type: string = 'text', replyToId?: string) => {
        await sendMessage({ content, type, replyToId });
    };

    const handleSaveEdit = async (content: string) => {
        if (!editMessage) return;
        await mutations.editMessage({ messageId: editMessage.id, content });
        setEditMessage(null);
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-[#111111]">
            <ChatHeader 
                conversation={conversation} 
                currentUserId={currentUserId} 
                onlineUsers={onlineUsers} 
                typingUsers={typingUsers}
                onTogglePanel={onTogglePanel}
            />
            
            <MessageList 
                messages={messages}
                isLoading={isLoading}
                currentUserId={currentUserId}
                hasMore={hasMore} // assuming the hook has this or we simulate
                onLoadMore={loadMore}
                onReact={(messageId, emoji) => mutations.reactToMessage({ messageId, emoji })}
                onReply={(msg) => { setReplyTo(msg); setEditMessage(null); }}
                onEdit={(msg) => { setEditMessage(msg); setReplyTo(null); }}
                onDelete={(msg) => mutations.deleteMessage(msg.id)}
                onPin={(msg) => mutations.pinMessage(msg.id)}
                onForward={() => { /* TODO: implement forward UI */ }}
            />
            
            <MessageComposer 
                onSend={handleSend}
                onTypingStart={startTyping}
                onTypingStop={stopTyping}
                replyTo={replyTo}
                onClearReply={() => setReplyTo(null)}
                editMessage={editMessage}
                onSaveEdit={handleSaveEdit}
                onClearEdit={() => setEditMessage(null)}
            />
        </div>
    );
};

export default ChatWindow;
