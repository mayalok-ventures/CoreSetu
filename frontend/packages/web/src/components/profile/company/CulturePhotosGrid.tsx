import React from 'react';
import Image from 'next/image';

interface CulturePhoto {
  id: number;
  image_url: string;
  caption: string;
}

interface CulturePhotosGridProps {
  photos: CulturePhoto[];
}

const CulturePhotosGrid: React.FC<CulturePhotosGridProps> = ({ photos }) => {
  if (photos.length === 0) return null;

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
      {photos.map((photo) => (
        <div key={photo.id} className="relative group rounded-2xl overflow-hidden border border-white/10 break-inside-avoid">
          <img 
            src={photo.image_url} 
            alt={photo.caption || 'Company Culture'} 
            className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {photo.caption && (
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-navy/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <p className="text-xs text-text-primary font-medium">{photo.caption}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default CulturePhotosGrid;
