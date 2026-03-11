import React, { useState, useEffect } from 'react';
import { relationshipsApi, RelationshipType, RelationshipStatus } from '../../lib/relationships';
import { FiUserPlus, FiUserCheck, FiUserX } from 'react-icons/fi';

interface FollowButtonProps {
    userId: string;
    className?: string;
    onFollowChange?: (isFollowing: boolean) => void;
}

const FollowButton: React.FC<FollowButtonProps> = ({ userId, className = '', onFollowChange }) => {
    const [isFollowing, setIsFollowing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [relationshipId, setRelationshipId] = useState<string | null>(null);

    useEffect(() => {
        fetchFollowStatus();
    }, [userId]);

    const fetchFollowStatus = async () => {
        try {
            const response = await relationshipsApi.getRelationshipStatus(userId, RelationshipType.FOLLOW);
            const followStatus = response.statuses.find(s => s.type === RelationshipType.FOLLOW);
            
            if (followStatus && followStatus.status === RelationshipStatus.ACCEPTED) {
                setIsFollowing(true);
                setRelationshipId(followStatus.relationshipId);
            }
        } catch (error) {
            console.error('Error fetching follow status:', error);
        }
    };

    const handleFollow = async () => {
        if (loading) return;
        
        setLoading(true);
        try {
            if (isFollowing && relationshipId) {
                await relationshipsApi.removeRelationship(relationshipId);
                setIsFollowing(false);
                setRelationshipId(null);
                onFollowChange?.(false);
            } else {
                const relationship = await relationshipsApi.followUser(userId);
                setIsFollowing(true);
                setRelationshipId(relationship.id);
                onFollowChange?.(true);
            }
        } catch (error) {
            console.error('Error toggling follow:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleFollow}
            disabled={loading}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                isFollowing
                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    : 'bg-blue-500 text-white hover:bg-blue-600'
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
            {loading ? (
                <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {isFollowing ? 'Unfollowing...' : 'Following...'}
                </>
            ) : (
                <>
                    {isFollowing ? (
                        <>
                            <FiUserCheck className="w-4 h-4" />
                            Following
                        </>
                    ) : (
                        <>
                            <FiUserPlus className="w-4 h-4" />
                            Follow
                        </>
                    )}
                </>
            )}
        </button>
    );
};

export default FollowButton;
