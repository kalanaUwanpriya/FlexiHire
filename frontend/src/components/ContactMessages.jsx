import React, { useState, useEffect } from 'react';
import { isAuthenticated, getUserData } from '../utils/auth';

function ContactMessages() {
    const [contactMessages, setContactMessages] = useState([]);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [newReply, setNewReply] = useState('');
    const [loading, setLoading] = useState(false);
    const [replying, setReplying] = useState(false);

    const currentUser = getUserData();
    const token = typeof window !== 'undefined'
        ? (localStorage.getItem('userToken') || (localStorage.getItem('userData') ? JSON.parse(localStorage.getItem('userData')).token : null))
        : null;

    useEffect(() => {
        if (isAuthenticated() && token) {
            fetchContactMessages();
        }
    }, [token]);

    const fetchContactMessages = async () => {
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
                setContactMessages(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching contact messages:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleReply = async (e) => {
        e.preventDefault();
        if (!newReply.trim() || !selectedMessage) return;

        setReplying(true);
        try {
            const response = await fetch(`http://localhost:5000/api/contact/user/messages/${selectedMessage._id}/reply`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: newReply })
            });

            const data = await response.json();
            if (data.success) {
                setNewReply('');
                // Refresh the selected message
                setSelectedMessage(data.data);
                // Update the message in the list
                setContactMessages(prev =>
                    prev.map(msg => msg._id === selectedMessage._id ? data.data : msg)
                );
            }
        } catch (error) {
            console.error('Error sending reply:', error);
        } finally {
            setReplying(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'new': return 'bg-red-100 text-red-800';
            case 'replied': return 'bg-blue-100 text-blue-800';
            case 'in-progress': return 'bg-yellow-100 text-yellow-800';
            case 'resolved': return 'bg-green-100 text-green-800';
            case 'closed': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'urgent': return 'bg-red-100 text-red-800';
            case 'high': return 'bg-orange-100 text-orange-800';
            case 'normal': return 'bg-blue-100 text-blue-800';
            case 'low': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    if (!isAuthenticated()) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-20 flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-800 mb-4">Access Denied</h1>
                    <p className="text-gray-600 mb-8">Please log in to view your support messages.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
                    <div className="flex h-full">
                        {/* Messages List Sidebar */}
                        <div className="w-1/3 border-r border-gray-200 flex flex-col">
                            {/* Header */}
                            <div className="p-6 border-b border-gray-200">
                                <h1 className="text-2xl font-bold text-gray-800 mb-2">Support Messages</h1>
                                <p className="text-sm text-gray-600">Your conversations with admin support</p>
                            </div>

                            {/* Messages List */}
                            <div className="flex-1 overflow-y-auto">
                                {loading ? (
                                    <div className="p-8 text-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto"></div>
                                        <p className="text-gray-500 mt-2">Loading messages...</p>
                                    </div>
                                ) : contactMessages.length > 0 ? (
                                    contactMessages.map((message) => (
                                        <div
                                            key={message._id}
                                            onClick={() => setSelectedMessage(message)}
                                            className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${selectedMessage?._id === message._id ? 'bg-yellow-50 border-l-4 border-l-yellow-500' : ''
                                                }`}
                                        >
                                            <div className="flex items-start justify-between mb-2">
                                                <h3 className="text-sm font-semibold text-gray-800 truncate">
                                                    {message.subject}
                                                </h3>
                                                <div className="flex items-center space-x-2">
                                                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(message.status)}`}>
                                                        {message.status.replace('-', ' ')}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(message.priority)}`}>
                                                    {message.priority}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {formatDate(message.createdAt)}
                                                </span>
                                            </div>

                                            <p className="text-xs text-gray-600 mb-1">
                                                Category: {message.category}
                                            </p>

                                            <p className="text-sm text-gray-600 truncate">
                                                {message.message.length > 100 ? message.message.substring(0, 100) + '...' : message.message}
                                            </p>

                                            {/* Show if there are admin replies */}
                                            {message.replies && message.replies.length > 0 && (
                                                <div className="mt-2 flex items-center text-xs text-blue-600">
                                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                                    </svg>
                                                    {message.replies.filter(r => r.senderType === 'admin').length} admin reply(ies)
                                                </div>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-gray-500">
                                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                        </svg>
                                        <p className="text-lg font-medium">No support messages</p>
                                        <p className="text-sm">You haven't sent any support messages yet</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Message Detail Area */}
                        <div className="flex-1 flex flex-col">
                            {selectedMessage ? (
                                <>
                                    {/* Message Header */}
                                    <div className="p-6 border-b border-gray-200 bg-gray-50">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h2 className="text-xl font-bold text-gray-800 mb-2">
                                                    {selectedMessage.subject}
                                                </h2>
                                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                    <span>Category: {selectedMessage.category}</span>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(selectedMessage.priority)}`}>
                                                        {selectedMessage.priority} priority
                                                    </span>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedMessage.status)}`}>
                                                        {selectedMessage.status.replace('-', ' ')}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    Sent on {formatDate(selectedMessage.createdAt)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Conversation Thread */}
                                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                                        {/* Original Message */}
                                        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                                            <div className="flex items-center mb-2">
                                                <div className="bg-blue-100 p-2 rounded-full mr-3">
                                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <h4 className="font-semibold text-gray-800">You</h4>
                                                    <p className="text-xs text-gray-500">{formatDate(selectedMessage.createdAt)}</p>
                                                </div>
                                            </div>
                                            <p className="text-gray-700 whitespace-pre-wrap">{selectedMessage.message}</p>
                                        </div>

                                        {/* Admin Replies */}
                                        {selectedMessage.replies && selectedMessage.replies.length > 0 && (
                                            selectedMessage.replies.map((reply, index) => (
                                                <div key={index} className={`${reply.senderType === 'admin'
                                                    ? 'bg-green-50 border-l-4 border-green-400'
                                                    : 'bg-gray-50 border-l-4 border-gray-400'
                                                    } p-4 rounded-r-lg`}>
                                                    <div className="flex items-center mb-2">
                                                        <div className={`${reply.senderType === 'admin' ? 'bg-green-100' : 'bg-gray-100'
                                                            } p-2 rounded-full mr-3`}>
                                                            {reply.senderType === 'admin' ? (
                                                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                            ) : (
                                                                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                                </svg>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-semibold text-gray-800">
                                                                {reply.senderType === 'admin' ? 'Admin Support' : 'You'}
                                                            </h4>
                                                            <p className="text-xs text-gray-500">{formatDate(reply.repliedAt)}</p>
                                                        </div>
                                                    </div>
                                                    <p className="text-gray-700 whitespace-pre-wrap">{reply.message}</p>
                                                </div>
                                            ))
                                        )}

                                        {/* No replies yet */}
                                        {(!selectedMessage.replies || selectedMessage.replies.length === 0) && (
                                            <div className="text-center py-8 text-gray-500">
                                                <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <p>Waiting for admin response...</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Reply Form */}
                                    <div className="p-6 border-t border-gray-200 bg-gray-50">
                                        <form onSubmit={handleReply} className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Reply to Admin
                                                </label>
                                                <textarea
                                                    value={newReply}
                                                    onChange={(e) => setNewReply(e.target.value)}
                                                    placeholder="Type your reply..."
                                                    rows={3}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 resize-none"
                                                    disabled={replying}
                                                />
                                            </div>

                                            <div className="flex justify-end">
                                                <button
                                                    type="submit"
                                                    disabled={!newReply.trim() || replying}
                                                    className="bg-blue-500 hover:bg-yellow-400 disabled:bg-gray-300 disabled:cursor-not-allowed text-black px-6 py-2 rounded-lg font-medium transition-colors"
                                                >
                                                    {replying ? 'Sending...' : 'Send Reply'}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-gray-500">
                                    <div className="text-center">
                                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                        </svg>
                                        <p className="text-lg font-medium">Select a message</p>
                                        <p className="text-sm">Choose a support message from the sidebar to view the conversation</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ContactMessages;
