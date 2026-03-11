import { NextPage } from 'next';
import { useAuth } from '@shared/hooks/useAuth';
import { useNotifications } from '@shared/hooks/useNotifications';
import Layout from '../components/layout/Layout';
import { useRouter } from 'next/router';
import { formatDistanceToNow } from 'date-fns';
import { FiHeart, FiMessageCircle, FiBell, FiCheck, FiUserPlus, FiUserCheck, FiUserX } from 'react-icons/fi';
import { relationshipsApi, RelationshipStatus } from '../lib/relationships';

const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'post_like':
        case 'video_like':
            return <FiHeart className="w-4 h-4 text-accent-500" />;
        case 'post_comment':
        case 'video_comment':
            return <FiMessageCircle className="w-4 h-4 text-brand-500" />;
        case 'connect_request':
        case 'follow_request':
            return <FiUserPlus className="w-4 h-4 text-brand-500" />;
        case 'connect_accepted':
            return <FiUserCheck className="w-4 h-4 text-green-500" />;
        case 'subscribe':
            return <FiBell className="w-4 h-4 text-brand-500" />;
        default:
            return <FiBell className="w-4 h-4 text-stone-400" />;
    }
};

const getNotificationLink = (notification: any): string => {
    if (notification.type?.includes('connect') || notification.type === 'follow_request') return `/profile/${notification.sender?.id}`;
    if (notification.postId) return `/`;
    if (notification.videoId) return `/knowledge/${notification.videoId}`;
    return '/';
};

const NotificationsPage: NextPage = () => {
    const { user, isLoading: authLoading } = useAuth();
    const { notifications, loading, unreadCount, markAsRead, markAllAsRead, refresh } = useNotifications();
    const router = useRouter();

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) {
        router.push('/auth/login');
        return null;
    }

    const handleAcceptConnect = async (notification: any) => {
        try {
            await relationshipsApi.updateRelationship(notification.relationshipId, { status: RelationshipStatus.ACCEPTED });
            await markAsRead(notification.id);
            refresh();
        } catch (error) {
            console.error('Failed to accept connection', error);
        }
    };

    const handleRejectConnect = async (notification: any) => {
        try {
            await relationshipsApi.updateRelationship(notification.relationshipId, { status: RelationshipStatus.REJECTED });
            await markAsRead(notification.id);
            refresh();
        } catch (error) {
            console.error('Failed to reject connection', error);
        }
    };

    const handleNotificationClick = async (notification: any) => {
        if (!notification.read) {
            await markAsRead(notification.id);
        }
        router.push(getNotificationLink(notification));
    };

    return (
        <Layout>
            <div className="max-w-2xl mx-auto px-4 py-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-xl font-bold text-stone-800">Notifications</h1>
                        {unreadCount > 0 && (
                            <p className="text-xs text-stone-500 mt-0.5">{unreadCount} unread</p>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={markAllAsRead}
                            className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-700 font-medium"
                        >
                            <FiCheck className="w-4 h-4" />
                            Mark all read
                        </button>
                    )}
                </div>

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                )}

                {/* Notifications List */}
                {!loading && notifications.length === 0 && (
                    <div className="text-center py-16">
                        <FiBell className="w-16 h-16 mx-auto text-stone-200 mb-4" />
                        <h3 className="text-lg font-medium text-stone-600 mb-1">No notifications yet</h3>
                        <p className="text-sm text-stone-400">When someone interacts with your content, you'll see it here.</p>
                    </div>
                )}

                {!loading && notifications.length > 0 && (
                    <div className="space-y-1">
                        {notifications.map(notification => {
                            const initial = notification.sender.name?.[0]?.toUpperCase() || notification.sender.email[0].toUpperCase();
                            return (
                                <button
                                    key={notification.id}
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`flex items-start gap-3 w-full px-4 py-3 rounded-xl transition text-left ${
                                        notification.read ? 'hover:bg-stone-50' : 'bg-brand-50/50 hover:bg-brand-50'
                                    }`}
                                >
                                    <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 mt-0.5">
                                        {notification.sender.avatar ? (
                                            <img src={notification.sender.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-brand-100 flex items-center justify-center text-sm font-bold text-brand-600">{initial}</div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-stone-700">
                                            <span className="font-semibold text-stone-800">{notification.sender.name || notification.sender.email}</span>
                                            {' '}{notification.message}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            {getNotificationIcon(notification.type)}
                                            <span className="text-xs text-stone-400">{formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}</span>
                                        </div>
                                        {notification.type === 'connect_request' && notification.relationshipId && !notification.read && (
                                            <div className="flex items-center gap-2 mt-2">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleAcceptConnect(notification); }}
                                                    className="px-3 py-1 text-xs font-medium text-white bg-brand-600 rounded-lg hover:bg-brand-700"
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleRejectConnect(notification); }}
                                                    className="px-3 py-1 text-xs font-medium text-stone-600 bg-stone-100 rounded-lg hover:bg-stone-200"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    {!notification.read && (
                                        <div className="w-2.5 h-2.5 rounded-full bg-brand-500 flex-shrink-0 mt-2" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default NotificationsPage;
