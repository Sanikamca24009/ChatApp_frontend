import React, { useContext, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import assets from '../assets/assets';
import { formatPresence, formatFileSize, getDocumentIcon, readAndCompressWallpaperFile } from '../lib/utils';
import { ChatContext, PRESET_THEMES } from '../../context/ChatContext';
import { AuthContext } from '../../context/AuthContext';
import { CallContext } from '../../context/CallContext';
import toast from 'react-hot-toast';

const MediaViewerModal = lazy(() => import('./MediaViewerModal').then(m => ({ default: m.MediaViewerModal })));
const BlockConfirmModal = lazy(() => import('./BlockConfirmModal').then(m => ({ default: m.BlockConfirmModal })));
const ReportModal = lazy(() => import('./ReportModal').then(m => ({ default: m.ReportModal })));
const StarredMessagesModal = lazy(() => import('./StarredMessagesModal').then(m => ({ default: m.StarredMessagesModal })));
const DisappearingMessagesModal = lazy(() => import('./DisappearingMessagesModal').then(m => ({ default: m.DisappearingMessagesModal })));

/* ── Brass Rivet for Parchment Corners ── */
const BrassRivet = ({ style }) => (
  <div style={{
    position: 'absolute',
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 35% 35%, #F2D477, #B88B22 60%, #5B3F0E 100%)',
    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.6), 0 1px 3px rgba(0,0,0,0.5)',
    border: '1px solid #7A5515',
    zIndex: 5,
    pointerEvents: 'none',
    ...style,
  }}>
    <div style={{
      position: 'absolute',
      top: '4px',
      left: '2px',
      right: '2px',
      height: '1px',
      background: '#3A2005',
    }} />
  </div>
);

const RightSidebar = ({ onClose }) => {
  const {
    selectedUser, messages, chatThemes, setChatTheme, customThemes, addCustomTheme, removeCustomTheme, chatThemeFit, setChatThemeFit,
    defaultChatTheme, setDefaultChatTheme, users,
    updateCrewInfo, addCrewMembers, removeCrewMember, updateMemberRole,
    transferCaptaincy, exitCrew, deleteCrew,
    blockedUsers, blockUser, unblockUser,
    disappearingSettings, getDisappearingSetting
  } = useContext(ChatContext);
  const { authUser, logout, onlineUsers, axios } = useContext(AuthContext);
  const { initiateCall } = useContext(CallContext);

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themeSearch, setThemeSearch] = useState('');
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showStarredModal, setShowStarredModal] = useState(false);
  const [showDisappearingModal, setShowDisappearingModal] = useState(false);

  // Shared Cargo (Paginated Media & Docs tabs)
  const [sharedTab, setSharedTab] = useState('media'); // 'media' | 'docs'
  const [mediaItems, setMediaItems] = useState([]);
  const [docsItems, setDocsItems] = useState([]);
  const [mediaHasMore, setMediaHasMore] = useState(false);
  const [docsHasMore, setDocsHasMore] = useState(false);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [docsTotal, setDocsTotal] = useState(0);
  const [mediaPage, setMediaPage] = useState(1);
  const [docsPage, setDocsPage] = useState(1);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [viewerState, setViewerState] = useState({ isOpen: false, initialIndex: 0 });

  // ── Crew Management States ──
  const [showEditCrewModal, setShowEditCrewModal] = useState(false);
  const [editCrewName, setEditCrewName] = useState('');
  const [editCrewDesc, setEditCrewDesc] = useState('');
  const [editCrewFlag, setEditCrewFlag] = useState('');
  const [editCrewIconUrl, setEditCrewIconUrl] = useState(null);
  const [isUploadingEmblem, setIsUploadingEmblem] = useState(false);
  const [isSavingCrewInfo, setIsSavingCrewInfo] = useState(false);

  const [showAddPiratesModal, setShowAddPiratesModal] = useState(false);
  const [pirateSearch, setPirateSearch] = useState('');
  const [selectedPirateIds, setSelectedPirateIds] = useState([]);
  const [isAddingPirates, setIsAddingPirates] = useState(false);

  const [actionMenuMemberId, setActionMenuMemberId] = useState(null);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTargetMember, setTransferTargetMember] = useState(null);
  const [isTransferring, setIsTransferring] = useState(false);

  const [showExitModal, setShowExitModal] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [isDeletingCrew, setIsDeletingCrew] = useState(false);

  const emblemFileInputRef = useRef(null);
  const customThemeFileInputRef = useRef(null);

  // Close member action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.gl-member-menu-container')) {
        setActionMenuMemberId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const fetchSharedItems = async (type, pageToLoad = 1, append = false) => {
    if (!selectedUser?._id) return;
    if (type === 'media') setIsLoadingMedia(true);
    else setIsLoadingDocs(true);

    try {
      const { data } = await axios.get(`/api/messages/media/${selectedUser._id}`, {
        params: { type, page: pageToLoad, limit: 20 },
      });
      if (data.success) {
        if (type === 'media') {
          setMediaItems((prev) => (append ? [...prev, ...data.items] : data.items));
          setMediaHasMore(data.hasMore);
          setMediaTotal(data.totalCount || data.items.length);
          setMediaPage(data.page || pageToLoad);
        } else {
          setDocsItems((prev) => (append ? [...prev, ...data.items] : data.items));
          setDocsHasMore(data.hasMore);
          setDocsTotal(data.totalCount || data.items.length);
          setDocsPage(data.page || pageToLoad);
        }
      }
    } catch (err) {
      console.error('Error fetching shared media:', err);
    } finally {
      if (type === 'media') setIsLoadingMedia(false);
      else setIsLoadingDocs(false);
    }
  };

  useEffect(() => {
    if (selectedUser?._id) {
      fetchSharedItems('media', 1, false);
      fetchSharedItems('docs', 1, false);
    }
  }, [selectedUser?._id, messages.length]);

  if (!selectedUser) return null;

  const currentUserId = authUser?._id?.toString();
  const isOnline = onlineUsers.includes(selectedUser._id);

  // Crew roles & permissions calculation
  const isCaptain = selectedUser.isGroup && (
    selectedUser.captain?._id
      ? selectedUser.captain._id.toString() === currentUserId
      : selectedUser.captain?.toString() === currentUserId
  );
  const myMemberObj = selectedUser.isGroup && (selectedUser.members || []).find(
    m => (m._id || m.user?._id || m.user)?.toString() === currentUserId
  );
  const myRole = isCaptain ? "Captain" : (myMemberObj?.role || "Crewmate");
  const canEditInfo = isCaptain || myRole === "First Mate";
  const canAddMembers = isCaptain || myRole === "First Mate";

  const customThemeUrl = selectedUser && chatThemes[selectedUser._id];
  const effectiveThemeUrl = customThemeUrl || (defaultChatTheme && defaultChatTheme !== '/chat_theme/chopper.jpg' ? defaultChatTheme : '/parchment_texture.jpg');
  const allThemes = [...(customThemes || []), ...PRESET_THEMES];
  const activeTheme = allThemes.find(t => t.url === effectiveThemeUrl) || (customThemeUrl ? { id: 'custom_active', name: 'Custom Wallpaper', preview: customThemeUrl, url: customThemeUrl } : PRESET_THEMES[0]);

  const filteredThemes = allThemes.filter(t => {
    if (!themeSearch.trim()) return true;
    return t.name.toLowerCase().includes(themeSearch.toLowerCase().trim());
  });

  useEffect(() => {
    if (selectedUser?._id && typeof getDisappearingSetting === 'function') {
      getDisappearingSetting(selectedUser._id);
    }
  }, [selectedUser?._id, getDisappearingSetting]);

  const isBlockedPirate = !selectedUser.isGroup && blockedUsers?.some(b => (b._id === selectedUser._id || b.blockedId === selectedUser._id));
  const canChangeDisappearing = selectedUser.isGroup
    ? (myRole === 'Captain' || myRole === 'First Mate')
    : !isBlockedPirate;
  const disappearingDisabledReason = selectedUser.isGroup
    ? (canChangeDisappearing ? null : "Only Captain and First Mates can change this")
    : (isBlockedPirate ? "Blocked pirates cannot change conversation settings" : null);

  const currentDisappearingSecs = disappearingSettings?.[selectedUser._id] || 0;
  const formatDisappearingText = (secs) => {
    if (!secs || secs === 0) return "Off";
    if (secs === 30) return "30 seconds";
    if (secs === 86400) return "24 hours";
    if (secs === 604800) return "7 days";
    if (secs === 7776000) return "90 days";
    return `${secs}s`;
  };

  // Handle direct signed Cloudinary upload for crew emblem
  const handleEmblemFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Emblem must be an image file (PNG, JPG, WEBP, GIF)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Emblem image cannot exceed 10MB");
      return;
    }

    setIsUploadingEmblem(true);
    try {
      // 1. Get signed signature scoped to strawchat/<userId>/
      const { data: sigData } = await axios.post('/api/messages/media/signature', { resourceType: 'image' });
      if (!sigData.success) throw new Error(sigData.message || 'Failed to get upload signature');

      // 2. Direct upload to Cloudinary (no server buffering)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sigData.apiKey);
      formData.append('timestamp', sigData.timestamp);
      formData.append('signature', sigData.signature);
      formData.append('folder', sigData.folder);
      formData.append('allowed_formats', sigData.allowed_formats);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Emblem upload failed');

      setEditCrewIconUrl(json.secure_url);
      toast.success("Emblem uploaded! Save changes to apply.");
    } catch (err) {
      console.error("Emblem upload error:", err);
      toast.error(err.message || "Failed to upload emblem");
    } finally {
      setIsUploadingEmblem(false);
      if (emblemFileInputRef.current) emblemFileInputRef.current.value = '';
    }
  };

  const openEditCrewModal = () => {
    setEditCrewName(selectedUser.fullName || selectedUser.name || '');
    setEditCrewDesc(selectedUser.description || '');
    setEditCrewFlag(selectedUser.flag || '🏴‍☠️');
    setEditCrewIconUrl(selectedUser.image || null);
    setShowEditCrewModal(true);
  };

  const handleSaveCrewInfo = async (e) => {
    e.preventDefault();
    if (!editCrewName.trim()) {
      toast.error("Crew name is required (1-40 characters)");
      return;
    }
    if (editCrewName.trim().length > 40) {
      toast.error("Crew name cannot exceed 40 characters");
      return;
    }
    if (editCrewDesc.trim().length > 200) {
      toast.error("Description cannot exceed 200 characters");
      return;
    }

    setIsSavingCrewInfo(true);
    try {
      await updateCrewInfo(selectedUser._id, {
        name: editCrewName.trim(),
        description: editCrewDesc.trim(),
        flag: editCrewFlag.trim() || '🏴‍☠️',
        iconUrl: editCrewIconUrl,
      });
      setShowEditCrewModal(false);
    } catch (err) {
      // Toast already shown
    } finally {
      setIsSavingCrewInfo(false);
    }
  };

  // Add Pirates calculations
  const existingMemberIdSet = new Set((selectedUser.members || []).map(m => m._id));
  const availableMutuals = (users || []).filter(u => !existingMemberIdSet.has(u._id) && u._id !== currentUserId);
  const remainingSlots = Math.max(0, 50 - (selectedUser.members?.length || 0));

  const filteredMutuals = availableMutuals.filter(u => {
    if (!pirateSearch.trim()) return true;
    return u.fullName.toLowerCase().includes(pirateSearch.toLowerCase().trim());
  });

  const toggleSelectPirate = (id) => {
    setSelectedPirateIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      } else {
        if (prev.length >= remainingSlots) {
          toast.error(`Crew is full (maximum 50 pirates, ${remainingSlots} slots remaining)`);
          return prev;
        }
        return [...prev, id];
      }
    });
  };

  const handleAddPiratesSubmit = async () => {
    if (selectedPirateIds.length === 0) return;
    setIsAddingPirates(true);
    try {
      await addCrewMembers(selectedUser._id, selectedPirateIds);
      setSelectedPirateIds([]);
      setShowAddPiratesModal(false);
    } catch (err) {
      // Toast handled by context
    } finally {
      setIsAddingPirates(false);
    }
  };

  const handleTransferCaptaincySubmit = async () => {
    if (!transferTargetMember?._id) return;
    setIsTransferring(true);
    try {
      await transferCaptaincy(selectedUser._id, transferTargetMember._id);
      setShowTransferModal(false);
      setTransferTargetMember(null);
    } catch (err) {
      // Toast handled by context
    } finally {
      setIsTransferring(false);
    }
  };

  const handleExitCrewSubmit = async () => {
    setIsExiting(true);
    try {
      await exitCrew(selectedUser._id);
      setShowExitModal(false);
      if (onClose) onClose();
    } catch (err) {
      // Toast handled by context
    } finally {
      setIsExiting(false);
    }
  };

  const handleDeleteCrewSubmit = async () => {
    if (deleteConfirmName.trim() !== selectedUser.fullName?.trim() && deleteConfirmName.trim() !== selectedUser.name?.trim()) {
      toast.error("Please type the exact crew name to confirm disbanding");
      return;
    }
    setIsDeletingCrew(true);
    try {
      await deleteCrew(selectedUser._id, deleteConfirmName.trim());
      setShowDeleteModal(false);
      if (onClose) onClose();
    } catch (err) {
      // Toast handled by context
    } finally {
      setIsDeletingCrew(false);
    }
  };

  return (
    <div
      className="gl-right-panel"
      style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}
    >
      {/* 4 Corner Brass Rivets */}
      <BrassRivet style={{ top: '8px', left: '8px' }} />
      <BrassRivet style={{ top: '8px', right: '8px' }} />
      <BrassRivet style={{ bottom: '8px', left: '8px' }} />
      <BrassRivet style={{ bottom: '8px', right: '8px' }} />

      {/* ── Contact or Crew Info Title ── */}
      <div style={{
        padding: '8px 16px 12px',
        borderBottom: '1.5px solid rgba(140,106,26,0.35)',
        textAlign: 'center',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <p className="font-cinzel" style={{
          margin: 0,
          fontWeight: 700,
          fontSize: '0.88rem',
          letterSpacing: '0.15em',
          color: '#201408',
          textTransform: 'uppercase',
        }}>
          {selectedUser.isGroup ? '🏴‍☠️ Crew Info' : 'Contact Info'}
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: '#8C5824',
              fontSize: '1rem',
              cursor: 'pointer',
              fontWeight: 700,
              padding: '4px 6px',
              lineHeight: 1,
              borderRadius: '4px',
            }}
            title="Close Info"
            aria-label="Close Info"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Avatar / Emblem & Header ── */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '18px 16px 14px', gap: '8px',
        borderBottom: '1.5px solid rgba(140,106,26,0.25)',
      }}>
        {selectedUser.isGroup ? (
          /* Crew Emblem / Flag Avatar */
          <div style={{ position: 'relative' }}>
            {selectedUser.image ? (
              <img
                src={selectedUser.image}
                alt={selectedUser.fullName}
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '50%',
                  border: '3px solid #8C6A1A',
                  objectFit: 'cover',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
                }}
              />
            ) : (
              <div style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                border: '3px solid #8C6A1A',
                background: 'linear-gradient(135deg, rgba(140,24,33,0.9), rgba(12,27,44,0.95))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.5rem',
                boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
              }}>
                {selectedUser.flag || '🏴‍☠️'}
              </div>
            )}
            {canEditInfo && (
              <button
                type="button"
                onClick={openEditCrewModal}
                style={{
                  position: 'absolute',
                  bottom: '0',
                  right: '0',
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #F2D477 0%, #B88B22 100%)',
                  border: '1.5px solid #5B3F0E',
                  color: '#201408',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.4)',
                }}
                title="Edit Crew Info"
                aria-label="Edit Crew Info"
              >
                ✏️
              </button>
            )}
          </div>
        ) : (
          /* Direct User Avatar */
          <div style={{ position: 'relative' }}>
            <img
              src={selectedUser.profilePic || assets.avatar_icon}
              alt={selectedUser.fullName}
              className="gl-avatar-lg"
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                border: '3px solid #8C6A1A',
                objectFit: 'cover',
                boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              }}
            />
            {isOnline && (
              <span style={{
                position: 'absolute', bottom: '4px', right: '4px',
                width: '12px', height: '12px',
                background: 'var(--online)', borderRadius: '50%',
                border: '2px solid #D6BD86',
                animation: 'onlinePulse 2.5s ease-in-out infinite',
              }} />
            )}
          </div>
        )}

        {/* Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <h3
            className="font-cinzel"
            style={{
              margin: 0, fontSize: '1.05rem', fontWeight: 700,
              color: '#201408', textAlign: 'center', letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            {selectedUser.fullName}
          </h3>
          {selectedUser.isGroup && canEditInfo && (
            <button
              type="button"
              onClick={openEditCrewModal}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#8C6A1A',
                fontSize: '0.8rem',
                padding: '2px',
              }}
              title="Edit Crew Details"
            >
              ✏️
            </button>
          )}
        </div>

        {/* Description or Bio */}
        {selectedUser.isGroup ? (
          selectedUser.description ? (
            <p
              className="font-crimson"
              style={{
                margin: 0, fontSize: '0.86rem', fontStyle: 'italic',
                color: '#4A3724', textAlign: 'center',
                padding: '0 8px', lineHeight: 1.35,
                maxWidth: '240px',
              }}
            >
              "{selectedUser.description}"
            </p>
          ) : (
            canEditInfo && (
              <p
                onClick={openEditCrewModal}
                style={{
                  margin: 0, fontSize: '0.72rem', color: '#8C6A1A',
                  cursor: 'pointer', fontStyle: 'italic', textDecoration: 'underline',
                }}
              >
                + Add crew motto / description
              </p>
            )
          )
        ) : (
          <p
            className="font-crimson"
            style={{
              margin: 0, fontSize: '0.88rem', fontStyle: 'italic',
              color: '#4A3724', textAlign: 'center',
              padding: '0 8px', lineHeight: 1.4,
              maxWidth: '220px',
            }}
          >
            "{selectedUser.bio || selectedUser.fullName}"
          </p>
        )}

        {/* Status / Membership Count */}
        <p style={{
          margin: 0, fontSize: '0.76rem',
          color: '#66503A',
          fontStyle: 'italic',
        }}>
          {selectedUser.isGroup
            ? `Pirate Fleet • ${selectedUser.members?.length || 0}/50 Members`
            : formatPresence(isOnline, selectedUser.lastSeen)}
        </p>

        {/* Captain banner */}
        {selectedUser.isGroup ? (
          <div style={{
            width: '100%',
            background: 'rgba(140, 106, 26, 0.15)',
            border: '1px solid rgba(140, 106, 26, 0.4)',
            borderRadius: '8px',
            padding: '8px 10px',
            marginTop: '2px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <span style={{ fontSize: '1.2rem' }}>👑</span>
            <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <p style={{ margin: 0, fontSize: '0.65rem', fontWeight: 700, color: '#664510', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  CREW CAPTAIN
                </p>
                <span style={{ fontSize: '0.65rem', color: '#8C6A1A', fontWeight: 600 }}>
                  Your role: <strong style={{ color: '#201408' }}>{myRole}</strong>
                </span>
              </div>
              <p style={{ margin: '1px 0 0', fontSize: '0.82rem', fontWeight: 700, color: '#201408' }}>
                {selectedUser.captain?.fullName || 'Captain'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Emerald Green Audio / Video call buttons for 1-to-1 */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              <button
                className="gl-btn-green"
                id="contact-audio-call-btn"
                aria-label="Audio call"
                onClick={() => initiateCall(selectedUser, 'audio')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.68A2 2 0 012 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 7.91a16 16 0 006.09 6.09l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
                </svg>
                Audio
              </button>
              <button
                className="gl-btn-green"
                id="contact-video-call-btn"
                aria-label="Video call"
                onClick={() => initiateCall(selectedUser, 'video')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="23 7 16 12 23 17 23 7"/>
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
                </svg>
                Video
              </button>
            </div>

            {/* Block / Unblock and Report Actions */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', width: '100%', justifyContent: 'center' }}>
              {blockedUsers?.some(b => (b._id === selectedUser._id || b.blockedId === selectedUser._id)) ? (
                <button
                  type="button"
                  id="contact-unblock-btn"
                  onClick={() => unblockUser(selectedUser._id)}
                  style={{
                    padding: '6px 14px',
                    background: 'rgba(231, 76, 60, 0.15)',
                    border: '1.5px solid #E74C3C',
                    borderRadius: '6px',
                    color: '#C0392B',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'Cinzel, serif',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  🔓 Unblock Pirate
                </button>
              ) : (
                <button
                  type="button"
                  id="contact-block-btn"
                  onClick={() => setConfirmBlock(true)}
                  style={{
                    padding: '6px 12px',
                    background: 'rgba(231, 76, 60, 0.1)',
                    border: '1.5px solid rgba(231, 76, 60, 0.5)',
                    borderRadius: '6px',
                    color: '#C0392B',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'Cinzel, serif',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  🚫 Block Pirate
                </button>
              )}
              <button
                type="button"
                id="contact-report-btn"
                onClick={() => setShowReportModal(true)}
                style={{
                  padding: '6px 12px',
                  background: 'rgba(212, 167, 44, 0.1)',
                  border: '1.5px solid rgba(140, 106, 26, 0.4)',
                  borderRadius: '6px',
                  color: '#8C5824',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'Cinzel, serif',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                📜 Report
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── Crew Members Roster (Interactive with Action Menus & Add Pirates) ── */}
      {selectedUser.isGroup && (
        <div style={{
          padding: '12px 14px',
          borderBottom: '1.5px solid rgba(140,106,26,0.25)',
          maxHeight: '260px',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <p className="font-cinzel" style={{
              margin: 0, fontWeight: 700, fontSize: '0.78rem',
              letterSpacing: '0.1em', color: '#201408', textTransform: 'uppercase',
            }}>
              Crew Roster ({selectedUser.members?.length || 0}/50)
            </p>
            {canAddMembers && (
              <button
                type="button"
                id="add-pirates-btn"
                onClick={() => {
                  setSelectedPirateIds([]);
                  setPirateSearch('');
                  setShowAddPiratesModal(true);
                }}
                style={{
                  background: 'linear-gradient(135deg, #16537E 0%, #0F3854 100%)',
                  border: '1px solid #D4A72C',
                  color: '#F2D477',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  fontSize: '0.68rem',
                  fontFamily: 'Cinzel, serif',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: '0.04em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span>➕</span>
                <span>Add Pirates</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {selectedUser.members?.map((member, idx) => {
              const memberId = member._id || member.user?._id || member.user;
              const isCap = memberId === selectedUser.captain?._id;
              const role = isCap ? "Captain" : (member.role || "Crewmate");
              const isMemOnline = onlineUsers.includes(memberId);
              const isSelf = memberId === currentUserId;

              // Action Menu permissions
              const canCaptainAct = isCaptain && !isSelf;
              const canFirstMateAct = myRole === "First Mate" && !isSelf && role === "Crewmate";
              const canActOnMember = canCaptainAct || canFirstMateAct;
              const isMenuOpen = actionMenuMemberId === memberId;

              return (
                <div
                  key={memberId || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 8px',
                    borderRadius: '6px',
                    background: isSelf ? 'rgba(212, 167, 44, 0.18)' : 'rgba(255, 255, 255, 0.28)',
                    border: isSelf ? '1px solid rgba(140,106,26,0.3)' : '1px solid rgba(140,106,26,0.1)',
                    position: 'relative',
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img
                      src={member.profilePic || assets.avatar_icon}
                      alt={member.fullName}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: isCap ? '1.5px solid #8C6A1A' : (role === 'First Mate' ? '1.5px solid #8C1821' : '1px solid rgba(140,106,26,0.4)'),
                        objectFit: 'cover',
                      }}
                    />
                    {isMemOnline && (
                      <span style={{
                        position: 'absolute', bottom: '-1px', right: '-1px',
                        width: '7px', height: '7px',
                        background: 'var(--online)', borderRadius: '50%',
                        border: '1.5px solid #D6BD86',
                      }} />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <p style={{
                        margin: 0,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#201408',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        {member.fullName}
                      </p>
                      {isSelf && (
                        <span style={{ fontSize: '0.62rem', color: '#66503A', fontStyle: 'italic' }}>
                          (you)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Role Badge */}
                  <span style={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: role === 'Captain'
                      ? 'linear-gradient(135deg, #8C6A1A 0%, #664510 100%)'
                      : (role === 'First Mate'
                        ? 'linear-gradient(135deg, rgba(140,24,33,0.9) 0%, rgba(12,27,44,0.95) 100%)'
                        : 'rgba(140,106,26,0.15)'),
                    color: role === 'Crewmate' ? '#5A3D12' : '#FFF7E6',
                    flexShrink: 0,
                    boxShadow: role !== 'Crewmate' ? '0 1px 3px rgba(0,0,0,0.2)' : 'none',
                  }}>
                    {role === 'Captain' ? '👑 Captain' : (role === 'First Mate' ? '⚔️ First Mate' : '⚓ Crewmate')}
                  </span>

                  {/* Action Menu (⋮) for authorized users */}
                  {canActOnMember && (
                    <div className="gl-member-menu-container" style={{ position: 'relative', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionMenuMemberId(isMenuOpen ? null : memberId);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#66503A',
                          cursor: 'pointer',
                          padding: '2px 4px',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          lineHeight: 1,
                          borderRadius: '4px',
                        }}
                        title="Member actions"
                        aria-label={`Actions for ${member.fullName}`}
                      >
                        ⋮
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div style={{
                          position: 'absolute',
                          right: 0,
                          top: '100%',
                          zIndex: 50,
                          background: '#0D2238',
                          border: '1.5px solid #8C6A1A',
                          borderRadius: '8px',
                          boxShadow: '0 4px 16px rgba(0,0,0,0.6)',
                          minWidth: '160px',
                          padding: '4px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}>
                          {isCaptain && role === 'Crewmate' && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionMenuMemberId(null);
                                updateMemberRole(selectedUser._id, memberId, 'First Mate');
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#F2D477',
                                textAlign: 'left',
                                padding: '6px 8px',
                                fontSize: '0.74rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                              className="gl-menu-item-hover"
                            >
                              <span>⚔️</span>
                              <span>Promote to First Mate</span>
                            </button>
                          )}

                          {isCaptain && role === 'First Mate' && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionMenuMemberId(null);
                                updateMemberRole(selectedUser._id, memberId, 'Crewmate');
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#D6BD86',
                                textAlign: 'left',
                                padding: '6px 8px',
                                fontSize: '0.74rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                              className="gl-menu-item-hover"
                            >
                              <span>⚓</span>
                              <span>Demote to Crewmate</span>
                            </button>
                          )}

                          {isCaptain && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionMenuMemberId(null);
                                setTransferTargetMember(member);
                                setShowTransferModal(true);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#F2D477',
                                textAlign: 'left',
                                padding: '6px 8px',
                                fontSize: '0.74rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                              className="gl-menu-item-hover"
                            >
                              <span>👑</span>
                              <span>Make Captain</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setActionMenuMemberId(null);
                              removeCrewMember(selectedUser._id, memberId);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#FF6B6B',
                              textAlign: 'left',
                              padding: '6px 8px',
                              fontSize: '0.74rem',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                            className="gl-menu-item-hover"
                          >
                            <span>🗑️</span>
                            <span>Remove from Crew</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* ── Starred Messages in This Chat Row ── */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1.5px solid rgba(140,106,26,0.25)',
      }}>
        <button
          type="button"
          id="chat-starred-messages-row"
          onClick={() => setShowStarredModal(true)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(212,167,44,0.08)',
            border: '1.5px solid rgba(140,106,26,0.35)',
            borderRadius: '8px',
            padding: '10px 12px',
            cursor: 'pointer',
            color: '#201408',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.1rem', color: '#FFD700' }}>★</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#201408', fontFamily: 'Cinzel, serif' }}>
                Starred in this chat
              </div>
              <div style={{ fontSize: '0.72rem', color: '#66503A' }}>
                View messages starred by you
              </div>
            </div>
          </div>
          <span style={{ fontSize: '0.9rem', color: '#8C6A1A' }}>›</span>
        </button>
      </div>

      {/* ── Disappearing Messages Row ── */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1.5px solid rgba(140,106,26,0.25)',
      }}>
        <button
          type="button"
          id="chat-disappearing-messages-row"
          onClick={() => canChangeDisappearing && setShowDisappearingModal(true)}
          disabled={!canChangeDisappearing}
          title={disappearingDisabledReason || "Change disappearing duration"}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: canChangeDisappearing ? 'rgba(212,167,44,0.08)' : 'rgba(0,0,0,0.04)',
            border: '1.5px solid rgba(140,106,26,0.35)',
            borderRadius: '8px',
            padding: '10px 12px',
            cursor: canChangeDisappearing ? 'pointer' : 'not-allowed',
            opacity: canChangeDisappearing ? 1 : 0.65,
            color: '#201408',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.1rem' }}>⏱️</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#201408', fontFamily: 'Cinzel, serif' }}>
                Disappearing messages
              </div>
              <div style={{ fontSize: '0.72rem', color: '#66503A' }}>
                {formatDisappearingText(currentDisappearingSecs)}
                {!canChangeDisappearing && ` • ${disappearingDisabledReason}`}
              </div>
            </div>
          </div>
          <span style={{ fontSize: '0.9rem', color: '#8C6A1A' }}>›</span>
        </button>
      </div>

      {/* ── Chat Theme Control ── */}
      <div style={{
        padding: '12px 14px',
        borderBottom: '1.5px solid rgba(140,106,26,0.25)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <p className="font-cinzel" style={{
            margin: 0, fontWeight: 700, fontSize: '0.78rem',
            letterSpacing: '0.1em', color: '#201408', textTransform: 'uppercase',
          }}>
            🎨 Chat Theme
          </p>
          <span style={{ fontSize: '0.66rem', color: '#66503A', fontStyle: 'italic' }}>
            {customThemeUrl ? 'Custom Theme' : 'Default Theme'}
          </span>
        </div>

        {activeTheme ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div
              onClick={() => setShowThemeModal(true)}
              role="button"
              tabIndex={0}
              style={{
                cursor: 'pointer',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '1.5px solid #8C1821',
                position: 'relative',
                height: '56px',
                backgroundImage: `url('${activeTheme.preview}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '6px 8px',
              }}
            >
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,17,31,0.1) 0%, rgba(6,17,31,0.85) 100%)' }} />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{
                  fontSize: '0.74rem', fontWeight: 700, color: '#FFF7E6',
                  fontFamily: 'Cinzel, serif', textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px'
                }}>
                  ✓ {activeTheme.name}
                </span>
                <span style={{ fontSize: '0.65rem', color: '#F2D477', fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}>
                  Change ➜
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowThemeModal(true)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  background: 'linear-gradient(135deg, #16537E 0%, #0F3854 100%)',
                  border: '1px solid #D4A72C',
                  borderRadius: '6px',
                  color: '#F2D477',
                  fontFamily: 'Cinzel, serif',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: '0.04em',
                }}
              >
                Browse Themes
              </button>
              {customThemeUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setChatTheme(selectedUser._id, null);
                    toast.success('Reset to default wallpaper');
                  }}
                  style={{
                    padding: '6px 8px',
                    background: 'rgba(140, 24, 33, 0.15)',
                    border: '1px solid rgba(199, 43, 50, 0.4)',
                    borderRadius: '6px',
                    color: '#8C1821',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                  title="Reset to default background"
                >
                  ✕ Reset
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowThemeModal(true)}
            style={{
              width: '100%',
              padding: '10px 12px',
              background: 'linear-gradient(135deg, rgba(140,24,33,0.12) 0%, rgba(20,52,88,0.2) 100%)',
              border: '1.5px dashed rgba(140,106,26,0.6)',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: '#201408',
              fontFamily: 'Cinzel, serif',
              fontSize: '0.76rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}
          >
            <span>🖼️</span>
            <span>Choose Wallpaper ({PRESET_THEMES.length} Themes)</span>
          </button>
        )}
      </div>

      {/* ── Shared Media & Documents (Paginated) ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px', minHeight: '160px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <p className="font-cinzel" style={{
            margin: 0, fontWeight: 700, fontSize: '0.78rem',
            letterSpacing: '0.1em', color: '#201408', textTransform: 'uppercase',
          }}>
            Shared Cargo
          </p>
          <div className="gl-shared-tabs" style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              id="shared-tab-media-btn"
              className={`gl-shared-tab-btn ${sharedTab === 'media' ? 'active' : ''}`}
              onClick={() => setSharedTab('media')}
            >
              Media ({mediaTotal})
            </button>
            <button
              type="button"
              id="shared-tab-docs-btn"
              className={`gl-shared-tab-btn ${sharedTab === 'docs' ? 'active' : ''}`}
              onClick={() => setSharedTab('docs')}
            >
              Docs ({docsTotal})
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {sharedTab === 'media' ? (
          mediaItems.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '24px 12px',
              background: 'rgba(8, 20, 32, 0.95)',
              border: '1.5px solid rgba(184, 139, 34, 0.5)',
              borderRadius: '8px',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.5)',
            }}>
              <p style={{ color: '#A9A79F', fontSize: '0.8rem', fontStyle: 'italic', margin: 0 }}>
                {isLoadingMedia ? 'Searching the Grand Line...' : 'No photos or videos shared yet'}
              </p>
            </div>
          ) : (
            <>
              <div className="gl-media-grid">
                {mediaItems.map((item, i) => (
                  <div
                    key={item._id || i}
                    className="gl-media-item"
                    onClick={() => setViewerState({ isOpen: true, initialIndex: i })}
                    role="button"
                    tabIndex={0}
                    aria-label={`Shared media ${i + 1}`}
                    style={{ position: 'relative', cursor: 'pointer' }}
                  >
                    {item.messageType === 'video' ? (
                      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                        <video src={item.mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} preload="metadata" />
                        <span style={{
                          position: 'absolute', bottom: '4px', right: '4px',
                          background: 'rgba(0,0,0,0.7)', color: '#FFF', fontSize: '0.65rem',
                          padding: '2px 5px', borderRadius: '4px'
                        }}>
                          🎥
                        </span>
                      </div>
                    ) : (
                      <img src={item.mediaUrl} alt={item.fileName || `Shared ${i + 1}`} loading="lazy" />
                    )}
                  </div>
                ))}
              </div>
              {mediaHasMore && (
                <div style={{ textAlign: 'center', marginTop: '10px' }}>
                  <button
                    type="button"
                    id="load-more-media-btn"
                    className="gl-load-more-btn"
                    onClick={() => fetchSharedItems('media', mediaPage + 1, true)}
                    disabled={isLoadingMedia}
                  >
                    {isLoadingMedia ? 'Loading...' : 'Load More Media'}
                  </button>
                </div>
              )}
            </>
          )
        ) : (
          docsItems.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '24px 12px',
              background: 'rgba(8, 20, 32, 0.95)',
              border: '1.5px solid rgba(184, 139, 34, 0.5)',
              borderRadius: '8px',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.5)',
            }}>
              <p style={{ color: '#A9A79F', fontSize: '0.8rem', fontStyle: 'italic', margin: 0 }}>
                {isLoadingDocs ? 'Scanning ship records...' : 'No documents shared yet'}
              </p>
            </div>
          ) : (
            <div className="gl-docs-list" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {docsItems.map((doc, i) => (
                <a
                  key={doc._id || i}
                  href={doc.mediaUrl}
                  download={doc.fileName || 'document'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gl-sidebar-doc-card"
                  title={`Download ${doc.fileName}`}
                >
                  <span className="gl-doc-card-icon" style={{ fontSize: '1.25rem', flexShrink: 0 }}>
                    {getDocumentIcon(doc.fileName)}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      margin: 0, fontSize: '0.75rem', fontWeight: 600, color: '#FFF7E6',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                    }}>
                      {doc.fileName || 'Document'}
                    </p>
                    <span style={{ fontSize: '0.65rem', color: '#D6BD86' }}>
                      {formatFileSize(doc.fileSize)}
                    </span>
                  </div>
                  <span style={{ color: '#D4A72C', fontSize: '0.82rem', flexShrink: 0 }}>⬇</span>
                </a>
              ))}
              {docsHasMore && (
                <div style={{ textAlign: 'center', marginTop: '10px' }}>
                  <button
                    type="button"
                    id="load-more-docs-btn"
                    className="gl-load-more-btn"
                    onClick={() => fetchSharedItems('docs', docsPage + 1, true)}
                    disabled={isLoadingDocs}
                  >
                    {isLoadingDocs ? 'Loading...' : 'Load More Docs'}
                  </button>
                </div>
              )}
            </div>
          )
        )}
      </div>

      {/* ── Crew Action Buttons (Exit Crew & Disband Crew) ── */}
      {selectedUser.isGroup && (
        <div style={{
          padding: '8px 14px 4px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}>
          <button
            type="button"
            id="exit-crew-btn"
            onClick={() => setShowExitModal(true)}
            style={{
              width: '100%',
              padding: '8px 10px',
              background: 'rgba(140, 106, 26, 0.15)',
              border: '1px solid rgba(140, 106, 26, 0.4)',
              borderRadius: '6px',
              color: '#5A3D12',
              fontFamily: 'Cinzel, serif',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <span>🚪</span>
            <span>Exit Crew</span>
          </button>

          {isCaptain && (
            <button
              type="button"
              id="disband-crew-btn"
              onClick={() => {
                setDeleteConfirmName('');
                setShowDeleteModal(true);
              }}
              style={{
                width: '100%',
                padding: '8px 10px',
                background: 'rgba(140, 24, 33, 0.12)',
                border: '1px solid rgba(199, 43, 50, 0.4)',
                borderRadius: '6px',
                color: '#8C1821',
                fontFamily: 'Cinzel, serif',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>☠️</span>
              <span>Disband Crew</span>
            </button>
          )}
        </div>
      )}

      {/* ── Logout button ── */}
      <div style={{ padding: '8px 14px 14px' }}>
        <button
          id="right-sidebar-logout-btn"
          className="gl-btn-logout"
          onClick={() => logout()}
          aria-label="Logout"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          <span>LOGOUT</span>
        </button>
      </div>

      {/* ── Hidden File Input for Emblem Upload ── */}
      <input
        type="file"
        ref={emblemFileInputRef}
        onChange={handleEmblemFileChange}
        accept="image/*"
        style={{ display: 'none' }}
      />

      {/* ── EDIT CREW MODAL ── */}
      {showEditCrewModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSavingCrewInfo) setShowEditCrewModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '440px', width: '92vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title">
                <span>🏴‍☠️</span>
                <span>Edit Crew Details</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowEditCrewModal(false)}
                disabled={isSavingCrewInfo}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCrewInfo} className="gl-modal-body" style={{ gap: '14px' }}>
              {/* Emblem Preview & Upload */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ position: 'relative' }}>
                  {editCrewIconUrl ? (
                    <img
                      src={editCrewIconUrl}
                      alt="Emblem Preview"
                      style={{
                        width: '76px',
                        height: '76px',
                        borderRadius: '50%',
                        border: '3px solid #8C6A1A',
                        objectFit: 'cover',
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '76px',
                      height: '76px',
                      borderRadius: '50%',
                      border: '3px solid #8C6A1A',
                      background: 'linear-gradient(135deg, rgba(140,24,33,0.9), rgba(12,27,44,0.95))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2.2rem',
                    }}>
                      {editCrewFlag || '🏴‍☠️'}
                    </div>
                  )}
                  {isUploadingEmblem && (
                    <div style={{
                      position: 'absolute', inset: 0, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.6)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      color: '#F2D477', fontSize: '0.75rem', fontWeight: 700
                    }}>
                      ⏳
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => emblemFileInputRef.current?.click()}
                    disabled={isUploadingEmblem}
                    style={{
                      padding: '5px 10px',
                      background: 'linear-gradient(135deg, #16537E 0%, #0F3854 100%)',
                      border: '1px solid #D4A72C',
                      color: '#F2D477',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontFamily: 'Cinzel, serif',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {isUploadingEmblem ? 'Uploading...' : '📷 Upload Emblem'}
                  </button>
                  {editCrewIconUrl && (
                    <button
                      type="button"
                      onClick={() => setEditCrewIconUrl(null)}
                      style={{
                        padding: '5px 8px',
                        background: 'rgba(140, 24, 33, 0.2)',
                        border: '1px solid rgba(199, 43, 50, 0.4)',
                        color: '#FF6B6B',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Crew Name Field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#D6BD86', marginBottom: '4px' }}>
                  Crew Name (1-40 chars) *
                </label>
                <input
                  type="text"
                  value={editCrewName}
                  onChange={(e) => setEditCrewName(e.target.value)}
                  maxLength={40}
                  required
                  placeholder="e.g. Straw Hat Pirates"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: 'rgba(8, 20, 32, 0.95)',
                    border: '1.5px solid rgba(184, 139, 34, 0.5)',
                    borderRadius: '6px',
                    color: '#FFF7E6',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              {/* Flag Emoji */}
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#D6BD86', marginBottom: '4px' }}>
                  Flag Emoji
                </label>
                <input
                  type="text"
                  value={editCrewFlag}
                  onChange={(e) => setEditCrewFlag(e.target.value)}
                  maxLength={4}
                  placeholder="🏴‍☠️"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: 'rgba(8, 20, 32, 0.95)',
                    border: '1.5px solid rgba(184, 139, 34, 0.5)',
                    borderRadius: '6px',
                    color: '#FFF7E6',
                    fontSize: '1rem',
                  }}
                />
              </div>

              {/* Description Field */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#D6BD86' }}>
                    Crew Motto / Description
                  </label>
                  <span style={{ fontSize: '0.68rem', color: editCrewDesc.length > 200 ? '#FF6B6B' : '#A9A79F' }}>
                    {editCrewDesc.length}/200
                  </span>
                </div>
                <textarea
                  value={editCrewDesc}
                  onChange={(e) => setEditCrewDesc(e.target.value)}
                  maxLength={200}
                  rows={3}
                  placeholder="Tell tales of your crew's voyage..."
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: 'rgba(8, 20, 32, 0.95)',
                    border: '1.5px solid rgba(184, 139, 34, 0.5)',
                    borderRadius: '6px',
                    color: '#FFF7E6',
                    fontSize: '0.82rem',
                    resize: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowEditCrewModal(false)}
                  disabled={isSavingCrewInfo}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    color: '#D6BD86',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCrewInfo}
                  style={{
                    padding: '8px 18px',
                    background: 'linear-gradient(135deg, #F2D477 0%, #B88B22 100%)',
                    border: '1px solid #7A5515',
                    borderRadius: '6px',
                    color: '#201408',
                    fontFamily: 'Cinzel, serif',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                  }}
                >
                  {isSavingCrewInfo ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── ADD PIRATES MODAL ── */}
      {showAddPiratesModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isAddingPirates) setShowAddPiratesModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '440px', width: '92vw', maxHeight: '82vh' }}>
            <div className="gl-modal-header">
              <div>
                <h3 className="gl-modal-title">
                  <span>⚓</span>
                  <span>Recruit Pirates</span>
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#D6BD86' }}>
                  Recruit mutual follows into <strong style={{ color: '#F2D477' }}>{selectedUser.fullName}</strong> ({remainingSlots} slots remaining)
                </p>
              </div>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowAddPiratesModal(false)}
                disabled={isAddingPirates}
              >
                ✕
              </button>
            </div>

            <div className="gl-modal-body" style={{ gap: '12px', maxHeight: '65vh' }}>
              {/* Search bar */}
              <div className="gl-search" style={{ margin: 0, background: 'rgba(6, 17, 31, 0.95)' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search mutual follows..."
                  value={pirateSearch}
                  onChange={(e) => setPirateSearch(e.target.value)}
                  style={{ width: '100%', fontSize: '0.8rem' }}
                />
              </div>

              {/* Mutual Follows List */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                overflowY: 'auto',
                maxHeight: '260px',
                paddingRight: '2px',
              }}>
                {filteredMutuals.length === 0 ? (
                  <p style={{ color: '#A9A79F', fontSize: '0.8rem', textAlign: 'center', margin: '20px 0', fontStyle: 'italic' }}>
                    {availableMutuals.length === 0
                      ? 'No available mutual follows to recruit. Follow more pirates first!'
                      : 'No matching mutual follows found.'}
                  </p>
                ) : (
                  filteredMutuals.map((user) => {
                    const isSelected = selectedPirateIds.includes(user._id);
                    return (
                      <div
                        key={user._id}
                        onClick={() => toggleSelectPirate(user._id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(242, 212, 119, 0.15)' : 'rgba(8, 20, 32, 0.7)',
                          border: isSelected ? '1.5px solid #F2D477' : '1px solid rgba(140,106,26,0.3)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // Handled by container click
                          style={{ cursor: 'pointer', accentColor: '#D4A72C' }}
                        />
                        <img
                          src={user.profilePic || assets.avatar_icon}
                          alt={user.fullName}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            border: '1.5px solid #8C6A1A',
                            objectFit: 'cover',
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, color: '#FFF7E6' }}>
                            {user.fullName}
                          </p>
                          <p style={{ margin: 0, fontSize: '0.7rem', color: '#D6BD86', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.bio || 'Sailor of the Grand Line'}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                <span style={{ fontSize: '0.74rem', color: '#D6BD86' }}>
                  Selected: <strong style={{ color: '#F2D477' }}>{selectedPirateIds.length}</strong> / {remainingSlots}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddPiratesModal(false)}
                    disabled={isAddingPirates}
                    style={{
                      padding: '8px 14px',
                      background: 'rgba(255,255,255,0.1)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '6px',
                      color: '#D6BD86',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddPiratesSubmit}
                    disabled={isAddingPirates || selectedPirateIds.length === 0}
                    style={{
                      padding: '8px 18px',
                      background: selectedPirateIds.length === 0 ? 'rgba(140,106,26,0.3)' : 'linear-gradient(135deg, #F2D477 0%, #B88B22 100%)',
                      border: '1px solid #7A5515',
                      borderRadius: '6px',
                      color: selectedPirateIds.length === 0 ? '#888' : '#201408',
                      fontFamily: 'Cinzel, serif',
                      fontWeight: 700,
                      cursor: selectedPirateIds.length === 0 ? 'not-allowed' : 'pointer',
                      fontSize: '0.82rem',
                    }}
                  >
                    {isAddingPirates ? 'Recruiting...' : `Recruit Pirates (${selectedPirateIds.length})`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── TRANSFER CAPTAINCY MODAL ── */}
      {showTransferModal && transferTargetMember && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isTransferring) setShowTransferModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '400px', width: '90vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title">
                <span>👑</span>
                <span>Transfer Captaincy</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowTransferModal(false)}
                disabled={isTransferring}
              >
                ✕
              </button>
            </div>

            <div className="gl-modal-body" style={{ gap: '14px', textAlign: 'center' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                margin: '0 auto',
                border: '3px solid #F2D477',
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
              }}>
                <img
                  src={transferTargetMember.profilePic || assets.avatar_icon}
                  alt={transferTargetMember.fullName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#FFF7E6', fontWeight: 600 }}>
                  Pass the Straw Hat to <strong style={{ color: '#F2D477' }}>{transferTargetMember.fullName}</strong>?
                </p>
                <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#D6BD86', lineHeight: 1.4 }}>
                  They will become the sole <strong>Captain</strong> of {selectedUser.fullName}. You will step down to <strong>First Mate</strong>.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  disabled={isTransferring}
                  style={{
                    padding: '8px 16px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    color: '#D6BD86',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleTransferCaptaincySubmit}
                  disabled={isTransferring}
                  style={{
                    padding: '8px 18px',
                    background: 'linear-gradient(135deg, #F2D477 0%, #B88B22 100%)',
                    border: '1px solid #7A5515',
                    borderRadius: '6px',
                    color: '#201408',
                    fontFamily: 'Cinzel, serif',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                  }}
                >
                  {isTransferring ? 'Transferring...' : 'Confirm Transfer'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── EXIT CREW MODAL ── */}
      {showExitModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isExiting) setShowExitModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '400px', width: '90vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title">
                <span>🚪</span>
                <span>Leave Crew</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowExitModal(false)}
                disabled={isExiting}
              >
                ✕
              </button>
            </div>

            <div className="gl-modal-body" style={{ gap: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '2.4rem' }}>⛵</div>
              <div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#FFF7E6', fontWeight: 600 }}>
                  Are you sure you want to leave <strong style={{ color: '#F2D477' }}>{selectedUser.fullName}</strong>?
                </p>
                {isCaptain ? (
                  <p style={{ margin: '8px 0 0', fontSize: '0.78rem', color: '#FFB4B4', lineHeight: 1.4 }}>
                    ⚠️ As Captain, leaving will auto-transfer captaincy to the longest-serving First Mate (or longest-serving crewmate). If you are the last pirate, the crew will be disbanded!
                  </p>
                ) : (
                  <p style={{ margin: '8px 0 0', fontSize: '0.78rem', color: '#D6BD86', lineHeight: 1.4 }}>
                    You will immediately lose access to all crew messages, cargo, and discussions.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowExitModal(false)}
                  disabled={isExiting}
                  style={{
                    padding: '8px 16px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    color: '#D6BD86',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExitCrewSubmit}
                  disabled={isExiting}
                  style={{
                    padding: '8px 18px',
                    background: 'linear-gradient(135deg, #C72B32 0%, #8C1821 100%)',
                    border: '1px solid #FF6B6B',
                    borderRadius: '6px',
                    color: '#FFF7E6',
                    fontFamily: 'Cinzel, serif',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                  }}
                >
                  {isExiting ? 'Leaving...' : 'Exit Crew'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── DELETE / DISBAND CREW MODAL ── */}
      {showDeleteModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingCrew) setShowDeleteModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '420px', width: '92vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ color: '#FF6B6B' }}>
                <span>☠️</span>
                <span>Disband Crew</span>
              </h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeletingCrew}
              >
                ✕
              </button>
            </div>

            <div className="gl-modal-body" style={{ gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#FFB4B4', lineHeight: 1.4 }}>
                ⚠️ <strong>WARNING:</strong> This action cannot be undone. All crew messages, cargo, and history will be sunk to Davy Jones' Locker permanently.
              </p>

              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#D6BD86', marginBottom: '6px' }}>
                  To confirm, type the exact crew name: <strong style={{ color: '#F2D477' }}>{selectedUser.fullName}</strong>
                </label>
                <input
                  type="text"
                  value={deleteConfirmName}
                  onChange={(e) => setDeleteConfirmName(e.target.value)}
                  placeholder={selectedUser.fullName}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    background: 'rgba(8, 20, 32, 0.95)',
                    border: '1.5px solid rgba(199, 43, 50, 0.6)',
                    borderRadius: '6px',
                    color: '#FFF7E6',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeletingCrew}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    color: '#D6BD86',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCrewSubmit}
                  disabled={isDeletingCrew || (deleteConfirmName.trim() !== selectedUser.fullName?.trim() && deleteConfirmName.trim() !== selectedUser.name?.trim())}
                  style={{
                    padding: '8px 18px',
                    background: (deleteConfirmName.trim() === selectedUser.fullName?.trim() || deleteConfirmName.trim() === selectedUser.name?.trim())
                      ? 'linear-gradient(135deg, #C72B32 0%, #8C1821 100%)'
                      : 'rgba(140, 24, 33, 0.25)',
                    border: '1.5px solid #FF6B6B',
                    borderRadius: '6px',
                    color: (deleteConfirmName.trim() === selectedUser.fullName?.trim() || deleteConfirmName.trim() === selectedUser.name?.trim())
                      ? '#FFF7E6'
                      : '#888',
                    fontFamily: 'Cinzel, serif',
                    fontWeight: 700,
                    cursor: (deleteConfirmName.trim() === selectedUser.fullName?.trim() || deleteConfirmName.trim() === selectedUser.name?.trim()) ? 'pointer' : 'not-allowed',
                    fontSize: '0.82rem',
                  }}
                >
                  {isDeletingCrew ? 'Disbanding...' : 'Disband Crew Forever'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── CHAT THEME GALLERY MODAL ── */}
      {showThemeModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowThemeModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-theme-modal-title"
        >
          <div className="gl-modal-card" style={{ maxWidth: '820px', width: '94vw', maxHeight: '88vh' }}>
            {/* Modal Header */}
            <div className="gl-modal-header">
              <div>
                <h3 id="chat-theme-modal-title" className="gl-modal-title" style={{ fontSize: '1.08rem' }}>
                  <span>🎨</span>
                  <span>GRAND LINE CHAT WALLPAPERS</span>
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.74rem', color: '#D6BD86' }}>
                  Select a wallpaper for your chat with <strong style={{ color: '#F2D477' }}>{selectedUser.fullName}</strong> ({PRESET_THEMES.length} exclusive designs)
                </p>
              </div>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowThemeModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="gl-modal-body" style={{ gap: '14px', maxHeight: '72vh' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="gl-search" style={{ margin: 0, background: 'rgba(6, 17, 31, 0.95)', flex: '1 1 220px', minWidth: 0 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <circle cx="11" cy="11" r="8"/>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  <input
                    type="text"
                    placeholder="Filter wallpapers by name..."
                    value={themeSearch}
                    onChange={e => setThemeSearch(e.target.value)}
                    style={{ width: '100%' }}
                  />
                  {themeSearch && (
                    <button
                      type="button"
                      onClick={() => setThemeSearch('')}
                      style={{ background: 'none', border: 'none', color: '#A9A79F', cursor: 'pointer', padding: '0 4px', fontSize: '0.9rem' }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <input
                  ref={customThemeFileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !selectedUser?._id) return;
                    try {
                      const dataUrl = await readAndCompressWallpaperFile(file);
                      const created = addCustomTheme(dataUrl, file.name);
                      setChatTheme(selectedUser._id, created.url);
                      toast.success(`Custom wallpaper "${created.name}" applied!`, { icon: '🖼️' });
                    } catch (err) {
                      toast.error(err.message || 'Could not load image');
                    }
                  }}
                />
                <button
                  id="rs-upload-custom-theme-btn"
                  type="button"
                  onClick={() => customThemeFileInputRef.current?.click()}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid #D4A72C',
                    background: 'linear-gradient(135deg, rgba(212,167,44,0.22), rgba(14,38,66,0.9))',
                    color: '#F2D477',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>🖼️</span>
                  <span>Choose from Computer</span>
                </button>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
                gap: '12px',
                overflowY: 'auto',
                overflowX: 'hidden',
                maxHeight: '56vh',
                paddingRight: '4px',
                paddingBottom: '4px',
              }}>
                {filteredThemes.map((theme) => {
                  const isActive = (chatThemes[selectedUser._id] || (defaultChatTheme && defaultChatTheme !== '/chat_theme/chopper.jpg' ? defaultChatTheme : '/parchment_texture.jpg')) === theme.url;

                  return (
                    <div
                      key={theme.id}
                      onClick={() => {
                        setChatTheme(selectedUser._id, theme.url);
                        toast.success(`Wallpaper set: ${theme.name}`);
                      }}
                      style={{
                        position: 'relative',
                        height: '130px',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        border: isActive ? '2px solid #F2D477' : '1.5px solid rgba(140, 106, 26, 0.45)',
                        backgroundImage: `url('${theme.preview}')`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        boxShadow: isActive ? '0 0 16px rgba(242, 212, 119, 0.65)' : '0 2px 6px rgba(0,0,0,0.4)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease',
                      }}
                    >
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,17,31,0.15) 0%, rgba(6,17,31,0.92) 100%)' }} />

                      {/* Top Active & Delete Badges */}
                      <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                        {theme.isCustom ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeCustomTheme(theme.id);
                              toast.success('Removed custom wallpaper');
                            }}
                            title="Remove custom wallpaper"
                            aria-label={`Remove ${theme.name}`}
                            style={{
                              width: '22px',
                              height: '22px',
                              borderRadius: '50%',
                              border: '1px solid rgba(255,255,255,0.35)',
                              background: 'rgba(6,17,31,0.85)',
                              color: '#FF8A8A',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            ✕
                          </button>
                        ) : <span />}
                        {isActive && (
                          <span style={{
                            fontSize: '0.62rem', background: '#D4A72C', color: '#06111F',
                            borderRadius: '4px', padding: '2px 7px', fontWeight: 800, fontFamily: 'Cinzel, serif',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.5)', letterSpacing: '0.04em'
                          }}>
                            ✓ ACTIVE
                          </span>
                        )}
                      </div>

                      {/* Bottom Name & Action Button */}
                      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <span style={{
                          fontSize: '0.74rem', fontWeight: 700, color: '#FFF7E6',
                          fontFamily: 'Cinzel, serif', textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }}>
                          {theme.name}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChatTheme(selectedUser._id, theme.url);
                            toast.success(`Wallpaper set: ${theme.name}`);
                          }}
                          style={{
                            width: '100%', padding: '4px 6px', fontSize: '0.66rem',
                            background: isActive ? 'linear-gradient(135deg, #8C1821, #C72B32)' : 'rgba(212, 167, 44, 0.2)',
                            border: isActive ? '1px solid #FF6B6B' : '1px solid rgba(212, 167, 44, 0.5)',
                            borderRadius: '4px', color: '#FFF', cursor: 'pointer', fontWeight: 700,
                            fontFamily: 'Cinzel, serif', letterSpacing: '0.03em'
                          }}
                        >
                          {isActive ? '✓ Active' : 'Set Wallpaper'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── FULL-SCREEN MEDIA VIEWER MODAL ── */}
      <Suspense fallback={null}>
        <MediaViewerModal
          isOpen={viewerState.isOpen}
          initialIndex={viewerState.initialIndex}
          mediaItems={mediaItems}
          onClose={() => setViewerState({ isOpen: false, initialIndex: 0 })}
        />
      </Suspense>

      {/* ── Block Confirmation Dialog ── */}
      <Suspense fallback={null}>
        <BlockConfirmModal
          isOpen={confirmBlock}
          onClose={() => setConfirmBlock(false)}
          targetUser={selectedUser}
          onConfirm={async (user) => {
            await blockUser(user._id);
          }}
        />
      </Suspense>

      {/* ── Report Pirate Dialog ── */}
      <Suspense fallback={null}>
        <ReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          targetUser={selectedUser}
          messageId={null}
        />
      </Suspense>

      {/* ── Starred in This Chat Modal ── */}
      <Suspense fallback={null}>
        <StarredMessagesModal
          isOpen={showStarredModal}
          onClose={() => setShowStarredModal(false)}
          filterChatId={selectedUser._id}
        />
      </Suspense>

      {/* ── Disappearing Messages Modal ── */}
      <Suspense fallback={null}>
        <DisappearingMessagesModal
          isOpen={showDisappearingModal}
          onClose={() => setShowDisappearingModal(false)}
          chat={selectedUser}
        />
      </Suspense>
    </div>
  );
};

export default RightSidebar;