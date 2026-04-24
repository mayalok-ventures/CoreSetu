import React from 'react';

const MessageBubbleSkeleton: React.FC<{ isOwn?: boolean }> = ({ isOwn = false }) => (
    <div className={`flex mb-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div className={`animate-pulse rounded-2xl ${isOwn ? 'rounded-br-md' : 'rounded-bl-md'} max-w-[70%]`}>
            <div className={`px-4 py-3 space-y-2 ${isOwn ? 'bg-navy-800/40' : 'bg-stone-200 dark:bg-stone-700'} rounded-2xl ${isOwn ? 'rounded-br-md' : 'rounded-bl-md'}`}>
                <div className={`h-3 w-36 rounded ${isOwn ? 'bg-stone-600/50' : 'bg-stone-300 dark:bg-stone-600'}`} />
                <div className={`h-3 w-24 rounded ${isOwn ? 'bg-stone-600/50' : 'bg-stone-300 dark:bg-stone-600'}`} />
                <div className={`h-2 w-12 rounded ${isOwn ? 'bg-stone-600/30' : 'bg-stone-200 dark:bg-stone-700'} ml-auto`} />
            </div>
        </div>
    </div>
);

export default MessageBubbleSkeleton;
