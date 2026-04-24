import React from 'react';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface ProfileTabNavProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

const ProfileTabNav: React.FC<ProfileTabNavProps> = ({ tabs, activeTab, onChange }) => {
  return (
    <div className="bg-surface-dark/50 backdrop-blur-md sticky top-0 z-20 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8 overflow-x-auto py-1 scrollbar-hide">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChange(tab.id)}
                className={`
                  relative py-4 px-1 text-sm font-bold tracking-wide uppercase transition-all whitespace-nowrap
                  ${isActive ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'}
                `}
              >
                <div className="flex items-center gap-2">
                  {tab.icon && <span className="opacity-70">{tab.icon}</span>}
                  {tab.label}
                </div>
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-electric rounded-t-full shadow-[0_0_8px_rgba(0,194,255,0.4)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ProfileTabNav;
