import React, { useState } from 'react';
import { SkillOnProfile } from '../../../types/profile.types';

interface VerifiedSkillStackProps {
  skills: SkillOnProfile[];
}

const VISIBLE_COUNT = 10;

const VerifiedSkillStack: React.FC<VerifiedSkillStackProps> = ({ skills }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const visibleSkills = isExpanded ? skills : skills.slice(0, VISIBLE_COUNT);
  const hiddenCount = skills.length - VISIBLE_COUNT;

  const getBadgeStyles = (status: SkillOnProfile['verification_status']) => {
    switch (status) {
      case 'ai_verified':
        return 'bg-electric text-navy border-electric';
      case 'course_backed':
        return 'bg-electric/10 text-electric border-electric/30';
      case 'digilocker_backed':
        return 'bg-trustGold text-navy border-trustGold';
      case 'endorsed':
        return 'bg-white/5 text-text-primary border-white/20 hover:border-trustGold/50 transition-colors';
      case 'claimed':
      default:
        return 'bg-transparent text-text-muted border-white/10 border-dashed';
    }
  };

  const getBadgeIcon = (status: SkillOnProfile['verification_status']) => {
    if (status === 'claimed') return <div className="w-1.5 h-1.5 rounded-full bg-current" />;
    return (
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
      </svg>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {visibleSkills.map((skill) => (
          <div
            key={skill.id}
            className={`
              group relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-default
              ${getBadgeStyles(skill.verification_status)}
            `}
          >
            {getBadgeIcon(skill.verification_status)}
            <span>{skill.skill.name}</span>

            {skill.verification_status === 'endorsed' && skill.endorsement_count > 0 && (
              <span className="ml-1 opacity-60">×{skill.endorsement_count}</span>
            )}

            {skill.verification_source && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs px-3 py-2 bg-surface-dark border border-white/10 rounded-lg shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
                <div className="text-[10px] text-text-muted uppercase tracking-widest font-black mb-1">
                  Verification Source
                </div>
                <p className="text-xs text-text-primary font-medium leading-relaxed">
                  {skill.verification_source}
                </p>
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-surface-dark" />
              </div>
            )}
          </div>
        ))}
      </div>
      {!isExpanded && hiddenCount > 0 && (
        <button
          onClick={() => setIsExpanded(true)}
          className="mt-4 text-xs font-bold text-electric hover:underline uppercase tracking-widest"
        >
          Show {hiddenCount} more skills
        </button>
      )}
      {isExpanded && hiddenCount > 0 && (
        <button
          onClick={() => setIsExpanded(false)}
          className="mt-4 text-xs font-bold text-text-muted hover:text-text-primary uppercase tracking-widest"
        >
          Show less
        </button>
      )}
    </div>
  );
};

export default VerifiedSkillStack;
