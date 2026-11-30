import React, { useState, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChatContext } from '../../context/ChatContext';
import assets from '../assets/assets';
import { isIosSafari, isPushSupported } from '../utils/pushManager';

export const PrivacySettingsModal = ({ isOpen, onClose }) => {
  const {
    blockedUsers,
    fetchBlockedUsers,
    unblockUser,
    privacySettings,
    fetchPrivacySettings,
    updatePrivacySettings,
    pushPermission,
    isPushSubscribed,
    isPushLoading,
    enablePushNotifications,
    disablePushNotifications,
    sendTestNotification,
    checkPushStatus
  } = useContext(ChatContext);

  const [activeTab, setActiveTab] = useState('privacy'); // 'privacy' | 'notifications' | 'blocked'
  const [unblockingId, setUnblockingId] = useState(null);
  const [confirmUnblockTarget, setConfirmUnblockTarget] = useState(null);
  const [filterQuery, setFilterQuery] = useState('');
  const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);
  const [showSoftPrompt, setShowSoftPrompt] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchBlockedUsers();
      fetchPrivacySettings();
      if (checkPushStatus) checkPushStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentPrivacy = privacySettings || {
    lastSeen: 'Everyone',
    profilePic: 'Everyone',
    bio: 'Everyone',
    readReceipts: true,
    appearInSearch: true,
    status: 'Mutual follows',
  };

  const handleToggleSetting = async (key, value) => {
    setIsUpdatingPrivacy(true);
    try {
      await updatePrivacySettings({ [key]: value });
    } finally {
      setIsUpdatingPrivacy(false);
    }
  };

  const filteredBlocked = (blockedUsers || []).filter((u) => {
    if (!filterQuery.trim()) return true;
    return (
      u.fullName?.toLowerCase().includes(filterQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(filterQuery.toLowerCase())
    );
  });

  const handleUnblock = async (user) => {
    setUnblockingId(user._id);
    try {
      await unblockUser(user._id);
      setConfirmUnblockTarget(null);
    } finally {
      setUnblockingId(null);
    }
  };

  return createPortal(
    <div
      className="gl-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-settings-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(3, 9, 18, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="gl-modal-card"
        style={{
          maxWidth: '580px',
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#0A1E35',
          border: '2px solid #D4A72C',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 30px rgba(212,167,44,0.25)',
          overflow: 'hidden',
          color: '#FFF7E6',
          fontFamily: 'Outfit, sans-serif',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 22px 14px',
            borderBottom: '1px solid rgba(212,167,44,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, rgba(212,167,44,0.14) 0%, transparent 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.6rem' }}>🛡️</span>
            <div>
              <h2
                id="privacy-settings-title"
                style={{
                  margin: 0,
                  fontFamily: 'Cinzel, Georgia, serif',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#F2D477',
                  letterSpacing: '0.04em',
                }}
              >
                Fleet Privacy & Security
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#BBAA88' }}>
                Control your grand line presence, read receipts, and blocked pirates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#D4A72C',
              fontSize: '1.3rem',
              cursor: 'pointer',
              padding: '4px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid rgba(212,167,44,0.2)',
            backgroundColor: 'rgba(6,20,38,0.7)',
            padding: '0 16px',
            gap: '8px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            style={{
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'privacy' ? '3px solid #D4A72C' : '3px solid transparent',
              color: activeTab === 'privacy' ? '#F2D477' : '#998866',
              fontWeight: activeTab === 'privacy' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.18s ease',
            }}
          >
            <span>⚓</span> Fleet Privacy
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            style={{
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'notifications' ? '3px solid #D4A72C' : '3px solid transparent',
              color: activeTab === 'notifications' ? '#F2D477' : '#998866',
              fontWeight: activeTab === 'notifications' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.18s ease',
            }}
          >
            <span>🔔</span> Notifications
            {isPushSubscribed && (
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: '#20C997',
                  boxShadow: '0 0 6px #20C997',
                  display: 'inline-block',
                }}
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blocked')}
            style={{
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'blocked' ? '3px solid #D4A72C' : '3px solid transparent',
              color: activeTab === 'blocked' ? '#F2D477' : '#998866',
              fontWeight: activeTab === 'blocked' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.18s ease',
            }}
          >
            <span>🚫</span> Blocked Pirates ({blockedUsers.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeTab === 'privacy' && (
            <>
              {/* Privacy Rules Banner */}
              <div
                style={{
                  backgroundColor: 'rgba(212,167,44,0.08)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  fontSize: '0.78rem',
                  lineHeight: 1.5,
                  color: '#D6BD86',
                }}
              >
                <div style={{ fontWeight: 700, color: '#F2D477', marginBottom: '3px' }}>
                  📜 Admiralty Privacy Law:
                </div>
                Settings sync live across all your tabs. If you hide your last seen, you cannot see other pirates' last seen (reciprocal rule).
              </div>

              {/* Setting 1: Last seen & online */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                      Last seen & online presence
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                      Who can see when you are online or your last seen timestamp
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                    <button
                      type="button"
                      disabled={isUpdatingPrivacy}
                      onClick={() => handleToggleSetting('lastSeen', 'Everyone')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        backgroundColor: currentPrivacy.lastSeen === 'Everyone' ? '#D4A72C' : 'transparent',
                        color: currentPrivacy.lastSeen === 'Everyone' ? '#061426' : '#D6BD86',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Everyone
                    </button>
                    <button
                      type="button"
                      disabled={isUpdatingPrivacy}
                      onClick={() => handleToggleSetting('lastSeen', 'Nobody')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        backgroundColor: currentPrivacy.lastSeen === 'Nobody' ? '#D4A72C' : 'transparent',
                        color: currentPrivacy.lastSeen === 'Nobody' ? '#061426' : '#D6BD86',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Nobody
                    </button>
                  </div>
                </div>
                {currentPrivacy.lastSeen === 'Nobody' && (
                  <div style={{ fontSize: '0.72rem', color: '#F2D477', backgroundColor: 'rgba(212,167,44,0.1)', padding: '6px 10px', borderRadius: '6px' }}>
                    ⚠️ Reciprocal: You cannot see other pirates' last seen or online state while yours is hidden.
                  </div>
                )}
              </div>

              {/* Setting 2: Profile photo */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Profile photo
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                    Who can see your jolly roger avatar photo
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('profilePic', 'Everyone')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.profilePic !== 'Nobody' ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.profilePic !== 'Nobody' ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('profilePic', 'Nobody')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.profilePic === 'Nobody' ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.profilePic === 'Nobody' ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Nobody
                  </button>
                </div>
              </div>

              {/* Setting 3: About (bio) */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    About (bio)
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                    Who can read your personal bio across the seas
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('bio', 'Everyone')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.bio !== 'Nobody' ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.bio !== 'Nobody' ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('bio', 'Nobody')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.bio === 'Nobody' ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.bio === 'Nobody' ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Nobody
                  </button>
                </div>
              </div>

              {/* Setting 4: Read receipts */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Read receipts
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px', maxWidth: '340px' }}>
                    If off, no seen status or timestamps are emitted (ticks stay at delivered). In crews, you won't be in seenBy lists.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('readReceipts', true)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.readReceipts !== false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.readReceipts !== false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('readReceipts', false)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.readReceipts === false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.readReceipts === false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Off
                  </button>
                </div>
              </div>

              {/* Setting 5: Appear in Find Pirates search */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Appear in Find Pirates search
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px', maxWidth: '340px' }}>
                    If off, other pirates cannot find you in search. Existing mutual follows are unaffected.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('appearInSearch', true)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.appearInSearch !== false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.appearInSearch !== false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('appearInSearch', false)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.appearInSearch === false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.appearInSearch === false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Off
                  </button>
                </div>
              </div>

              {/* Setting 6: Who can see my status */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                      Who can see my status
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px', maxWidth: '320px' }}>
                      Choose who can see your 24-hour status stories
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                    <button
                      id="status-privacy-mutual"
                      type="button"
                      disabled={isUpdatingPrivacy}
                      onClick={() => handleToggleSetting('status', 'Mutual follows')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        backgroundColor: (currentPrivacy.status || 'Mutual follows') === 'Mutual follows' ? '#D4A72C' : 'transparent',
                        color: (currentPrivacy.status || 'Mutual follows') === 'Mutual follows' ? '#061426' : '#D6BD86',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Mutual follows
                    </button>
                    <button
                      id="status-privacy-nobody"
                      type="button"
                      disabled={isUpdatingPrivacy}
                      onClick={() => handleToggleSetting('status', 'Nobody')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        backgroundColor: currentPrivacy.status === 'Nobody' ? '#D4A72C' : 'transparent',
                        color: currentPrivacy.status === 'Nobody' ? '#061426' : '#D6BD86',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Nobody
                    </button>
                  </div>
                </div>
                {currentPrivacy.status === 'Nobody' && (
                  <div style={{ fontSize: '0.72rem', color: '#F2D477', backgroundColor: 'rgba(212,167,44,0.1)', padding: '6px 10px', borderRadius: '6px' }}>
                    ⚠️ Nobody will be able to see your 24-hour status updates.
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              {/* Notifications Overview Banner */}
              <div
                style={{
                  backgroundColor: 'rgba(212,167,44,0.08)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  fontSize: '0.78rem',
                  lineHeight: 1.5,
                  color: '#D6BD86',
                }}
              >
                <div style={{ fontWeight: 700, color: '#F2D477', marginBottom: '3px' }}>
                  🔔 Transponder Snail Alerts (Web Push):
                </div>
                Receive instant notifications for direct messages and crew dispatches when StrawChat is backgrounded or when your tab is closed.
              </div>

              {/* iPhone iOS Safari Callout */}
              {isIosSafari() && (
                <div
                  style={{
                    backgroundColor: 'rgba(235,160,54,0.12)',
                    border: '1px solid rgba(235,160,54,0.4)',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    fontSize: '0.76rem',
                    lineHeight: 1.5,
                    color: '#FFE2AA',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#FFB84D', marginBottom: '3px' }}>
                    📱 iPhone Setup Required (iOS 16.4+):
                  </div>
                  Web Push notifications on iPhone require adding StrawChat to your Home Screen. Tap the Share icon (square with arrow) at the bottom of Safari, then select <strong>"Add to Home Screen"</strong>. Once installed, open StrawChat from your Home Screen to enable notifications!
                </div>
              )}

              {/* Status Indicator Card */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Device Push Status
                  </div>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: '12px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor:
                        pushPermission === 'granted' && isPushSubscribed
                          ? 'rgba(32,201,151,0.2)'
                          : pushPermission === 'denied'
                          ? 'rgba(214,69,69,0.2)'
                          : 'rgba(212,167,44,0.15)',
                      color:
                        pushPermission === 'granted' && isPushSubscribed
                          ? '#20C997'
                          : pushPermission === 'denied'
                          ? '#FF7A7A'
                          : '#F2D477',
                      border: `1px solid ${
                        pushPermission === 'granted' && isPushSubscribed
                          ? 'rgba(32,201,151,0.4)'
                          : pushPermission === 'denied'
                          ? 'rgba(214,69,69,0.4)'
                          : 'rgba(212,167,44,0.3)'
                      }`,
                    }}
                  >
                    {!isPushSupported()
                      ? 'Unsupported'
                      : pushPermission === 'granted' && isPushSubscribed
                      ? 'Active & Subscribed'
                      : pushPermission === 'granted'
                      ? 'Permission Granted (Not Subscribed)'
                      : pushPermission === 'denied'
                      ? 'Blocked by Browser'
                      : 'Not Enabled'}
                  </span>
                </div>

                {/* Detailed Status Explanation */}
                <div style={{ fontSize: '0.74rem', color: '#BBAA88', lineHeight: 1.45 }}>
                  {!isPushSupported() ? (
                    <span style={{ color: '#FF7A7A' }}>
                      Web Push is not supported in this browser. Please use Chrome, Edge, Firefox, or Safari on iOS 16.4+ (Home Screen).
                    </span>
                  ) : pushPermission === 'denied' ? (
                    <div>
                      <span style={{ color: '#FF7A7A', fontWeight: 600 }}>Notifications are blocked in your browser settings.</span>
                      <div style={{ marginTop: '4px', color: '#FFF7E6' }}>
                        To re-enable: click the padlock/settings icon in your browser's address bar next to the URL, change "Notifications" to <strong>Allow</strong>, then reload this page.
                      </div>
                    </div>
                  ) : pushPermission === 'granted' && isPushSubscribed ? (
                    <span style={{ color: '#A3D9C9' }}>
                      This browser is actively configured. You will receive notifications when StrawChat is closed or in the background.
                    </span>
                  ) : (
                    <span>
                      Notifications are currently inactive on this device. Click enable below to receive alerts when someone messages you.
                    </span>
                  )}
                </div>
              </div>

              {/* Setting 1: Enable notifications on this device */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Enable notifications on this device
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                    Allow StrawChat to register a background push worker on this browser
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isPushSupported() || isPushLoading || pushPermission === 'denied'}
                  onClick={() => {
                    if (isPushSubscribed) {
                      disablePushNotifications();
                    } else if (pushPermission === 'default') {
                      setShowSoftPrompt(true);
                    } else if (pushPermission === 'granted') {
                      enablePushNotifications();
                    }
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: !isPushSupported() || isPushLoading || pushPermission === 'denied' ? 'not-allowed' : 'pointer',
                    opacity: !isPushSupported() || pushPermission === 'denied' ? 0.5 : 1,
                    backgroundColor: isPushSubscribed ? '#20C997' : '#D4A72C',
                    color: '#061426',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.18s ease',
                  }}
                >
                  {isPushLoading ? (
                    'Processing...'
                  ) : isPushSubscribed ? (
                    '✓ Enabled (Click to Disable)'
                  ) : (
                    'Enable on this Device'
                  )}
                </button>
              </div>

              {/* Setting 2: Show message previews */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Show message previews
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                    Show message sender and content in notifications. When off, alerts only say "New message".
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(3,9,18,0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('pushEnabledPreview', true)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.pushEnabledPreview !== false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.pushEnabledPreview !== false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    On
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPrivacy}
                    onClick={() => handleToggleSetting('pushEnabledPreview', false)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: currentPrivacy.pushEnabledPreview === false ? '#D4A72C' : 'transparent',
                      color: currentPrivacy.pushEnabledPreview === false ? '#061426' : '#D6BD86',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Off
                  </button>
                </div>
              </div>

              {/* Setting 3: Send test notification */}
              <div
                style={{
                  backgroundColor: 'rgba(6,20,38,0.7)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#FFF7E6', fontSize: '0.9rem' }}>
                    Test notifications
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#BBAA88', marginTop: '2px' }}>
                    Dispatch an instant test notification to verify your device setup
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isPushSubscribed}
                  onClick={sendTestNotification}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid rgba(212,167,44,0.4)',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: !isPushSubscribed ? 'not-allowed' : 'pointer',
                    opacity: !isPushSubscribed ? 0.4 : 1,
                    backgroundColor: 'rgba(212,167,44,0.12)',
                    color: '#F2D477',
                    transition: 'all 0.18s ease',
                  }}
                >
                  Send Test Notification 🔔
                </button>
              </div>
            </>
          )}

          {activeTab === 'blocked' && (
            <>
              {/* Block Info Banner */}
              <div
                style={{
                  backgroundColor: 'rgba(212,167,44,0.08)',
                  border: '1px solid rgba(212,167,44,0.25)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  fontSize: '0.78rem',
                  lineHeight: 1.5,
                  color: '#D6BD86',
                }}
              >
                <div style={{ fontWeight: 700, color: '#F2D477', marginBottom: '3px' }}>
                  🚫 Admiralty Protection Rules:
                </div>
                Blocked pirates cannot send you direct messages, call you, react, or see your online presence and bio. Direct chats are hidden from your sidebar. Crew channels are unaffected.
              </div>

              {/* Section: Blocked Pirates */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1rem' }}>🚫</span>
                    <h3
                      style={{
                        margin: 0,
                        fontFamily: 'Cinzel, serif',
                        fontSize: '0.95rem',
                        color: '#FFF7E6',
                        fontWeight: 700,
                      }}
                    >
                      Blocked Pirates ({blockedUsers.length})
                    </h3>
                  </div>
                  {blockedUsers.length > 3 && (
                    <input
                      type="text"
                      placeholder="Filter by name..."
                      value={filterQuery}
                      onChange={(e) => setFilterQuery(e.target.value)}
                      style={{
                        backgroundColor: 'rgba(6,20,38,0.8)',
                        border: '1px solid rgba(212,167,44,0.3)',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '0.75rem',
                        color: '#FFF',
                        outline: 'none',
                        width: '140px',
                      }}
                    />
                  )}
                </div>

                {filteredBlocked.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '36px 16px',
                      backgroundColor: 'rgba(6,20,38,0.5)',
                      borderRadius: '14px',
                      border: '1px dashed rgba(212,167,44,0.25)',
                      color: '#BBAA88',
                      fontSize: '0.85rem',
                    }}
                  >
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🌊</div>
                    <div style={{ fontWeight: 600, color: '#F2D477' }}>
                      {filterQuery.trim() ? 'No matching blocked pirates' : 'No blocked pirates'}
                    </div>
                    <div style={{ fontSize: '0.76rem', marginTop: '4px' }}>
                      {filterQuery.trim()
                        ? 'Try searching with another name or email'
                        : 'Your voyage across the Grand Line is peaceful. Blocked pirates will appear here.'}
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {filteredBlocked.map((user) => (
                      <div
                        key={user._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          backgroundColor: 'rgba(6,20,38,0.7)',
                          border: '1px solid rgba(212,167,44,0.2)',
                          borderRadius: '12px',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <img
                            src={user.profilePic || assets.avatar_icon}
                            alt=""
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '1px solid rgba(212,167,44,0.35)',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: '0.85rem',
                                color: '#FFF7E6',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {user.fullName}
                            </div>
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: '#A09070',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {user.email || 'Grand Line Pirate'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setConfirmUnblockTarget(user)}
                          disabled={unblockingId === user._id}
                          style={{
                            padding: '6px 14px',
                            backgroundColor: 'rgba(212,167,44,0.15)',
                            border: '1px solid #D4A72C',
                            color: '#F2D477',
                            borderRadius: '8px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            flexShrink: 0,
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {unblockingId === user._id ? 'Unblocking...' : 'Unblock'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid rgba(212,167,44,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(6,20,38,0.5)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 20px',
              backgroundColor: '#D4A72C',
              color: '#061426',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        </div>
      </div>

      {/* Confirmation Sub-Modal for Unblock */}
      {confirmUnblockTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10001,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmUnblockTarget(null);
          }}
        >
          <div
            style={{
              maxWidth: '380px',
              width: '100%',
              backgroundColor: '#0A1E35',
              border: '2px solid #D4A72C',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
              color: '#FFF7E6',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '1.3rem' }}>⚓</span>
              <h4 style={{ margin: 0, fontFamily: 'Cinzel, serif', color: '#F2D477', fontSize: '1rem' }}>
                Unblock Pirate?
              </h4>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#BBAA88', lineHeight: 1.4, margin: '8px 0 16px' }}>
              Are you sure you want to unblock <strong style={{ color: '#FFF' }}>{confirmUnblockTarget.fullName}</strong>?
              They will be able to message you, call you, and view your online status again.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setConfirmUnblockTarget(null)}
                style={{
                  padding: '6px 14px',
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(212,167,44,0.4)',
                  color: '#D4A72C',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleUnblock(confirmUnblockTarget)}
                disabled={unblockingId === confirmUnblockTarget._id}
                style={{
                  padding: '6px 16px',
                  backgroundColor: '#D4A72C',
                  border: 'none',
                  color: '#061426',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {unblockingId === confirmUnblockTarget._id ? 'Unblocking...' : 'Yes, Unblock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Soft Prompt Modal Before Browser Prompt */}
      {showSoftPrompt && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 11000,
            backgroundColor: 'rgba(2, 6, 12, 0.88)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              maxWidth: '440px',
              width: '100%',
              backgroundColor: '#0A1E35',
              border: '2px solid #D4A72C',
              borderRadius: '16px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.9), 0 0 35px rgba(212,167,44,0.3)',
              padding: '24px',
              color: '#FFF7E6',
              fontFamily: 'Outfit, sans-serif',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '2.8rem', marginBottom: '12px' }}>🔔</div>
            <h3
              style={{
                margin: '0 0 10px',
                fontFamily: 'Cinzel, Georgia, serif',
                fontSize: '1.2rem',
                fontWeight: 800,
                color: '#F2D477',
              }}
            >
              Enable Transponder Snail Alerts
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: '0.84rem', color: '#D6BD86', lineHeight: 1.55 }}>
              StrawChat uses Web Push so you never miss an urgent crew dispatch or direct message while your tab is closed or backgrounded.
            </p>
            <p style={{ margin: '0 0 22px', fontSize: '0.76rem', color: '#BBAA88', backgroundColor: 'rgba(212,167,44,0.08)', padding: '10px', borderRadius: '8px' }}>
              Your browser will prompt you next. Click <strong>Allow</strong> when requested to complete activation.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setShowSoftPrompt(false)}
                style={{
                  padding: '9px 18px',
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(212,167,44,0.4)',
                  color: '#D4A72C',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Not Now
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSoftPrompt(false);
                  enablePushNotifications();
                }}
                style={{
                  padding: '9px 22px',
                  backgroundColor: '#D4A72C',
                  border: 'none',
                  color: '#061426',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(212,167,44,0.35)',
                }}
              >
                Continue to Browser Prompt 🔔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
