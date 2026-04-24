import React from 'react';
import { TrustTier } from '../../../types/profile.types';

export interface Endorsement {
  id: string;
  endorserName: string;
  endorserRole: string;
  endorserAvatar: string;
  endorserTier: TrustTier;
  text: string;
  date: string;
  skills: string[];
}

interface EndorsementsSectionProps {
  endorsements: Endorsement[];
}

const EndorsementCard: React.FC<{ endorsement: Endorsement }> = ({ endorsement }) => {
  const getTierColor = (t: TrustTier) => {
    switch (t) {
      case 'silver': return 'text-stone-300';
      case 'gold': return 'text-trustGold';
      case 'apex': return 'text-electric';
      default: return 'text-text-muted';
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-surface-raised border border-white/5 hover:border-white/10 transition-colors">
      <div className="flex items-start gap-4 mb-4">
        <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
          <img src={endorsement.endorserAvatar || '/images/default-avatar.png'} alt={endorsement.endorserName} className="w-full h-full object-cover" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
            {endorsement.endorserName}
            <span className={`text-[10px] font-black uppercase tracking-widest ${getTierColor(endorsement.endorserTier)}`}>
              [{endorsement.endorserTier}]
            </span>
          </h4>
          <p className="text-xs text-text-muted">{endorsement.endorserRole}</p>
        </div>
        <div className="ml-auto text-[10px] text-text-muted opacity-50 font-medium">
          {endorsement.date}
        </div>
      </div>

      <p className="text-sm text-text-primary leading-relaxed italic opacity-90 mb-4 bg-white/5 p-4 rounded-xl border border-white/5">
        "{endorsement.text}"
      </p>

      <div className="flex flex-wrap gap-2">
        {endorsement.skills.map(skill => (
          <span key={skill} className="text-[10px] font-bold text-text-muted lowercase tracking-tight px-2 py-0.5 rounded bg-white/5">
            #{skill}
          </span>
        ))}
      </div>
    </div>
  );
};

const EndorsementsSection: React.FC<EndorsementsSectionProps> = ({ endorsements }) => {
  if (endorsements.length === 0) return (
    <div className="py-12 text-center border-2 border-dashed border-white/5 rounded-3xl">
      <p className="text-text-muted font-medium mb-1">No written endorsements yet.</p>
      <p className="text-xs text-text-muted opacity-60">Reach out to your professors or mentors to get endorsed.</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {endorsements.map(end => (
        <EndorsementCard key={end.id} endorsement={end} />
      ))}
    </div>
  );
};

export default EndorsementsSection;
