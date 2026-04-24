import React from 'react';
import Image from 'next/image';

interface PortfolioItem {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string;
  external_url?: string;
  item_type: 'project' | 'post' | 'github' | 'case_study';
  is_pinned?: boolean;
  skills_used: { id: number; name: string }[];
}

interface PortfolioGridProps {
  items: PortfolioItem[];
}

const PortfolioCard: React.FC<{ item: PortfolioItem }> = ({ item }) => {
  return (
    <div className="group bg-surface-raised border border-white/5 rounded-2xl overflow-hidden hover:border-electric/30 transition-all hover:translate-y-[-4px] shadow-lg">
      <div className="relative aspect-video w-full overflow-hidden">
        <Image 
          src={item.thumbnail_url || '/images/project-placeholder.jpg'} 
          alt={item.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {item.is_pinned && (
          <div className="absolute top-3 left-3 px-2 py-1 bg-navy/80 backdrop-blur-md rounded text-[9px] font-black text-electric uppercase tracking-widest flex items-center gap-1 border border-electric/30">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
            Pinned
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[9px] uppercase font-black tracking-widest text-text-muted px-1.5 py-0.5 borer border-white/10 rounded">
            {item.item_type}
          </span>
        </div>
        <h4 className="text-base font-bold text-text-primary mb-2 line-clamp-1 group-hover:text-electric transition-colors">
          {item.title}
        </h4>
        
        <div className="flex flex-wrap gap-1.5 mb-4">
          {item.skills_used.slice(0, 3).map(skill => (
            <span key={skill.id} className="text-[10px] font-medium text-text-muted">
              #{skill.name}
            </span>
          ))}
          {item.skills_used.length > 3 && (
            <span className="text-[10px] font-medium text-text-muted">+{item.skills_used.length - 3}</span>
          )}
        </div>

        <div className="flex items-center justify-between mt-auto">
          {item.external_url && (
            <a 
              href={item.external_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs font-bold text-electric flex items-center gap-1 hover:underline"
            >
              View Project
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

const PortfolioGrid: React.FC<PortfolioGridProps> = ({ items }) => {
  if (items.length === 0) return (
    <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
      <div className="text-text-muted mb-2 font-medium">No portfolio items yet.</div>
      <button className="text-xs font-black uppercase tracking-widest text-electric hover:underline">
        + Add your first project
      </button>
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map(item => (
        <PortfolioCard key={item.id} item={item} />
      ))}
    </div>
  );
};

export default PortfolioGrid;
