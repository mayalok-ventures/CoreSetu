import React from 'react';

interface Props {
    senderName: string;
    bodyPreview: string;
    messageType: string;
    isOwn: boolean;
}

const ReplyPreview: React.FC<Props> = ({ senderName, bodyPreview, messageType, isOwn }) => {
    const getPreview = () => {
        if (messageType === 'image') return '🖼 Image';
        if (messageType === 'file') return '📄 File';
        if (messageType === 'voice') return '🎤 Voice note';
        return bodyPreview;
    };

    return (
        <div className={`border-l-2 pl-2 mb-1.5 ${isOwn ? 'border-white/30' : 'border-electric-500'}`}>
            <p className={`text-[11px] font-semibold ${isOwn ? 'text-white/70' : 'text-electric-500'}`}>
                {senderName}
            </p>
            <p className={`text-[11px] truncate max-w-[200px] ${isOwn ? 'text-white/50' : 'text-stone-400 dark:text-stone-500'}`}>
                {getPreview()}
            </p>
        </div>
    );
};

export default ReplyPreview;
