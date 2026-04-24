import React from 'react';

interface CollegeStatsCardProps {
  placementRate: number;
  avgLpa: number;
  highestLpa: number;
  totalPlacements: number;
}

const CollegeStatsCard: React.FC<CollegeStatsCardProps> = ({ 
  placementRate, 
  avgLpa, 
  highestLpa, 
  totalPlacements 
}) => {
  return (
    <div className="bg-surface-raised border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
      <div className="p-6 bg-purple-600/10 border-b border-purple-500/20">
        <h3 className="text-xs uppercase tracking-[0.2em] font-black text-purple-400 mb-4">Placement Outcomes</h3>
        <div className="text-4xl font-bold font-heading text-text-primary mb-1">{placementRate}%</div>
        <div className="text-[10px] uppercase font-bold text-text-muted">Verified Placement Rate</div>
      </div>
      
      <div className="grid grid-cols-1 divide-y divide-white/5">
        <div className="p-6 flex items-center justify-between">
          <span className="text-xs font-bold text-text-muted uppercase tracking-widest">Avg Package</span>
          <span className="text-xl font-bold text-text-primary font-heading">₹{avgLpa} LPA</span>
        </div>
        <div className="p-6 flex items-center justify-between">
          <span className="text-xs font-bold text-text-muted uppercase tracking-widest">Highest Package</span>
          <span className="text-xl font-bold text-emerald-400 font-heading">₹{highestLpa} LPA</span>
        </div>
        <div className="p-6 flex items-center justify-between">
          <span className="text-xs font-bold text-text-muted uppercase tracking-widest">Via CoreSetu</span>
          <span className="text-xl font-bold text-electric font-heading">{totalPlacements} Hires</span>
        </div>
      </div>

      <div className="p-6 bg-white/5">
        <button className="w-full py-4 rounded-xl bg-purple-600 text-white font-bold text-sm shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:scale-[1.02] transition-transform">
          Apply For Admission
        </button>
      </div>
    </div>
  );
};

export default CollegeStatsCard;
