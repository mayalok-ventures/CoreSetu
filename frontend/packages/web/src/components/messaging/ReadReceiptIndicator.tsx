import React from 'react';
import { BiCheck, BiCheckDouble } from 'react-icons/bi';

interface Props {
    status?: string;
    isOwn: boolean;
}

const ReadReceiptIndicator: React.FC<Props> = ({ status, isOwn }) => {
    if (!isOwn) return null;
    switch (status) {
        case 'sent':
            return <BiCheck className="w-4 h-4 text-white/60" />;
        case 'delivered':
            return <BiCheckDouble className="w-4 h-4 text-white/60" />;
        case 'read':
            return <BiCheckDouble className="w-4 h-4 text-sky-300 drop-shadow-sm" />;
        default:
            return <BiCheck className="w-4 h-4 text-white/50" />;
    }
};

export default ReadReceiptIndicator;
