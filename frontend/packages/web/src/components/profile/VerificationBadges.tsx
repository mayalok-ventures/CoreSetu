import { FiCheck, FiShield, FiMail, FiPhone, FiUser, FiAward, FiBook, FiBriefcase, FiPlay } from 'react-icons/fi';

interface VerificationStatus {
  identity?: boolean;
  email?: boolean;
  phone?: boolean;
  role?: boolean;
  skills?: boolean;
  education?: boolean;
  background?: boolean;
  employer?: boolean;
  institution?: boolean;
  creator?: boolean;
}

interface VerificationBadgesProps {
  verification?: VerificationStatus;
  profileType?: string;
  compact?: boolean;
}

const badgeItems = [
  { key: 'identity', icon: FiUser, label: 'Identity Verified' },
  { key: 'email', icon: FiMail, label: 'Email Verified' },
  { key: 'role', icon: FiShield, label: 'Role Verified' },
  { key: 'skills', icon: FiAward, label: 'Skills Verified' },
  { key: 'education', icon: FiBook, label: 'Education Verified' },
  { key: 'employer', icon: FiBriefcase, label: 'Employer Verified' },
  { key: 'institution', icon: FiBook, label: 'Institution Verified' },
  { key: 'creator', icon: FiPlay, label: 'Creator Verified' },
];

export default function VerificationBadges({ verification, profileType, compact }: VerificationBadgesProps) {
  if (!verification) return null;

  const verified = badgeItems.filter(b => (verification as any)[b.key]);
  if (verified.length === 0) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        {verified.slice(0, 3).map(b => (
          <span key={b.key} className="w-5 h-5 rounded-full bg-brand-50 flex items-center justify-center" title={b.label}>
            <FiCheck className="w-3 h-3 text-brand-600" />
          </span>
        ))}
        {verified.length > 3 && (
          <span className="text-[10px] text-stone-400 ml-0.5">+{verified.length - 3}</span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {verified.map(b => {
        const Icon = b.icon;
        return (
          <span
            key={b.key}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-50 text-brand-700 border border-brand-100"
            title={b.label}
          >
            <Icon className="w-3 h-3" />
            {b.label.replace(' Verified', '')}
            <FiCheck className="w-2.5 h-2.5 text-brand-500" />
          </span>
        );
      })}
    </div>
  );
}
