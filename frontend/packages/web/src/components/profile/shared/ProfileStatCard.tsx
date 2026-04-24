import React from 'react';

interface ProfileStatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  variant?: 'gold' | 'cyan' | 'default';
  progress?: number; // 0 to 100 for signal strength
}

const ProfileStatCard: React.FC<ProfileStatCardProps> = ({ 
  label, 
  value, 
  subValue, 
  icon, 
  variant = 'default',
  progress
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'gold':
        return 'border-trustGold/30 bg-trustGold/5 text-trustGold';
      case 'cyan':
        return 'border-electric/30 bg-electric/5 text-electric';
      default:
        return 'border-white/10 bg-white/5 text-text-primary';
    }
  };

  return (
    <div className={`p-4 rounded-xl border flex flex-col justify-between min-w-[200px] hover:bg-white/10 transition-colors cursor-default ${getVariantStyles()}`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-[10px] uppercase tracking-widest font-bold opacity-70">
          {label}
        </span>
        {icon && <div className="opacity-80">{icon}</div>}
      </div>
      
      <div>
        <div className="text-2xl font-bold font-heading leading-tight">
          {value}
        </div>
        {subValue && (
          <div className="text-xs opacity-60 font-medium">
            {subValue}
          </div>
        )}
      </div>

      {progress !== undefined && (
        <div className="mt-3 w-full bg-white/10 h-1 rounded-full overflow-hidden">
          <div 
            className="h-full bg-current transition-all duration-1000 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default ProfileStatCard;
