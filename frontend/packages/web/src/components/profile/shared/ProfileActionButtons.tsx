import React from 'react';

interface ProfileActionButtonProps {
  label: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const ProfileActionButton: React.FC<ProfileActionButtonProps> = ({
  label,
  onClick,
  variant = 'primary',
  icon,
  isLoading
}) => {
  const getStyles = () => {
    switch (variant) {
      case 'primary':
        return 'bg-electric hover:bg-electric/90 text-navy font-bold shadow-[0_0_15px_rgba(0,194,255,0.3)]';
      case 'secondary':
        return 'bg-surface-raised hover:bg-white/10 text-text-primary border border-white/10';
      case 'outline':
        return 'border border-electric text-electric hover:bg-electric/10';
      case 'ghost':
        return 'text-text-muted hover:text-text-primary';
      default:
        return '';
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      className={`px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm transition-all active:scale-95 disabled:opacity-50 ${getStyles()}`}
    >
      {isLoading ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        icon
      )}
      {label}
    </button>
  );
};

interface ProfileActionGroupProps {
  children: React.ReactNode;
}

const ProfileActionGroup: React.FC<ProfileActionGroupProps> = ({ children }) => {
  return <div className="flex flex-wrap gap-2">{children}</div>;
};

export default ProfileActionGroup;
