import React, { useState } from 'react';

interface StrengthItem {
  id: string;
  label: string;
  isComplete: boolean;
  impact: number;
}

interface SignalStrengthBarProps {
  percent: number;
  items: StrengthItem[];
}

const SignalStrengthBar: React.FC<SignalStrengthBarProps> = ({ percent, items }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-surface-raised border border-white/10 rounded-2xl overflow-hidden mb-6">
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex flex-col md:flex-row md:items-center gap-4 hover:bg-white/5 transition-colors text-left"
      >
        <div className="flex-grow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-text-primary">Signal Strength: {percent}%</span>
            <span className="text-[10px] uppercase font-black tracking-widest text-electric">
              {isExpanded ? 'Collapse' : 'How to improve'}
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-electric to-trustGold transition-all duration-1000 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
        <div className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
          <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 animate-slide-up">
          <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 border-t border-white/5 mt-2">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${item.isComplete ? 'bg-electric/20 text-electric' : 'bg-white/5 text-text-muted'}`}>
                    {item.isComplete ? (
                      <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <div className="w-1 h-1 rounded-full bg-current" />
                    )}
                  </div>
                  <span className={`text-xs ${item.isComplete ? 'text-text-primary' : 'text-text-muted'}`}>
                    {item.label}
                  </span>
                </div>
                {!item.isComplete && (
                  <span className="text-[10px] font-bold text-electric">+{item.impact}%</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SignalStrengthBar;
