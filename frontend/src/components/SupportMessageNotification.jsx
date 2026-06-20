import React, { useState, useEffect } from 'react';
import { isAuthenticated, getUserData } from '../utils/auth';

function SupportMessageNotification() {
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);

    const currentUser = getUserData();
    const token = typeof window !== 'undefined'
        ? (localStorage.getItem('userToken') || (localStorage.getItem('userData') ? JSON.parse(localStorage.getItem('userData')).token : null))
        : null;

    useEffect(() => {
        if (isAuthenticated() && token) {
            fetchUnreadCount();
        }
    }, [token]);

    const fetchUnreadCount = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://localhost:5000/api/contact/user/messages', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                // Count messages that have admin replies but user hasn't seen them
                const messagesWithReplies = (data.data || []).filter(message =>
                    message.replies && message.replies.some(reply => reply.senderType === 'admin')
                );
                setUnreadCount(messagesWithReplies.length);
            }
        } catch (error) {
            console.error('Error fetching unread count:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated() || loading) {
        return null;
    }

    return (
        <>
            {unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                    {unreadCount}
                </span>
            )}
        </>
    );
}

export default SupportMessageNotification;
