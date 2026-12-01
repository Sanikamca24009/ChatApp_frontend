import React, { useContext, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import assets from '../assets/assets';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { ChatContext } from '../../context/ChatContext';
import { formatPresence, formatChatTime, formatMessagePreview } from '../lib/utils';
import toast from 'react-hot-toast';
import ErrorBoundary from './ErrorBoundary';

const PrivacySettingsModal = lazy(() => import('./PrivacySettingsModal').then(m => ({ default: m.PrivacySettingsModal })));
const BlockConfirmModal = lazy(() => import('./BlockConfirmModal').then(m => ({ default: m.BlockConfirmModal })));
const StarredMessagesModal = lazy(() => import('./StarredMessagesModal').then(m => ({ default: m.StarredMessagesModal })));
const StatusComposerModal = lazy(() => import('./StatusComposerModal').then(m => ({ default: m.StatusComposerModal })));
const StatusViewerModal = lazy(() => import('./StatusViewerModal').then(m => ({ default: m.StatusViewerModal })));

/* ── Straw Hat Jolly Roger SVG Emblem ── */
const StrawHatJollyRogerSVG = ({ size = 38 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))' }}
    aria-hidden="true"
  >
    {/* Crossed Bones */}
    <path d="M16 16 L84 84 M84 16 L16 84" stroke="#FFF7E6" strokeWidth="8" strokeLinecap="round" />
    <circle cx="14" cy="12" r="5" fill="#FFF7E6" />
    <circle cx="12" cy="18" r="5" fill="#FFF7E6" />
    <circle cx="86" cy="12" r="5" fill="#FFF7E6" />
    <circle cx="88" cy="18" r="5" fill="#FFF7E6" />
    <circle cx="14" cy="88" r="5" fill="#FFF7E6" />
    <circle cx="12" cy="82" r="5" fill="#FFF7E6" />
    <circle cx="86" cy="88" r="5" fill="#FFF7E6" />
    <circle cx="88" cy="82" r="5" fill="#FFF7E6" />
    {/* Skull Cranium */}
    <ellipse cx="50" cy="54" rx="22" ry="20" fill="#FFF7E6" />
    <path d="M40 68 L40 76 Q50 78 60 76 L60 68 Z" fill="#FFF7E6" />
    {/* Eye holes */}
    <ellipse cx="42" cy="54" rx="5.5" ry="6.5" fill="#0C1B2C" />
    <ellipse cx="58" cy="54" rx="5.5" ry="6.5" fill="#0C1B2C" />
    {/* Nose hole */}
    <path d="M50 60 L48 64 L52 64 Z" fill="#0C1B2C" />
    {/* Teeth */}
    <line x1="45" y1="70" x2="45" y2="76" stroke="#0C1B2C" strokeWidth="1.5" />
    <line x1="50" y1="70" x2="50" y2="76" stroke="#0C1B2C" strokeWidth="1.5" />
    <line x1="55" y1="70" x2="55" y2="76" stroke="#0C1B2C" strokeWidth="1.5" />
    {/* Straw Hat Crown */}
    <path d="M30 38 Q50 20 70 38 Z" fill="#E5B93F" stroke="#B88B22" strokeWidth="1.5" />
    {/* Red Ribbon */}
    <path d="M31 38 Q50 35 69 38 L68 41 Q50 38 32 41 Z" fill="#C72B32" />
    {/* Straw Hat Brim */}
    <ellipse cx="50" cy="41" rx="34" ry="6" fill="#E5B93F" stroke="#B88B22" strokeWidth="1.5" />
  </svg>
);

/* ── Ship's Steering Wheel / Helm SVG ── */
const ShipHelmSVG = ({ size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, opacity: 0.9 }}
    aria-hidden="true"
  >
    <circle cx="50" cy="50" r="32" stroke="#D4A72C" strokeWidth="3" />
    <circle cx="50" cy="50" r="14" stroke="#D4A72C" strokeWidth="2.5" fill="rgba(212,167,44,0.15)" />
    <circle cx="50" cy="50" r="4" fill="#D4A72C" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
      <g key={i} transform={`rotate(${angle} 50 50)`}>
        <line x1="50" y1="14" x2="50" y2="36" stroke="#D4A72C" strokeWidth="2.5" />
        <line x1="50" y1="50" x2="50" y2="50" stroke="#D4A72C" strokeWidth="2.5" />
        <line x1="50" y1="18" x2="50" y2="6" stroke="#D4A72C" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="5" r="2.5" fill="#D4A72C" />
      </g>
    ))}
  </svg>
);

/* ── Brand Logo Header ── */
const BrandLogo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
    <img
      src="/icon.png"
      alt="QuickChat Logo"
      style={{
        width: '42px',
        height: '42px',
        borderRadius: '10px',
        objectFit: 'cover',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.45), 0 0 10px rgba(212, 167, 44, 0.25)',
        border: '1px solid rgba(212, 167, 44, 0.35)',
        flexShrink: 0,
      }}
    />
    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
      <p className="gl-brand-title">QuickChat</p>
      <p className="gl-brand-sub">GRAND LINE</p>
    </div>
  </div>
);

const Sidebar = () => {
  const {
    getUsers, users, allUsers, getAllUsers, toggleFollowUser,
    crews, createCrew, selectedUser, setSelectedUser,
    unseenMessages, setUnseenMessages, lastMessages, typingUsers,
    unreadMentions, setUnreadMentions,
    blockedUsers, blockUser, unblockUser,
    searchGlobal, setTargetJumpMessageId,
    statusFeed,
    chatSettingsMap, unlockedChatTokens, updateChatAction, updateMuteChat, verifyChatPin,
    markAllAsRead
  } = useContext(ChatContext);

  const { logout, onlineUsers, authUser, axios } = useContext(AuthContext);
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState('direct'); // 'crews' | 'direct'
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const [showCreateCrewModal, setShowCreateCrewModal] = useState(false);
  const [showFindPiratesModal, setShowFindPiratesModal] = useState(false);
  const [pirateSearchQuery, setPirateSearchQuery] = useState('');
  const [crewName, setCrewName] = useState('');
  const [selectedCrewmates, setSelectedCrewmates] = useState([]);
  const [crewEmblem, setCrewEmblem] = useState('🏴‍☠️');
  const [isSubmittingCrew, setIsSubmittingCrew] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showStarredModal, setShowStarredModal] = useState(false);
  const [showStatusComposer, setShowStatusComposer] = useState(false);
  const [statusViewerState, setStatusViewerState] = useState({ isOpen: false, userIndex: 0, statusIndex: 0 });
  const [showViewedUpdates, setShowViewedUpdates] = useState(true);
  const [confirmBlockUser, setConfirmBlockUser] = useState(null);
  const [chatContextMenu, setChatContextMenu] = useState(null); // { user, x, y }
  const [showMuteSubmenu, setShowMuteSubmenu] = useState(false);
  const [chatFilter, setChatFilter] = useState('all'); // 'all' | 'unread' | 'favourites'
  const [showArchived, setShowArchived] = useState(false);
  const [pinModalState, setPinModalState] = useState(null); // { chat, mode: 'lock' | 'unlock_open' | 'unlock_remove' }
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isPinSubmitting, setIsPinSubmitting] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(null);
  const [isSelectingChats, setIsSelectingChats] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState([]);
  const [appLockPin, setAppLockPin] = useState('');
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [appLockModalMode, setAppLockModalMode] = useState(null); // 'setup' | 'manage' | 'disable'
  const [appLockInput, setAppLockInput] = useState('');
  const [appLockError, setAppLockError] = useState('');
  const [globalSearchMessages, setGlobalSearchMessages] = useState([]);
  const [isGlobalSearching, setIsGlobalSearching] = useState(false);
  const [globalSearchError, setGlobalSearchError] = useState(null);
  const globalSearchAbortCtrlRef = useRef(null);
  const globalSearchDebounceTimerRef = useRef(null);
  const navigate = useNavigate();

  // Memoized bundles for status viewer modal
  const viewerBundles = React.useMemo(() => {
    const list = [];
    if (statusFeed?.myStatuses?.length > 0) {
      list.push({
        user: authUser,
        statuses: statusFeed.myStatuses,
        isMe: true
      });
    }
    (statusFeed?.users || []).forEach(u => {
      if (u.statuses && u.statuses.length > 0) {
        list.push({
          user: u.user,
          statuses: u.statuses,
          isMe: false
        });
      }
    });
    return list;
  }, [statusFeed, authUser]);

  const unviewedStatusUsers = (statusFeed?.users || []).filter(u => u.hasUnviewed ?? !u.allViewed);
  const viewedStatusUsers = (statusFeed?.users || []).filter(u => !(u.hasUnviewed ?? !u.allViewed));

  // Helper to highlight query matches in snippet
  const renderHighlightedSnippet = (snippet, query) => {
    if (!snippet) return '';
    if (!query) return snippet;
    try {
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const parts = snippet.split(new RegExp(`(${escaped})`, 'gi'));
      return parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className="gl-search-highlight">
            {part}
          </mark>
        ) : (
          part
        )
      );
    } catch {
      return snippet;
    }
  };

  // Debounced global message search (300ms) with AbortController
  useEffect(() => {
    const trimmed = (input || '').trim();
    if (globalSearchDebounceTimerRef.current) {
      clearTimeout(globalSearchDebounceTimerRef.current);
    }
    if (globalSearchAbortCtrlRef.current) {
      globalSearchAbortCtrlRef.current.abort();
    }

    if (trimmed.length < 2) {
      setGlobalSearchMessages([]);
      setIsGlobalSearching(false);
      setGlobalSearchError(null);
      return;
    }

    setIsGlobalSearching(true);
    setGlobalSearchError(null);

    globalSearchDebounceTimerRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      globalSearchAbortCtrlRef.current = abortCtrl;
      try {
        const res = await searchGlobal(trimmed, { signal: abortCtrl.signal, limit: 30 });
        if (res && res.success) {
          setGlobalSearchMessages(res.messages || []);
        } else if (res && res.cancelled) {
          return;
        } else {
          setGlobalSearchMessages([]);
          if (res?.message) setGlobalSearchError(res.message);
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError' || axios?.isCancel?.(err)) {
          return;
        }
        setGlobalSearchError(err.response?.data?.message || 'Search failed');
      } finally {
        setIsGlobalSearching(false);
      }
    }, 300);

    return () => {
      if (globalSearchDebounceTimerRef.current) {
        clearTimeout(globalSearchDebounceTimerRef.current);
      }
    };
  }, [input, searchGlobal]);

  const handleSelectMessageResult = (item) => {
    let targetChat = null;
    if (item.chatType === 'crew') {
      targetChat = crews.find(c => String(c._id) === String(item.chatId));
      if (!targetChat) {
        targetChat = {
          _id: item.chatId,
          fullName: item.chatName,
          flag: item.chatAvatar,
          isCrew: true,
          isGroup: true,
        };
      }
    } else {
      targetChat = users.find(u => String(u._id) === String(item.chatId));
      if (!targetChat) {
        targetChat = {
          _id: item.chatId,
          fullName: item.chatName,
          profilePic: item.chatAvatar,
        };
      }
    }

    handleSelectUser(targetChat);
    setTargetJumpMessageId(item.messageId);
  };

  const handleOpenFindPirates = () => {
    setPirateSearchQuery('');
    getAllUsers();
    setShowFindPiratesModal(true);
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Error logging out:', err);
    }
  };

  const sortByPinAndTime = (list) => {
    return [...list].sort((a, b) => {
      const sA = chatSettingsMap?.[a._id];
      const sB = chatSettingsMap?.[b._id];
      const pinA = Boolean(sA?.isPinned);
      const pinB = Boolean(sB?.isPinned);
      if (pinA !== pinB) return pinA ? -1 : 1;
      if (pinA && pinB) {
        const pTimeA = new Date(sA?.pinnedAt || 0).getTime();
        const pTimeB = new Date(sB?.pinnedAt || 0).getTime();
        if (pTimeA !== pTimeB) return pTimeB - pTimeA;
      }
      const timeA = new Date(lastMessages[a._id]?.createdAt || a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(lastMessages[b._id]?.createdAt || b.updatedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  };

  const applyChatFilter = (list) => {
    return list.filter(item => {
      const s = chatSettingsMap?.[item._id];
      if (chatFilter === 'unread') {
        return (unseenMessages[item._id] > 0) || Boolean(s?.markedUnread);
      }
      if (chatFilter === 'favourites') {
        return Boolean(s?.isFavourite);
      }
      return true;
    });
  };

  const sortedUsers = sortByPinAndTime(users);
  const searchFilteredUsers = input
    ? sortedUsers.filter(u => u.fullName.toLowerCase().includes(input.toLowerCase()))
    : sortedUsers;
  const archivedUsers = searchFilteredUsers.filter(u => Boolean(chatSettingsMap?.[u._id]?.isArchived));
  const filteredUsers = applyChatFilter(
    searchFilteredUsers.filter(u => !chatSettingsMap?.[u._id]?.isArchived)
  );

  const sortedCrews = sortByPinAndTime(crews || []);
  const searchFilteredCrews = input
    ? sortedCrews.filter(c => c.fullName.toLowerCase().includes(input.toLowerCase()))
    : sortedCrews;
  const archivedCrews = searchFilteredCrews.filter(c => Boolean(chatSettingsMap?.[c._id]?.isArchived));
  const filteredCrews = applyChatFilter(
    searchFilteredCrews.filter(c => !chatSettingsMap?.[c._id]?.isArchived)
  );

  useEffect(() => {
    getUsers();
  }, [onlineUsers]);

  const openChatAfterChecks = (item) => {
    setSelectedUser(item);
    setUnseenMessages(prev => ({ ...prev, [item._id]: 0 }));
    if (setUnreadMentions) setUnreadMentions(prev => ({ ...prev, [item._id]: 0 }));
    if (chatSettingsMap?.[item._id]?.markedUnread) {
      updateChatAction(item._id, 'mark_read');
    }
  };

  const appLockPinKey = authUser?._id ? `gl_app_lock_pin_${authUser._id}` : null;
  const appLockLockedKey = authUser?._id ? `gl_app_locked_${authUser._id}` : null;

  useEffect(() => {
    if (!appLockPinKey || typeof window === 'undefined') return;
    const savedPin = localStorage.getItem(appLockPinKey) || '';
    const savedLocked = localStorage.getItem(appLockLockedKey) === 'true';
    setAppLockPin(savedPin);
    setIsAppLocked(Boolean(savedPin && savedLocked));
  }, [appLockPinKey, appLockLockedKey]);

  const toggleSelectChatId = (chatId) => {
    setSelectedChatIds(prev =>
      prev.includes(chatId) ? prev.filter(id => id !== chatId) : [...prev, chatId]
    );
  };

  const handleBulkChatAction = async (action) => {
    if (selectedChatIds.length === 0) return;
    const targets = [...selectedChatIds];
    setSelectedChatIds([]);
    setIsSelectingChats(false);
    for (const chatId of targets) {
      await updateChatAction(chatId, action);
    }
    if (action === 'mark_read') {
      setUnseenMessages(prev => {
        const next = { ...prev };
        targets.forEach(id => { next[id] = 0; });
        return next;
      });
      if (setUnreadMentions) {
        setUnreadMentions(prev => {
          const next = { ...prev };
          targets.forEach(id => { next[id] = 0; });
          return next;
        });
      }
      toast.success(`Marked ${targets.length} chat${targets.length > 1 ? 's' : ''} as read`);
    }
  };

  const handleSelectUser = (item) => {
    if (isSelectingChats) {
      toggleSelectChatId(item._id);
      return;
    }
    const isLocked = Boolean(chatSettingsMap?.[item._id]?.isLocked);
    const hasSessionToken = Boolean(unlockedChatTokens?.[item._id]);
    if (isLocked && !hasSessionToken) {
      setPinInput('');
      setPinError('');
      setPinModalState({ chat: item, mode: 'unlock_open' });
      return;
    }
    openChatAfterChecks(item);
  };

  const handleOpenCreateCrew = () => {
    setCrewName('');
    // By default, select all available users or empty
    setSelectedCrewmates(users.length > 0 ? [users[0]] : []);
    setShowCreateCrewModal(true);
  };

  const toggleCrewmate = (user) => {
    setSelectedCrewmates(prev => {
      const exists = prev.some(u => u._id === user._id);
      if (exists) {
        return prev.filter(u => u._id !== user._id);
      } else {
        return [...prev, user];
      }
    });
  };

  const handleSelectAllCrewmates = () => {
    if (selectedCrewmates.length === users.length) {
      setSelectedCrewmates([]);
    } else {
      setSelectedCrewmates([...users]);
    }
  };

  const handleAssembleCrew = async () => {
    const finalCrewName = crewName.trim() || 'Grand Line Fleet';

    if (selectedCrewmates.length === 0) {
      toast.error('Select at least 1 crewmate to assemble your crew!');
      return;
    }

    setIsSubmittingCrew(true);
    try {
      const captainObj = {
        _id: authUser?._id,
        fullName: authUser?.fullName || 'Captain',
        profilePic: authUser?.profilePic || null,
        role: 'Captain',
      };

      const membersList = [
        captainObj,
        ...selectedCrewmates.map(m => ({
          _id: m._id,
          fullName: m.fullName,
          profilePic: m.profilePic,
          role: 'Crewmate',
        })),
      ];

      await createCrew({
        fullName: finalCrewName,
        name: finalCrewName,
        flag: crewEmblem,
        emblem: crewEmblem,
        captain: captainObj,
        members: membersList,
      });

      setActiveTab('crews');
      toast.success(`Crew "${finalCrewName}" assembled under Captain ${captainObj.fullName}!`, { icon: crewEmblem });
      setShowCreateCrewModal(false);
    } catch (err) {
      console.error('Error assembling crew:', err);
      toast.error('Failed to assemble crew');
    } finally {
      setIsSubmittingCrew(false);
    }
  };

  const userInitial = authUser?.fullName?.trim()?.charAt(0)?.toUpperCase() || '?';
  const displayUserName = authUser?.fullName?.trim() ? authUser.fullName.trim().toUpperCase().split(' ')[0] : 'CAPTAIN';

  return (
    <div className="gl-sidebar">
      {/* ── Top Header Bar ── */}
      <div style={{ padding: '16px 16px 14px', borderBottom: '1.5px solid rgba(212,167,44,0.3)' }}>
        {/* Row 1: Brand Logo & User Profile Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <BrandLogo />

          {/* User profile & 3-dot dropdown trigger */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px' }} ref={menuRef}>
            <button
              id="profile-menu-btn"
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              className="gl-bottle-ui"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
              aria-haspopup="true"
              aria-expanded={menuOpen}
              aria-label="User Profile Menu"
            >
              {/* Glass Bottle Body */}
              <div className="gl-bottle-glass" style={{ padding: '3px 10px 3px 6px' }}>
                <div className="gl-bottle-glare" />
                <div className="gl-bottle-inner-content" style={{ gap: '8px' }}>
                  {/* Circular Avatar */}
                  <div className="gl-bottle-avatar-slot">
                    {authUser?.profilePic ? (
                      <img
                        src={authUser.profilePic}
                        alt={authUser.fullName}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          border: '2px solid #D4A72C',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #8C1821, #C72B32)',
                        border: '2px solid #D4A72C',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: '#FFF7E6',
                        fontFamily: 'Cinzel, serif',
                      }}>
                        {userInitial}
                      </div>
                    )}
                  </div>

                  {/* Username */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                    <span style={{
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#FFF7E6',
                      fontFamily: 'Cinzel, serif',
                      letterSpacing: '0.04em',
                      maxWidth: '70px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {displayUserName}
                    </span>
                    <span style={{ fontSize: '0.62rem', color: '#D6BD86', fontStyle: 'italic' }}>
                      Captain
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottle Neck & Cork */}
              <div className="gl-bottle-neck-wrapper" aria-hidden="true">
                <div className="gl-bottle-neck" style={{ height: '20px', width: '8px' }}>
                  <div className="gl-bottle-collar" style={{ height: '24px' }} />
                </div>
                <div className="gl-bottle-cork" style={{ height: '16px', width: '11px' }}>
                  <span className="gl-cork-notch" />
                </div>
              </div>
            </button>

            <button
              id="sidebar-more-menu-btn"
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              title="Menu"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              aria-label="More options"
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                border: menuOpen ? '1.5px solid #D4A72C' : '1px solid rgba(212,167,44,0.35)',
                background: menuOpen ? 'rgba(212,167,44,0.2)' : 'rgba(10,30,53,0.7)',
                color: '#F2D477',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '1.1rem',
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              ⋮
            </button>

            {/* Profile & Chats Dropdown Menu */}
            {menuOpen && (
              <div
                className="gl-dropdown"
                style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, minWidth: '195px', zIndex: 50 }}
                role="menu"
              >
                <button
                  id="sidebar-new-group-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); handleOpenCreateCrew(); }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  👥 New group
                </button>
                <button
                  id="sidebar-starred-messages-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); setShowStarredModal(true); }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ★ Starred messages
                </button>
                <button
                  id="sidebar-select-chats-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsSelectingChats(prev => !prev);
                    setSelectedChatIds([]);
                  }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ☑️ Select chats
                </button>
                <button
                  id="sidebar-mark-all-read-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={async () => {
                    setMenuOpen(false);
                    await markAllAsRead();
                  }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  💬 Mark all as read
                </button>
                <div className="gl-divider" />
                <button
                  id="sidebar-app-lock-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setAppLockInput('');
                    setAppLockError('');
                    setAppLockModalMode(appLockPin ? 'manage' : 'setup');
                  }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <span>🔒 App lock</span>
                  {appLockPin && <span style={{ fontSize: '0.68rem', color: '#2ecc71', fontWeight: 700 }}>ON</span>}
                </button>
                <button
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); navigate('/profile'); }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ✦ Edit Profile
                </button>
                <button
                  id="sidebar-privacy-settings-btn"
                  type="button"
                  className="gl-dropdown-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); setShowPrivacySettings(true); }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  🛡️ Privacy &amp; Blocked
                </button>
                <div className="gl-divider" />
                <button
                  type="button"
                  className="gl-dropdown-item danger"
                  role="menuitem"
                  onClick={handleLogout}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ↪️ Log out
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Action Buttons (CREATE CREW & FIND PIRATES) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
          <button
            id="create-crew-btn"
            className="gl-create-crew"
            onClick={handleOpenCreateCrew}
            style={{ width: '100%', padding: '9px 6px', fontSize: '0.74rem' }}
            aria-label="Create a new crew"
          >
            <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>+</span>
            <span>CREATE CREW</span>
          </button>
          <button
            id="find-pirates-btn"
            className="gl-find-pirates-btn"
            onClick={handleOpenFindPirates}
            style={{ width: '100%', padding: '9px 6px', fontSize: '0.74rem' }}
            aria-label="Find and follow pirates"
          >
            <span style={{ fontSize: '0.85rem' }}>🔍</span>
            <span>FIND PIRATES</span>
          </button>
        </div>

        {/* Row 3: Search Bar with Steering Helm / Clear button */}
        <div className="gl-search" role="search" style={{ position: 'relative' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            id="search-conversations"
            type="text"
            placeholder="Search conversations & messages..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') setInput('');
            }}
            aria-label="Search conversations and messages"
          />
          {input ? (
            <button
              id="clear-sidebar-search-btn"
              type="button"
              onClick={() => setInput('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#D4A72C',
                cursor: 'pointer',
                padding: 0,
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                flexShrink: 0,
              }}
              aria-label="Clear search"
              title="Clear search (Esc)"
            >
              ✕
            </button>
          ) : (
            <ShipHelmSVG size={20} />
          )}
        </div>
      </div>

      {/* ── Global Search View when input is present ── */}
      {input.trim() ? (
        <>
          {/* Back to Conversations Navigation Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px 6px',
            borderBottom: '1px solid rgba(212,167,44,0.2)',
            background: 'rgba(6, 17, 31, 0.4)'
          }}>
            <button
              id="sidebar-search-back-btn"
              type="button"
              onClick={() => setInput('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#F2D477',
                cursor: 'pointer',
                padding: '0 8px',
                minHeight: '44px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                fontFamily: 'Cinzel, serif',
                fontWeight: 700,
              }}
              aria-label="Back to conversations"
            >
              <span>←</span>
              <span>CONVERSATIONS</span>
            </button>
            <span style={{ fontSize: '0.72rem', color: '#D6BD86', fontStyle: 'italic', paddingRight: '8px' }}>
              Results for "{input.trim()}"
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px' }}>
            {/* Group 1: CHATS */}
            <div className="gl-global-section-header">
              <span>💬 CHATS ({filteredUsers.length + filteredCrews.length})</span>
            </div>

            {filteredUsers.length === 0 && filteredCrews.length === 0 ? (
              <p style={{ color: '#A9A79F', fontSize: '0.76rem', margin: '6px 8px 14px', fontStyle: 'italic' }}>
                No chats matching "{input.trim()}"
              </p>
            ) : (
              <div>
                {/* Matching Pirates */}
                {filteredUsers.map((user, index) => {
                  const isSelected = selectedUser?._id === user._id;
                  const isOnline = onlineUsers.includes(user._id);
                  const unseen = unseenMessages[user._id];
                  const lastMsg = lastMessages[user._id];
                  const timeText = lastMsg?.createdAt ? formatChatTime(lastMsg.createdAt) : null;
                  return (
                    <div
                      key={user._id || index}
                      id={`conv-${user._id}`}
                      className={`gl-conv-card ${isSelected ? 'active' : ''}`}
                      onClick={() => handleSelectUser(user)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Chat with ${user.fullName}`}
                      onKeyDown={e => e.key === 'Enter' && handleSelectUser(user)}
                    >
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <img
                          src={user.profilePic || assets.avatar_icon}
                          alt={user.fullName}
                          className="gl-avatar"
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            border: isSelected ? '2px solid #D4A72C' : '1.5px solid rgba(212,167,44,0.45)',
                          }}
                        />
                        {isOnline && (
                          <span
                            style={{
                              position: 'absolute', bottom: '1px', right: '1px',
                              width: '9px', height: '9px',
                              background: 'var(--online)', borderRadius: '50%',
                              border: '2px solid var(--ocean-darkest)',
                            }}
                          />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <p style={{
                            margin: 0, fontSize: '0.92rem', fontWeight: 700,
                            color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            fontFamily: 'Outfit, sans-serif',
                          }}>
                            {user.fullName}
                          </p>
                          {timeText && (
                            <span style={{ fontSize: '0.68rem', color: '#8E9EAB', fontWeight: 500, flexShrink: 0 }}>
                              {timeText}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '3px' }}>
                          <p style={{
                            margin: 0, fontSize: '0.74rem',
                            color: lastMsg ? '#D6BD86' : 'var(--text-muted)',
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            flex: 1, minWidth: 0,
                          }}>
                            {lastMsg ? formatMessagePreview(lastMsg, authUser?._id, false) : (user.bio?.trim() || "No messages yet")}
                          </p>
                          {unseen > 0 && (
                            <div className="unseen-badge">{unseen > 99 ? '99+' : unseen}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Matching Crews */}
                {filteredCrews.map((crew) => {
                  const isSelected = selectedUser?._id === crew._id;
                  const lastMsg = lastMessages[crew._id];
                  const unseen = unseenMessages[crew._id];
                  const timeText = lastMsg?.createdAt ? formatChatTime(lastMsg.createdAt) : null;
                  return (
                    <div
                      key={crew._id}
                      id={`crew-${crew._id}`}
                      className={`gl-conv-card gl-crew-card ${isSelected ? 'active' : ''}`}
                      onClick={() => handleSelectUser(crew)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Crew ${crew.fullName}`}
                      onKeyDown={e => e.key === 'Enter' && handleSelectUser(crew)}
                    >
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, rgba(140,24,33,0.9), rgba(12,27,44,0.9))',
                        border: isSelected ? '2px solid #F2D477' : '1.5px solid rgba(212,167,44,0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.25rem',
                        flexShrink: 0,
                      }}>
                        {crew.flag || '🏴‍☠️'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <p style={{
                            margin: 0, fontSize: '0.92rem', fontWeight: 700,
                            color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            fontFamily: 'Outfit, sans-serif',
                          }}>
                            {crew.fullName}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                            {timeText && (
                              <span style={{ fontSize: '0.68rem', color: '#8E9EAB', fontWeight: 500 }}>
                                {timeText}
                              </span>
                            )}
                            <span style={{
                              fontSize: '0.62rem',
                              background: 'rgba(212,167,44,0.2)',
                              color: '#F2D477',
                              border: '1px solid rgba(212,167,44,0.4)',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              fontWeight: 700,
                            }}>
                              CREW
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '3px' }}>
                          <p style={{
                            margin: 0, fontSize: '0.74rem',
                            color: lastMsg ? '#D6BD86' : '#C9AA72',
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            flex: 1, minWidth: 0,
                          }}>
                            {lastMsg ? formatMessagePreview(lastMsg, authUser?._id, true) : `${crew.members?.length || 0} Pirates`}
                          </p>
                          {unseen > 0 && (
                            <div className="unseen-badge">{unseen > 99 ? '99+' : unseen}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Group 2: MESSAGES */}
            <div className="gl-global-section-header" style={{ marginTop: '16px' }}>
              <span>📜 MESSAGES ({globalSearchMessages.length})</span>
              {isGlobalSearching && (
                <span style={{ fontSize: '0.68rem', color: '#F2D477' }}>Searching...</span>
              )}
            </div>

            {input.trim().length < 2 ? (
              <p style={{ color: '#A9A79F', fontSize: '0.76rem', margin: '6px 8px 12px', fontStyle: 'italic' }}>
                Type at least 2 characters to search messages...
              </p>
            ) : isGlobalSearching && globalSearchMessages.length === 0 ? (
              <div style={{ padding: '24px 12px', textAlign: 'center', color: '#D4A72C', fontSize: '0.8rem' }}>
                <p style={{ margin: 0 }}>Scanning Grand Line log scrolls...</p>
              </div>
            ) : globalSearchError ? (
              <div style={{ padding: '12px', color: '#E06C75', fontSize: '0.78rem', textAlign: 'center' }}>
                {globalSearchError}
              </div>
            ) : globalSearchMessages.length === 0 ? (
              <p style={{ color: '#A9A79F', fontSize: '0.76rem', margin: '6px 8px 12px', fontStyle: 'italic', textAlign: 'center' }}>
                No messages found matching "{input.trim()}"
              </p>
            ) : (
              <div>
                {globalSearchMessages.map((msg) => {
                  const isCrew = msg.chatType === 'crew';
                  const timeText = msg.createdAt ? formatChatTime(msg.createdAt) : '';
                  return (
                    <div
                      key={msg.messageId}
                      id={`global-msg-${msg.messageId}`}
                      className="gl-global-msg-card"
                      onClick={() => handleSelectMessageResult(msg)}
                      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleSelectMessageResult(msg)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Message in ${msg.chatName}: ${msg.snippet}`}
                    >
                      <div className="gl-global-msg-header">
                        {isCrew ? (
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, rgba(140,24,33,0.9), rgba(12,27,44,0.9))',
                            border: '1px solid #D4A72C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.82rem',
                            flexShrink: 0
                          }}>
                            {msg.chatAvatar || '🏴‍☠️'}
                          </div>
                        ) : (
                          <img
                            src={msg.chatAvatar || assets.avatar_icon}
                            alt={msg.chatName}
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              border: '1px solid #D4A72C',
                              objectFit: 'cover',
                              flexShrink: 0
                            }}
                          />
                        )}
                        <span className="gl-global-msg-chat-name">{msg.chatName}</span>
                        {timeText && <span className="gl-global-msg-time">{timeText}</span>}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '4px', marginTop: '2px' }}>
                        {msg.senderName && (
                          <span className="gl-global-msg-sender">
                            {authUser?.fullName && msg.senderName === authUser.fullName ? 'You' : msg.senderName}:
                          </span>
                        )}
                        <p className="gl-global-msg-snippet" style={{ margin: 0 }}>
                          {renderHighlightedSnippet(msg.snippet, input.trim())}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* ── 24-Hour Status (Stories) Strip ── */}
          <div
            className="gl-status-strip-wrapper"
            style={{
              padding: '10px 12px 10px',
              backgroundColor: 'rgba(5, 14, 26, 0.75)',
              borderBottom: '1px solid rgba(212, 167, 44, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#D4A72C', letterSpacing: '0.04em', fontFamily: 'Cinzel, Georgia, serif' }}>
                LOG STORIES (24H)
              </span>
              {viewedStatusUsers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowViewedUpdates(prev => !prev)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.68rem',
                    color: '#8E9EAB',
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  {showViewedUpdates ? 'Hide viewed' : `Viewed (${viewedStatusUsers.length})`}
                </button>
              )}
            </div>

            <div
              className="gl-status-strip-scroll"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                overflowX: 'auto',
                paddingBottom: '4px',
                scrollbarWidth: 'none',
              }}
            >
              {/* Item: My Status */}
              <div
                id="my-status-item"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                  flexShrink: 0,
                  width: '56px',
                }}
                onClick={() => {
                  if (statusFeed?.myStatuses?.length > 0) {
                    const myIdx = viewerBundles.findIndex(b => b.isMe);
                    if (myIdx >= 0) {
                      setStatusViewerState({ isOpen: true, userIndex: myIdx, statusIndex: 0 });
                    } else {
                      setShowStatusComposer(true);
                    }
                  } else {
                    setShowStatusComposer(true);
                  }
                }}
              >
                <div style={{ position: 'relative', width: '46px', height: '46px' }}>
                  <img
                    src={authUser?.profilePic || assets.avatar_icon}
                    alt="My status"
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: (statusFeed?.myStatuses?.length > 0) ? '2.5px solid #D4A72C' : '1.5px dashed rgba(212,167,44,0.45)',
                      boxShadow: (statusFeed?.myStatuses?.length > 0) ? '0 0 8px rgba(212,167,44,0.4)' : 'none',
                    }}
                  />
                  <div
                    id="add-status-plus-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowStatusComposer(true);
                    }}
                    title="Add status update"
                    style={{
                      position: 'absolute',
                      bottom: '-1px',
                      right: '-1px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: '#D4A72C',
                      color: '#061426',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.85rem',
                      fontWeight: 900,
                      border: '2px solid #061426',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.5)',
                    }}
                  >
                    +
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.68rem',
                    color: '#FFF7E6',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '56px',
                    textAlign: 'center',
                  }}
                >
                  My status
                </span>
              </div>

              {/* Unviewed updates (Gold Ring) */}
              {unviewedStatusUsers.map((item) => {
                const u = item.user;
                return (
                  <div
                    key={u._id}
                    id={`status-user-${u._id}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                      flexShrink: 0,
                      width: '56px',
                    }}
                    onClick={() => {
                      const idx = viewerBundles.findIndex(b => b.user?._id === u._id);
                      if (idx >= 0) {
                        setStatusViewerState({ isOpen: true, userIndex: idx, statusIndex: 0 });
                      }
                    }}
                  >
                    <div style={{ position: 'relative', width: '46px', height: '46px' }}>
                      <img
                        src={u.profilePic || assets.avatar_icon}
                        alt={u.fullName}
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2.5px solid #F2D477',
                          boxShadow: '0 0 10px rgba(242, 212, 119, 0.55)',
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        color: '#FFF7E6',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '56px',
                        textAlign: 'center',
                        fontWeight: 600,
                      }}
                    >
                      {u.fullName?.split(' ')[0] || 'Pirate'}
                    </span>
                  </div>
                );
              })}

              {/* Viewed updates (Grey Ring) */}
              {showViewedUpdates && viewedStatusUsers.map((item) => {
                const u = item.user;
                return (
                  <div
                    key={u._id}
                    id={`status-user-${u._id}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                      flexShrink: 0,
                      width: '56px',
                      opacity: 0.85,
                    }}
                    onClick={() => {
                      const idx = viewerBundles.findIndex(b => b.user?._id === u._id);
                      if (idx >= 0) {
                        setStatusViewerState({ isOpen: true, userIndex: idx, statusIndex: 0 });
                      }
                    }}
                  >
                    <div style={{ position: 'relative', width: '46px', height: '46px' }}>
                      <img
                        src={u.profilePic || assets.avatar_icon}
                        alt={u.fullName}
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2px solid #5A6D80',
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        color: '#8E9EAB',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '56px',
                        textAlign: 'center',
                      }}
                    >
                      {u.fullName?.split(' ')[0] || 'Pirate'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Navigation Tabs: Pirates / Crews ── */}
          <div className="gl-tabs-bar" style={{
        display: 'flex',
        padding: '8px 12px 6px',
        gap: '8px',
        borderBottom: '1px solid rgba(212,167,44,0.2)',
        background: 'rgba(6, 17, 31, 0.4)'
      }}>
        <button
          type="button"
          className={`gl-filter-tab ${activeTab === 'direct' ? 'active' : ''}`}
          onClick={() => setActiveTab('direct')}
        >
          👤 PIRATES ({filteredUsers.length})
        </button>
        <button
          type="button"
          className={`gl-filter-tab ${activeTab === 'crews' ? 'active' : ''}`}
          onClick={() => setActiveTab('crews')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
        >
          <span>🏴‍☠️ CREWS ({filteredCrews.length})</span>
          {Object.values(unreadMentions || {}).some(cnt => cnt > 0) && (
            <span className="gl-mention-badge-small" title="Unread mentions in crews">@</span>
          )}
        </button>
      </div>

      {/* ── Quick Filter Pills: All / Unread / Favourites ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderBottom: '1px solid rgba(212,167,44,0.14)',
        background: 'rgba(6, 17, 31, 0.25)',
      }}>
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'favourites', label: '❤️ Favourites' },
        ].map((pill) => {
          const isActive = chatFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setChatFilter(pill.id)}
              style={{
                padding: '3px 10px',
                borderRadius: '14px',
                border: isActive ? '1px solid #D4A72C' : '1px solid rgba(212,167,44,0.22)',
                background: isActive ? 'rgba(212,167,44,0.22)' : 'rgba(10, 30, 53, 0.5)',
                color: isActive ? '#F5D37B' : '#A9A79F',
                fontSize: '0.7rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* ── Select Chats Bulk Action Bar ── */}
      {isSelectingChats && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          padding: '8px 12px',
          background: 'linear-gradient(90deg, rgba(212,167,44,0.2), rgba(10,30,53,0.92))',
          borderBottom: '1px solid rgba(212,167,44,0.35)',
        }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#F2D477' }}>
            {selectedChatIds.length} selected
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={selectedChatIds.length === 0}
              onClick={() => handleBulkChatAction('archive')}
              style={{
                padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(212,167,44,0.35)',
                background: 'rgba(6,20,38,0.8)', color: '#FFF7E6', fontSize: '0.68rem', fontWeight: 600,
                cursor: selectedChatIds.length ? 'pointer' : 'not-allowed', opacity: selectedChatIds.length ? 1 : 0.5,
              }}
            >
              📥 Archive
            </button>
            <button
              type="button"
              disabled={selectedChatIds.length === 0}
              onClick={() => handleBulkChatAction('pin')}
              style={{
                padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(212,167,44,0.35)',
                background: 'rgba(6,20,38,0.8)', color: '#FFF7E6', fontSize: '0.68rem', fontWeight: 600,
                cursor: selectedChatIds.length ? 'pointer' : 'not-allowed', opacity: selectedChatIds.length ? 1 : 0.5,
              }}
            >
              📌 Pin
            </button>
            <button
              type="button"
              disabled={selectedChatIds.length === 0}
              onClick={() => handleBulkChatAction('mark_read')}
              style={{
                padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(212,167,44,0.35)',
                background: 'rgba(6,20,38,0.8)', color: '#FFF7E6', fontSize: '0.68rem', fontWeight: 600,
                cursor: selectedChatIds.length ? 'pointer' : 'not-allowed', opacity: selectedChatIds.length ? 1 : 0.5,
              }}
            >
              ✓ Read
            </button>
            <button
              type="button"
              onClick={() => { setIsSelectingChats(false); setSelectedChatIds([]); }}
              style={{
                padding: '4px 8px', borderRadius: '6px', border: 'none',
                background: 'rgba(199,43,50,0.25)', color: '#FFD6D6', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ── Conversation List ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px' }}>
        {/* ── Archived Folder Toggle (if any archived in current tab) ── */}
        {((activeTab === 'direct' ? archivedUsers : archivedCrews).length > 0) && (
          <div style={{ marginBottom: '8px' }}>
            <button
              type="button"
              onClick={() => setShowArchived(prev => !prev)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: '10px',
                background: 'rgba(10, 30, 53, 0.7)',
                border: '1px solid rgba(212,167,44,0.25)',
                color: '#F2D477',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>📥 Archived ({(activeTab === 'direct' ? archivedUsers : archivedCrews).length})</span>
              <span style={{ fontSize: '0.72rem', color: '#D6BD86' }}>{showArchived ? '▲ Hide' : '▼ Show'}</span>
            </button>

            {showArchived && (
              <div style={{ marginTop: '6px', paddingLeft: '6px', borderLeft: '2px solid rgba(212,167,44,0.35)' }}>
                {(activeTab === 'direct' ? archivedUsers : archivedCrews).map((item) => {
                  const isSelected = selectedUser?._id === item._id;
                  const s = chatSettingsMap?.[item._id];
                  const lastMsg = lastMessages[item._id];
                  const unseen = unseenMessages[item._id];
                  return (
                    <div
                      key={`arch-${item._id}`}
                      className={`gl-conv-card ${isSelected ? 'active' : ''}`}
                      onClick={() => handleSelectUser(item)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setShowMuteSubmenu(false);
                        setChatContextMenu({ user: item, x: e.clientX, y: e.clientY });
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => e.key === 'Enter' && handleSelectUser(item)}
                      style={{ opacity: 0.88 }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 700, color: '#FFF7E6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {s?.isLocked && '🔒 '}{item.fullName}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem' }}>
                            {s?.isMuted && <span title="Muted">🔇</span>}
                            {s?.isFavourite && <span title="Favourite">❤️</span>}
                            {unseen > 0 && <div className="unseen-badge">{unseen > 99 ? '99+' : unseen}</div>}
                          </div>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#A9A79F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s?.isLocked ? 'Locked chat' : (lastMsg ? formatMessagePreview(lastMsg, authUser?._id, Boolean(item.isGroup)) : 'Archived chat')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── CREWS / GROUPS TAB ── */}
        {activeTab === 'crews' && (
          <div>
            {filteredCrews.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏴‍☠️</div>
                <p className="font-cinzel" style={{ color: '#F2D477', fontSize: '0.82rem', margin: 0, fontWeight: 700 }}>
                  {chatFilter === 'all' ? 'NO CREWS ASSEMBLED YET' : `NO ${chatFilter.toUpperCase()} CREWS`}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.74rem', margin: '4px 0 14px', fontStyle: 'italic' }}>
                  {chatFilter === 'all'
                    ? 'Form a crew to chat with multiple pirates together!'
                    : 'No crews match the selected filter.'}
                </p>
                {chatFilter === 'all' && (
                  <button
                    type="button"
                    className="gl-create-crew"
                    onClick={handleOpenCreateCrew}
                    style={{ maxWidth: '200px', margin: '0 auto', fontSize: '0.75rem', padding: '8px 14px' }}
                  >
                    + ASSEMBLE CREW
                  </button>
                )}
              </div>
            ) : (
              filteredCrews.map((crew) => {
                const isSelected = selectedUser?._id === crew._id;
                const isCaptainOfCrew = crew.captain?._id === authUser?._id;
                const lastMsg = lastMessages[crew._id];
                const unseen = unseenMessages[crew._id];
                const crewSettings = chatSettingsMap?.[crew._id];
                const timeText = lastMsg?.createdAt ? formatChatTime(lastMsg.createdAt) : null;
                const crewTyping = typingUsers[crew._id];
                const isCrewTyping = Boolean(crewTyping && crewTyping.length > 0);
                const isCrewRecording = Boolean(crewTyping && crewTyping.some(u => u.action === 'recording'));
                const previewText = crewSettings?.isLocked
                  ? "🔒 Locked chat"
                  : isCrewTyping
                    ? (isCrewRecording ? "recording a voice message..." : "typing...")
                    : (lastMsg
                        ? formatMessagePreview(lastMsg, authUser?._id, true)
                        : `👑 Captain: ${isCaptainOfCrew ? 'You' : (crew.captain?.fullName || 'Captain')} • ${crew.members?.length || 0} Pirates`);

                return (
                  <div
                    key={crew._id}
                    id={`crew-${crew._id}`}
                    className={`gl-conv-card gl-crew-card ${isSelected ? 'active' : ''}`}
                    style={isSelectingChats && selectedChatIds.includes(crew._id) ? { background: 'rgba(212,167,44,0.16)', borderColor: 'rgba(212,167,44,0.6)' } : undefined}
                    onClick={() => handleSelectUser(crew)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setShowMuteSubmenu(false);
                      setChatContextMenu({ user: { ...crew, isGroup: true }, x: e.clientX, y: e.clientY });
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Crew ${crew.fullName}`}
                    onKeyDown={e => e.key === 'Enter' && handleSelectUser(crew)}
                  >
                    {isSelectingChats && (
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '4px',
                        border: selectedChatIds.includes(crew._id) ? '2px solid #D4A72C' : '1.5px solid #8E9EAB',
                        background: selectedChatIds.includes(crew._id) ? '#D4A72C' : 'transparent',
                        color: '#061426',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        flexShrink: 0,
                      }}>
                        {selectedChatIds.includes(crew._id) ? '✓' : ''}
                      </div>
                    )}
                    {/* Flag Emblem Badge */}
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, rgba(140,24,33,0.9), rgba(12,27,44,0.9))',
                      border: isSelected ? '2px solid #F2D477' : '1.5px solid rgba(212,167,44,0.5)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      flexShrink: 0,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
                    }}>
                      {crew.flag || '🏴‍☠️'}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <p style={{
                          margin: 0, fontSize: '0.92rem', fontWeight: 700,
                          color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          fontFamily: 'Outfit, sans-serif',
                        }}>
                          {crew.fullName}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          {timeText && (
                            <span style={{ fontSize: '0.68rem', color: '#8E9EAB', fontWeight: 500 }}>
                              {timeText}
                            </span>
                          )}
                          <span style={{
                            fontSize: '0.62rem',
                            background: 'rgba(212,167,44,0.2)',
                            color: '#F2D477',
                            border: '1px solid rgba(212,167,44,0.4)',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            flexShrink: 0,
                          }}>
                            CREW
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '3px' }}>
                        <p style={{
                          margin: 0, fontSize: '0.74rem',
                          color: isCrewTyping
                            ? 'var(--online)'
                            : (lastMsg ? '#D6BD86' : (isSelected ? '#D6BD86' : '#C9AA72')),
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          fontStyle: (isCrewTyping || !lastMsg) ? 'italic' : 'normal',
                          fontWeight: isCrewTyping ? 600 : 400,
                          flex: 1, minWidth: 0,
                        }}>
                          {previewText}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          {crewSettings?.isPinned && <span title="Pinned chat" style={{ fontSize: '0.68rem' }}>📌</span>}
                          {crewSettings?.isLocked && <span title="Locked chat" style={{ fontSize: '0.68rem' }}>🔒</span>}
                          {crewSettings?.isMuted && <span title="Muted" style={{ fontSize: '0.68rem' }}>🔇</span>}
                          {crewSettings?.isFavourite && <span title="Favourite" style={{ fontSize: '0.66rem' }}>❤️</span>}
                          {(unreadMentions?.[crew._id] > 0) && (
                            <div
                              className="gl-mention-badge"
                              title={`${unreadMentions[crew._id]} unread mention${unreadMentions[crew._id] > 1 ? 's' : ''}`}
                            >
                              @
                            </div>
                          )}
                          {(unseen > 0 || crewSettings?.markedUnread) && (
                            <div className="unseen-badge">
                              {unseen > 99 ? '99+' : (unseen || '')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ── DIRECT PIRATES TAB ── */}
        {activeTab === 'direct' && (
          <div>
            {filteredUsers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '34px 14px' }}>
                <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>🧭</div>
                <p className="font-cinzel" style={{ color: '#F2D477', fontSize: '0.86rem', margin: 0, fontWeight: 700, letterSpacing: '0.08em' }}>
                  {input ? 'NO MATCHING PIRATES' : (chatFilter !== 'all' ? `NO ${chatFilter.toUpperCase()} CHATS` : 'NO MUTUAL CREWMATES YET')}
                </p>
                <p style={{ color: '#A9A79F', fontSize: '0.75rem', margin: '8px 0 16px', lineHeight: 1.45, fontStyle: 'italic' }}>
                  {input
                    ? `No mutual pirates match "${input}".`
                    : (chatFilter !== 'all'
                        ? 'No conversations match this filter.'
                        : 'Pirates only appear here after you follow each other mutually! Explore the fleet registry to find & follow pirates.')}
                </p>
                {!input && chatFilter === 'all' && (
                  <button
                    type="button"
                    className="gl-find-pirates-btn"
                    onClick={handleOpenFindPirates}
                    style={{ maxWidth: '210px', margin: '0 auto', fontSize: '0.74rem', padding: '8px 14px' }}
                  >
                    🔍 FIND PIRATES
                  </button>
                )}
              </div>
            ) : (
              filteredUsers.map((user, index) => {
                const isSelected = selectedUser?._id === user._id;
                const isOnline = onlineUsers.includes(user._id);
                const unseen = unseenMessages[user._id];
                const lastMsg = lastMessages[user._id];
                const userSettings = chatSettingsMap?.[user._id];
                const timeText = lastMsg?.createdAt ? formatChatTime(lastMsg.createdAt) : null;
                const userTyping = typingUsers[user._id];
                const isUserTyping = Boolean(userTyping && userTyping.length > 0);
                const isUserRecording = Boolean(userTyping && userTyping.some(u => u.action === 'recording'));
                const previewText = userSettings?.isLocked
                  ? "🔒 Locked chat"
                  : isUserTyping
                    ? (isUserRecording ? "recording a voice message..." : "typing...")
                    : (lastMsg
                        ? formatMessagePreview(lastMsg, authUser?._id, false)
                        : (user.bio?.trim() || "No messages yet"));

                return (
                  <div
                    key={user._id || index}
                    id={`conv-${user._id}`}
                    className={`gl-conv-card ${isSelected ? 'active' : ''}`}
                    style={isSelectingChats && selectedChatIds.includes(user._id) ? { background: 'rgba(212,167,44,0.16)', borderColor: 'rgba(212,167,44,0.6)' } : undefined}
                    onClick={() => handleSelectUser(user)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setShowMuteSubmenu(false);
                      setChatContextMenu({ user, x: e.clientX, y: e.clientY });
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Chat with ${user.fullName}`}
                    onKeyDown={e => e.key === 'Enter' && handleSelectUser(user)}
                  >
                    {isSelectingChats && (
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '4px',
                        border: selectedChatIds.includes(user._id) ? '2px solid #D4A72C' : '1.5px solid #8E9EAB',
                        background: selectedChatIds.includes(user._id) ? '#D4A72C' : 'transparent',
                        color: '#061426',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        flexShrink: 0,
                      }}>
                        {selectedChatIds.includes(user._id) ? '✓' : ''}
                      </div>
                    )}
                    {/* Circular Avatar */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <img
                        src={user.profilePic || assets.avatar_icon}
                        alt={user.fullName}
                        className="gl-avatar"
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          border: isSelected ? '2px solid #D4A72C' : '1.5px solid rgba(212,167,44,0.45)',
                        }}
                      />
                      {isOnline && (
                        <span
                          style={{
                            position: 'absolute', bottom: '1px', right: '1px',
                            width: '9px', height: '9px',
                            background: 'var(--online)', borderRadius: '50%',
                            border: '2px solid var(--ocean-darkest)',
                            animation: 'onlinePulse 2.5s ease-in-out infinite',
                          }}
                        />
                      )}
                    </div>

                    {/* Info: Name & Status / Preview */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Top Row: Name + Time */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <p style={{
                          margin: 0, fontSize: '0.92rem', fontWeight: 700,
                          color: '#FFFFFF',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          fontFamily: 'Outfit, sans-serif',
                        }}>
                          {user.fullName}
                        </p>
                        {timeText && (
                          <span style={{ fontSize: '0.68rem', color: '#8E9EAB', fontWeight: 500, flexShrink: 0 }}>
                            {timeText}
                          </span>
                        )}
                      </div>

                      {/* Bottom Row: Preview / Presence + Unread Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '3px' }}>
                        <p style={{
                          margin: 0, fontSize: '0.74rem',
                          color: isUserTyping
                            ? 'var(--online)'
                            : (lastMsg
                                ? '#D6BD86'
                                : (isSelected ? '#D6BD86' : 'var(--text-muted)')),
                          fontStyle: (isUserTyping || !lastMsg) ? 'italic' : 'normal',
                          fontWeight: isUserTyping ? 600 : 400,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          flex: 1, minWidth: 0,
                        }}>
                          {previewText}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          {userSettings?.isPinned && <span title="Pinned chat" style={{ fontSize: '0.68rem' }}>📌</span>}
                          {userSettings?.isLocked && <span title="Locked chat" style={{ fontSize: '0.68rem' }}>🔒</span>}
                          {userSettings?.isMuted && <span title="Muted" style={{ fontSize: '0.68rem' }}>🔇</span>}
                          {userSettings?.isFavourite && <span title="Favourite" style={{ fontSize: '0.66rem' }}>❤️</span>}
                          {(unseen > 0 || userSettings?.markedUnread) && (
                            <div className="unseen-badge">
                              {unseen > 99 ? '99+' : (unseen || '')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
        </>
      )}

      {/* Bottom gold frame highlight line */}
      <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent, rgba(212,167,44,0.3), transparent)' }} />

      {/* ── CREATE CREW MODAL ── */}
      {showCreateCrewModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateCrewModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-crew-modal-title"
        >
          <div className="gl-modal-card">
            {/* Modal Header */}
            <div className="gl-modal-header">
              <h3 id="create-crew-modal-title" className="gl-modal-title">
                <StrawHatJollyRogerSVG size={26} />
                <span>ASSEMBLE A CREW</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowCreateCrewModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="gl-modal-body">
              {/* Captain / Creator Display */}
              <div>
                <label className="gl-modal-label">Crew Captain (Admin / Creator)</label>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(140,24,33,0.35) 0%, rgba(8,23,39,0.85) 100%)',
                  border: '1.5px solid #D4A72C',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  boxShadow: 'inset 0 0 12px rgba(212,167,44,0.15)'
                }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img
                      src={authUser?.profilePic || assets.avatar_icon}
                      alt={authUser?.fullName}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        border: '2px solid #F2D477',
                        objectFit: 'cover'
                      }}
                    />
                    <span style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      fontSize: '1rem',
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.8))'
                    }}>
                      👑
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        color: '#F2D477',
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        background: 'rgba(212,167,44,0.2)',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        border: '1px solid rgba(212,167,44,0.4)'
                      }}>
                        👑 CAPTAIN
                      </span>
                    </div>
                    <p style={{
                      margin: '3px 0 0',
                      fontWeight: 700,
                      fontSize: '0.94rem',
                      color: '#FFF7E6',
                      fontFamily: 'Cinzel, serif',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {authUser?.fullName || 'Captain'} (You)
                    </p>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#D6BD86', fontStyle: 'italic' }}>
                      Fleet Commander & Ship Admin
                    </p>
                  </div>
                </div>
              </div>

              {/* Crew Name Field */}
              <div>
                <label htmlFor="crew-name-input" className="gl-modal-label">
                  Crew Name / Ship
                </label>
                <input
                  id="crew-name-input"
                  type="text"
                  className="gl-modal-input"
                  placeholder="e.g. Straw Hat Pirates"
                  value={crewName}
                  onChange={(e) => setCrewName(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Pirate Flag / Emblem Picker */}
              <div>
                <label className="gl-modal-label">Choose Pirate Flag</label>
                <div className="gl-emblem-picker">
                  {['🏴‍☠️', '⚔️', '⚓', '⛵', '🧭', '🔥', '👑', '🪙'].map((emblem) => (
                    <button
                      key={emblem}
                      type="button"
                      className={`gl-emblem-btn ${crewEmblem === emblem ? 'active' : ''}`}
                      onClick={() => setCrewEmblem(emblem)}
                    >
                      {emblem}
                    </button>
                  ))}
                </div>
              </div>

              {/* Crewmates Selection (Multi-select for Group Chat) */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="gl-modal-label" style={{ margin: 0 }}>
                    Select Crewmates ({selectedCrewmates.length} Selected)
                  </label>
                  {users.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllCrewmates}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#F2D477',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        fontWeight: 600,
                        textDecoration: 'underline'
                      }}
                    >
                      {selectedCrewmates.length === users.length ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>

                {users.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic', margin: '4px 0' }}>
                    No other pirates currently available in port.
                  </p>
                ) : (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    maxHeight: '190px',
                    overflowY: 'auto',
                    paddingRight: '2px'
                  }}>
                    {users.map((u) => {
                      const isSel = selectedCrewmates.some(c => c._id === u._id);
                      const isOnline = onlineUsers.includes(u._id);
                      return (
                        <div
                          key={u._id}
                          className={`gl-crewmate-card ${isSel ? 'selected' : ''}`}
                          onClick={() => toggleCrewmate(u)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && toggleCrewmate(u)}
                        >
                          <img
                            src={u.profilePic || assets.avatar_icon}
                            alt={u.fullName}
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              border: isSel ? '2px solid #F2D477' : '1.5px solid rgba(212,167,44,0.4)',
                              objectFit: 'cover',
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>
                              {u.fullName}
                            </p>
                            <span style={{ fontSize: '0.7rem', color: isOnline ? 'var(--online)' : 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {formatPresence(isOnline, u.lastSeen)}
                            </span>
                          </div>
                          <span style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '6px',
                            border: isSel ? '2px solid #F2D477' : '1.5px solid rgba(212,167,44,0.4)',
                            background: isSel ? '#D4A72C' : 'rgba(6, 17, 31, 0.6)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#1A0F05',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            transition: 'all 0.15s ease'
                          }}>
                            {isSel ? '✓' : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="gl-modal-footer">
              <button
                type="button"
                className="gl-modal-cancel-btn"
                onClick={() => setShowCreateCrewModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="gl-modal-submit-btn"
                onClick={handleAssembleCrew}
                disabled={isSubmittingCrew || selectedCrewmates.length === 0}
                style={{
                  opacity: selectedCrewmates.length === 0 ? 0.6 : 1,
                  cursor: selectedCrewmates.length === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                <span>{crewEmblem}</span>
                <span>
                  {isSubmittingCrew
                    ? 'Setting Sail...'
                    : `Assemble & Set Sail (${selectedCrewmates.length + 1} Pirates)`}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── FIND PIRATES / FLEET REGISTRY MODAL ── */}
      {showFindPiratesModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFindPiratesModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="find-pirates-modal-title"
        >
          <div className="gl-modal-card" style={{ maxWidth: '560px', width: '92vw' }}>
            {/* Modal Header */}
            <div className="gl-modal-header">
              <h3 id="find-pirates-modal-title" className="gl-modal-title">
                <StrawHatJollyRogerSVG size={26} />
                <span>GRAND LINE FLEET REGISTRY</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowFindPiratesModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="gl-modal-body" style={{ gap: '14px', maxHeight: '72vh' }}>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#D6BD86', lineHeight: 1.45 }}>
                Find pirates across the Grand Line by <strong style={{ color: '#F2D477' }}>Username</strong> or <strong style={{ color: '#F2D477' }}>Email</strong>.
                Direct chat unlocks once both pirates follow each other! ⚔️
              </p>

              {/* Real-time Search Box */}
              <div className="gl-search" style={{ margin: 0, background: 'rgba(6, 17, 31, 0.95)' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  id="search-pirates-directory"
                  type="text"
                  placeholder="Search by pirate name or email..."
                  value={pirateSearchQuery}
                  onChange={e => setPirateSearchQuery(e.target.value)}
                  autoFocus
                  aria-label="Search pirates by name or email"
                  style={{ width: '100%' }}
                />
                {pirateSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPirateSearchQuery('')}
                    style={{ background: 'none', border: 'none', color: '#A9A79F', cursor: 'pointer', padding: '0 4px', fontSize: '0.9rem' }}
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Directory List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', overflowX: 'hidden', maxHeight: '46vh', paddingRight: '4px' }}>
                {(() => {
                  const q = pirateSearchQuery.toLowerCase().trim();
                  const results = allUsers.filter(u => {
                    if (!q) return true;
                    const nameMatch = u.fullName?.toLowerCase().includes(q);
                    const emailMatch = u.email?.toLowerCase().includes(q);
                    return nameMatch || emailMatch;
                  });

                  if (allUsers.length === 0) {
                    return (
                      <div style={{ textAlign: 'center', padding: '30px 10px', color: '#A9A79F', fontSize: '0.8rem' }}>
                        <p style={{ margin: 0, fontStyle: 'italic' }}>Loading Grand Line Fleet Registry...</p>
                      </div>
                    );
                  }

                  if (results.length === 0) {
                    return (
                      <div style={{ textAlign: 'center', padding: '30px 10px', color: '#A9A79F', fontSize: '0.8rem' }}>
                        <p className="font-cinzel" style={{ color: '#F2D477', margin: '0 0 4px', fontWeight: 700 }}>NO PIRATES FOUND</p>
                        <p style={{ margin: 0, fontStyle: 'italic' }}>No pirate matches "{pirateSearchQuery}". Check spelling or try email.</p>
                      </div>
                    );
                  }

                  return results.map((user) => {
                    const isOnline = onlineUsers.includes(user._id);
                    const isBlocked = Boolean(blockedUsers?.some(b => (b._id === user._id || b.blockedId === user._id || b === user._id)));

                    return (
                      <div key={user._id} className="gl-directory-card">
                        {/* Left: Avatar + User Details */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          {/* Avatar */}
                          <div style={{ position: 'relative', flexShrink: 0 }}>
                            <img
                              src={user.profilePic || assets.avatar_icon}
                              alt={user.fullName}
                              style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '50%',
                                border: user.isMutual ? '2px solid #2ECC71' : '1.5px solid #D4A72C',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                            {isOnline && (
                              <span
                                style={{
                                  position: 'absolute', bottom: '1px', right: '1px',
                                  width: '10px', height: '10px',
                                  background: 'var(--online)', borderRadius: '50%',
                                  border: '2px solid var(--ocean-darkest)',
                                }}
                              />
                            )}
                          </div>

                          {/* User Details */}
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{
                                margin: 0, fontSize: '0.92rem', fontWeight: 700,
                                color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                fontFamily: 'Outfit, sans-serif'
                              }}>
                                {user.fullName}
                              </span>
                              {/* Badges */}
                              {user.isMutual ? (
                                <span className="gl-badge-mutual">⚔️ MUTUAL</span>
                              ) : user.isFollower ? (
                                <span className="gl-badge-follower">⚓ FOLLOWS YOU</span>
                              ) : user.isFollowing ? (
                                <span className="gl-badge-following">⏳ FOLLOWING</span>
                              ) : (
                                <span className="gl-badge-unmet">🌊 UNMET</span>
                              )}
                            </div>

                            {/* Email Address */}
                            <span style={{
                              margin: 0, fontSize: '0.74rem', color: '#D6BD86',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                              display: 'flex', alignItems: 'center', gap: '4px'
                            }}>
                              <span style={{ opacity: 0.8 }}>✉️</span> {user.email}
                            </span>

                            {user.bio && (
                              <span style={{
                                margin: 0, fontSize: '0.7rem', color: '#A9A79F',
                                fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                              }}>
                                "{user.bio}"
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right: Action Buttons */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                          {isBlocked ? (
                            <button
                              type="button"
                              id={`unblock-pirate-dir-${user._id}`}
                              className="gl-btn-unblock"
                              style={{
                                background: 'rgba(231, 76, 60, 0.2)',
                                border: '1px solid #E74C3C',
                                color: '#FF6B6B',
                                padding: '5px 12px',
                                borderRadius: '6px',
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                                fontWeight: 700,
                              }}
                              onClick={() => unblockUser(user._id)}
                              title="Unblock pirate"
                            >
                              🔓 Unblock
                            </button>
                          ) : (
                            <>
                              {user.isMutual && (
                                <button
                                  type="button"
                                  className="gl-btn-chat"
                                  onClick={() => {
                                    handleSelectUser(user);
                                    setActiveTab('direct');
                                    setShowFindPiratesModal(false);
                                  }}
                                  title="Start chatting with this mutual pirate"
                                >
                                  💬 Chat
                                </button>
                              )}

                              {user.isFollowing ? (
                                <button
                                  type="button"
                                  className="gl-btn-unfollow"
                                  onClick={() => toggleFollowUser(user._id)}
                                  title="Unfollow this pirate"
                                >
                                  Unfollow
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="gl-btn-follow"
                                  onClick={() => toggleFollowUser(user._id)}
                                  title={user.isFollower ? "Follow back to unlock mutual chat!" : "Follow pirate"}
                                >
                                  {user.isFollower ? '+ Follow Back' : '+ Follow'}
                                </button>
                              )}

                              <button
                                type="button"
                                id={`block-pirate-dir-${user._id}`}
                                className="gl-btn-block-action"
                                style={{
                                  background: 'rgba(231, 76, 60, 0.1)',
                                  border: '1px solid rgba(231, 76, 60, 0.4)',
                                  color: '#E74C3C',
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  fontSize: '0.72rem',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                                onClick={() => setConfirmBlockUser(user)}
                                title="Block this pirate"
                              >
                                🚫 Block
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="gl-modal-footer">
              <button
                type="button"
                className="gl-modal-cancel-btn"
                onClick={() => setShowFindPiratesModal(false)}
              >
                Close Registry
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Context Menu on Chat Card (Right-click) ── */}
      {chatContextMenu && (() => {
        const target = chatContextMenu.user;
        const targetId = target?._id;
        const s = chatSettingsMap?.[targetId] || {};
        const isArchived = Boolean(s.isArchived);
        const isLocked = Boolean(s.isLocked);
        const isMuted = Boolean(s.isMuted);
        const isPinned = Boolean(s.isPinned);
        const isFavourite = Boolean(s.isFavourite);
        const isUnread = (unseenMessages?.[targetId] > 0) || Boolean(s.markedUnread);
        const isOpenChat = selectedUser?._id === targetId;
        const isBlocked = !target?.isGroup && blockedUsers?.some(b => (b._id === targetId || b.blockedId === targetId));

        return createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
            }}
            onClick={() => {
              setShowMuteSubmenu(false);
              setChatContextMenu(null);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setShowMuteSubmenu(false);
              setChatContextMenu(null);
            }}
          >
            <div
              className="gl-dropdown"
              style={{
                position: 'fixed',
                top: `${Math.max(8, Math.min(chatContextMenu.y, window.innerHeight - 380))}px`,
                left: `${Math.max(8, Math.min(chatContextMenu.x, window.innerWidth - 220))}px`,
                minWidth: '205px',
                zIndex: 10000,
                padding: '6px 0',
                boxShadow: '0 10px 28px rgba(0,0,0,0.88), 0 0 12px rgba(212,167,44,0.32)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '6px 14px 6px', fontSize: '0.72rem', color: '#F2D477', borderBottom: '1px solid rgba(212,167,44,0.22)', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '175px' }}>
                  {target?.fullName}
                </span>
              </div>

              {/* Archive / Unarchive Chat */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  updateChatAction(targetId, isArchived ? 'unarchive' : 'archive');
                  setChatContextMenu(null);
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span>{isArchived ? '📤' : '📥'}</span>
                <span>{isArchived ? 'Unarchive chat' : 'Archive chat'}</span>
              </button>

              {/* Lock / Unlock Chat */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  setChatContextMenu(null);
                  setPinInput('');
                  setPinError('');
                  setPinModalState({ chat: target, mode: isLocked ? 'unlock_remove' : 'lock' });
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span>{isLocked ? '🔓' : '🔒'}</span>
                <span>{isLocked ? 'Unlock chat' : 'Lock chat'}</span>
              </button>

              {/* Mute Notifications (Expandable Options) */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="gl-dropdown-item"
                  onClick={() => {
                    if (isMuted) {
                      updateMuteChat(targetId, 'unmute');
                      setChatContextMenu(null);
                    } else {
                      setShowMuteSubmenu(prev => !prev);
                    }
                  }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span>{isMuted ? '🔔' : '🔇'}</span>
                    <span>{isMuted ? 'Unmute notifications' : 'Mute notifications'}</span>
                  </span>
                  {!isMuted && <span style={{ fontSize: '0.7rem', color: '#D4A72C' }}>{showMuteSubmenu ? '▾' : '▸'}</span>}
                </button>

                {showMuteSubmenu && !isMuted && (
                  <div style={{ background: 'rgba(4, 12, 24, 0.95)', borderTop: '1px solid rgba(212,167,44,0.18)', borderBottom: '1px solid rgba(212,167,44,0.18)', padding: '2px 0' }}>
                    {[
                      { label: '8 hours', value: '8 hours' },
                      { label: '1 week', value: '1 week' },
                      { label: 'Always', value: 'always' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className="gl-dropdown-item"
                        onClick={() => {
                          updateMuteChat(targetId, opt.value);
                          setShowMuteSubmenu(false);
                          setChatContextMenu(null);
                        }}
                        style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', paddingLeft: '36px', fontSize: '0.78rem', color: '#FFF7E6' }}
                      >
                        • {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Pin / Unpin Chat */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  updateChatAction(targetId, isPinned ? 'unpin' : 'pin');
                  setChatContextMenu(null);
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span>📌</span>
                <span>{isPinned ? 'Unpin chat' : 'Pin chat'}</span>
              </button>

              {/* Mark as unread / read */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  updateChatAction(targetId, isUnread ? 'mark_read' : 'mark_unread');
                  setChatContextMenu(null);
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span>{isUnread ? '✓' : '💬'}</span>
                <span>{isUnread ? 'Mark as read' : 'Mark as unread'}</span>
              </button>

              {/* Add to / Remove from favourites */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  updateChatAction(targetId, isFavourite ? 'unfavourite' : 'favourite');
                  setChatContextMenu(null);
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
              >
                <span>{isFavourite ? '💔' : '❤️'}</span>
                <span>{isFavourite ? 'Remove from favourites' : 'Add to favourites'}</span>
              </button>

              {/* Close Chat */}
              {isOpenChat && (
                <button
                  type="button"
                  className="gl-dropdown-item"
                  onClick={() => {
                    setSelectedUser(null);
                    setChatContextMenu(null);
                  }}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
                >
                  <span>✖️</span>
                  <span>Close chat</span>
                </button>
              )}

              <div style={{ height: '1px', background: 'rgba(212,167,44,0.2)', margin: '4px 0' }} />

              {/* Clear Chat */}
              <button
                type="button"
                className="gl-dropdown-item"
                onClick={() => {
                  setChatContextMenu(null);
                  setConfirmClearChat(target);
                }}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', color: '#F5B041' }}
              >
                <span>🧹</span>
                <span>Clear chat</span>
              </button>

              {/* Block / Unblock Pirate (direct chats only) */}
              {!target?.isGroup && (
                isBlocked ? (
                  <button
                    type="button"
                    className="gl-dropdown-item"
                    onClick={() => {
                      unblockUser(targetId);
                      setChatContextMenu(null);
                    }}
                    style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', color: '#68D391', display: 'flex', alignItems: 'center', gap: '10px' }}
                  >
                    <span>🔓</span>
                    <span>Unblock Pirate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="gl-dropdown-item danger"
                    onClick={() => {
                      setChatContextMenu(null);
                      setConfirmBlockUser(target);
                    }}
                    style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', color: '#E74C3C', display: 'flex', alignItems: 'center', gap: '10px' }}
                  >
                    <span>🚫</span>
                    <span>Block Pirate</span>
                  </button>
                )
              )}
            </div>
          </div>,
          document.body
        );
      })()}

      {/* ── Lock / Unlock Chat 4-Digit PIN Modal ── */}
      {pinModalState && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPinSubmitting) setPinModalState(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '360px' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>
                {pinModalState.mode === 'lock'
                  ? '🔒 LOCK CHAT'
                  : pinModalState.mode === 'unlock_remove'
                    ? '🔓 REMOVE CHAT LOCK'
                    : '🔒 ENTER CHAT PIN'}
              </h3>
              <button
                type="button"
                onClick={() => !isPinSubmitting && setPinModalState(null)}
                style={{ background: 'none', border: 'none', color: '#D6BD86', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!/^\d{4}$/.test(pinInput.trim())) {
                  setPinError('Enter a 4-digit numeric PIN');
                  return;
                }
                setIsPinSubmitting(true);
                setPinError('');
                try {
                  if (pinModalState.mode === 'lock') {
                    const res = await updateChatAction(pinModalState.chat._id, 'lock', { pin: pinInput.trim() });
                    if (res?.success) setPinModalState(null);
                    else setPinError(res?.message || 'Failed to lock chat');
                  } else if (pinModalState.mode === 'unlock_remove') {
                    const res = await updateChatAction(pinModalState.chat._id, 'unlock_remove', { pin: pinInput.trim() });
                    if (res?.success) setPinModalState(null);
                    else setPinError(res?.message || 'Incorrect PIN');
                  } else {
                    const res = await verifyChatPin(pinModalState.chat._id, pinInput.trim());
                    if (res?.success) {
                      const target = pinModalState.chat;
                      setPinModalState(null);
                      openChatAfterChecks(target);
                    } else {
                      setPinError(res?.message || 'Incorrect PIN');
                    }
                  }
                } finally {
                  setIsPinSubmitting(false);
                }
              }}
              style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#D6BD86', lineHeight: 1.4 }}>
                {pinModalState.mode === 'lock'
                  ? `Set a 4-digit PIN to lock "${pinModalState.chat?.fullName}".`
                  : pinModalState.mode === 'unlock_remove'
                    ? `Enter your 4-digit PIN to permanently unlock "${pinModalState.chat?.fullName}".`
                    : `Enter your 4-digit PIN to open "${pinModalState.chat?.fullName}".`}
              </p>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                autoFocus
                className="gl-modal-input"
                style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '0.45em', fontWeight: 700 }}
              />
              {pinError && (
                <p style={{ margin: 0, fontSize: '0.76rem', color: '#FF6B6B', textAlign: 'center' }}>{pinError}</p>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={isPinSubmitting}
                  onClick={() => setPinModalState(null)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.35)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPinSubmitting || pinInput.length !== 4}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  {isPinSubmitting ? 'Checking...' : (pinModalState.mode === 'lock' ? 'Lock Chat' : 'Confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Clear Chat Confirmation Modal ── */}
      {confirmClearChat && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClearChat(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '380px' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>🧹 CLEAR CHAT</h3>
              <button
                type="button"
                onClick={() => setConfirmClearChat(null)}
                style={{ background: 'none', border: 'none', color: '#D6BD86', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#FFF7E6', lineHeight: 1.45 }}>
                Clear all messages in <strong>{confirmClearChat?.fullName}</strong> for you? This cannot be undone, though the other participant keeps their copy.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setConfirmClearChat(null)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.35)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmClearChat;
                    setConfirmClearChat(null);
                    await updateChatAction(target._id, 'clear');
                  }}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#E67E22', color: '#FFF', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Clear Chat
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── App Lock Settings / PIN Setup Modal ── */}
      {appLockModalMode && createPortal(
        <div className="gl-modal-overlay" onClick={() => setAppLockModalMode(null)} style={{ zIndex: 9998 }}>
          <div
            className="gl-modal"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '370px', width: '92%', padding: '20px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 className="font-cinzel" style={{ margin: 0, fontSize: '1rem', color: '#F2D477' }}>
                🔒 {appLockModalMode === 'setup' ? 'Set App Lock PIN' : (appLockModalMode === 'disable' ? 'Disable App Lock' : 'App Lock')}
              </h3>
              <button
                type="button"
                onClick={() => setAppLockModalMode(null)}
                style={{ background: 'none', border: 'none', color: '#8E9EAB', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {appLockModalMode === 'manage' ? (
              <div>
                <p style={{ fontSize: '0.82rem', color: '#D6BD86', marginBottom: '16px', lineHeight: 1.45 }}>
                  App lock is enabled with a 4-digit PIN. You can lock QuickChat immediately or disable App lock.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (appLockLockedKey) localStorage.setItem(appLockLockedKey, 'true');
                      setAppLockInput('');
                      setAppLockError('');
                      setIsAppLocked(true);
                      setAppLockModalMode(null);
                    }}
                    style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, cursor: 'pointer', fontSize: '0.84rem' }}
                  >
                    🔒 Lock App Now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAppLockInput('');
                      setAppLockError('');
                      setAppLockModalMode('disable');
                    }}
                    style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,107,107,0.45)', background: 'rgba(199,43,50,0.2)', color: '#FFD6D6', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}
                  >
                    Turn Off App Lock
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = appLockInput.trim();
                  if (!/^\d{4}$/.test(clean)) {
                    setAppLockError('Please enter a 4-digit numeric PIN');
                    return;
                  }
                  if (appLockModalMode === 'setup') {
                    if (appLockPinKey) localStorage.setItem(appLockPinKey, clean);
                    if (appLockLockedKey) localStorage.setItem(appLockLockedKey, 'true');
                    setAppLockPin(clean);
                    setIsAppLocked(true);
                    setAppLockModalMode(null);
                    setAppLockInput('');
                    toast.success('App lock enabled & locked 🔒');
                  } else if (appLockModalMode === 'disable') {
                    if (clean !== appLockPin) {
                      setAppLockError('Incorrect App Lock PIN');
                      return;
                    }
                    if (appLockPinKey) localStorage.removeItem(appLockPinKey);
                    if (appLockLockedKey) localStorage.removeItem(appLockLockedKey);
                    setAppLockPin('');
                    setIsAppLocked(false);
                    setAppLockModalMode(null);
                    setAppLockInput('');
                    toast.success('App lock disabled');
                  }
                }}
              >
                <p style={{ fontSize: '0.82rem', color: '#D6BD86', marginBottom: '12px', lineHeight: 1.45 }}>
                  {appLockModalMode === 'setup'
                    ? 'Enter a 4-digit PIN to protect QuickChat with App lock.'
                    : 'Enter your current 4-digit PIN to disable App lock.'}
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={appLockInput}
                  onChange={e => {
                    setAppLockInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setAppLockError('');
                  }}
                  placeholder="••••"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'rgba(6, 20, 38, 0.9)',
                    border: '1.5px solid rgba(212,167,44,0.45)',
                    color: '#FFF7E6',
                    fontSize: '1.35rem',
                    letterSpacing: '0.5em',
                    textAlign: 'center',
                    outline: 'none',
                    marginBottom: '8px',
                  }}
                />
                {appLockError && (
                  <p style={{ color: '#FF6B6B', fontSize: '0.78rem', margin: '0 0 10px' }}>{appLockError}</p>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setAppLockModalMode(null)}
                    style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    {appLockModalMode === 'setup' ? 'Enable & Lock' : 'Disable'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ── Full-Screen App Lock Overlay ── */}
      {isAppLocked && appLockPin && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'radial-gradient(circle at top, #0D2644 0%, #050F1E 75%)',
            backdropFilter: 'blur(18px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            className="gl-modal"
            style={{
              maxWidth: '360px',
              width: '100%',
              padding: '28px 24px',
              textAlign: 'center',
              boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
            }}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🔒</div>
            <h2 className="font-cinzel" style={{ margin: '0 0 6px', fontSize: '1.2rem', color: '#F2D477' }}>
              QuickChat Locked
            </h2>
            <p style={{ margin: '0 0 18px', fontSize: '0.82rem', color: '#D6BD86' }}>
              Enter your 4-digit App Lock PIN to unlock your chats
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (appLockInput.trim() === appLockPin) {
                  if (appLockLockedKey) localStorage.setItem(appLockLockedKey, 'false');
                  setIsAppLocked(false);
                  setAppLockInput('');
                  setAppLockError('');
                } else {
                  setAppLockError('Incorrect PIN. Please try again.');
                }
              }}
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={appLockInput}
                onChange={e => {
                  setAppLockInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setAppLockError('');
                }}
                placeholder="••••"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(6, 20, 38, 0.95)',
                  border: '1.5px solid rgba(212,167,44,0.55)',
                  color: '#FFF7E6',
                  fontSize: '1.5rem',
                  letterSpacing: '0.55em',
                  textAlign: 'center',
                  outline: 'none',
                  marginBottom: '10px',
                }}
              />
              {appLockError && (
                <p style={{ color: '#FF6B6B', fontSize: '0.8rem', margin: '0 0 10px' }}>{appLockError}</p>
              )}
              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #D4A72C, #F2D477)',
                  color: '#061426',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  marginBottom: '10px',
                }}
              >
                Unlock
              </button>
            </form>
            <button
              type="button"
              onClick={() => {
                if (appLockLockedKey) localStorage.setItem(appLockLockedKey, 'false');
                setIsAppLocked(false);
                handleLogout();
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#A9A79F',
                fontSize: '0.78rem',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Log out instead
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* ── Privacy & Blocked Pirates Modal ── */}
      <Suspense fallback={null}>
        <PrivacySettingsModal
          isOpen={showPrivacySettings}
          onClose={() => setShowPrivacySettings(false)}
        />
      </Suspense>

      {/* ── Starred Messages Modal ── */}
      <Suspense fallback={null}>
        <StarredMessagesModal
          isOpen={showStarredModal}
          onClose={() => setShowStarredModal(false)}
        />
      </Suspense>

      {/* ── Block Pirate Confirmation Dialog ── */}
      <Suspense fallback={null}>
        <BlockConfirmModal
          isOpen={Boolean(confirmBlockUser)}
          onClose={() => setConfirmBlockUser(null)}
          targetUser={confirmBlockUser}
          onConfirm={async (user) => {
            await blockUser(user._id);
          }}
        />
      </Suspense>

      {/* ── 24-Hour Status Composer Modal ── */}
      <ErrorBoundary compact={true}>
        <Suspense fallback={null}>
          <StatusComposerModal
            isOpen={showStatusComposer}
            onClose={() => setShowStatusComposer(false)}
          />
        </Suspense>
      </ErrorBoundary>

      {/* ── 24-Hour Status Viewer Modal ── */}
      <ErrorBoundary compact={true}>
        <Suspense fallback={null}>
          <StatusViewerModal
            isOpen={statusViewerState.isOpen}
            onClose={() => setStatusViewerState(prev => ({ ...prev, isOpen: false }))}
            initialUserIndex={statusViewerState.userIndex}
            initialStatusIndex={statusViewerState.statusIndex}
            usersWithStatuses={viewerBundles}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};

export default Sidebar;
