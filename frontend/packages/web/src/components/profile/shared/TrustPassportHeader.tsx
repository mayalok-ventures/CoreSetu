import React from 'react';
import Image from 'next/image';
import TrustRingAvatar from './TrustRingAvatar';
import ProfileStatCard from './ProfileStatCard';
import { ProfileType, TrustTier } from '../../../types/profile.types';

interface HeaderSignal {
  label: string;
  value: string | number;
  subValue?: string;
  variant?: 'gold' | 'cyan' | 'default';
  progress?: number;
}

interface TrustPassportHeaderProps {
  displayName: string;
  headline: string;
  location: string;
  category: string;
  avatarUrl: string;
  bannerUrl: string;
  tier: TrustTier | 'unverified';
  signals: HeaderSignal[];
  actions?: React.ReactNode;
  isVerified?: boolean;
}

const TrustPassportHeader: React.FC<TrustPassportHeaderProps> = ({
  displayName,
  headline,
  location,
  category,
  avatarUrl,
  bannerUrl,
  tier,
  signals,
  actions,
  isVerified = false
}) => {
  return (
    <div className="bg-surface-dark border-b border-white/10 overflow-hidden">
      {/* Banner */}
      <div className="relative h-[220px] md:h-[280px] w-full bg-surface-raised">
        <Image 
          src={bannerUrl || '/images/default-banner.jpg'} 
          alt="Profile Banner" 
          fill 
          className="object-cover opacity-60"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-dark to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex flex-col md:flex-row md:items-end gap-6 -mt-[60px] md:-mt-[80px] pb-8">
          {/* Avatar Area */}
          <div className="relative z-10 flex-shrink-0">
            <TrustRingAvatar src={avatarUrl} alt={displayName} size={150} tier={tier} />
          </div>

          {/* Info Area */}
          <div className="flex-grow pt-2">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold font-heading text-text-primary flex items-center gap-3">
                  {displayName}
                  {isVerified && (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-electric/20 text-electric">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                  )}
                </h1>
                <p className="text-lg text-text-muted mt-1 font-medium italic">
                  {headline}
                </p>
                <div className="flex items-center gap-3 mt-3 text-sm text-text-muted">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {location}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-white/20" />
                  <span>{category}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                {actions}
              </div>
            </div>

            {/* Signals Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              {signals.map((signal, idx) => (
                <ProfileStatCard key={idx} {...signal} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrustPassportHeader;
