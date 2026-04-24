import React from 'react';
import { BiBlock } from 'react-icons/bi';

const DeletedMessage: React.FC<{ isOwn: boolean }> = ({ isOwn }) => (
    <div className={`flex items-center gap-2 italic text-[14px] ${isOwn ? 'text-white/50' : 'text-stone-400 dark:text-stone-500'}`}>
        <BiBlock className="w-4 h-4" />
        <span>This message was deleted</span>
    </div>
);

export default DeletedMessage;
