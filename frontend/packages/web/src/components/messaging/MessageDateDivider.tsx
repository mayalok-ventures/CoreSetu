import React from 'react';
import { format, isToday, isYesterday } from 'date-fns';

interface Props {
    dateStr: string;
}

const MessageDateDivider: React.FC<Props> = ({ dateStr }) => {
    const date = new Date(dateStr);
    let label = format(date, 'MMMM d, yyyy');
    if (isToday(date)) label = 'Today';
    else if (isYesterday(date)) label = 'Yesterday';

    return (
        <div className="flex items-center justify-center my-4">
            <span className="text-[11px] font-medium text-stone-400 dark:text-stone-500 bg-white/80 dark:bg-stone-800/80 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm border border-stone-100 dark:border-stone-700/50">
                {label}
            </span>
        </div>
    );
};

export default MessageDateDivider;
