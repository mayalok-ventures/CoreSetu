import React from 'react';

const SystemMessage: React.FC<{ content: string | null }> = ({ content }) => {
    if (!content) return null;
    return (
        <div className="flex items-center justify-center my-4">
            <span className="text-[12px] text-stone-500 dark:text-stone-400 bg-stone-100/80 dark:bg-stone-800/50 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-sm">
                {content}
            </span>
        </div>
    );
};

export default SystemMessage;
