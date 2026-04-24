import React from 'react';

const ConversationItemSkeleton: React.FC = () => (
    <div className="flex items-center gap-3 px-4 py-3 animate-pulse">
        <div className="w-12 h-12 rounded-full bg-stone-200 dark:bg-stone-700 flex-shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between">
                <div className="h-4 w-28 bg-stone-200 dark:bg-stone-700 rounded" />
                <div className="h-3 w-10 bg-stone-100 dark:bg-stone-800 rounded" />
            </div>
            <div className="h-3 w-40 bg-stone-100 dark:bg-stone-800 rounded" />
        </div>
    </div>
);

export default ConversationItemSkeleton;
