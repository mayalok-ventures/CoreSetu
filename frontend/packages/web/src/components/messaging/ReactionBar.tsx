import React from 'react';
import type { ReactionGroup, AllowedReaction } from '@shared/types/chat';
import { ALLOWED_REACTIONS } from '@shared/types/chat';

interface BarProps {
    reactions: ReactionGroup[];
    onToggle: (emoji: AllowedReaction) => void;
}

export const ReactionBar: React.FC<BarProps> = ({ reactions, onToggle }) => {
    if (!reactions || reactions.length === 0) return null;
    return (
        <div className="flex flex-wrap gap-1 mt-1">
            {reactions.map(r => (
                <button
                    key={r.emoji}
                    onClick={() => onToggle(r.emoji as AllowedReaction)}
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs transition-all
                        ${r.reactedByMe
                            ? 'bg-electric-500/20 border border-electric-500/40 text-electric-400'
                            : 'bg-stone-100 dark:bg-stone-700/50 border border-stone-200 dark:border-stone-600/50 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-600/50'
                        }`}
                >
                    <span>{r.emoji}</span>
                    <span className="font-medium tabular-nums">{r.count}</span>
                </button>
            ))}
        </div>
    );
};

interface PickerProps {
    onSelect: (emoji: AllowedReaction) => void;
    onClose: () => void;
}

export const ReactionPicker: React.FC<PickerProps> = ({ onSelect, onClose }) => (
    <>
        <div className="fixed inset-0 z-30" onClick={onClose} />
        <div className="absolute bottom-full mb-1 left-0 z-40 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl shadow-lg px-1.5 py-1 flex items-center gap-0.5">
            {ALLOWED_REACTIONS.map(emoji => (
                <button
                    key={emoji}
                    onClick={() => { onSelect(emoji); onClose(); }}
                    className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-lg transition-colors text-lg"
                    title={emoji}
                >
                    {emoji}
                </button>
            ))}
        </div>
    </>
);

export default ReactionBar;
