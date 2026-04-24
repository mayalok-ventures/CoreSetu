import React from 'react';

interface Props {
    fileUrl?: string;
    fileName?: string;
    isOwn: boolean;
}

const ImageMessage: React.FC<Props> = ({ fileUrl, fileName, isOwn }) => {
    if (!fileUrl) return null;

    return (
        <div className="relative group cursor-pointer overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800 w-full max-w-sm">
            {/* Using regular img for now, in a real app would use next/image with proper domains */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={fileUrl}
                alt={fileName || 'Image'}
                className="w-full h-auto object-cover max-h-80 transition-transform duration-300 group-hover:scale-105"
            />
            {fileName && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="text-white text-xs truncate font-medium drop-shadow-md">
                        {fileName}
                    </p>
                </div>
            )}
        </div>
    );
};

export default ImageMessage;
