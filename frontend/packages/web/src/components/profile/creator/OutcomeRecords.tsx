import React from 'react';
import { CreatorOutcomeRecord } from '../../../types/profile.types';

interface OutcomeRecordsProps {
  records: CreatorOutcomeRecord[];
}

const OutcomeRecords: React.FC<OutcomeRecordsProps> = ({ records }) => {
  if (records.length === 0) return (
    <div className="py-12 text-center border-2 border-dashed border-white/5 rounded-3xl">
      <p className="text-text-muted font-medium">No outcome records verified yet.</p>
    </div>
  );

  return (
    <div className="space-y-4">
      {records.map((record) => (
        <div 
          key={record.id} 
          className="flex items-center gap-4 p-4 rounded-2xl bg-surface-raised border border-white/5 hover:border-electric/30 transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-electric/10 text-electric flex items-center justify-center border border-electric/20 group-hover:bg-electric group-hover:text-navy transition-all flex-shrink-0">
             <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
               <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l7-3.001c.125-.053.252-.1.379-.14a11.159 11.159 0 01.545 4.574 1 1 0 01-.926.917 8.996 8.996 0 00-4.487 1.632 1.001 1.001 0 01-1.319-.015 8.996 8.996 0 00-3.075-1.63z" />
             </svg>
          </div>
          
          <div className="flex-grow">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-1 mb-1">
              <h4 className="text-sm font-bold text-text-primary">
                Hired as {record.role_title}
              </h4>
              <span className="text-[10px] uppercase tracking-widest font-black text-text-muted">
                {record.hired_month_year}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted font-medium">at {record.company_name}</span>
              {record.is_coresetu_verified && (
                <div className="flex items-center gap-1 text-[9px] font-black uppercase text-emerald-400">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Verified Outcome
                </div>
              )}
            </div>
            {record.source_course_title && (
              <p className="mt-2 text-[10px] text-text-muted italic opacity-70">
                via course: {record.source_course_title}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default OutcomeRecords;
