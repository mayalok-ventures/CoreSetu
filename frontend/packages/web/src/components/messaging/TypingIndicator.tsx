import React from 'react';

const TypingIndicator: React.FC<{ usernames?: string[] }> = ({ usernames = [] }) => {
    const label = usernames.length > 0
        ? usernames.length === 1 ? `${usernames[0]} is typing` : `${usernames.length} people are typing`
        : 'Typing';

    return (
        <div className="flex items-center gap-2 px-4 py-1">
            <div className="flex items-center gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-electric-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-electric-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-electric-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-[11px] text-stone-400 dark:text-stone-500 italic">{label}</span>
        </div>
    );
};

export default TypingIndicator;
