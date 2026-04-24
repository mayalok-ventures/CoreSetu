import React from 'react';

interface Props {
    content: string | null;
    isEdited?: boolean;
    isOwn: boolean;
}

const TextMessage: React.FC<Props> = ({ content, isEdited, isOwn }) => {
    if (!content) return null;

    // Basic URL detection for clickable links if it's not a rich link preview
    const renderContent = () => {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const parts = content.split(urlRegex);
        return parts.map((part, i) => {
            if (part.match(urlRegex)) {
                return (
                    <a
                        key={i}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`underline hover:opacity-80 transition-opacity break-all ${isOwn ? 'text-white' : 'text-electric-500'}`}
                    >
                        {part}
                    </a>
                );
            }
            return <span key={i} className="break-words whitespace-pre-wrap">{part}</span>;
        });
    };

    return (
        <div className={`text-[15px] leading-relaxed ${isOwn ? 'text-white' : 'text-stone-800 dark:text-stone-200'}`}>
            {renderContent()}
            {isEdited && (
                <span className={`text-[10px] ml-2 italic ${isOwn ? 'text-white/60' : 'text-stone-400 dark:text-stone-500'}`}>
                    (edited)
                </span>
            )}
        </div>
    );
};

export default TextMessage;
