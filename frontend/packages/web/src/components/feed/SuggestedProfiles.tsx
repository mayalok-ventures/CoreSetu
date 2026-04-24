import React from 'react';
import { useSuggestedUsers } from '@shared/hooks/useFeedQuery';
import { TrustTier } from '@shared/types/feed';
import { useRouter } from 'next/router';

interface SuggestedProfilesProps {
    onFollow?: (userId: string) => void;
}

function getTrustRingClass(tier?: TrustTier): string {
    switch (tier) {
        case 'gold': return 'trust-ring-gold';
        case 'apex': return 'trust-ring-apex';
        default: return 'trust-ring-silver';
    }
}

const profileTypeLabel: Record<string, string> = {
    jobseeker: 'Candidate',
    company: 'Company',
    college: 'Institution',
    creator: 'Creator',
};

const SuggestedProfiles: React.FC<SuggestedProfilesProps> = ({ onFollow }) => {
    const router = useRouter();
    const { data: users, isLoading } = useSuggestedUsers();

    if (isLoading) {
        return (
            <div className="bg-white rounded-xl border border-stone-200 p-4">
                <h3 className="text-sm font-semibold text-stone-800 mb-3 font-heading">Suggested for You</h3>
                <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full skeleton-shimmer" />
                            <div className="flex-1 space-y-1.5">
                                <div className="w-24 h-3 skeleton-shimmer rounded" />
                                <div className="w-16 h-2.5 skeleton-shimmer rounded" />
                            </div>
                            <div className="w-16 h-7 skeleton-shimmer rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (!users || users.length === 0) return null;

    return (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="px-4 pt-4 pb-2">
                <h3 className="text-sm font-semibold text-stone-800 font-heading">Suggested for You</h3>
            </div>
            <div className="divide-y divide-stone-100">
                {users.slice(0, 5).map((user) => (
                    <div key={user.id} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition">
                        <button
                            onClick={() => router.push(`/profile/${user.id}`)}
                            className={`w-10 h-10 rounded-full overflow-hidden flex-shrink-0 ${getTrustRingClass(user.trustLevel as TrustTier)}`}
                        >
                            {user.avatar ? (
                                <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">
                                    {(user.name?.[0] || user.username?.[0] || 'U').toUpperCase()}
                                </div>
                            )}
                        </button>
                        <div className="flex-1 min-w-0">
                            <button
                                onClick={() => router.push(`/profile/${user.id}`)}
                                className="text-sm font-semibold text-stone-800 truncate block hover:underline"
                            >
                                {user.name || user.username}
                            </button>
                            <p className="text-xs text-stone-400 truncate">
                                {user.headline || profileTypeLabel[user.profileType || ''] || 'Professional'}
                            </p>
                        </div>
                        <button
                            onClick={() => onFollow?.(user.id)}
                            className="text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition flex-shrink-0"
                        >
                            Follow
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SuggestedProfiles;
