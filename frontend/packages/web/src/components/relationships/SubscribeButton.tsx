import React, { useState, useEffect } from 'react';
import { relationshipsApi, RelationshipType, RelationshipStatus } from '../../lib/relationships';
import { FiBell, FiBellOff } from 'react-icons/fi';

interface SubscribeButtonProps {
    userId: string;
    className?: string;
    onSubscribeChange?: (isSubscribed: boolean) => void;
}

const SubscribeButton: React.FC<SubscribeButtonProps> = ({ userId, className = '', onSubscribeChange }) => {
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [relationshipId, setRelationshipId] = useState<string | null>(null);

    useEffect(() => {
        fetchSubscribeStatus();
    }, [userId]);

    const fetchSubscribeStatus = async () => {
        try {
            const response = await relationshipsApi.getRelationshipStatus(userId, RelationshipType.SUBSCRIBE);
            const subscribeStatus = response.statuses.find(s => s.type === RelationshipType.SUBSCRIBE);
            
            if (subscribeStatus && subscribeStatus.status === RelationshipStatus.ACCEPTED) {
                setIsSubscribed(true);
                setRelationshipId(subscribeStatus.relationshipId);
            }
        } catch (error) {
            console.error('Error fetching subscribe status:', error);
        }
    };

    const handleSubscribe = async () => {
        if (loading) return;
        
        setLoading(true);
        try {
            if (isSubscribed && relationshipId) {
                await relationshipsApi.removeRelationship(relationshipId);
                setIsSubscribed(false);
                setRelationshipId(null);
                onSubscribeChange?.(false);
            } else {
                const relationship = await relationshipsApi.subscribeUser(userId);
                setIsSubscribed(true);
                setRelationshipId(relationship.id);
                onSubscribeChange?.(true);
            }
        } catch (error) {
            console.error('Error toggling subscribe:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleSubscribe}
            disabled={loading}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                isSubscribed
                    ? 'bg-purple-500 text-white hover:bg-purple-600'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
            {loading ? (
                <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {isSubscribed ? 'Unsubscribing...' : 'Subscribing...'}
                </>
            ) : (
                <>
                    {isSubscribed ? (
                        <>
                            <FiBell className="w-4 h-4" />
                            Subscribed
                        </>
                    ) : (
                        <>
                            <FiBellOff className="w-4 h-4" />
                            Subscribe
                        </>
                    )}
                </>
            )}
        </button>
    );
};

export default SubscribeButton;
