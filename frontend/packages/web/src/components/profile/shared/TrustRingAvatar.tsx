import React from 'react';
import Image from 'next/image';
import { TrustTier } from '../../../types/profile.types';

interface TrustRingAvatarProps {
  src: string;
  alt: string;
  size?: number;
  tier?: TrustTier | 'unverified';
}

const TrustRingAvatar: React.FC<TrustRingAvatarProps> = ({ 
  src, 
  alt, 
  size = 120, 
  tier = 'unverified' 
}) => {
  const getRingStyles = () => {
    switch (tier) {
      case 'silver':
        return 'border-[3px] border-[#C0C0C0]';
      case 'gold':
        return 'border-[3px] border-trustGold shadow-[0_0_8px_#F5A62366]';
      case 'apex':
        return 'border-electric animate-apex-pulse';
      case 'unverified':
      default:
        return 'border-stone-700 border-dashed';
    }
  };

  return (
    <div 
      className={`relative inline-block rounded-full p-1 transition-all duration-300 ${getRingStyles()}`}
      style={{ width: size, height: size }}
    >
      <div className="relative w-full h-full rounded-full overflow-hidden bg-surface-raised border border-white/10">
        <Image
          src={src || '/images/default-avatar.png'}
          alt={alt}
          fill
          className="object-cover"
          sizes={`${size}px`}
        />
      </div>
    </div>
  );
};

export default TrustRingAvatar;
