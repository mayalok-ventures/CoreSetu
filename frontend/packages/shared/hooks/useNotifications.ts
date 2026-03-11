import { useState, useEffect, useCallback } from 'react';
import { notificationApi } from '../lib/api-client';
import { Notification } from '../types/notification';

export const useNotifications = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [total, setTotal] = useState(0);

    const loadNotifications = async (page = 1) => {
        setLoading(true);
        try {
            const res = await notificationApi.getNotifications(page);
            setNotifications(res.data.notifications);
            setUnreadCount(res.data.unreadCount);
            setTotal(res.data.total);
        } catch (error) {
            console.error('Failed to load notifications', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchUnreadCount = useCallback(async () => {
        try {
            const res = await notificationApi.getUnreadCount();
            setUnreadCount(res.data.count);
        } catch (error) {
            console.error('Failed to fetch unread count', error);
        }
    }, []);

    const markAsRead = async (notificationId: string) => {
        try {
            await notificationApi.markAsRead(notificationId);
            setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Failed to mark as read', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await notificationApi.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Failed to mark all as read', error);
        }
    };

    useEffect(() => {
        loadNotifications();
    }, []);

    // Poll for unread count every 30 seconds
    useEffect(() => {
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, [fetchUnreadCount]);

    return {
        notifications,
        loading,
        unreadCount,
        total,
        refresh: () => loadNotifications(),
        markAsRead,
        markAllAsRead,
        fetchUnreadCount,
    };
};
