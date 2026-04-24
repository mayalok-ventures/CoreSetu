import React, { useState } from 'react';
import { format } from 'date-fns';
import { BiPin } from 'react-icons/bi';
import type { Message, AllowedReaction } from '@shared/types/chat';

import TextMessage from './TextMessage';
import ImageMessage from './ImageMessage';
import FileMessage from './FileMessage';
import VoiceMessage from './VoiceMessage';
import SystemMessage from './SystemMessage';
import DeletedMessage from './DeletedMessage';
import ReplyPreview from './ReplyPreview';
import ReactionBar, { ReactionPicker } from './ReactionBar';
import ReadReceiptIndicator from './ReadReceiptIndicator';
// Assuming we have this, else we'll mock or avoid it for now:
// import PostShareCard from '../PostShareCard';

interface Props {
    message: Message;
    currentUserId: string;
    onReact: (emoji: AllowedReaction) => void;
    onContextMenu: (e: React.MouseEvent) => void;
    showAvatar?: boolean;
}

const MessageBubble: React.FC<Props> = ({ message, currentUserId, onReact, onContextMenu, showAvatar = true }) => {
    const isOwn = message.sender.id === currentUserId;
    const [showReactionPicker, setShowReactionPicker] = useState(false);

    if (message.type === 'system') {
        return <SystemMessage content={message.content} />;
    }

    const timeString = format(new Date(message.createdAt), 'h:mm a');

    const renderInner = () => {
        if (message.isDeleted) return <DeletedMessage isOwn={isOwn} />;
        
        switch (message.type) {
            case 'text':
            case 'link_preview': // link preview handling can be expanded later
                return <TextMessage content={message.content} isEdited={message.isEdited} isOwn={isOwn} />;
            case 'image':
                return <ImageMessage fileUrl={message.fileUrl} fileName={message.fileName} isOwn={isOwn} />;
            case 'file':
                return <FileMessage fileUrl={message.fileUrl} fileName={message.fileName} fileSize={message.fileSize} isOwn={isOwn} />;
            case 'voice':
                return <VoiceMessage fileUrl={message.fileUrl} mediaDurationSeconds={message.mediaDurationSeconds} voiceTranscript={message.voiceTranscript} isOwn={isOwn} />;
            case 'post_share':
                // Place holder for PostShareCard integration
                return <div className="italic text-sm opacity-80">Shared a post</div>;
            default:
                return <TextMessage content={message.content} isEdited={message.isEdited} isOwn={isOwn} />;
        }
    };

    return (
        <div className={`flex mb-4 group ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {/* Avatar for others */}
            {!isOwn && (
                <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mr-3 mt-auto bg-stone-200 dark:bg-stone-700">
                    {showAvatar && message.sender.avatar && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={message.sender.avatar} alt="avatar" className="w-full h-full object-cover" />
                    )}
                </div>
            )}

            <div className={`relative max-w-[75%] lg:max-w-[65%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                {/* Sender Name for community/hiring_room (only if not own) */}
                {!isOwn && showAvatar && (
                    <span className="text-[11px] font-medium text-stone-500 mb-1 ml-1">{message.sender.name || 'User'}</span>
                )}

                {/* Pinned badge */}
                {message.isPinned && (
                    <div className={`flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider mb-1 px-2 ${isOwn ? 'text-electric-500 mr-2' : 'text-electric-500 ml-2'}`}>
                        <BiPin className="w-3 h-3" /> Pinned
                    </div>
                )}

                <div className="relative group/bubble flex items-center gap-2">
                    {/* Reaction trigger inside wrapper for hover positioning */}
                    {isOwn && !message.isDeleted && (
                        <div className="opacity-0 group-hover/bubble:opacity-100 transition-opacity flex items-center pr-2">
                            <button onClick={() => setShowReactionPicker(true)} className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400">
                                ☻
                            </button>
                        </div>
                    )}

                    {/* The Bubble */}
                    <div 
                        onContextMenu={onContextMenu}
                        className={`relative rounded-2xl px-4 py-2.5 shadow-sm
                            ${message.isDeleted ? (isOwn ? 'bg-stone-800/30 border border-stone-700/50' : 'bg-transparent border border-stone-200 dark:border-stone-700') : ''}
                            ${!message.isDeleted && isOwn 
                                ? 'bg-gradient-to-br from-electric-500 to-electric-600 text-white rounded-br-sm' 
                                : ''}
                            ${!message.isDeleted && !isOwn 
                                ? 'bg-white dark:bg-stone-800 border border-stone-100 dark:border-stone-700 shadow-sm rounded-bl-sm' 
                                : ''}
                        `}
                    >
                        {/* Reply Context */}
                        {message.replyTo && (
                            <ReplyPreview 
                                senderName={message.replyTo.senderName} 
                                bodyPreview={message.replyTo.bodyPreview} 
                                messageType={message.replyTo.messageType} 
                                isOwn={isOwn} 
                            />
                        )}

                        {/* Content */}
                        {renderInner()}

                        {/* Meta: Time & Status */}
                        <div className={`flex justify-end items-center gap-1 mt-1 ${isOwn ? 'text-white/60' : 'text-stone-400 dark:text-stone-500'}`}>
                            <span className="text-[10px] tracking-wide">{timeString}</span>
                            <ReadReceiptIndicator status={message.status} isOwn={isOwn} />
                        </div>
                    </div>

                    {/* Reaction trigger (other side) */}
                    {!isOwn && !message.isDeleted && (
                        <div className="opacity-0 group-hover/bubble:opacity-100 transition-opacity flex items-center pl-2">
                            <button onClick={() => setShowReactionPicker(true)} className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400">
                                ☻
                            </button>
                        </div>
                    )}

                    {/* Reaction Picker Popup */}
                    {showReactionPicker && (
                        <ReactionPicker onSelect={(emoji) => { onReact(emoji); setShowReactionPicker(false); }} onClose={() => setShowReactionPicker(false)} />
                    )}
                </div>

                {/* Reactions Display */}
                {message.reactions && message.reactions.length > 0 && (
                    <div className={`mt-1 ${isOwn ? 'mr-2' : 'ml-2'}`}>
                        <ReactionBar reactions={message.reactions} onToggle={onReact} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default MessageBubble;
