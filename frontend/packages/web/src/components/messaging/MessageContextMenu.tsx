import React, { useEffect, useRef } from 'react';
import { BiReply, BiEdit, BiTrash, BiPin, BiCopy, BiShare } from 'react-icons/bi';
import type { Message } from '@shared/types/chat';

interface Props {
    message: Message;
    position: { x: number; y: number };
    onClose: () => void;
    onReply: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onPin: () => void;
    onForward: () => void;
    isOwn: boolean;
}

const MessageContextMenu: React.FC<Props> = ({
    message, position, onClose, onReply, onEdit, onDelete, onPin, onForward, isOwn
}) => {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    // Check if edit is allowed (within 15 mins, text only, own)
    const isEditingAllowed = () => {
        if (!isOwn || message.type !== 'text' || message.isDeleted) return false;
        const msgTime = new Date(message.createdAt).getTime();
        const now = Date.now();
        return (now - msgTime) <= 15 * 60 * 1000;
    };

    const handleCopy = () => {
        if (message.content) navigator.clipboard.writeText(message.content);
        onClose();
    };

    return (
        <div 
            ref={menuRef}
            className="fixed z-50 w-48 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700/50 rounded-xl shadow-xl py-1 overflow-hidden backdrop-blur-sm"
            style={{ 
                top: Math.min(position.y, window.innerHeight - 250), 
                left: Math.min(position.x, window.innerWidth - 200) 
            }}
        >
            <button onClick={() => { onReply(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50 transition-colors">
                <BiReply className="w-4 h-4 text-stone-400" />
                Reply
            </button>
            <button onClick={() => { onForward(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50 transition-colors">
                <BiShare className="w-4 h-4 text-stone-400" />
                Forward
            </button>
            
            {message.type === 'text' && (
                <button onClick={handleCopy} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50 transition-colors">
                    <BiCopy className="w-4 h-4 text-stone-400" />
                    Copy text
                </button>
            )}

            <div className="h-px bg-stone-100 dark:bg-stone-700/50 my-1 mx-2" />
            
            <button onClick={() => { onPin(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50 transition-colors">
                <BiPin className={`w-4 h-4 ${message.isPinned ? 'text-electric-500' : 'text-stone-400'}`} />
                {message.isPinned ? 'Unpin message' : 'Pin message'}
            </button>

            {isEditingAllowed() && (
                <button onClick={() => { onEdit(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50 transition-colors">
                    <BiEdit className="w-4 h-4 text-stone-400" />
                    Edit message
                </button>
            )}

            {isOwn && !message.isDeleted && (
                <>
                    <div className="h-px bg-stone-100 dark:bg-stone-700/50 my-1 mx-2" />
                    <button onClick={() => { onDelete(); onClose(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <BiTrash className="w-4 h-4" />
                        Delete message
                    </button>
                </>
            )}
        </div>
    );
};

export default MessageContextMenu;
