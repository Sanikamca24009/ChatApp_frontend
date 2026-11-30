import React, { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChatContext } from '../../context/ChatContext';
import { AuthContext } from '../../context/AuthContext';
import { formatChatTime } from '../lib/utils';
import assets from '../assets/assets';
import toast from 'react-hot-toast';

const STATUS_QUICK_EMOJIS = ['❤️', '😂', '😮', '😢', '👏', '🔥', '🏴‍☠️', '⚔️'];

const BG_GRADIENTS = {
  parchment: 'linear-gradient(135deg, #42301C 0%, #2A1D10 100%)',
  navy: 'linear-gradient(135deg, #0A1E35 0%, #040D18 100%)',
  crimson: 'linear-gradient(135deg, #5C1017 0%, #2A060A 100%)',
  gold: 'linear-gradient(135deg, #7A5C10 0%, #3D2D06 100%)',
  'sea-teal': 'linear-gradient(135deg, #0D403E 0%, #062221 100%)',
};

const FONT_FAMILIES = {
  classic: 'Outfit, sans-serif',
  pirate: 'Cinzel, Georgia, serif',
  typewriter: "'Courier New', Courier, monospace",
};

export const StatusViewerModal = ({
  isOpen,
  onClose,
  initialUserIndex = 0,
  initialStatusIndex = 0,
  usersWithStatuses = [] // array of { user: {...}, statuses: [...], isMe: boolean }
}) => {
  const { authUser } = useContext(AuthContext);
  const {
    recordStatusView,
    deleteStatus,
    replyToStatus,
    getStatusViewers
  } = useContext(ChatContext);

  const [currentUserIndex, setCurrentUserIndex] = useState(initialUserIndex);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(initialStatusIndex);

  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isMuted, setIsMuted] = useState(true);

  // Owner viewer sheet
  const [showViewerSheet, setShowViewerSheet] = useState(false);
  const [viewersList, setViewersList] = useState([]);
  const [viewersLoading, setViewersLoading] = useState(false);
  const [viewersCursor, setViewersCursor] = useState(null);
  const [hasMoreViewers, setHasMoreViewers] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  // Delete confirm
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Touch swipe down tracking
  const touchStartY = useRef(0);
  const videoRef = useRef(null);
  const progressAnimRef = useRef(null);
  const startTimeRef = useRef(0);
  const pausedTimeElapsedRef = useRef(0);
  const durationRef = useRef(5000); // 5s default for image/text

  // Current active user bundle and current status
  const currentBundle = usersWithStatuses[currentUserIndex] || null;
  const currentStatuses = currentBundle?.statuses || [];
  const currentStatus = currentStatuses[currentStatusIndex] || null;
  const isOwner = Boolean(currentBundle?.isMe || (currentStatus && authUser && currentStatus.userId?._id === authUser._id));

  // Sync initial indices when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentUserIndex(Math.max(0, Math.min(initialUserIndex, usersWithStatuses.length - 1)));
      setCurrentStatusIndex(initialStatusIndex);
      setProgress(0);
      pausedTimeElapsedRef.current = 0;
      setShowViewerSheet(false);
      setShowDeleteConfirm(false);
      setReplyText('');
    }
  }, [isOpen, initialUserIndex, initialStatusIndex, usersWithStatuses.length]);

  // Handle status deleted or unblocked events
  useEffect(() => {
    const handleStatusDeletedEvent = (e) => {
      const deletedId = e.detail?.statusId;
      if (currentStatus && currentStatus._id === deletedId) {
        toast('Status was removed', { icon: '🌊' });
        handleNext();
      }
    };
    window.addEventListener('strawchat:statusDeleted', handleStatusDeletedEvent);
    return () => window.removeEventListener('strawchat:statusDeleted', handleStatusDeletedEvent);
  }, [currentStatus]);

  // Record view idempotently when opening another user's status
  useEffect(() => {
    if (isOpen && currentStatus && !isOwner) {
      recordStatusView(currentStatus._id);
    }
  }, [isOpen, currentStatus?._id, isOwner]);

  // Preload next media in background
  useEffect(() => {
    if (!isOpen || !currentStatuses.length) return;
    const nextStatus = currentStatuses[currentStatusIndex + 1];
    if (nextStatus && nextStatus.mediaUrl) {
      if (nextStatus.type === 'image') {
        const img = new Image();
        img.src = nextStatus.mediaUrl;
      }
    }
  }, [isOpen, currentStatusIndex, currentStatuses]);

  // Navigation handlers
  const handleNext = useCallback(() => {
    pausedTimeElapsedRef.current = 0;
    setProgress(0);
    if (currentStatusIndex < currentStatuses.length - 1) {
      setCurrentStatusIndex(prev => prev + 1);
    } else {
      // Advance to next user bundle
      if (currentUserIndex < usersWithStatuses.length - 1) {
        setCurrentUserIndex(prev => prev + 1);
        setCurrentStatusIndex(0);
      } else {
        // All stories completed
        onClose();
      }
    }
  }, [currentStatusIndex, currentStatuses.length, currentUserIndex, usersWithStatuses.length, onClose]);

  const handlePrev = useCallback(() => {
    pausedTimeElapsedRef.current = 0;
    setProgress(0);
    if (currentStatusIndex > 0) {
      setCurrentStatusIndex(prev => prev - 1);
    } else {
      if (currentUserIndex > 0) {
        const prevBundle = usersWithStatuses[currentUserIndex - 1];
        setCurrentUserIndex(prev => prev - 1);
        setCurrentStatusIndex(Math.max(0, (prevBundle?.statuses?.length || 1) - 1));
      }
    }
  }, [currentStatusIndex, currentUserIndex, usersWithStatuses]);

  // Progress timer loop
  useEffect(() => {
    if (!isOpen || !currentStatus || isPaused || showViewerSheet || showDeleteConfirm) {
      if (progressAnimRef.current) cancelAnimationFrame(progressAnimRef.current);
      return;
    }

    let defaultDuration = 5000;
    if (currentStatus.type === 'video') {
      const v = videoRef.current;
      if (v && !isNaN(v.duration) && v.duration > 0) {
        defaultDuration = v.duration * 1000;
      } else {
        defaultDuration = 10000;
      }
    }
    durationRef.current = defaultDuration;

    startTimeRef.current = performance.now() - pausedTimeElapsedRef.current;

    const tick = (now) => {
      const elapsed = now - startTimeRef.current;
      pausedTimeElapsedRef.current = elapsed;
      const pct = Math.min(100, (elapsed / durationRef.current) * 100);
      setProgress(pct);

      if (elapsed >= durationRef.current) {
        handleNext();
      } else {
        progressAnimRef.current = requestAnimationFrame(tick);
      }
    };

    progressAnimRef.current = requestAnimationFrame(tick);

    return () => {
      if (progressAnimRef.current) cancelAnimationFrame(progressAnimRef.current);
    };
  }, [isOpen, currentStatus, isPaused, showViewerSheet, showDeleteConfirm, handleNext]);

  // Pause when window/tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        setIsPaused(true);
        if (videoRef.current) videoRef.current.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showViewerSheet) {
          setShowViewerSheet(false);
        } else if (showDeleteConfirm) {
          setShowDeleteConfirm(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showViewerSheet, showDeleteConfirm, handleNext, handlePrev, onClose]);

  // Load viewers list when sheet opens
  const loadViewers = async (cursor = null) => {
    if (!currentStatus || !isOwner) return;
    setViewersLoading(true);
    try {
      const res = await getStatusViewers(currentStatus._id, cursor, 20);
      if (res?.success) {
        if (cursor) {
          setViewersList(prev => [...prev, ...(res.viewers || [])]);
        } else {
          setViewersList(res.viewers || []);
        }
        setViewersCursor(res.nextCursor || null);
        setHasMoreViewers(Boolean(res.hasMore));
      }
    } finally {
      setViewersLoading(false);
    }
  };

  const handleOpenViewerSheet = () => {
    setIsPaused(true);
    setShowViewerSheet(true);
    loadViewers(null);
  };

  // Delete status
  const handleDeleteStatus = async () => {
    if (!currentStatus) return;
    setIsDeleting(true);
    try {
      const res = await deleteStatus(currentStatus._id);
      if (res?.success) {
        setShowDeleteConfirm(false);
        handleNext();
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Reply to status
  const handleSendReply = async (textToSend) => {
    const text = textToSend || replyText;
    if (!text || !text.trim()) return;
    if (!currentStatus) return;

    setIsSendingReply(true);
    try {
      const res = await replyToStatus(currentStatus._id, text.trim());
      if (res?.success) {
        setReplyText('');
      }
    } finally {
      setIsSendingReply(false);
    }
  };

  if (!isOpen || !currentBundle || !currentStatus) return null;

  const currentBgGradient = BG_GRADIENTS[currentStatus.bgColor] || BG_GRADIENTS.navy;
  const currentFontFamily = FONT_FAMILIES[currentStatus.font] || FONT_FAMILIES.classic;
  const creatorUser = currentBundle.user || currentStatus.userId || {};

  return createPortal(
    <div
      className="gl-status-viewer-backdrop"
      onTouchStart={(e) => {
        touchStartY.current = e.touches[0].clientY;
      }}
      onTouchEnd={(e) => {
        const deltaY = e.changedTouches[0].clientY - touchStartY.current;
        if (deltaY > 60) {
          onClose(); // Swipe down to close on mobile
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10005,
        backgroundColor: 'rgba(3, 9, 18, 0.94)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
      }}
    >
      {/* Centered Portrait Panel (Responsive: full width on mobile, max 420px on desktop) */}
      <div
        className="gl-status-viewer-panel"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '430px',
          height: '100%',
          maxHeight: '92vh',
          backgroundColor: '#040B14',
          borderRadius: '18px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 70px rgba(0,0,0,0.9), 0 0 25px rgba(212,167,44,0.2)',
          border: '1.5px solid rgba(212,167,44,0.3)',
        }}
      >
        {/* Top Progress Bars */}
        <div
          style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            right: '10px',
            display: 'flex',
            gap: '4px',
            zIndex: 10,
          }}
        >
          {currentStatuses.map((s, idx) => {
            let widthPct = 0;
            if (idx < currentStatusIndex) widthPct = 100;
            else if (idx === currentStatusIndex) widthPct = progress;

            return (
              <div
                key={s._id || idx}
                style={{
                  flex: 1,
                  height: '3.5px',
                  backgroundColor: 'rgba(255, 255, 255, 0.28)',
                  borderRadius: '2px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${widthPct}%`,
                    backgroundColor: '#F2D477',
                    boxShadow: '0 0 4px #F2D477',
                    transition: idx === currentStatusIndex ? 'none' : 'width 0.15s ease',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Top User Info & Controls Header */}
        <div
          style={{
            position: 'absolute',
            top: '18px',
            left: '12px',
            right: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 10,
            padding: '4px 0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <img
              src={creatorUser.profilePic || assets.avatar_icon}
              alt={creatorUser.fullName || 'Pirate'}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: '1.5px solid #D4A72C',
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  color: '#FFF7E6',
                  fontFamily: 'Outfit, sans-serif',
                  textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                }}
              >
                {isOwner ? 'Your Status' : (creatorUser.fullName || 'Pirate')}
              </p>
              <p
                style={{
                  margin: '1px 0 0',
                  fontSize: '0.68rem',
                  color: '#F2D477',
                  opacity: 0.9,
                  textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                }}
              >
                {currentStatus.createdAt ? formatChatTime(currentStatus.createdAt) : 'Just now'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {currentStatus.type === 'video' && (
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.muted = !videoRef.current.muted;
                    setIsMuted(videoRef.current.muted);
                  }
                }}
                style={{
                  background: 'rgba(0,0,0,0.5)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#FFF',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.85rem',
                }}
                title={isMuted ? 'Unmute' : 'Mute'}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
            )}

            {isOwner && (
              <button
                id="delete-status-btn"
                type="button"
                onClick={() => {
                  setIsPaused(true);
                  setShowDeleteConfirm(true);
                }}
                style={{
                  background: 'rgba(239, 68, 68, 0.35)',
                  border: '1px solid rgba(239, 68, 68, 0.6)',
                  color: '#FFF',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.85rem',
                }}
                title="Delete Status"
                aria-label="Delete status"
              >
                🗑️
              </button>
            )}

            <button
              id="close-status-viewer-btn"
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(0,0,0,0.5)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#FFF',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.95rem',
              }}
              title="Close (Esc)"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Status Content Display */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            background: currentStatus.type === 'text' ? currentBgGradient : '#030912',
            overflow: 'hidden',
          }}
          onMouseDown={() => {
            setIsPaused(true);
            if (videoRef.current) videoRef.current.pause();
          }}
          onMouseUp={() => {
            setIsPaused(false);
            if (videoRef.current) videoRef.current.play();
          }}
          onTouchStart={() => {
            setIsPaused(true);
            if (videoRef.current) videoRef.current.pause();
          }}
          onTouchEnd={() => {
            setIsPaused(false);
            if (videoRef.current) videoRef.current.play();
          }}
        >
          {/* Left tap area (prev) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              width: '30%',
              zIndex: 5,
              cursor: 'pointer',
            }}
            aria-label="Previous status"
          />

          {/* Right tap area (next) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: '30%',
              zIndex: 5,
              cursor: 'pointer',
            }}
            aria-label="Next status"
          />

          {/* Status Body: Text, Image, or Video */}
          {currentStatus.type === 'text' ? (
            <div
              style={{
                fontFamily: currentFontFamily,
                color: '#FFF7E6',
                padding: '36px 28px',
                textAlign: 'center',
                fontSize: (currentStatus.content || currentStatus.text)?.length > 300 ? '1.1rem' : (currentStatus.content || currentStatus.text)?.length > 150 ? '1.3rem' : '1.55rem',
                lineHeight: 1.45,
                wordBreak: 'break-word',
                textShadow: '0 2px 8px rgba(0,0,0,0.7)',
                maxHeight: '80%',
                overflowY: 'auto',
              }}
            >
              {currentStatus.content || currentStatus.text}
            </div>
          ) : currentStatus.type === 'video' ? (
            <video
              ref={videoRef}
              src={currentStatus.mediaUrl}
              autoPlay
              playsInline
              muted={isMuted}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : (
            <img
              src={currentStatus.mediaUrl}
              alt={currentStatus.caption || 'Status photo'}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          )}

          {/* Caption banner if media has caption */}
          {currentStatus.caption && (
            <div
              style={{
                position: 'absolute',
                bottom: isOwner ? '50px' : '70px',
                left: '12px',
                right: '12px',
                backgroundColor: 'rgba(0,0,0,0.7)',
                backdropFilter: 'blur(6px)',
                borderRadius: '10px',
                padding: '8px 14px',
                color: '#FFF7E6',
                fontSize: '0.84rem',
                textAlign: 'center',
                border: '1px solid rgba(212,167,44,0.3)',
                zIndex: 6,
                maxHeight: '80px',
                overflowY: 'auto',
              }}
            >
              {currentStatus.caption}
            </div>
          )}
        </div>

        {/* Bottom Bar: Owner View Count OR Viewer Reply Input */}
        {isOwner ? (
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: 'rgba(6, 17, 31, 0.95)',
              borderTop: '1px solid rgba(212,167,44,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              zIndex: 10,
            }}
            onClick={handleOpenViewerSheet}
          >
            <span style={{ fontSize: '1.1rem' }}>👁️</span>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#F2D477' }}>
              {currentStatus.viewCount || 0} {currentStatus.viewCount === 1 ? 'view' : 'views'}
            </span>
            <span style={{ fontSize: '0.74rem', color: '#BBAA88' }}>(Tap to view pirate list)</span>
          </div>
        ) : (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: 'rgba(6, 17, 31, 0.95)',
              borderTop: '1px solid rgba(212,167,44,0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              zIndex: 10,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Quick Emojis Row */}
            <div style={{ display: 'flex', justifyContent: 'space-around', padding: '2px 0' }}>
              {STATUS_QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  disabled={isSendingReply}
                  onClick={() => handleSendReply(emoji)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '1.25rem',
                    cursor: 'pointer',
                    padding: '3px',
                    transition: 'transform 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.25)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Reply Input */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="status-reply-input"
                type="text"
                value={replyText}
                disabled={isSendingReply}
                onFocus={() => setIsPaused(true)}
                onBlur={() => setIsPaused(false)}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendReply();
                }}
                placeholder={`Reply to ${creatorUser.fullName || 'Pirate'}...`}
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  backgroundColor: 'rgba(3, 9, 18, 0.75)',
                  border: '1px solid rgba(212,167,44,0.3)',
                  borderRadius: '20px',
                  color: '#FFF7E6',
                  fontSize: '0.82rem',
                  outline: 'none',
                }}
              />
              <button
                id="status-send-reply-btn"
                type="button"
                disabled={isSendingReply || !replyText.trim()}
                onClick={() => handleSendReply()}
                style={{
                  padding: '0 14px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: !replyText.trim() ? 'rgba(212,167,44,0.3)' : '#D4A72C',
                  color: '#061426',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: !replyText.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                Send
              </button>
            </div>
          </div>
        )}

        {/* Owner Viewers List Bottom Sheet Modal */}
        {showViewerSheet && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
              backgroundColor: 'rgba(3, 9, 18, 0.95)',
              display: 'flex',
              flexDirection: 'column',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(212,167,44,0.3)', paddingBottom: '10px' }}>
              <div style={{ fontWeight: 800, color: '#F2D477', fontSize: '1rem', fontFamily: 'Cinzel, Georgia, serif' }}>
                👁️ Viewed by ({currentStatus.viewCount || 0})
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowViewerSheet(false);
                  setIsPaused(false);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#D4A72C',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {viewersLoading && viewersList.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#BBAA88', fontSize: '0.8rem', marginTop: '20px' }}>Loading viewers...</p>
              ) : viewersList.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#BBAA88', fontSize: '0.8rem', marginTop: '20px' }}>No views recorded yet</p>
              ) : (
                viewersList.map((vw) => (
                  <div
                    key={vw.viewerId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      backgroundColor: 'rgba(6, 20, 38, 0.7)',
                      borderRadius: '8px',
                      border: '1px solid rgba(212,167,44,0.15)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={vw.profilePic || assets.avatar_icon}
                        alt={vw.fullName}
                        style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#FFF7E6' }}>{vw.fullName}</p>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: '#8E9EAB' }}>
                      {vw.viewedAt ? formatChatTime(vw.viewedAt) : ''}
                    </span>
                  </div>
                ))
              )}

              {hasMoreViewers && (
                <button
                  type="button"
                  disabled={viewersLoading}
                  onClick={() => loadViewers(viewersCursor)}
                  style={{
                    margin: '10px auto',
                    padding: '6px 14px',
                    borderRadius: '6px',
                    background: 'none',
                    border: '1px solid #D4A72C',
                    color: '#F2D477',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                  }}
                >
                  {viewersLoading ? 'Loading more...' : 'Load more'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal Overlay */}
        {showDeleteConfirm && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 35,
              backgroundColor: 'rgba(3, 9, 18, 0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
          >
            <div
              style={{
                backgroundColor: '#0A1E35',
                border: '2px solid #FF5C67',
                borderRadius: '16px',
                padding: '20px',
                maxWidth: '320px',
                textAlign: 'center',
                boxShadow: '0 15px 40px rgba(0,0,0,0.8)',
              }}
            >
              <span style={{ fontSize: '2rem' }}>🗑️</span>
              <h3 style={{ margin: '8px 0', color: '#FFF7E6', fontSize: '1.05rem', fontFamily: 'Cinzel, Georgia, serif' }}>
                Delete this status?
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.76rem', color: '#BBAA88' }}>
                This status update will be removed immediately for all mutual follows.
              </p>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setIsPaused(false);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.2)',
                    backgroundColor: 'transparent',
                    color: '#FFF7E6',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-status-btn"
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteStatus}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#FF5C67',
                    color: '#FFF',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
