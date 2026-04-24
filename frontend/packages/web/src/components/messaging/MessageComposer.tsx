import React, { useState, useRef, useEffect } from 'react';
import { BiMicrophone, BiPaperclip, BiSend, BiSmile, BiCalendar, BiX, BiBookmarkAlt } from 'react-icons/bi';
import type { Message } from '@shared/types/chat';

interface Props {
    onSend: (content: string, type?: string, replyToId?: string) => Promise<void>;
    onTypingStart: () => void;
    onTypingStop: () => void;
    replyTo: Message | null;
    onClearReply: () => void;
    editMessage: Message | null;
    onClearEdit: () => void;
    onSaveEdit: (content: string) => Promise<void>;
}

const MessageComposer: React.FC<Props> = ({
    onSend, onTypingStart, onTypingStop, replyTo, onClearReply, editMessage, onClearEdit, onSaveEdit
}) => {
    const [text, setText] = useState('');
    const [isSending, setIsSending] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (editMessage && editMessage.content) {
            setText(editMessage.content);
            if (textareaRef.current) textareaRef.current.focus();
        }
    }, [editMessage]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setText(e.target.value);
        if (e.target.value) onTypingStart();
        else onTypingStop();

        // Auto-resize
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    };

    const handleSend = async () => {
        if (!text.trim() || isSending) return;
        setIsSending(true);
        try {
            if (editMessage) {
                await onSaveEdit(text.trim());
            } else {
                await onSend(text.trim(), 'text', replyTo?.id);
            }
            setText('');
            onClearReply();
            if (textareaRef.current) textareaRef.current.style.height = 'auto';
            onTypingStop();
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="bg-white dark:bg-[#1A1A1A] border-t border-stone-200 dark:border-stone-800 p-4">
            
            {/* Reply / Edit Strip */}
            {(replyTo || editMessage) && (
                <div className="flex items-center justify-between bg-stone-50 dark:bg-stone-800/50 p-2 rounded-t-xl border-l-4 border-electric-500 mb-[-8px] text-sm">
                    <div className="truncate pr-4">
                        <span className="font-semibold text-electric-500 mr-2">
                            {editMessage ? 'Editing message' : `Replying to ${replyTo?.sender.name}`}
                        </span>
                        <span className="text-stone-500 truncate">
                            {editMessage ? '' : replyTo?.content || 'Media message'}
                        </span>
                    </div>
                    <button onClick={editMessage ? onClearEdit : onClearReply} className="p-1 text-stone-400 hover:text-stone-600 rounded-full hover:bg-stone-200 dark:hover:bg-stone-700">
                        <BiX className="w-5 h-5" />
                    </button>
                </div>
            )}

            <div className={`flex items-end gap-2 bg-stone-100 dark:bg-stone-800/80 rounded-2xl p-2 ${replyTo || editMessage ? 'rounded-tl-none' : ''}`}>
                <button className="p-2.5 text-stone-400 hover:text-electric-500 transition-colors shrink-0">
                    <BiPaperclip className="w-5 h-5" />
                </button>

                <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Message..."
                    className="flex-1 max-h-32 bg-transparent text-stone-900 dark:text-white px-2 py-2.5 resize-none outline-none text-[15px]"
                    rows={1}
                />

                <div className="flex items-center gap-1 shrink-0">
                    <button className="p-2 text-stone-400 hover:text-electric-500 transition-colors hidden sm:block">
                        <BiCalendar className="w-5 h-5" title="Schedule message" />
                    </button>
                    <button className="p-2 text-stone-400 hover:text-electric-500 transition-colors hidden sm:block">
                        <BiBookmarkAlt className="w-5 h-5" title="Saved replies" />
                    </button>
                    <button className="p-2 text-stone-400 hover:text-electric-500 transition-colors hidden sm:block">
                        <BiSmile className="w-5 h-5" />
                    </button>
                    
                    {text.trim() ? (
                        <button 
                            onClick={handleSend}
                            disabled={isSending}
                            className={`p-2.5 rounded-full transition-colors ml-1 ${isSending ? 'bg-stone-300' : 'bg-electric-500 hover:bg-electric-600'} text-white`}
                        >
                            <BiSend className="w-5 h-5 ml-0.5" />
                        </button>
                    ) : (
                        <button className="p-2.5 rounded-full bg-stone-800 text-white hover:bg-stone-700 transition-colors ml-1">
                            <BiMicrophone className="w-5 h-5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MessageComposer;
