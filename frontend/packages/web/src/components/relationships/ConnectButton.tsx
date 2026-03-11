import React, { useState, useEffect } from 'react';
import { relationshipsApi, RelationshipType, RelationshipStatus } from '../../lib/relationships';
import { FiUserPlus, FiUserCheck, FiClock, FiX } from 'react-icons/fi';

interface ConnectButtonProps {
    userId: string;
    className?: string;
    onConnectChange?: (status: 'none' | 'pending' | 'connected') => void;
}

const ConnectButton: React.FC<ConnectButtonProps> = ({ userId, className = '', onConnectChange }) => {
    const [status, setStatus] = useState<'none' | 'pending' | 'connected'>('none');
    const [loading, setLoading] = useState(false);
    const [relationshipId, setRelationshipId] = useState<string | null>(null);
    const [showMessageModal, setShowMessageModal] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchConnectStatus();
    }, [userId]);

    const fetchConnectStatus = async () => {
        try {
            const response = await relationshipsApi.getRelationshipStatus(userId, RelationshipType.CONNECT);
            const connectStatus = response.statuses.find(s => s.type === RelationshipType.CONNECT);
            
            if (connectStatus) {
                setRelationshipId(connectStatus.relationshipId);
                if (connectStatus.status === RelationshipStatus.PENDING) {
                    setStatus('pending');
                } else if (connectStatus.status === RelationshipStatus.ACCEPTED) {
                    setStatus('connected');
                }
            } else {
                setStatus('none');
            }
        } catch (error) {
            console.error('Error fetching connect status:', error);
        }
    };

    const handleConnect = async () => {
        if (loading) return;
        
        if (status === 'none') {
            setShowMessageModal(true);
            return;
        }

        setLoading(true);
        try {
            if (relationshipId) {
                await relationshipsApi.removeRelationship(relationshipId);
                setStatus('none');
                setRelationshipId(null);
                onConnectChange?.('none');
            }
        } catch (error) {
            console.error('Error removing connection:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async () => {
        if (loading) return;
        
        setLoading(true);
        try {
            const relationship = await relationshipsApi.connectUser(userId, message);
            setStatus('pending');
            setRelationshipId(relationship.id);
            setShowMessageModal(false);
            setMessage('');
            onConnectChange?.('pending');
        } catch (error) {
            console.error('Error sending connection request:', error);
        } finally {
            setLoading(false);
        }
    };

    const getButtonContent = () => {
        if (loading) {
            return (
                <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {status === 'connected' ? 'Removing...' : status === 'pending' ? 'Cancelling...' : 'Sending...'}
                </>
            );
        }

        switch (status) {
            case 'connected':
                return (
                    <>
                        <FiUserCheck className="w-4 h-4" />
                        Connected
                    </>
                );
            case 'pending':
                return (
                    <>
                        <FiClock className="w-4 h-4" />
                        Pending
                    </>
                );
            default:
                return (
                    <>
                        <FiUserPlus className="w-4 h-4" />
                        Connect
                    </>
                );
        }
    };

    const getButtonClasses = () => {
        const baseClasses = 'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors';
        
        if (loading) return `${baseClasses} opacity-50 cursor-not-allowed`;
        
        switch (status) {
            case 'connected':
                return `${baseClasses} bg-green-500 text-white hover:bg-green-600`;
            case 'pending':
                return `${baseClasses} bg-yellow-500 text-white hover:bg-yellow-600`;
            default:
                return `${baseClasses} bg-blue-500 text-white hover:bg-blue-600`;
        }
    };

    return (
        <>
            <button
                onClick={handleConnect}
                disabled={loading}
                className={`${getButtonClasses()} ${className}`}
            >
                {getButtonContent()}
            </button>

            {showMessageModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">Send Connection Request</h3>
                            <button
                                onClick={() => setShowMessageModal(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <FiX className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Message (optional)
                            </label>
                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Add a personal message to your connection request..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                rows={4}
                            />
                        </div>
                        
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowMessageModal(false)}
                                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSendMessage}
                                disabled={loading}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Sending...' : 'Send Request'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ConnectButton;
