import React from 'react';

export interface TimelineEvent {
  id: string;
  type: 'trust_score' | 'course' | 'skill' | 'badge' | 'post';
  title: string;
  date: string;
  description: string;
  metadata?: {
    xp?: number;
    tier?: string;
    issuer?: string;
    source?: string;
  };
}

interface CareerTimelineProps {
  events: TimelineEvent[];
}

const CareerTimeline: React.FC<CareerTimelineProps> = ({ events }) => {
  const getIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'trust_score':
        return (
          <div className="w-8 h-8 rounded-full bg-trustGold/20 text-trustGold flex items-center justify-center border border-trustGold/30">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'course':
        return (
          <div className="w-8 h-8 rounded-full bg-electric/20 text-electric flex items-center justify-center border border-electric/30">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l7-3.001c.125-.053.252-.1.379-.14a11.159 11.159 0 01.545 4.574 1 1 0 01-.926.917 8.996 8.996 0 00-4.487 1.632 1.001 1.001 0 01-1.319-.015 8.996 8.996 0 00-3.075-1.63z" />
            </svg>
          </div>
        );
      case 'skill':
        return (
          <div className="w-8 h-8 rounded-full bg-surface-raised text-text-primary flex items-center justify-center border border-white/20">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'badge':
        return (
          <div className="w-8 h-8 rounded-full bg-navy border border-electric/40 text-electric flex items-center justify-center">
             <Image src="/images/icons/badge-seal.png" alt="Badge" width={20} height={20} className="opacity-80" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-surface-raised text-text-muted flex items-center justify-center border border-white/10">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
          </div>
        );
    }
  };

  return (
    <div className="relative pl-8 space-y-12">
      {/* Vertical Timeline Line */}
      <div className="absolute left-[3.5px] top-4 bottom-4 w-px bg-gradient-to-b from-electric/50 via-white/10 to-transparent" />

      {events.map((event) => (
        <div key={event.id} className="relative group">
          {/* Connector Dot */}
          <div className="absolute left-[-32.5px] top-0 z-10">
            {getIcon(event.type)}
          </div>

          <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
              <span className="text-[10px] uppercase tracking-[0.2em] font-black text-text-muted">
                {event.date}
              </span>
              {event.metadata?.xp && (
                <span className="text-[10px] font-black text-trustGold bg-trustGold/10 px-2 py-0.5 rounded ring-1 ring-trustGold/20">
                  +{event.metadata.xp} XP
                </span>
              )}
            </div>
            <h4 className="text-lg font-bold text-text-primary group-hover:text-electric transition-colors">
              {event.title}
            </h4>
            <p className="text-sm text-text-muted mt-1 max-w-2xl leading-relaxed">
              {event.description}
            </p>
            
            {event.metadata?.source && (
              <div className="mt-3 inline-flex items-center gap-2 text-[10px] font-bold text-text-muted uppercase tracking-widest px-2 py-1 rounded bg-white/5 border border-white/5">
                Verification: {event.metadata.source}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CareerTimeline;
