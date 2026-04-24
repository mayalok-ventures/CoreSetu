import React from 'react';
import { TrustIntelligenceData, TrustTier } from '../../../types/profile.types';

interface TrustIntelligenceCardProps {
  data: TrustIntelligenceData;
}

const TrustIntelligenceCard: React.FC<TrustIntelligenceCardProps> = ({ data }) => {
  const {
    tier,
    score,
    max_score,
    identity_verified,
    education_verified,
    skills_verified_count,
    skills_total_count,
    background_check_clear,
    courses_completed,
    next_tier,
    next_tier_requirement
  } = data;

  const getTierColor = (t: TrustTier) => {
    switch (t) {
      case 'silver': return 'text-stone-300';
      case 'gold': return 'text-trustGold';
      case 'apex': return 'text-electric';
      default: return 'text-text-muted';
    }
  };

  const getTierBg = (t: TrustTier) => {
    switch (t) {
      case 'silver': return 'bg-stone-500/10';
      case 'gold': return 'bg-trustGold/10';
      case 'apex': return 'bg-electric/10';
      default: return 'bg-white/5';
    }
  };

  const VerificationRow = ({ label, isVerified, detail }: { label: string; isVerified: boolean; detail?: string }) => (
    <div className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${isVerified ? 'bg-trustGold/20 text-trustGold' : 'bg-white/5 text-text-muted'}`}>
          {isVerified ? (
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          ) : (
            <div className="w-1.5 h-1.5 rounded-full bg-current" />
          )}
        </div>
        <span className={`text-sm font-medium ${isVerified ? 'text-text-primary' : 'text-text-muted'}`}>{label}</span>
      </div>
      {detail && <span className="text-xs text-text-muted font-medium">{detail}</span>}
    </div>
  );

  return (
    <div className="bg-surface-raised border border-white/10 rounded-2xl p-6 shadow-xl">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-text-muted mb-1">Trust Intelligence</h3>
          <div className="flex items-center gap-3">
            <span className={`text-2xl font-bold font-heading uppercase ${getTierColor(tier)}`}>{tier}</span>
            <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getTierBg(tier)} ${getTierColor(tier)}`}>
              Verified
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold font-heading text-text-primary">{score}</div>
          <div className="text-[10px] uppercase font-bold text-text-muted">Score / {max_score}</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2 bg-white/5 rounded-full overflow-hidden mb-8">
        <div 
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-trustGold to-electric transition-all duration-1000"
          style={{ width: `${(score / max_score) * 100}%` }}
        />
      </div>

      <div className="space-y-1">
        <VerificationRow label="Identity Verified" isVerified={identity_verified} detail={identity_verified ? "DigiLocker" : "Pending"} />
        <VerificationRow label="Education Verified" isVerified={education_verified} detail={education_verified ? "Institution Backed" : "Unverified"} />
        <VerificationRow label="Skills Verified" isVerified={skills_verified_count > 0} detail={`${skills_verified_count} of ${skills_total_count}`} />
        <VerificationRow label="Background Check" isVerified={background_check_clear} detail={background_check_clear ? "No Records" : "In Progress"} />
        <VerificationRow label="Course Completion" isVerified={courses_completed > 0} detail={`${courses_completed} Done`} />
      </div>

      {next_tier && (
        <div className="mt-8 p-4 rounded-xl bg-white/5 border border-white/5">
          <p className="text-xs text-text-muted mb-2 font-medium">
            Next Tier: <span className={`font-bold uppercase ${getTierColor(next_tier)}`}>{next_tier}</span>
          </p>
          <p className="text-xs text-text-primary font-bold">
            {next_tier_requirement}
          </p>
          <button className="mt-3 text-[10px] uppercase font-black text-electric hover:underline tracking-widest">
            Improve My Score →
          </button>
        </div>
      )}
    </div>
  );
};

export default TrustIntelligenceCard;
