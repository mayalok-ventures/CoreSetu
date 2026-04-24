import React from 'react';
import { Education } from '../../../types/profile.types';

interface EducationSectionProps {
  education: Education[];
}

const EducationSection: React.FC<EducationSectionProps> = ({ education }) => {
  if (education.length === 0) return null;

  return (
    <div className="space-y-6">
      {education.map((edu, idx) => (
        <div key={edu.id || idx} className="flex gap-4 relative">
          {idx < education.length - 1 && (
            <div className="absolute left-[19px] top-[40px] bottom-[-24px] w-px bg-white/10" />
          )}

          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-surface-raised border border-white/10 flex items-center justify-center relative z-10 overflow-hidden">
            {edu.institution_profile?.logo_url ? (
              <img src={edu.institution_profile.logo_url} alt={edu.institution_name} className="w-full h-full object-cover" />
            ) : (
              <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            )}
          </div>

          <div className="flex-grow pt-0.5">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-base font-bold text-text-primary leading-none">
                {edu.institution_name}
              </h4>
              <span className="text-[10px] uppercase tracking-widest font-black text-text-muted">
                {edu.start_year} — {edu.end_year || 'Present'}
              </span>
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-text-muted font-medium">{edu.degree}</span>
              {edu.is_college_verified && (
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-electric/10 text-electric text-[9px] font-black uppercase tracking-widest border border-electric/20">
                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Verified Institute
                </div>
              )}
            </div>

            {edu.cgpa_or_percentage && (
              <div className="text-xs font-bold text-text-primary">
                Result: <span className="text-electric">{edu.cgpa_or_percentage}</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default EducationSection;
