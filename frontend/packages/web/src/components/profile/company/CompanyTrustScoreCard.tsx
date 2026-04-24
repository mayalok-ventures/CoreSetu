import React from 'react';
import { CompanyTrustStatus, CompanyTrustBreakdown } from '../../../types/profile.types';

interface CompanyTrustScoreCardProps {
  status: CompanyTrustStatus;
  breakdown: CompanyTrustBreakdown;
}

const CompanyTrustScoreCard: React.FC<CompanyTrustScoreCardProps> = ({ status, breakdown }) => {
  const isVerified = status === 'verified';
  const isCaution = status === 'caution';
  const isOverReview = status === 'under_review';

  const getStatusStyles = () => {
    if (isVerified) return 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5';
    if (isCaution) return 'border-trustGold/30 text-trustGold bg-trustGold/5';
    if (isOverReview) return 'border-red-500/30 text-red-400 bg-red-500/5';
    return 'border-white/10 text-text-muted bg-white/5';
  };

  const VerificationRow = ({ label, isVerified, detail }: { label: string; isVerified: boolean; detail?: string }) => (
    <div className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${isVerified ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-text-muted'}`}>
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
    <div className={`rounded-2xl border p-6 shadow-xl transition-all ${getStatusStyles()}`}>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-xs uppercase tracking-[0.2em] font-black opacity-70 mb-1">Employer Trust</h3>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold font-heading uppercase tracking-tight">
              {status.replace('_', ' ')}
            </span>
            {isVerified && (
              <svg className="w-6 h-6 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.64.304 1.25.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <VerificationRow label="Identity Verified" isVerified={breakdown.identity_verified} detail={breakdown.identity_verified ? "MCA Registered" : "Pending"} />
        <VerificationRow label="Active Recruiter" isVerified={breakdown.active_recruiter} detail="14 global openings" />
        <VerificationRow label="Response Rate" isVerified={breakdown.response_rate > 80} detail={`${breakdown.response_rate}%`} />
        <VerificationRow label="Offer Integrity" isVerified={breakdown.offer_integrity > 90} detail={`${breakdown.offer_integrity}%`} />
        <VerificationRow label="Candidate Rating" isVerified={breakdown.candidate_rating > 4} detail={`${breakdown.candidate_rating} / 5.0`} />
        <VerificationRow label="Payment Verified" isVerified={breakdown.payment_verified} detail={breakdown.payment_verified ? "Verified" : "Unverified"} />
      </div>

      <div className="mt-8">
        {isVerified ? (
          <p className="text-xs text-emerald-400 font-bold flex items-center gap-2">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
             </svg>
             "Safe to apply. This employer is CoreSetu-verified"
          </p>
        ) : isCaution ? (
          <p className="text-xs text-trustGold font-bold flex items-center gap-2">
            ⚠️ Exercise caution. Limited verification data available.
          </p>
        ) : isOverReview ? (
          <p className="text-xs text-red-400 font-bold flex items-center gap-2 text-balance leading-relaxed">
            🚨 Under review. Multiple reports filed regarding offer retraction.
          </p>
        ) : null}
      </div>
    </div>
  );
};

export default CompanyTrustScoreCard;
