import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import { FiCheckCircle, FiLock, FiClock, FiAlertCircle, FiChevronRight, FiShield } from 'react-icons/fi';

// Types
type VerificationStatus = 'locked' | 'in_progress' | 'completed';
type TrustTier = 'NONE' | 'SILVER' | 'GOLD' | 'APEX';

interface VerificationData {
  identity: { status: VerificationStatus };
  employment: { status: VerificationStatus };
  skill_test: { status: VerificationStatus };
  trust_score: { status: VerificationStatus; score: number; tier: TrustTier };
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Main Page Component
export default function VerificationDashboard() {
  const { data, error, isLoading } = useSWR<VerificationData>(
    '/api/candidate/verification-status/',
    fetcher,
    { refreshInterval: 30000 } // Poll every 30 seconds
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  // Fallback state if API fails
  const vData = data || {
    identity: { status: 'in_progress' as VerificationStatus },
    employment: { status: 'locked' as VerificationStatus },
    skill_test: { status: 'locked' as VerificationStatus },
    trust_score: { status: 'locked' as VerificationStatus, score: 0, tier: 'NONE' as TrustTier }
  };

  return (
    <div className="min-h-screen bg-navy text-text-primary p-6 md:p-12 font-body">
      <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
        <header className="mb-10">
          <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">Trust Profile</h1>
          <p className="text-text-muted">Build your verified professional identity to stand out to premium employers.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8 animate-slide-up">
            <VerificationProgress data={vData} />
            <ActionItems data={vData} />
          </div>
          
          <div className="lg:col-span-1 animate-slide-right">
            <TrustScoreCard score={vData.trust_score.score} tier={vData.trust_score.tier} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component: TrustScoreCard
// ---------------------------------------------------------------------------

function TrustScoreCard({ score, tier }: { score: number; tier: TrustTier }) {
  const [displayScore, setDisplayScore] = useState(0);

  // Animate the score counting up
  useEffect(() => {
    let current = 0;
    const duration = 1500;
    const intervalTime = 20;
    const steps = duration / intervalTime;
    const increment = score / steps;

    const timer = setInterval(() => {
      current += increment;
      if (current >= score) {
        setDisplayScore(score);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.floor(current));
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [score]);

  const tierColors = {
    NONE: 'text-text-muted bg-surface-raised border-surface-raised',
    SILVER: 'text-slate-300 bg-slate-800/50 border-slate-700',
    GOLD: 'text-trustGold bg-trustGold/10 border-trustGold/30',
    APEX: 'text-brand-400 bg-brand-900/30 border-brand-500/50 shadow-[0_0_15px_rgba(45,212,191,0.2)]',
  };

  if (score === 0) {
    return (
      <div className="bg-surface-raised rounded-2xl p-6 border border-navy-800 h-full flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-navy flex items-center justify-center text-brand-500 mb-2">
          <FiShield className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-heading font-bold text-text-primary">Trust Score</h3>
        <p className="text-text-muted text-sm px-4">Complete verification steps to build your Trust Score and unlock premium opportunities.</p>
        <div className="text-5xl font-bold text-navy-100 mt-4 opacity-50">0</div>
        <div className="text-xs text-text-muted uppercase tracking-widest font-semibold mt-2">Unranked</div>
      </div>
    );
  }

  return (
    <div className={`bg-surface-raised rounded-2xl p-6 border relative overflow-hidden h-full flex flex-col items-center justify-center text-center transition-all duration-500 ${tierColors[tier]}`}>
      {tier === 'APEX' && <div className="absolute inset-0 bg-brand-500/5 animate-apex-pulse pointer-events-none"></div>}
      
      <h3 className="text-xl font-heading font-bold text-text-primary mb-2 z-10">Trust Score</h3>
      
      <div className="relative z-10 my-6">
        <svg className="w-48 h-48 transform -rotate-90">
          <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="8" fill="transparent" className="opacity-10" />
          <circle 
            cx="96" cy="96" r="88" 
            stroke="currentColor" 
            strokeWidth="8" 
            fill="transparent" 
            strokeDasharray={2 * Math.PI * 88}
            strokeDashoffset={2 * Math.PI * 88 * (1 - displayScore / 1000)}
            className="transition-all duration-1000 ease-out drop-shadow-md"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="text-5xl font-bold text-text-primary tracking-tighter">{displayScore}</span>
          <span className="text-sm text-text-muted mt-1">/ 1000</span>
        </div>
      </div>

      <div className={`px-6 py-2 rounded-full border text-sm font-bold tracking-widest z-10 ${tierColors[tier]}`}>
        {tier} TIER
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component: VerificationProgress
// ---------------------------------------------------------------------------

function VerificationProgress({ data }: { data: VerificationData }) {
  const steps = [
    { id: 'identity', title: 'Identity Verified', desc: 'Aadhaar & Face Liveness', status: data.identity.status },
    { id: 'employment', title: 'Employment History', desc: 'EPFO Work Records', status: data.employment.status },
    { id: 'skill_test', title: 'Skill Validation', desc: 'AI Simulation or Coding Test', status: data.skill_test.status },
    { id: 'trust_score', title: 'Trust Score Issued', desc: 'Algorithm computes tier', status: data.trust_score.status }
  ];

  return (
    <div className="bg-surface-raised rounded-2xl p-6 md:p-8 border border-navy-800">
      <h2 className="text-xl font-heading font-bold mb-8">Verification Journey</h2>
      
      <div className="relative">
        {/* Connecting Line */}
        <div className="absolute left-6 top-6 bottom-6 w-0.5 bg-navy-800 hidden md:block"></div>

        <div className="space-y-6 md:space-y-0 relative z-10">
          {steps.map((step, index) => {
            const isCompleted = step.status === 'completed';
            const isInProgress = step.status === 'in_progress';
            const isLocked = step.status === 'locked';

            return (
              <div key={step.id} className="relative flex flex-col md:flex-row gap-4 md:gap-6 md:items-center">
                {/* Visual Indicator */}
                <div className="flex-shrink-0 flex items-center z-10">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors duration-300 bg-surface-raised
                    ${isCompleted ? 'border-brand-500 text-brand-500' : ''}
                    ${isInProgress ? 'border-electric-500 text-electric-500' : ''}
                    ${isLocked ? 'border-navy-800 text-navy-100' : ''}
                  `}>
                    {isCompleted && <FiCheckCircle className="w-5 h-5" />}
                    {isInProgress && <FiClock className="w-5 h-5 animate-pulse" />}
                    {isLocked && <FiLock className="w-5 h-5" />}
                  </div>
                </div>

                {/* Content */}
                <div className={`flex-1 p-4 rounded-xl border transition-all duration-300
                  ${isCompleted ? 'bg-navy/50 border-brand-500/30' : ''}
                  ${isInProgress ? 'bg-electric-900/10 border-electric-500/50 shadow-[0_0_15px_rgba(0,194,255,0.1)]' : ''}
                  ${isLocked ? 'bg-navy/30 border-navy-800 opacity-60' : ''}
                `}>
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className={`font-semibold text-lg ${isLocked ? 'text-text-muted' : 'text-text-primary'}`}>
                        {index + 1}. {step.title}
                      </h4>
                      <p className="text-sm text-text-muted mt-1">{step.desc}</p>
                    </div>
                    
                    {isInProgress && (
                      <span className="text-xs font-bold uppercase tracking-wider text-electric-500 bg-electric-500/10 px-3 py-1 rounded-full">
                        In Progress
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component: ActionItems
// ---------------------------------------------------------------------------

function ActionItems({ data }: { data: VerificationData }) {
  const getNextAction = () => {
    if (data.identity.status === 'in_progress') {
      return {
        title: 'Verify Your Identity',
        why: 'Required to unlock all other verification steps and prove you are a real candidate.',
        buttonText: 'Start Aadhaar Flow'
      };
    }
    if (data.employment.status === 'in_progress') {
      return {
        title: 'Link Employment Records',
        why: 'Authenticates your work history directly from government EPFO databases for maximum trust.',
        buttonText: 'Connect EPFO'
      };
    }
    if (data.skill_test.status === 'in_progress') {
      return {
        title: 'Complete Skill Simulation',
        why: 'Validates your practical capabilities through our AI-driven roleplay evaluator.',
        buttonText: 'Take Skill Test'
      };
    }
    return null;
  };

  const action = getNextAction();

  if (!action) return null;

  return (
    <div className="bg-gradient-to-r from-brand-900/40 to-navy rounded-2xl p-6 md:p-8 border border-brand-500/30">
      <h2 className="text-xl font-heading font-bold mb-2">Next Step</h2>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-semibold text-brand-400 mb-1">{action.title}</h3>
          <p className="text-text-muted text-sm leading-relaxed max-w-lg">{action.why}</p>
        </div>
        <button className="whitespace-nowrap px-6 py-3 bg-brand-500 hover:bg-brand-600 text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2 group">
          {action.buttonText}
          <FiChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
