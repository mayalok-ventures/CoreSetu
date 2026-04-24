import React from 'react';
import { CollegeProgramme } from '../../../types/profile.types';

interface ProgrammesTableProps {
  programmes: CollegeProgramme[];
}

const ProgrammesTable: React.FC<ProgrammesTableProps> = ({ programmes }) => {
  if (programmes.length === 0) return null;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-white/10">
            <th className="pb-4 text-[10px] uppercase font-black text-text-muted tracking-widest px-4">Programme</th>
            <th className="pb-4 text-[10px] uppercase font-black text-text-muted tracking-widest px-4">Duration</th>
            <th className="pb-4 text-[10px] uppercase font-black text-text-muted tracking-widest px-4">Fees (yr)</th>
            <th className="pb-4 text-[10px] uppercase font-black text-text-muted tracking-widest px-4">Status</th>
            <th className="pb-4 text-[10px] uppercase font-black text-text-muted tracking-widest px-4 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {programmes.map((prog) => (
            <tr key={prog.id} className="group hover:bg-white/[0.02] transition-colors">
              <td className="py-4 px-4">
                <div className="text-sm font-bold text-text-primary group-hover:text-purple-400 transition-colors">
                  {prog.name}
                </div>
              </td>
              <td className="py-4 px-4">
                <div className="text-xs text-text-muted">{prog.duration_years} Years</div>
              </td>
              <td className="py-4 px-4">
                <div className="text-xs text-text-primary font-medium">₹{prog.fees_per_year_inr?.toLocaleString() || 'N/A'}</div>
              </td>
              <td className="py-4 px-4">
                {prog.is_applications_open ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">
                    Open
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-white/5 text-text-muted text-[10px] font-bold uppercase tracking-wider border border-white/10">
                    Closed
                  </span>
                )}
              </td>
              <td className="py-4 px-4 text-right">
                <button 
                  disabled={!prog.is_applications_open}
                  className="text-[10px] uppercase font-black text-electric hover:underline tracking-widest disabled:opacity-30 disabled:no-underline"
                >
                  Apply Now
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProgrammesTable;
