import React from 'react';
import { BiFile, BiDownload } from 'react-icons/bi';

interface Props {
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    isOwn: boolean;
}

const formatSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileMessage: React.FC<Props> = ({ fileUrl, fileName, fileSize, isOwn }) => {
    if (!fileUrl || !fileName) return <div className="italic text-sm">File not available</div>;

    return (
        <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={fileName}
            className={`flex items-center gap-3 p-3 rounded-xl transition-all border
                ${isOwn
                    ? 'bg-stone-800/50 border-stone-700/50 hover:bg-stone-700/50'
                    : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700'
                }`}
        >
            <div className={`p-2.5 rounded-lg flex-shrink-0 ${isOwn ? 'bg-stone-700 text-electric-400' : 'bg-stone-100 dark:bg-stone-700 text-electric-500'}`}>
                <BiFile className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-[14px] font-medium truncate ${isOwn ? 'text-white' : 'text-stone-900 dark:text-stone-100'}`}>
                    {fileName}
                </p>
                <p className={`text-[12px] mt-0.5 ${isOwn ? 'text-white/60' : 'text-stone-500 dark:text-stone-400'}`}>
                    {formatSize(fileSize)}
                </p>
            </div>
            <div className={`p-1.5 rounded-full flex-shrink-0 ${isOwn ? 'bg-stone-700 text-white hover:bg-stone-600' : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-600'}`}>
                <BiDownload className="w-4 h-4" />
            </div>
        </a>
    );
};

export default FileMessage;
