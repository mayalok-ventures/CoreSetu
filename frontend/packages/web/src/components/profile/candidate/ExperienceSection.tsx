import React from 'react';
import { Experience } from '../../../types/profile.types';

interface ExperienceSectionProps {
  experiences: Experience[];
}

const ExperienceSection: React.FC<ExperienceSectionProps> = ({ experiences }) => {
  if (experiences.length === 0) return null;

  return (
    <div className="space-y-6">
      {experiences.map((exp, idx) => (
        <div key={exp.id || idx} className="flex gap-4 relative">
          {/* Vertical Line */}
          {idx < experiences.length - 1 && (
            <div className="absolute left-[19px] top-[40px] bottom-[-24px] w-px bg-white/10" />
          )}

          {/* Icon/Logo Placeholder */}
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-surface-raised border border-white/10 flex items-center justify-center relative z-10 overflow-hidden">
            {exp.company_profile?.logo_url ? (
              <img src={exp.company_profile.logo_url} alt={exp.company_name} className="w-full h-full object-cover" />
            ) : (
              <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            )}
          </div>

          <div className="flex-grow pt-0.5">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-base font-bold text-text-primary leading-none">
                {exp.role_title}
              </h4>
              <span className="text-[10px] uppercase tracking-widest font-black text-text-muted">
                {exp.start_date} — {exp.is_current ? 'Present' : exp.end_date}
              </span>
            </div>
            
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-electric font-bold">{exp.company_name}</span>
              {exp.is_digilocker_verified && (
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-trustGold/10 text-trustGold text-[9px] font-black uppercase tracking-widest border border-trustGold/20">
                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Verified
                </div>
              )}
            </div>

            <p className="text-sm text-text-muted leading-relaxed max-w-2xl whitespace-pre-line">
              {exp.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ExperienceSection;
