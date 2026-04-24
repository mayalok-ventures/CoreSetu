import React from 'react';
import { CompanyBenefit } from '../../../types/profile.types';

interface BenefitsGridProps {
  benefits: CompanyBenefit[];
}

const BenefitsGrid: React.FC<BenefitsGridProps> = ({ benefits }) => {
  if (benefits.length === 0) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {benefits.map((benefit) => (
        <div 
          key={benefit.id} 
          className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-surface-raised/40 hover:bg-white/5 transition-colors group"
        >
          <div className="w-8 h-8 rounded-lg bg-electric/10 text-electric flex items-center justify-center border border-electric/20 group-hover:bg-electric group-hover:text-navy transition-all">
            {/* Simple icon mapping placeholder */}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-xs font-bold text-text-primary uppercase tracking-tight">
            {benefit.label}
          </span>
        </div>
      ))}
    </div>
  );
};

export default BenefitsGrid;
