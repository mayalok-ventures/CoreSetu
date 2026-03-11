import React from 'react';
import FollowButton from './FollowButton';
import ConnectButton from './ConnectButton';
import SubscribeButton from './SubscribeButton';

interface RelationshipActionsProps {
    userId: string;
    className?: string;
    showLabels?: boolean;
    onRelationshipChange?: (type: string, status: any) => void;
}

const RelationshipActions: React.FC<RelationshipActionsProps> = ({ 
    userId, 
    className = '', 
    showLabels = true,
    onRelationshipChange 
}) => {
    const handleFollowChange = (isFollowing: boolean) => {
        onRelationshipChange?.('follow', isFollowing);
    };

    const handleConnectChange = (status: 'none' | 'pending' | 'connected') => {
        onRelationshipChange?.('connect', status);
    };

    const handleSubscribeChange = (isSubscribed: boolean) => {
        onRelationshipChange?.('subscribe', isSubscribed);
    };

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            <FollowButton 
                userId={userId} 
                onFollowChange={handleFollowChange}
                className={!showLabels ? 'px-3 py-2' : ''}
            />
            <ConnectButton 
                userId={userId} 
                onConnectChange={handleConnectChange}
                className={!showLabels ? 'px-3 py-2' : ''}
            />
            <SubscribeButton 
                userId={userId} 
                onSubscribeChange={handleSubscribeChange}
                className={!showLabels ? 'px-3 py-2' : ''}
            />
        </div>
    );
};

export default RelationshipActions;
