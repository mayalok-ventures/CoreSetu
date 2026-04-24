import { useState } from 'react';
import { FiShield, FiActivity, FiTrendingUp, FiX, FiCheckCircle } from 'react-icons/fi';

interface TrustBadgeProps {
  trustScore: number;
  trustLevel: 'silver' | 'gold' | 'apex';
  compact?: boolean;
}

const levelConfig = {
  silver: { label: 'Starter', color: 'text-stone-500', bg: 'bg-stone-100', border: 'border-stone-200', bar: 'bg-stone-400', ring: 'ring-stone-200' },
  gold: { label: 'Pro', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500', ring: 'ring-amber-200' },
  apex: { label: 'Elite', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500', ring: 'ring-emerald-200' },
};

export default function TrustBadge({ trustScore, trustLevel, compact }: TrustBadgeProps) {
  const [showDetails, setShowDetails] = useState(false);
  const config = levelConfig[trustLevel] || levelConfig.silver;
  const score = Math.min(Math.max(trustScore || 0, 0), 100);

  if (compact) {
    return (
      <button
        onClick={() => setShowDetails(true)}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${config.bg} ${config.color} ${config.border} border transition hover:opacity-80`}
      >
        <FiShield className="w-3 h-3" />
        {score}
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowDetails(true)}
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.color} ${config.border} border transition hover:opacity-80`}
      >
        <FiShield className="w-3.5 h-3.5" />
        Trust {score} · {config.label}
      </button>

      {showDetails && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-[70] p-4" onClick={() => setShowDetails(false)}>
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <h3 className="text-sm font-semibold text-stone-800 flex items-center gap-2">
                <FiShield className={`w-4 h-4 ${config.color}`} /> Trust Score
              </h3>
              <button onClick={() => setShowDetails(false)} className="text-stone-400 hover:text-stone-600">
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              {/* Score Circle */}
              <div className="flex items-center justify-center">
                <div className={`relative w-24 h-24 rounded-full ${config.bg} flex items-center justify-center ring-4 ${config.ring}`}>
                  <div className="text-center">
                    <span className={`text-2xl font-bold ${config.color}`}>{score}</span>
                    <p className="text-[10px] text-stone-400 -mt-0.5">/ 100</p>
                  </div>
                </div>
              </div>

              {/* Level */}
              <div className="text-center">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${config.bg} ${config.color} ${config.border} border`}>
                  {trustLevel === 'silver' ? '🥈' : trustLevel === 'gold' ? '🥇' : '💎'} {config.label} Level
                </span>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                  <span>Progress</span>
                  <span>{score}%</span>
                </div>
                <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${config.bar} transition-all duration-500`} style={{ width: `${score}%` }} />
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center"><FiCheckCircle className="w-4 h-4 text-brand-600" /></div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-stone-700">Profile & Verification</p>
                    <p className="text-[11px] text-stone-400">Completeness + verified signals</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><FiActivity className="w-4 h-4 text-blue-600" /></div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-stone-700">Platform Activity</p>
                    <p className="text-[11px] text-stone-400">Posts, engagement & connections</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center"><FiTrendingUp className="w-4 h-4 text-purple-600" /></div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-stone-700">Consistency & Age</p>
                    <p className="text-[11px] text-stone-400">Account age & behavior patterns</p>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                Based on verification, activity, response quality, and platform behavior.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
