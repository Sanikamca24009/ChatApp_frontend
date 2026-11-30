import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { ChatContext } from '../../context/ChatContext';
import { AuthContext } from '../../context/AuthContext';
import { formatMessageTime } from '../lib/utils';
import toast from 'react-hot-toast';

export const StarredMessagesModal = ({ isOpen, onClose, filterChatId = null }) => {
    const {
        getStarredMessages, unstarMessage, users, crews,
        setSelectedUser, loadMessagesAround, setTargetJumpMessageId
    } = useContext(ChatContext);
    const { authUser } = useContext(AuthContext);

    const [selectedFilter, setSelectedFilter] = useState(filterChatId || 'all');
    const [starredItems, setStarredItems] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [nextCursor, setNextCursor] = useState(null);
    const abortCtrlRef = useRef(null);

    useEffect(() => {
        if (filterChatId) {
            setSelectedFilter(filterChatId);
        } else {
            setSelectedFilter('all');
        }
    }, [filterChatId, isOpen]);

    const fetchStars = useCallback(async (isInitial = true, cursor = null) => {
        if (abortCtrlRef.current) {
            abortCtrlRef.current.abort();
        }
        abortCtrlRef.current = new AbortController();

        if (isInitial) {
            setIsLoading(true);
        } else {
            setIsLoadingMore(true);
        }

        try {
            const chatId = selectedFilter === 'all' ? null : selectedFilter;
            const res = await getStarredMessages({
                chatId,
                cursor,
                limit: 20,
                signal: abortCtrlRef.current.signal
            });

            if (res.success) {
                if (isInitial) {
                    setStarredItems(res.messages || []);
                } else {
                    setStarredItems(prev => [...prev, ...(res.messages || [])]);
                }
                setHasMore(Boolean(res.hasMore));
                setNextCursor(res.nextCursor || null);
            } else if (res.status === 423) {
                toast.error("This chat is locked. Please unlock it to view starred messages.");
                if (isInitial) setStarredItems([]);
            } else {
                toast.error(res.message || "Failed to load starred messages");
            }
        } catch (err) {
            if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
                toast.error(err.message || "Network error loading stars");
            }
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [selectedFilter, getStarredMessages]);

    useEffect(() => {
        if (isOpen) {
            fetchStars(true);
        }
        return () => {
            if (abortCtrlRef.current) abortCtrlRef.current.abort();
        };
    }, [isOpen, selectedFilter, fetchStars]);

    if (!isOpen) return null;

    const handleUnstar = async (e, item) => {
        e.stopPropagation();
        const res = await unstarMessage(item.messageId);
        if (res.success) {
            setStarredItems(prev => prev.filter(s => s._id !== item._id && s.messageId !== item.messageId));
        }
    };

    const handleJumpToMessage = async (item) => {
        onClose();
        // Determine chat object from users or crews
        let targetChat = null;
        if (item.chat?.isCrew || item.message?.crewId) {
            const crewId = item.chat?._id || item.message?.crewId;
            targetChat = crews.find(c => c._id === crewId) || {
                _id: crewId,
                name: item.chat?.name || "Crew Fleet",
                fullName: item.chat?.name || "Crew Fleet",
                isGroup: true,
                isCrew: true
            };
        } else {
            const otherId = item.chat?._id;
            targetChat = users.find(u => u._id === otherId) || {
                _id: otherId,
                fullName: item.chat?.name || "Pirate",
                profilePic: item.chat?.avatar || "",
                isGroup: false
            };
        }

        setSelectedUser(targetChat);
        await loadMessagesAround(item.messageId, targetChat);
        setTargetJumpMessageId(item.messageId);
    };

    const renderSnippet = (msg) => {
        if (!msg) return <span style={{ color: '#A89260' }}>Message</span>;
        if (msg.isExpired || msg.text === "This message disappeared") {
            return <span style={{ color: '#E74C3C', fontStyle: 'italic' }}>⏱️ This message disappeared</span>;
        }
        if (msg.isDeletedForAll || msg.text === "This message was lost at sea") {
            return <span style={{ color: '#888', fontStyle: 'italic' }}>🚫 This message was lost at sea</span>;
        }
        if (msg.text) {
            return <span>{msg.text.length > 90 ? msg.text.slice(0, 90) + '...' : msg.text}</span>;
        }
        if (msg.messageType === 'audio') {
            return <span>🎤 Voice note ({msg.duration ? `${msg.duration}s` : 'audio'})</span>;
        }
        if (msg.messageType === 'image' || msg.image) {
            return <span>📷 Photo</span>;
        }
        if (msg.messageType === 'video') {
            return <span>🎥 Video</span>;
        }
        if (msg.messageType === 'document') {
            return <span>📄 {msg.fileName || 'Document'}</span>;
        }
        return <span>Message</span>;
    };

    return (
        <div
            className="gl-modal-backdrop"
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(6, 17, 31, 0.75)',
                backdropFilter: 'blur(4px)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
            onClick={onClose}
        >
            <div
                className="gl-starred-modal"
                style={{
                    width: '100%',
                    maxWidth: '560px',
                    maxHeight: '85vh',
                    backgroundColor: '#1E140C',
                    border: '2px solid #D4A72C',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.8), 0 0 20px rgba(212,167,44,0.3)',
                    color: '#FFF7E6',
                    position: 'relative'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div
                    style={{
                        padding: '16px 20px',
                        borderBottom: '1px solid rgba(212,167,44,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'linear-gradient(180deg, rgba(212,167,44,0.15) 0%, rgba(212,167,44,0.02) 100%)'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.4rem', color: '#FFD700' }}>★</span>
                        <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#F5D37B', fontWeight: 700 }}>
                            {filterChatId ? "Starred in this chat" : "Starred Messages"}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#D4A72C',
                            fontSize: '1.2rem',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: '4px'
                        }}
                        aria-label="Close"
                    >
                        ✕
                    </button>
                </div>

                {/* Filter Selector (only if not locked to single chat) */}
                {!filterChatId && (
                    <div style={{ padding: '10px 20px', borderBottom: '1px solid rgba(212,167,44,0.15)', background: 'rgba(0,0,0,0.2)' }}>
                        <select
                            id="starred-chat-filter"
                            value={selectedFilter}
                            onChange={e => setSelectedFilter(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                background: '#120B06',
                                border: '1px solid #D4A72C',
                                borderRadius: '6px',
                                color: '#FFF7E6',
                                fontSize: '0.85rem'
                            }}
                        >
                            <option value="all">All chats</option>
                            <optgroup label="Direct Chats">
                                {users.map(u => (
                                    <option key={u._id} value={u._id}>{u.fullName}</option>
                                ))}
                            </optgroup>
                            <optgroup label="Crews">
                                {crews.map(c => (
                                    <option key={c._id} value={c._id}>{c.name}</option>
                                ))}
                            </optgroup>
                        </select>
                    </div>
                )}

                {/* Content / List */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: '#D4A72C' }}>
                            <span style={{ display: 'inline-block', animation: 'spin 1.5s linear infinite', fontSize: '1.8rem' }}>⚓</span>
                            <p style={{ marginTop: '10px', fontSize: '0.88rem' }}>Retrieving starred treasures...</p>
                        </div>
                    ) : starredItems.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '48px 20px', color: '#A89260' }}>
                            <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '8px' }}>☆</span>
                            <p style={{ fontSize: '0.95rem', fontWeight: 600, color: '#D4A72C', margin: '0 0 4px' }}>
                                No starred messages yet
                            </p>
                            <p style={{ fontSize: '0.8rem', margin: 0 }}>
                                Tap the star icon on any message to keep track of important voyage notes.
                            </p>
                        </div>
                    ) : (
                        starredItems.map((item) => {
                            const isMine = item.message?.senderId === authUser?._id || item.message?.senderId?._id === authUser?._id;
                            const senderLabel = isMine ? 'You' : (item.message?.senderName || 'Pirate');

                            return (
                                <div
                                    key={item._id}
                                    className="gl-starred-item"
                                    onClick={() => handleJumpToMessage(item)}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '6px',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        backgroundColor: '#271B10',
                                        border: '1px solid rgba(212,167,44,0.3)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.borderColor = '#D4A72C'}
                                    onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(212,167,44,0.3)'}
                                >
                                    {/* Top meta row: Chat avatar, name, sender, time, unstar btn */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                            {item.chat?.isCrew ? (
                                                <div style={{
                                                    width: '26px',
                                                    height: '26px',
                                                    borderRadius: '50%',
                                                    background: 'rgba(212,167,44,0.2)',
                                                    border: '1px solid #D4A72C',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '0.75rem',
                                                    flexShrink: 0
                                                }}>
                                                    {item.chat?.avatar || '🏴‍☠️'}
                                                </div>
                                            ) : (
                                                <img
                                                    src={item.chat?.avatar || '/avatar_icon.png'}
                                                    alt=""
                                                    style={{
                                                        width: '26px',
                                                        height: '26px',
                                                        borderRadius: '50%',
                                                        border: '1px solid #D4A72C',
                                                        objectFit: 'cover',
                                                        flexShrink: 0
                                                    }}
                                                />
                                            )}
                                            <span style={{ fontWeight: 600, fontSize: '0.86rem', color: '#F5D37B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {item.chat?.name || "Chat"}
                                            </span>
                                            <span style={{ color: '#A89260', fontSize: '0.78rem' }}>•</span>
                                            <span style={{ color: '#D6BD86', fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {senderLabel}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                            <span style={{ fontSize: '0.74rem', color: '#A89260' }}>
                                                {formatMessageTime(item.message?.createdAt || item.createdAt)}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={(e) => handleUnstar(e, item)}
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    color: '#FFD700',
                                                    cursor: 'pointer',
                                                    fontSize: '1rem',
                                                    padding: '2px 6px',
                                                    borderRadius: '4px'
                                                }}
                                                title="Unstar"
                                                aria-label="Unstar message"
                                            >
                                                ★
                                            </button>
                                        </div>
                                    </div>

                                    {/* Snippet / preview */}
                                    <div style={{
                                        fontSize: '0.84rem',
                                        color: '#E8D5B5',
                                        paddingLeft: '34px',
                                        lineHeight: 1.35,
                                        wordBreak: 'break-word'
                                    }}>
                                        {renderSnippet(item.message)}
                                    </div>
                                </div>
                            );
                        })
                    )}

                    {/* Pagination Button */}
                    {hasMore && !isLoading && (
                        <div style={{ textAlign: 'center', marginTop: '10px' }}>
                            <button
                                type="button"
                                id="load-more-stars-btn"
                                onClick={() => fetchStars(false, nextCursor)}
                                disabled={isLoadingMore}
                                style={{
                                    background: 'rgba(212,167,44,0.15)',
                                    border: '1px solid #D4A72C',
                                    color: '#F5D37B',
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '0.82rem',
                                    fontWeight: 600
                                }}
                            >
                                {isLoadingMore ? "Loading..." : "Load Older Starred Messages"}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
