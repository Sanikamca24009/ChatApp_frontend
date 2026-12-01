import React, { useContext, useEffect, useRef, useState, useMemo, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import assets from '../assets/assets';
import { formatMessageTime, formatPresence, formatCrewTyping, formatDateSeparator, isDifferentCalendarDay, formatFileSize, getDocumentIcon, getEmojiOnlyMeta, getEmojiAnimationClass, getPaperBubbleMeta, readAndCompressWallpaperFile } from '../lib/utils';
import { ChatContext, PRESET_THEMES } from '../../context/ChatContext';
import { AuthContext } from '../../context/AuthContext';
import { CallContext } from '../../context/CallContext';
import toast from 'react-hot-toast';
const Theme = { DARK: 'dark', LIGHT: 'light', AUTO: 'auto' };
const EmojiStyle = { NATIVE: 'native', APPLE: 'apple', TWITTER: 'twitter', GOOGLE: 'google', FACEBOOK: 'facebook' };
const EmojiPicker = lazy(() => import('emoji-picker-react'));
const MediaPreviewModal = lazy(() => import('./MediaPreviewModal').then(m => ({ default: m.MediaPreviewModal })));
const MediaViewerModal = lazy(() => import('./MediaViewerModal').then(m => ({ default: m.MediaViewerModal })));
const BlockConfirmModal = lazy(() => import('./BlockConfirmModal').then(m => ({ default: m.BlockConfirmModal })));
const ReportModal = lazy(() => import('./ReportModal').then(m => ({ default: m.ReportModal })));
const StarredMessagesModal = lazy(() => import('./StarredMessagesModal').then(m => ({ default: m.StarredMessagesModal })));
const DisappearingMessagesModal = lazy(() => import('./DisappearingMessagesModal').then(m => ({ default: m.DisappearingMessagesModal })));
import VoiceMessageBubble, { stopAllVoiceNotes } from './VoiceMessageBubble';
import {
  isSecureRecordingContext,
  getSupportedAudioMimeType,
  formatVoiceDuration,
  generateWaveformFromBlob,
} from '../lib/audioRecorder';
import { uploadFileDirectlyToCloudinary } from '../lib/mediaUploader';

/* ── Paperclip / Attachment SVG ── */
const PaperclipSVG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2C1810" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
  </svg>
);

/* ── Smiley / Emoji SVG ── */
const SmileySVG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" stroke="#2C1810" strokeWidth="2" />
    <circle cx="9" cy="10" r="1.3" fill="#2C1810" />
    <circle cx="15" cy="10" r="1.3" fill="#2C1810" />
    <path d="M8 14.5C9.2 16.5 11 17.5 12 17.5C13 17.5 14.8 16.5 16 14.5" stroke="#2C1810" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* ── Paper Plane SVG ── */
const PaperPlaneSVG = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M22 2L11 13" stroke="#FFF7E6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="#FFF7E6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

/* ── Gallery SVG ── */
const GallerySVG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3" stroke="#D4A72C" strokeWidth="1.8"/>
    <circle cx="8.5" cy="8.5" r="1.5" fill="#D4A72C"/>
    <path d="M3 16L8 11L12 15L16 10L21 16" stroke="#D4A72C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

/* ── Welcome / Empty State with Sunset Pirate Ship & Crew Background ── */
const WelcomeState = () => (
  <div
    className="gl-welcome-sunset-screen"
    style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      backgroundImage: "url('/sunset_crew_bg.jpg?v=2')",
      backgroundSize: 'cover',
      backgroundPosition: 'center 45%',
      backgroundRepeat: 'no-repeat',
      backgroundColor: '#1C101A',
    }}
  />
);

/* ── Pirate Ship Control-Panel Helm Button ── */
const HelmControlButton = ({ id, label, onClick, children }) => (
  <div className="gl-helm-btn-wrapper">
    <button
      id={id}
      type="button"
      className="gl-helm-control-btn"
      aria-label={label}
      onClick={onClick}
    >
      <svg
        className="gl-helm-svg"
        viewBox="0 0 46 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`goldHelmGrad-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF4BC" />
            <stop offset="28%" stopColor="#E5B93F" />
            <stop offset="70%" stopColor="#D4A72C" />
            <stop offset="100%" stopColor="#8A6314" />
          </linearGradient>
          <radialGradient id={`navyDialGrad-${id}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#10253E" />
            <stop offset="55%" stopColor="#081729" />
            <stop offset="100%" stopColor="#030913" />
          </radialGradient>
          <linearGradient id={`goldIconGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF7CA" />
            <stop offset="40%" stopColor="#F5D37B" />
            <stop offset="100%" stopColor="#D4A72C" />
          </linearGradient>
        </defs>

        {/* 8 Ship Helm Spokes with Turned Brass Handles */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 23 23)`}>
            <line
              x1="23"
              y1="7.5"
              x2="23"
              y2="1.8"
              stroke={`url(#goldHelmGrad-${id})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle
              cx="23"
              cy="1.8"
              r="1.6"
              fill="#F5D37B"
              stroke="#8A6314"
              strokeWidth="0.6"
            />
          </g>
        ))}

        {/* Outer Metallic Brass Rim */}
        <circle
          cx="23"
          cy="23"
          r="17"
          stroke={`url(#goldHelmGrad-${id})`}
          strokeWidth="2.2"
          fill="none"
        />

        {/* Inner Brass Bevel Ring */}
        <circle
          cx="23"
          cy="23"
          r="15.2"
          stroke="#7A5612"
          strokeWidth="0.8"
          fill="none"
        />

        {/* Dark Navy Circular Control Panel Disc */}
        <circle
          cx="23"
          cy="23"
          r="14.6"
          fill={`url(#navyDialGrad-${id})`}
        />

        {/* Specular Highlight Arc */}
        <path
          d="M 12.5 18 A 14.6 14.6 0 0 1 33.5 18"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="0.9"
          strokeLinecap="round"
          fill="none"
        />

        {/* Gold Nautical Action Icon */}
        {children(`url(#goldIconGrad-${id})`)}
      </svg>
    </button>

    {/* Floating Dark Navy Gold-Bordered Tooltip */}
    <span className="gl-helm-tooltip" role="tooltip">
      {label}
    </span>
  </div>
);

const ChatContainer = ({ onToggleRightSidebar, isRightSidebarOpen, onBack }) => {
  const {
    messages, setMessages, selectedUser, setSelectedUser, sendMessage, getMessages,
    chatThemes, setChatTheme, customThemes, addCustomTheme, removeCustomTheme, chatThemeFit, defaultChatTheme, typingUsers, sendTyping, stopTyping,
    users, allUsers, getAllUsers, crews, setLastMessages, getUsers, getCrews, hasMoreMessages, setHasMoreMessages,
    isLoadingOlder, loadMessagesAround, unreadMentions, firstUnreadMention,
    blockedUsers, blockUser, unblockUser,
    searchInChat, targetJumpMessageId, setTargetJumpMessageId,
    starMessage, unstarMessage,
    pinnedMessages, getPinnedMessages, pinMessage, unpinMessage,
    chatSettingsMap, updateChatAction, updateMuteChat,
    disappearingSettings, getDisappearingSetting,
    retrySendMessage, deleteFailedMessage, votePoll
  } = useContext(ChatContext);
  const { authUser, onlineUsers, axios } = useContext(AuthContext);
  const { initiateCall } = useContext(CallContext);
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const themeFileInputRef = useRef(null);
  const [input, setInput] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);

  // In-Chat Message Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [inChatSearchResults, setInChatSearchResults] = useState([]);
  const [inChatSearchTotal, setInChatSearchTotal] = useState(0);
  const [inChatSearchIndex, setInChatSearchIndex] = useState(0);
  const [isInChatSearching, setIsInChatSearching] = useState(false);
  const [inChatSearchError, setInChatSearchError] = useState(null);
  const inChatSearchInputRef = useRef(null);
  const searchAbortCtrlRef = useRef(null);
  const searchDebounceTimerRef = useRef(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [activeMenuMsgId, setActiveMenuMsgId] = useState(null);
  const [menuPosition, setMenuPosition] = useState('below');
  const [activePinIndex, setActivePinIndex] = useState(0);
  const [confirmBlockUser, setConfirmBlockUser] = useState(null);
  const [reportTarget, setReportTarget] = useState(null); // { targetUser, messageId }
  const touchTimerRef = useRef(null);
  const chipTouchTimerRef = useRef(null);

  const isBlockedByMe = Boolean(
    !selectedUser?.isGroup &&
    blockedUsers?.some(b => (b._id === selectedUser?._id || b.blockedId === selectedUser?._id))
  );

  // Fetch disappearing settings & pinned messages for active conversation
  useEffect(() => {
    if (selectedUser?._id && typeof getDisappearingSetting === 'function') {
      getDisappearingSetting(selectedUser._id);
    }
    if (selectedUser?._id && typeof getPinnedMessages === 'function') {
      getPinnedMessages(selectedUser._id);
    }
    setActivePinIndex(0);
  }, [selectedUser?._id, getDisappearingSetting, getPinnedMessages]);

  const currentPinnedMessages = selectedUser?._id ? (pinnedMessages?.[selectedUser._id] || []) : [];
  const safePinIndex = currentPinnedMessages.length > 0 ? Math.min(activePinIndex, currentPinnedMessages.length - 1) : 0;
  const activePinnedMsg = currentPinnedMessages[safePinIndex] || null;

  const getPinnedSnippet = (pMsg) => {
    if (!pMsg) return '';
    if (pMsg.messageType === 'image') return pMsg.text ? `📷 ${pMsg.text}` : '📷 Photo';
    if (pMsg.messageType === 'video') return pMsg.text ? `📹 ${pMsg.text}` : '📹 Video';
    if (pMsg.messageType === 'audio') return '🎤 Voice message';
    if (pMsg.messageType === 'document') return `📄 ${pMsg.fileName || 'Document'}`;
    if (pMsg.messageType === 'contact') return `👤 ${pMsg.contactData?.fullName || 'Contact'}`;
    if (pMsg.messageType === 'poll') return `📊 ${pMsg.pollData?.question || 'Poll'}`;
    if (pMsg.messageType === 'sticker') return pMsg.stickerEmoji || '✨ Sticker';
    return pMsg.text || 'Message';
  };

  const currentDisappearingSecs = selectedUser ? (disappearingSettings?.[selectedUser._id] || 0) : 0;
  const formatDisappearingTooltip = (secs) => {
    let dur = `${secs} seconds`;
    if (secs === 30) dur = "30 seconds";
    else if (secs === 86400) dur = "24 hours";
    else if (secs === 604800) dur = "7 days";
    else if (secs === 7776000) dur = "90 days";
    return `Disappearing messages are on. New messages disappear after ${dur}.`;
  };

  const handleToggleStar = async (msg) => {
    if (!msg?._id) return;
    if (msg.isStarred) {
      await unstarMessage(msg._id);
    } else {
      await starMessage(msg._id);
    }
  };

  const handleTogglePin = async (msg) => {
    if (!msg?._id) return;
    if (msg.isPinned) {
      await unpinMessage(msg._id);
    } else {
      await pinMessage(msg._id);
      setActivePinIndex(0);
    }
  };

  // Mention Autocomplete State
  const [mentionQuery, setMentionQuery] = useState('');
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionActiveIndex, setMentionActiveIndex] = useState(0);
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);
  const [trackedMentions, setTrackedMentions] = useState([]); // array of { id, name }

  // Message Info Modal State (PART B)
  const [messageInfoModalMsg, setMessageInfoModalMsg] = useState(null);
  const [messageInfoData, setMessageInfoData] = useState(null);
  const [isLoadingInfo, setIsLoadingInfo] = useState(false);

  // Header Dropdown & Quick Action Modals State
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showHeaderMuteSubmenu, setShowHeaderMuteSubmenu] = useState(false);
  const [showStarredModal, setShowStarredModal] = useState(false);
  const [showDisappearingModal, setShowDisappearingModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themeSearch, setThemeSearch] = useState('');
  const [headerPinModalMode, setHeaderPinModalMode] = useState(null); // 'lock' | 'unlock_remove' | null
  const [headerPinInput, setHeaderPinInput] = useState('');
  const [headerPinError, setHeaderPinError] = useState('');
  const [isHeaderPinSubmitting, setIsHeaderPinSubmitting] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const headerMenuRef = useRef(null);

  const handleExportChat = () => {
    if (!selectedUser || !messages || messages.length === 0) {
      toast('No messages to export yet', { icon: '📜' });
      return;
    }
    const lines = messages.map((m) => {
      const time = m.createdAt ? new Date(m.createdAt).toLocaleString() : '';
      const sender = (m.senderId === authUser?._id || m.senderId?._id === authUser?._id)
        ? (authUser?.fullName || 'You')
        : (m.senderName || selectedUser.fullName || 'Pirate');
      const body = m.text || (m.messageType ? `[${m.messageType}]` : '[media]');
      return `[${time}] ${sender}: ${body}`;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `strawchat-${(selectedUser.fullName || 'chat').replace(/[^a-z0-9_-]/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Chat exported', { icon: '📥' });
  };

  // Floating Scroll-To-Bottom State & Unread Counter
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const isAtBottomRef = useRef(true);
  const prevMessagesLengthRef = useRef(messages.length);
  const activeChatIdRef = useRef(selectedUser?._id);
  const isInitialLoadRef = useRef(true);
  const lastMessageIdRef = useRef(null);
  const loadingOlderRef = useRef(false);

  // Emoji Picker State & Popover Refs
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiPickerRef = useRef(null);
  const emojiBtnRef = useRef(null);
  const cursorPositionRef = useRef({ start: 0, end: 0 });

  // Edit & Delete State
  const [editingMsg, setEditingMsg] = useState(null);
  const [deletingMsg, setDeletingMsg] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Forward Modal State
  const [forwardingMsg, setForwardingMsg] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [forwardSearch, setForwardSearch] = useState('');
  const [isForwarding, setIsForwarding] = useState(false);
  const [activeReactionPopup, setActiveReactionPopup] = useState(null);

  // Emoji-only Message Tap Animation State & Handler
  const [animatingEmojis, setAnimatingEmojis] = useState({});

  const handleEmojiTapAnimate = useCallback((e, animKey, animClass) => {
    e.stopPropagation();
    setAnimatingEmojis((prev) => ({
      ...prev,
      [animKey]: {
        animClass,
        timestamp: Date.now(),
      },
    }));
  }, []);

  // Media Attachment, Preview & Viewer States
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [previewFiles, setPreviewFiles] = useState([]);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [viewerState, setViewerState] = useState({ isOpen: false, initialIndex: 0 });

  // Handle live message expiration: close media viewer and stop voice notes
  useEffect(() => {
    const handleExpired = (e) => {
      const expiredIds = e.detail?.expiredIds || [];
      if (viewerState.isOpen && expiredIds.includes(messages[viewerState.initialIndex]?._id)) {
        setViewerState(prev => ({ ...prev, isOpen: false }));
        toast("Viewing message has disappeared", { icon: "⏱️" });
      }
      stopAllVoiceNotes();
    };
    window.addEventListener("strawchat:messagesExpired", handleExpired);
    return () => window.removeEventListener("strawchat:messagesExpired", handleExpired);
  }, [viewerState, messages]);
  const photoVideoInputRef = useRef(null);
  const documentInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const stickerInputRef = useRef(null);
  const attachMenuRef = useRef(null);

  // Extended attachment modals: Camera, Contact, Poll, Sticker
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const cameraVideoRef = useRef(null);
  const cameraStreamRef = useRef(null);

  const [showContactModal, setShowContactModal] = useState(false);
  const [contactSearch, setContactSearch] = useState('');

  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollAllowMultiple, setPollAllowMultiple] = useState(false);
  const [isSendingPoll, setIsSendingPoll] = useState(false);

  const [showStickerModal, setShowStickerModal] = useState(false);
  const [isUploadingSticker, setIsUploadingSticker] = useState(false);

  const stopCameraStream = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      cameraStreamRef.current = null;
    }
    setIsCameraReady(false);
  }, []);

  useEffect(() => {
    if (!showCameraModal) {
      stopCameraStream();
      return;
    }
    let cancelled = false;
    setCameraError('');
    setIsCameraReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access unavailable in this browser. Use device picker below.');
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        cameraStreamRef.current = stream;
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
        setIsCameraReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError('Could not open live camera. You can still capture or pick a photo below.');
        }
      });
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [showCameraModal, stopCameraStream]);

  const handleCaptureCameraPhoto = () => {
    const video = cameraVideoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Failed to capture photo');
        return;
      }
      const file = new File([blob], `camera_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setShowCameraModal(false);
      setPreviewFiles([file]);
      setIsPreviewModalOpen(true);
    }, 'image/jpeg', 0.9);
  };

  const handleSendContactCard = async (contact) => {
    if (!contact) return;
    setShowContactModal(false);
    const currentReply = replyingTo;
    setReplyingTo(null);
    await sendMessage({
      messageType: 'contact',
      text: `👤 Contact: ${contact.fullName}`,
      contactData: {
        userId: contact._id,
        fullName: contact.fullName,
        profilePic: contact.profilePic || null,
        bio: contact.bio || ''
      },
      replyTo: currentReply?._id,
    });
  };

  const handleSendPoll = async (e) => {
    e.preventDefault();
    const q = pollQuestion.trim();
    const cleanOpts = pollOptions.map(o => o.trim()).filter(Boolean);
    if (!q) {
      toast.error('Please enter a poll question');
      return;
    }
    if (cleanOpts.length < 2) {
      toast.error('Please add at least 2 options');
      return;
    }
    setIsSendingPoll(true);
    try {
      const currentReply = replyingTo;
      setReplyingTo(null);
      await sendMessage({
        messageType: 'poll',
        text: `📊 Poll: ${q}`,
        pollData: {
          question: q,
          allowMultiple: pollAllowMultiple,
          options: cleanOpts
        },
        replyTo: currentReply?._id,
      });
      setShowPollModal(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      setPollAllowMultiple(false);
    } finally {
      setIsSendingPoll(false);
    }
  };

  const handleSendSticker = async ({ emoji = null, stickerUrl = null }) => {
    setShowStickerModal(false);
    const currentReply = replyingTo;
    setReplyingTo(null);
    await sendMessage({
      messageType: 'sticker',
      text: emoji || '✨ Sticker',
      stickerEmoji: emoji,
      stickerUrl,
      replyTo: currentReply?._id,
    });
  };

  const handleCustomStickerUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Sticker must be an image file');
      return;
    }
    setIsUploadingSticker(true);
    try {
      const uploaded = await uploadFileDirectlyToCloudinary({
        file,
        backendAxios: axios,
      });
      await handleSendSticker({ stickerUrl: uploaded.mediaUrl });
    } catch (err) {
      toast.error(err.message || 'Failed to upload sticker');
    } finally {
      setIsUploadingSticker(false);
    }
  };

  // Voice Recording States & Refs
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSlideCancelling, setIsSlideCancelling] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingStartTimeRef = useRef(0);
  const cancelledRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isSlideCancellingRef = useRef(false);
  const touchStartXRef = useRef(0);

  // Close attach menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        showAttachMenu &&
        attachMenuRef.current &&
        !attachMenuRef.current.contains(e.target)
      ) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAttachMenu]);

  // Load older messages for pagination when scrolling up
  const loadOlderMessages = async () => {
    if (!hasMoreMessages || isLoadingOlder || loadingOlderRef.current || messages.length === 0) return;
    const container = messagesContainerRef.current;
    if (!container) return;

    const oldestMsg = messages[0];
    if (!oldestMsg?._id) return;

    loadingOlderRef.current = true;
    const previousScrollHeight = container.scrollHeight;
    const previousScrollTop = container.scrollTop;

    try {
      await getMessages(selectedUser._id, oldestMsg._id);
    } finally {
      loadingOlderRef.current = false;
      // Preserve scroll position exactly (no jump)
      requestAnimationFrame(() => {
        if (messagesContainerRef.current) {
          const newScrollHeight = messagesContainerRef.current.scrollHeight;
          const diff = newScrollHeight - previousScrollHeight;
          messagesContainerRef.current.scrollTop = previousScrollTop + diff;
        }
      });
    }
  };

  // Scroll event listener for messages container
  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    // Check if scrolled near the top (within 150px) to load older messages
    if (container.scrollTop <= 150 && hasMoreMessages && !isLoadingOlder && !loadingOlderRef.current && messages.length > 0) {
      loadOlderMessages();
    }

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    const isNearBottom = distanceFromBottom <= 100;

    isAtBottomRef.current = isNearBottom;

    if (distanceFromBottom > 300) {
      setShowScrollBottom(true);
    } else if (isNearBottom) {
      setShowScrollBottom(false);
      setUnreadCount(0);
    } else if (unreadCount === 0) {
      setShowScrollBottom(false);
    }
  };

  const handleScrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
    setUnreadCount(0);
    setShowScrollBottom(false);
    isAtBottomRef.current = true;
  };

  // Insert emoji at cursor position and keep focus in input
  const handleEmojiClick = (emojiData) => {
    if (!emojiData || !emojiData.emoji) return;
    const emoji = emojiData.emoji;

    const inputEl = inputRef.current;
    if (inputEl) {
      const hasValidSelection = typeof inputEl.selectionStart === 'number' && inputEl.selectionStart >= 0;
      const start = hasValidSelection ? inputEl.selectionStart : (cursorPositionRef.current.start ?? input.length);
      const end = hasValidSelection ? inputEl.selectionEnd : (cursorPositionRef.current.end ?? input.length);

      const updated = input.substring(0, start) + emoji + input.substring(end);
      setInput(updated);
      sendTyping();

      const nextCursor = start + emoji.length;
      cursorPositionRef.current = { start: nextCursor, end: nextCursor };

      requestAnimationFrame(() => {
        inputEl.focus();
        inputEl.setSelectionRange(nextCursor, nextCursor);
      });
    } else {
      setInput((prev) => prev + emoji);
      sendTyping();
    }
  };

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        showEmojiPicker &&
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(e.target) &&
        emojiBtnRef.current &&
        !emojiBtnRef.current.contains(e.target)
      ) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPicker]);


  const customTheme = selectedUser && chatThemes[selectedUser._id];
  const activeChatTheme = (customTheme && customTheme !== '/chat_theme/chopper.jpg')
    ? customTheme
    : (defaultChatTheme && defaultChatTheme !== '/chat_theme/chopper.jpg' ? defaultChatTheme : '/parchment_texture.jpg');

  // Mention autocomplete trigger check
  const checkMentionTrigger = (text, cursorPos) => {
    if (!selectedUser?.isGroup) {
      setShowMentionDropdown(false);
      return;
    }
    const textBefore = text.slice(0, cursorPos);
    const match = /(?:^|\s)@([^\s@]*)$/.exec(textBefore);
    if (match) {
      const query = match[1];
      const atIndex = match.index + (match[0].startsWith(' ') ? 1 : 0);
      setMentionQuery(query);
      setMentionStartIndex(atIndex);
      setShowMentionDropdown(true);
      setMentionActiveIndex(0);
    } else {
      setShowMentionDropdown(false);
      setMentionQuery('');
      setMentionStartIndex(-1);
    }
  };

  const mentionCandidates = useMemo(() => {
    if (!selectedUser?.isGroup || !showMentionDropdown) return [];

    const isCaptain = selectedUser.captain?._id === authUser?._id || selectedUser.captain === authUser?._id;
    const currentMember = (selectedUser.members || []).find(m => (m._id || m) === authUser?._id);
    const isFirstMate = currentMember?.role === 'First Mate';
    const canMentionEveryone = isCaptain || isFirstMate;

    const list = [];
    const q = (mentionQuery || '').toLowerCase();

    if (canMentionEveryone && 'everyone'.includes(q)) {
      list.push({
        _id: 'everyone',
        isEveryone: true,
        fullName: 'everyone',
        role: 'All Crew',
        avatar: '📢',
      });
    }

    const membersMap = new Map();
    if (selectedUser.captain && selectedUser.captain._id) {
      membersMap.set(selectedUser.captain._id.toString(), {
        _id: selectedUser.captain._id,
        fullName: selectedUser.captain.fullName || 'Captain',
        profilePic: selectedUser.captain.profilePic,
        role: 'Captain',
      });
    }
    (selectedUser.members || []).forEach(m => {
      if (m && m._id) {
        membersMap.set(m._id.toString(), {
          _id: m._id,
          fullName: m.fullName || 'Crewmate',
          profilePic: m.profilePic,
          role: m.role || 'Crewmate',
        });
      }
    });

    Array.from(membersMap.values()).forEach(m => {
      if (!q || m.fullName.toLowerCase().includes(q)) {
        list.push(m);
      }
    });

    return list;
  }, [selectedUser, showMentionDropdown, mentionQuery, authUser?._id]);

  const handleSelectMention = (candidate) => {
    if (!candidate) return;
    const insertName = candidate.isEveryone ? 'everyone' : candidate.fullName;
    const startIdx = mentionStartIndex >= 0 ? mentionStartIndex : 0;
    const before = input.slice(0, startIdx);
    const after = input.slice(startIdx + 1 + mentionQuery.length);
    const nextInput = `${before}@${insertName} ${after}`;

    setInput(nextInput);
    setShowMentionDropdown(false);
    setMentionQuery('');
    setMentionStartIndex(-1);

    if (!candidate.isEveryone) {
      setTrackedMentions(prev => {
        if (prev.some(t => t.id === candidate._id)) return prev;
        return [...prev, { id: candidate._id, name: candidate.fullName }];
      });
    }

    const newCursor = (before + `@${insertName} `).length;
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(newCursor, newCursor);
      }
    }, 20);
  };

  const handleInputKeyDown = (e) => {
    if (showMentionDropdown && mentionCandidates.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionActiveIndex(prev => (prev + 1) % mentionCandidates.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionActiveIndex(prev => (prev - 1 + mentionCandidates.length) % mentionCandidates.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        handleSelectMention(mentionCandidates[mentionActiveIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowMentionDropdown(false);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const extractMentionsFromText = (text) => {
    if (!selectedUser?.isGroup || !text) {
      return { mentions: [], isEveryoneMention: false };
    }

    const mentionsSet = new Set();
    let isEveryone = false;

    if (/(?:^|\s)@everyone(?=$|\s|[.,!?;:])/i.test(text)) {
      isEveryone = true;
    }

    const crewMembers = [];
    if (selectedUser.captain && selectedUser.captain._id) {
      crewMembers.push(selectedUser.captain);
    }
    (selectedUser.members || []).forEach(m => {
      if (m && m._id) crewMembers.push(m);
    });

    crewMembers.forEach(member => {
      const escaped = member.fullName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)@${escaped}(?=$|\\s|[.,!?;:])`, 'i');
      if (regex.test(text)) {
        mentionsSet.add(member._id.toString());
      }
    });

    trackedMentions.forEach(tm => {
      const escaped = tm.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)@${escaped}(?=$|\\s|[.,!?;:])`, 'i');
      if (regex.test(text)) {
        mentionsSet.add(tm.id.toString());
      }
    });

    return {
      mentions: Array.from(mentionsSet),
      isEveryoneMention: isEveryone,
    };
  };

  const renderHighlightedText = (text, query, isCurrentMatchMsg) => {
    if (!text || typeof text !== 'string') return text;
    if (!isSearchOpen || !query || query.trim().length < 2) return text;

    const trimmed = query.trim();
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    if (parts.length <= 1) return text;

    return parts.map((part, i) => {
      if (regex.test(part)) {
        regex.lastIndex = 0;
        return (
          <mark
            key={i}
            className={isCurrentMatchMsg ? 'gl-search-highlight-active' : 'gl-search-highlight'}
          >
            {part}
          </mark>
        );
      }
      return part;
    });
  };

  const renderMessageContent = (msg) => {
    if (!msg || !msg.text) return null;
    const text = msg.text;
    const isCurrentMatchMsg = Boolean(
      inChatSearchResults.length > 0 &&
      inChatSearchResults[inChatSearchIndex]?._id === msg._id
    );

    if (!selectedUser?.isGroup || ((!msg.mentions || msg.mentions.length === 0) && !msg.isEveryoneMention)) {
      return renderHighlightedText(text, inChatSearchQuery, isCurrentMatchMsg);
    }

    const membersMap = new Map();
    if (selectedUser.captain && selectedUser.captain._id) {
      membersMap.set(selectedUser.captain._id.toString(), selectedUser.captain.fullName);
    }
    (selectedUser.members || []).forEach(m => {
      if (m && m._id) membersMap.set(m._id.toString(), m.fullName);
    });

    const targets = [];
    if (msg.isEveryoneMention) {
      targets.push({
        key: 'everyone',
        name: 'everyone',
        isMe: true,
        isEveryone: true,
      });
    }

    (msg.mentions || []).forEach(uid => {
      const uidStr = uid?._id ? uid._id.toString() : uid.toString();
      const memberName = membersMap.get(uidStr);
      if (memberName) {
        targets.push({
          key: uidStr,
          name: memberName,
          isMe: uidStr === authUser?._id,
          isEveryone: false,
        });
      }
    });

    if (targets.length === 0) {
      return renderHighlightedText(text, inChatSearchQuery, isCurrentMatchMsg);
    }

    targets.sort((a, b) => b.name.length - a.name.length);
    const pattern = `(?:^|\\s)@(${targets.map(t => t.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=$|\\s|[.,!?;:])`;
    const regex = new RegExp(pattern, 'gi');

    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const matchStart = match.index + (match[0].startsWith(' ') ? 1 : 0);
      const matchText = match[0].trim();
      const matchedName = match[1];

      if (matchStart > lastIndex) {
        parts.push(renderHighlightedText(text.slice(lastIndex, matchStart), inChatSearchQuery, isCurrentMatchMsg));
      }

      const target = targets.find(t => t.name.toLowerCase() === matchedName.toLowerCase());
      const isMe = target?.isMe;
      const isEveryone = target?.isEveryone;

      parts.push(
        <span
          key={`m-${matchStart}-${matchedName}`}
          className={`gl-mention-pill ${isMe ? 'gl-mention-pill-self' : ''} ${isEveryone ? 'gl-mention-pill-everyone' : ''}`}
        >
          @{matchedName}
        </span>
      );

      lastIndex = matchStart + matchText.length;
    }

    if (lastIndex < text.length) {
      parts.push(renderHighlightedText(text.slice(lastIndex), inChatSearchQuery, isCurrentMatchMsg));
    }

    return parts;
  };

  const formatReceiptTime = (isoString) => {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Today at ${timeStr}`;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `Yesterday at ${timeStr}`;
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
  };

  const handleOpenMessageInfo = async (msg) => {
    if (!msg || !msg._id) return;
    setMessageInfoModalMsg(msg);
    setMessageInfoData(null);
    setIsLoadingInfo(true);
    try {
      const { data } = await axios.get(`/api/messages/info/${msg._id}`);
      if (data.success) {
        setMessageInfoData(data);
      } else {
        toast.error(data.message || 'Failed to load message info');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to load message info');
    } finally {
      setIsLoadingInfo(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInput(val);
    sendTyping();
    checkMentionTrigger(val, e.target.selectionStart);
  };

  const handleStartEdit = (msg) => {
    setEditingMsg(msg);
    setInput(msg.text || '');
    setReplyingTo(null);
    setActiveMenuMsgId(null);
    setShowMentionDropdown(false);
  };

  const handleCancelEdit = () => {
    setEditingMsg(null);
    setInput('');
    setShowMentionDropdown(false);
  };

  const handleOpenDeleteModal = (msg) => {
    setDeletingMsg(msg);
    setActiveMenuMsgId(null);
  };

  const handleReactToMessage = async (msgId, emoji) => {
    setActiveMenuMsgId(null);
    try {
      const { data } = await axios.post(`/api/messages/react/${msgId}`, { emoji });
      if (data.success) {
        setMessages(prev => prev.map(m => m._id === msgId ? { ...m, reactions: data.reactions } : m));
      } else {
        toast.error(data.message || 'Failed to update reaction');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update reaction');
    }
  };

  useEffect(() => {
    const handleCloseReactionPopup = () => {
      setActiveReactionPopup(null);
    };
    window.addEventListener('click', handleCloseReactionPopup);
    return () => window.removeEventListener('click', handleCloseReactionPopup);
  }, []);

  const handleConfirmDelete = async (deleteType) => {
    if (!deletingMsg || isDeleting) return;
    setIsDeleting(true);
    try {
      const { data } = await axios.post(`/api/messages/delete/${deletingMsg._id}`, { deleteType });
      if (data.success) {
        if (deleteType === 'for_me') {
          setMessages(prev => prev.filter(m => m._id !== deletingMsg._id));
        } else {
          setMessages(prev => prev.map(m => m._id === deletingMsg._id
            ? { ...m, text: 'This message was lost at sea', image: null, isDeletedForAll: true }
            : m
          ));
        }
        if (getUsers) getUsers();
        if (getCrews) getCrews();
        setDeletingMsg(null);
      } else {
        toast.error(data.message || 'Failed to delete message');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete message');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (input.trim() === '') return;
    setShowEmojiPicker(false);
    setShowMentionDropdown(false);

    if (editingMsg) {
      const editText = input.trim();
      try {
        const payload = { text: editText };
        if (selectedUser?.isGroup) {
          const { mentions, isEveryoneMention } = extractMentionsFromText(editText);
          payload.mentions = mentions;
          payload.isEveryoneMention = isEveryoneMention;
        }
        const { data } = await axios.put(`/api/messages/edit/${editingMsg._id}`, payload);
        if (data.success) {
          setMessages(prev => prev.map(m => m._id === editingMsg._id
            ? {
                ...m,
                text: editText,
                editedAt: new Date(),
                mentions: data.message?.mentions || payload.mentions || m.mentions,
                isEveryoneMention: data.message?.isEveryoneMention ?? payload.isEveryoneMention ?? m.isEveryoneMention,
              }
            : m
          ));
          setEditingMsg(null);
          setInput('');
          setTrackedMentions([]);
        } else {
          toast.error(data.message || 'Failed to edit message');
        }
      } catch (err) {
        toast.error(err.response?.data?.message || err.message || 'Failed to edit message');
      }
      return;
    }

    const textToSend = input.trim();
    setInput('');
    const currentReply = replyingTo;
    setReplyingTo(null);

    try {
      if (selectedUser?.isGroup) {
        const { mentions, isEveryoneMention } = extractMentionsFromText(textToSend);
        await sendMessage({
          text: textToSend,
          replyTo: currentReply?._id,
          mentions,
          isEveryoneMention,
        });
        setTrackedMentions([]);
      } else {
        await sendMessage({ text: textToSend, replyTo: currentReply?._id });
      }
    } catch (err) {
      setInput(textToSend);
    }
  };

  // Chat media list for full-screen lightbox navigation
  const chatMediaList = useMemo(() => {
    return (messages || [])
      .filter((m) => !m.isDeletedForAll && (m.messageType === 'image' || m.messageType === 'video' || m.image))
      .map((m) => ({
        _id: m._id,
        type: m.messageType || 'image',
        url: m.mediaUrl || m.image,
        fileName: m.fileName || (m.messageType === 'video' ? 'video.mp4' : 'photo.jpg'),
        fileSize: m.fileSize,
        createdAt: m.createdAt,
        senderName: m.senderId === authUser?._id ? 'You' : (m.senderName || selectedUser?.fullName || 'Pirate'),
      }));
  }, [messages, authUser?._id, selectedUser?.fullName]);

  const handleOpenMediaViewer = (msgId) => {
    const idx = chatMediaList.findIndex((item) => item._id === msgId);
    setViewerState({
      isOpen: true,
      initialIndex: idx >= 0 ? idx : 0,
    });
  };

  const handleFilesSelected = (e) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    if (fileList.length > 10) {
      toast.error('Maximum 10 files allowed per send. Taking the first 10.');
    }
    const batch = fileList.slice(0, 10);
    setPreviewFiles(batch);
    setIsPreviewModalOpen(true);
    setShowAttachMenu(false);
    e.target.value = '';
  };

  const handleSendMediaBatch = async ({ text, media }) => {
    if (!media || media.length === 0) return;
    const currentReply = replyingTo;
    setReplyingTo(null);
    let mentions = [];
    let isEveryoneMention = false;
    if (selectedUser?.isGroup && text) {
      const extracted = extractMentionsFromText(text);
      mentions = extracted.mentions;
      isEveryoneMention = extracted.isEveryoneMention;
    }
    await sendMessage({
      text: text || '',
      media: media,
      replyTo: currentReply?._id,
      mentions,
      isEveryoneMention,
    });
  };

  const renderQuoteSnippet = (quoted) => {
    if (!quoted || typeof quoted !== 'object') return 'Original message unavailable';
    if (quoted.isDeletedForAll || quoted.text === 'This message was lost at sea') {
      return <em>This message was lost at sea</em>;
    }
    if (quoted.messageType === 'audio') {
      return `🎤 Voice message (${formatVoiceDuration(quoted.duration || 0)})`;
    }
    if (quoted.text) {
      return quoted.text.length > 55 ? quoted.text.slice(0, 55) + '...' : quoted.text;
    }
    if (quoted.messageType === 'image' || quoted.image) return '📷 Photo';
    if (quoted.messageType === 'video') return '🎥 Video';
    if (quoted.messageType === 'document') return `📄 ${quoted.fileName || 'Document'}`;
    if (quoted.messageType === 'contact') return `👤 ${quoted.contactData?.fullName || 'Contact'}`;
    if (quoted.messageType === 'poll') return `📊 ${quoted.pollData?.question || 'Poll'}`;
    if (quoted.messageType === 'sticker') return quoted.stickerEmoji || '✨ Sticker';
    return 'Original message unavailable';
  };

  const renderStatusReplyQuote = (statusReply) => {
    if (!statusReply || !statusReply.statusId) return null;
    const isExpired = statusReply.isExpired || (statusReply.expiresAt && new Date(statusReply.expiresAt).getTime() <= Date.now());

    return (
      <div
        className="msg-quote-box msg-status-reply-quote"
        style={{
          borderLeft: '3px solid #D4A72C',
          backgroundColor: 'rgba(212, 167, 44, 0.12)',
          padding: '5px 8px',
          marginBottom: '5px',
          borderRadius: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          maxWidth: '100%',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#F2D477', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>📜</span> Status
          </div>
          <div
            style={{
              fontSize: '0.74rem',
              color: isExpired ? '#8E9EAB' : '#E6D3A3',
              fontStyle: isExpired ? 'italic' : 'normal',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '2px',
            }}
          >
            {isExpired
              ? 'This status expired'
              : (statusReply.displayText || statusReply.statusSnippet || (statusReply.statusType === 'video' ? '📹 Video' : statusReply.statusType === 'image' ? '📷 Photo' : 'Status'))}
          </div>
        </div>
        {!isExpired && statusReply.mediaUrl && (
          <img
            src={statusReply.mediaUrl}
            alt="Status preview"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '4px',
              objectFit: 'cover',
              flexShrink: 0,
              border: '1px solid rgba(212,167,44,0.3)',
            }}
          />
        )}
      </div>
    );
  };

  const handleScrollToMessage = async (targetId) => {
    if (!targetId) {
      toast('Original message unavailable', { icon: '📜' });
      return;
    }
    const idStr = typeof targetId === 'object' ? targetId._id : targetId;
    let targetEl = document.getElementById(`msg-${idStr}`);

    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(idStr);
      setTimeout(() => {
        setHighlightedMsgId((curr) => (curr === idStr ? null : curr));
      }, 1500);
      return;
    }

    // Original message is not in current DOM; fetch the window around it
    try {
      const data = await loadMessagesAround(idStr);
      if (data && data.success) {
        requestAnimationFrame(() => {
          setTimeout(() => {
            const el = document.getElementById(`msg-${idStr}`);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setHighlightedMsgId(idStr);
              setTimeout(() => {
                setHighlightedMsgId((curr) => (curr === idStr ? null : curr));
              }, 1500);
            } else {
              toast('Original message unavailable', { icon: '📜' });
            }
          }, 80);
        });
      } else {
        toast('Original message unavailable', { icon: '📜' });
      }
    } catch {
      toast('Original message unavailable', { icon: '📜' });
    }
  };
  const scrollToMessage = handleScrollToMessage;

  // Clear in-chat search when switching conversations
  useEffect(() => {
    setIsSearchOpen(false);
    setInChatSearchQuery('');
    setInChatSearchResults([]);
    setInChatSearchTotal(0);
    setInChatSearchIndex(0);
    setIsInChatSearching(false);
    setInChatSearchError(null);
    if (searchAbortCtrlRef.current) searchAbortCtrlRef.current.abort();
    if (searchDebounceTimerRef.current) clearTimeout(searchDebounceTimerRef.current);
  }, [selectedUser?._id]);

  // Jump to target message from global search or cross-page links
  useEffect(() => {
    if (targetJumpMessageId) {
      const msgId = targetJumpMessageId;
      setTargetJumpMessageId(null);
      setTimeout(() => {
        scrollToMessage(msgId);
      }, 120);
    }
  }, [targetJumpMessageId, selectedUser?._id]);

  const performInChatSearch = useCallback(async (query) => {
    if (searchAbortCtrlRef.current) {
      searchAbortCtrlRef.current.abort();
    }
    const trimmed = (query || '').trim();
    if (trimmed.length < 2) {
      setInChatSearchResults([]);
      setInChatSearchTotal(0);
      setInChatSearchIndex(0);
      setIsInChatSearching(false);
      setInChatSearchError(null);
      return;
    }

    const abortController = new AbortController();
    searchAbortCtrlRef.current = abortController;
    setIsInChatSearching(true);
    setInChatSearchError(null);

    try {
      const data = await searchInChat(selectedUser._id, trimmed, { signal: abortController.signal });
      if (abortController.signal.aborted) return;
      if (data && data.success) {
        const msgs = data.messages || [];
        setInChatSearchResults(msgs);
        setInChatSearchTotal(data.totalMatches || msgs.length);
        setInChatSearchIndex(0);
        setIsInChatSearching(false);
        if (msgs.length > 0) {
          scrollToMessage(msgs[0]._id);
        }
      } else if (data && !data.cancelled) {
        setIsInChatSearching(false);
        setInChatSearchError(data.message || 'Search failed');
        setInChatSearchResults([]);
        setInChatSearchTotal(0);
      }
    } catch (err) {
      if (!abortController.signal.aborted) {
        setIsInChatSearching(false);
        setInChatSearchError(err.message || 'Search failed');
      }
    }
  }, [selectedUser?._id, searchInChat]);

  const handleInChatSearchChange = (e) => {
    const val = e.target.value;
    setInChatSearchQuery(val);
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
    }
    searchDebounceTimerRef.current = setTimeout(() => {
      performInChatSearch(val);
    }, 300);
  };

  const handleNextMatch = () => {
    if (inChatSearchResults.length === 0) return;
    const nextIdx = (inChatSearchIndex + 1) % inChatSearchResults.length;
    setInChatSearchIndex(nextIdx);
    scrollToMessage(inChatSearchResults[nextIdx]._id);
  };

  const handlePrevMatch = () => {
    if (inChatSearchResults.length === 0) return;
    const prevIdx = (inChatSearchIndex - 1 + inChatSearchResults.length) % inChatSearchResults.length;
    setInChatSearchIndex(prevIdx);
    scrollToMessage(inChatSearchResults[prevIdx]._id);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        handlePrevMatch();
      } else {
        handleNextMatch();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCloseSearch();
    }
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setInChatSearchQuery('');
    setInChatSearchResults([]);
    setInChatSearchTotal(0);
    setInChatSearchIndex(0);
    setIsInChatSearching(false);
    setInChatSearchError(null);
    if (searchAbortCtrlRef.current) searchAbortCtrlRef.current.abort();
    if (searchDebounceTimerRef.current) clearTimeout(searchDebounceTimerRef.current);
  };

  const handleCopyMessage = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setActiveMenuMsgId(null);
  };

  const handleOpenForwardModal = (msg) => {
    setForwardingMsg(msg);
    setForwardTargets([]);
    setForwardSearch('');
    setActiveMenuMsgId(null);
  };

  const handleToggleTarget = (chat) => {
    const isSelected = forwardTargets.some(t => t.id === chat.id);
    if (isSelected) {
      setForwardTargets(prev => prev.filter(t => t.id !== chat.id));
    } else {
      if (forwardTargets.length >= 5) {
        toast.error('You can select at most 5 chats to forward to');
        return;
      }
      setForwardTargets(prev => [...prev, chat]);
    }
  };

  const handleConfirmForward = async () => {
    if (!forwardingMsg || forwardTargets.length === 0 || isForwarding) return;
    setIsForwarding(true);
    try {
      const { data } = await axios.post('/api/messages/forward', {
        sourceMessageId: forwardingMsg._id,
        targets: forwardTargets.map(t => ({ id: t.id, type: t.type }))
      });

      if (data.success) {
        if (data.skippedTargets && data.skippedTargets.length > 0) {
          if (data.forwardedCount > 0) {
            toast.success(`Forwarded to ${data.forwardedCount} chat${data.forwardedCount > 1 ? 's' : ''}`);
            toast.error(`${data.skippedTargets.length} target${data.skippedTargets.length > 1 ? 's were' : ' was'} skipped`);
          } else {
            toast.error(`Could not forward message. ${data.skippedTargets.length} target(s) skipped.`);
          }
        } else {
          toast.success(`Forwarded to ${data.forwardedCount} chat${data.forwardedCount > 1 ? 's' : ''}`);
        }

        // Live update for current chat and previews
        if (data.messages && Array.isArray(data.messages)) {
          data.messages.forEach(m => {
            const chatId = m.crewId || (m.senderId === authUser?._id ? m.receiverId : m.senderId);
            if (chatId && setLastMessages) {
              setLastMessages(prev => ({ ...prev, [chatId]: m }));
            }
            if (selectedUser && (selectedUser._id === m.crewId || selectedUser._id === m.receiverId)) {
              if (setMessages) {
                setMessages(prev => {
                  if (prev.some(existing => existing._id === m._id)) return prev;
                  return [...prev, m];
                });
              }
            }
          });
        }

        setForwardingMsg(null);
        setForwardTargets([]);
      } else {
        toast.error(data.message || 'Failed to forward message');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to forward message';
      toast.error(errorMsg);
    } finally {
      setIsForwarding(false);
    }
  };

  const forwardableChats = [
    ...(users || []).map(u => ({
      id: u._id,
      name: u.fullName,
      type: 'user',
      pic: u.profilePic || assets.avatar_icon,
      badge: '🏴‍☠️ Pirate',
    })),
    ...(crews || []).map(c => ({
      id: c._id,
      name: c.name,
      type: 'crew',
      pic: c.image || null,
      flag: c.flag || '⛵',
      badge: '⛵ Crew',
    })),
  ];

  const filteredChats = forwardableChats.filter(c =>
    c.name?.toLowerCase().includes(forwardSearch.toLowerCase().trim())
  );

  const handleTouchStart = (msgId, e) => {
    if (e && e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setMenuPosition(spaceBelow < 280 ? 'above' : 'below');
    }
    touchTimerRef.current = setTimeout(() => {
      setActiveMenuMsgId(msgId);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  const handleChipTouchStart = (msgId, group) => {
    chipTouchTimerRef.current = setTimeout(() => {
      setActiveReactionPopup({ msgId, emoji: group.emoji, users: group.users });
    }, 450);
  };

  const handleChipTouchEnd = () => {
    if (chipTouchTimerRef.current) {
      clearTimeout(chipTouchTimerRef.current);
      chipTouchTimerRef.current = null;
    }
  };

  // Close reply preview, edit mode, forward modal, delete modal, or emoji picker on Esc key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeMenuMsgId) {
          setActiveMenuMsgId(null);
        } else if (showEmojiPicker) {
          setShowEmojiPicker(false);
          inputRef.current?.focus();
        } else if (deletingMsg) {
          setDeletingMsg(null);
        } else if (forwardingMsg) {
          setForwardingMsg(null);
          setForwardTargets([]);
        } else if (editingMsg) {
          handleCancelEdit();
        } else if (replyingTo) {
          setReplyingTo(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMenuMsgId, showEmojiPicker, replyingTo, forwardingMsg, editingMsg, deletingMsg]);

  // Click-outside listener for mobile header dropdown menu
  useEffect(() => {
    if (!showHeaderMenu) return;
    const handleHeaderOutside = (e) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target)) {
        setShowHeaderMenu(false);
      }
    };
    document.addEventListener('pointerdown', handleHeaderOutside);
    return () => document.removeEventListener('pointerdown', handleHeaderOutside);
  }, [showHeaderMenu]);

  // Click-outside listener for active message menu and reaction popup on touch devices
  useEffect(() => {
    if (!activeMenuMsgId && !activeReactionPopup) return;
    const handleOutside = (e) => {
      if (!e.target.closest('.msg-actions-menu') && !e.target.closest('.gl-reaction-popup') && !e.target.closest('.gl-reaction-chip')) {
        setActiveMenuMsgId(null);
        setActiveReactionPopup(null);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [activeMenuMsgId, activeReactionPopup]);

  // ── Voice Recording Handlers & Stream Cleanup ──
  const stopAllMediaTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      mediaStreamRef.current = null;
    }
  }, []);

  const handleSendVoiceNote = async (audioBlob, durationSec, mimeType, extension) => {
    setIsUploadingAudio(true);
    const sendToast = toast.loading('Sending voice message...');
    try {
      const waveform = await generateWaveformFromBlob(audioBlob, 48);
      const fileName = `voice_${Date.now()}.${extension || 'webm'}`;
      const file = new File([audioBlob], fileName, { type: mimeType });

      const uploadResult = await uploadFileDirectlyToCloudinary({
        file,
        backendAxios: axios,
      });

      const clampedDuration = Math.min(180, Math.max(1, Math.round(durationSec)));
      const currentReply = replyingTo;
      setReplyingTo(null);

      await sendMessage({
        media: [{
          mediaPublicId: uploadResult.mediaPublicId,
          mediaUrl: uploadResult.mediaUrl,
          resourceType: 'audio',
          fileName: fileName,
          fileSize: uploadResult.fileSize || file.size,
          mimeType: uploadResult.mimeType || mimeType,
          duration: clampedDuration,
          waveform: waveform,
        }],
        replyTo: currentReply?._id,
      });

      toast.dismiss(sendToast);
      toast.success('Voice message sent!', { icon: '🎙️' });
    } catch (err) {
      toast.dismiss(sendToast);
      console.error('Failed to upload/send voice note:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to send voice message');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const startRecording = async () => {
    if (isRecordingRef.current || mediaRecorderRef.current?.state === 'recording') {
      return;
    }
    if (!isSecureRecordingContext()) {
      toast.error('Voice recording requires a secure context (HTTPS or localhost)');
      return;
    }
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Voice recording is not supported in this browser');
      return;
    }

    stopAllVoiceNotes();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        toast.error('Microphone permission denied. Please allow microphone access.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        toast.error('No microphone found on your device.');
      } else {
        toast.error(err.message || 'Could not access microphone.');
      }
      return;
    }

    const { mimeType, extension } = getSupportedAudioMimeType();
    const options = mimeType ? { mimeType } : undefined;
    let recorder;
    try {
      recorder = new MediaRecorder(mediaStreamRef.current, options);
    } catch {
      recorder = new MediaRecorder(mediaStreamRef.current);
    }

    mediaRecorderRef.current = recorder;
    audioChunksRef.current = [];
    cancelledRef.current = false;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        audioChunksRef.current.push(e.data);
      }
    };

    recorder.onstop = async () => {
      const wasCancelled = cancelledRef.current;
      const chunks = audioChunksRef.current;
      const durationSec = (Date.now() - recordingStartTimeRef.current) / 1000;

      stopAllMediaTracks();
      mediaRecorderRef.current = null;
      isRecordingRef.current = false;
      isSlideCancellingRef.current = false;
      setIsRecording(false);
      setRecordingSeconds(0);
      setIsSlideCancelling(false);
      stopTyping();

      if (wasCancelled) {
        return;
      }

      if (durationSec < 1) {
        toast.error('Voice note discarded (must be at least 1 second)');
        return;
      }

      const effectiveMime = recorder.mimeType || mimeType || 'audio/webm';
      const audioBlob = new Blob(chunks, { type: effectiveMime });
      if (audioBlob.size === 0) {
        toast.error('Audio recording was empty');
        return;
      }

      await handleSendVoiceNote(audioBlob, durationSec, effectiveMime, extension);
    };

    recorder.start(100);
    isRecordingRef.current = true;
    setIsRecording(true);
    setRecordingSeconds(0);
    recordingStartTimeRef.current = Date.now();

    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    recordingTimerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
      setRecordingSeconds(elapsed);
      if (elapsed >= 180) {
        toast('Voice message reached 3-minute limit. Sending...', { icon: '⏱️' });
        stopRecording();
      }
    }, 250);

    sendTyping('recording');
  };

  const stopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopAllMediaTracks();
      isRecordingRef.current = false;
      setIsRecording(false);
      stopTyping();
    }
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopAllMediaTracks();
      isRecordingRef.current = false;
      setIsRecording(false);
      stopTyping();
    }
    toast('Recording cancelled', { icon: '🗑️' });
  };

  const handleMicTouchStart = (e) => {
    if (e.cancelable) e.preventDefault();
    touchStartXRef.current = e.touches[0].clientX;
    isSlideCancellingRef.current = false;
    setIsSlideCancelling(false);
    startRecording();
  };

  const handleMicTouchMove = (e) => {
    if (!isRecordingRef.current) return;
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - touchStartXRef.current;
    const cancelling = deltaX < -50;
    isSlideCancellingRef.current = cancelling;
    setIsSlideCancelling(cancelling);
  };

  const handleMicTouchEnd = () => {
    if (!isRecordingRef.current) return;
    if (isSlideCancellingRef.current) {
      cancelRecording();
    } else {
      stopRecording();
    }
  };

  const handleMicTouchCancel = () => {
    if (isRecordingRef.current) {
      cancelRecording();
    }
  };

  // Reset reply preview, edit mode, delete modal, forward modal, emoji picker, and scroll state when switching chat
  useEffect(() => {
    stopAllVoiceNotes();
    if (isRecordingRef.current) {
      cancelRecording();
    } else {
      stopAllMediaTracks();
    }
    setReplyingTo(null);
    setEditingMsg(null);
    setDeletingMsg(null);
    setForwardingMsg(null);
    setForwardTargets([]);
    setActiveMenuMsgId(null);
    setShowEmojiPicker(false);
    setShowScrollBottom(false);
    setUnreadCount(0);
    isAtBottomRef.current = true;
    isInitialLoadRef.current = true;
    activeChatIdRef.current = selectedUser?._id;
    prevMessagesLengthRef.current = 0;
    lastMessageIdRef.current = null;
    loadingOlderRef.current = false;
    if (setHasMoreMessages) setHasMoreMessages(true);
    if (selectedUser) getMessages(selectedUser._id);
  }, [selectedUser]);

  // Tab hidden / component unmount safety: never leave mic recording active
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isRecordingRef.current) {
        cancelRecording();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      stopAllMediaTracks();
      stopAllVoiceNotes();
    };
  }, [stopAllMediaTracks]);

  // Scroll management: initial load scroll, smooth scroll on send / near bottom, and unread counter while scrolled up
  useEffect(() => {
    if (!selectedUser || !messagesContainerRef.current) return;
    const container = messagesContainerRef.current;

    const isChatSwitch = activeChatIdRef.current !== selectedUser._id;
    if (isChatSwitch) {
      activeChatIdRef.current = selectedUser._id;
      isInitialLoadRef.current = true;
      prevMessagesLengthRef.current = 0;
      lastMessageIdRef.current = null;
    }

    const prevLen = prevMessagesLengthRef.current;
    const currLen = messages.length;

    if (isInitialLoadRef.current) {
      if (currLen > 0) {
        requestAnimationFrame(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
          }
        });
        isInitialLoadRef.current = false;
        isAtBottomRef.current = true;
        setShowScrollBottom(false);
        setUnreadCount(0);
        lastMessageIdRef.current = messages[currLen - 1]?._id;
      }
    } else if (currLen > prevLen) {
      const lastMsg = messages[currLen - 1];
      const isNewMessageAtBottom = lastMsg && lastMsg._id !== lastMessageIdRef.current;

      // Only handle auto-scroll or unread count for messages appended at the bottom (not prepended older messages)
      if (isNewMessageAtBottom) {
        const isMine = lastMsg?.senderId === authUser?._id;

        if (isMine) {
          // Auto-scroll when the user sends a message
          container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth',
          });
          isAtBottomRef.current = true;
          setShowScrollBottom(false);
          setUnreadCount(0);
        } else {
          // Auto-scroll only when user is already near bottom
          if (isAtBottomRef.current) {
            container.scrollTo({
              top: container.scrollHeight,
              behavior: 'smooth',
            });
            setUnreadCount(0);
          } else {
            // Scrolled up: show badge and do NOT force-scroll
            const newCount = currLen - prevLen;
            setUnreadCount((prev) => prev + newCount);
            setShowScrollBottom(true);
          }
        }
        lastMessageIdRef.current = lastMsg?._id;
      }
    }

    prevMessagesLengthRef.current = currLen;
  }, [messages, selectedUser, authUser]);


  if (!selectedUser) return <WelcomeState />;

  const isOnline = onlineUsers.includes(selectedUser._id);
  const currentChatTyping = typingUsers[selectedUser._id];
  const isTyping = Boolean(currentChatTyping && currentChatTyping.length > 0);
  const isRecordingOther = Boolean(currentChatTyping && currentChatTyping.some(u => u.action === 'recording'));

  const presenceText = selectedUser.isGroup
    ? (isTyping
        ? formatCrewTyping(currentChatTyping)
        : `👑 ${selectedUser.captain?._id === authUser?._id ? 'You' : (selectedUser.captain?.fullName || 'Captain')} • ${selectedUser.members?.length || 0} Pirates`)
    : (isTyping
        ? (isRecordingOther
            ? "recording a voice message..."
            : `${selectedUser.fullName?.trim().split(' ')[0] || 'Pirate'} is sharpening swords...`)
        : formatPresence(isOnline, selectedUser.lastSeen));

  return (
    <div
      className={`gl-chat-area ${activeChatTheme ? 'has-theme' : ''}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#06111F',
      }}
    >
      {/* ── Floating Header ── */}
      <div className="gl-chat-header" style={{ position: 'relative', zIndex: 35 }}>
        {/* Back button (mobile) */}
        <button
          id="chat-back-btn"
          type="button"
          onClick={onBack ? onBack : () => setSelectedUser(null)}
          className="gl-chat-back-btn"
          aria-label="Back to conversation list"
          title="Back to conversation list"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2D477" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        {/* ── Grand Line Contact Plaque (Resilient & Responsive) ── */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
          <div
            className="gl-contact-plaque"
            role="button"
            tabIndex={0}
            onClick={() => onToggleRightSidebar && onToggleRightSidebar()}
            onKeyDown={(e) => e.key === 'Enter' && onToggleRightSidebar && onToggleRightSidebar()}
            title={selectedUser.isGroup ? 'View Crew Info' : 'View Contact Info'}
            aria-label={`Active chat: ${selectedUser.fullName}`}
            style={{ cursor: 'pointer' }}
          >
            {/* Glass Message-in-a-Bottle Frame */}
            <span className="gl-bottle-backdrop" aria-hidden="true" />

            {/* Avatar Slot with Ornate Gold Ring */}
            <div className="gl-contact-avatar-slot">
              {selectedUser.isGroup ? (
                <div className="gl-contact-avatar-group">
                  {selectedUser.flag || '⚔️'}
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <img
                    src={selectedUser.profilePic || assets.avatar_icon}
                    alt={selectedUser.fullName}
                    className="gl-contact-avatar-img"
                  />
                  {isOnline && <span className="gl-bottle-online-dot" />}
                </div>
              )}
            </div>

            {/* Name & Online / Crew Status */}
            <div className="gl-contact-text-col" style={{ flex: '1 1 auto', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <span className="gl-contact-title">
                  {selectedUser.fullName}
                </span>
                {selectedUser.isGroup && (
                  <span className="gl-bottle-crew-badge">
                    CREW
                  </span>
                )}
                {currentDisappearingSecs > 0 && (
                  <span
                    id="header-disappearing-timer-icon"
                    className="gl-header-timer-icon"
                    title={formatDisappearingTooltip(currentDisappearingSecs)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'help',
                      fontSize: '0.85rem',
                      lineHeight: 1
                    }}
                    aria-label="Disappearing messages enabled"
                  >
                    ⏱️
                  </span>
                )}
              </div>
              <span
                className="gl-contact-sub"
                title={presenceText}
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                  width: 'max-content',
                  color: isTyping ? 'var(--online)' : '#D6BD86',
                  fontWeight: isTyping ? 600 : 400,
                }}
              >
                {presenceText}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header Actions & Shared 3-Dot Dropdown Wrapper */}
        <div ref={headerMenuRef} style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
          {/* Desktop & Tablet Pirate Ship Control-Panel Header Actions (>= 768px) */}
          <div className="gl-helm-control-cluster" role="toolbar" aria-label="Chat header actions">
            {/* Audio Call */}
            <HelmControlButton
              id="header-audio-call-btn"
              label="Audio Call"
              onClick={() => initiateCall(selectedUser, 'audio')}
            >
              {(goldGrad) => (
                <path
                  d="M29.5 24.8v2.4a1.6 1.6 0 0 1-1.75 1.6 15.5 15.5 0 0 1-6.7-2.4 15.3 15.3 0 0 1-4.65-4.65 15.5 15.5 0 0 1-2.4-6.7A1.6 1.6 0 0 1 15.6 13.3h2.4a1.6 1.6 0 0 1 1.6 1.37c.1.75.28 1.48.55 2.18a1.6 1.6 0 0 1-.36 1.68l-1.02 1.02a12.4 12.4 0 0 0 4.75 4.75l1.02-1.02a1.6 1.6 0 0 1 1.68-.36c.7.27 1.43.45 2.18.55a1.6 1.6 0 0 1 1.3 1.6z"
                  fill={goldGrad}
                  stroke="#B8860B"
                  strokeWidth="0.5"
                  strokeLinejoin="round"
                />
              )}
            </HelmControlButton>

            {/* Video Call */}
            <HelmControlButton
              id="header-video-call-btn"
              label="Video Call"
              onClick={() => initiateCall(selectedUser, 'video')}
            >
              {(goldGrad) => (
                <g>
                  <rect x="14" y="17.5" width="11" height="11" rx="2" fill={goldGrad} stroke="#B8860B" strokeWidth="0.5" />
                  <polygon points="26.5 20 32 16.5 32 29.5 26.5 26" fill={goldGrad} stroke="#B8860B" strokeWidth="0.5" />
                  <circle cx="19.5" cy="23" r="2.4" stroke="#081729" strokeWidth="0.9" fill="none" />
                  <circle cx="19.5" cy="23" r="0.9" fill="#FFF7CA" />
                </g>
              )}
            </HelmControlButton>

            {/* Desktop More Actions */}
            <HelmControlButton
              id="header-desktop-more-btn"
              label="More Options"
              onClick={() => {
                setShowHeaderMuteSubmenu(false);
                setShowHeaderMenu(prev => !prev);
              }}
            >
              {(goldGrad) => (
                <g fill={goldGrad}>
                  <circle cx="23" cy="15" r="2.2" />
                  <circle cx="23" cy="23" r="2.2" />
                  <circle cx="23" cy="31" r="2.2" />
                </g>
              )}
            </HelmControlButton>
          </div>

          {/* Mobile Compact Header Action Cluster (< 768px) */}
          <div className="gl-header-mobile-cluster">
            {/* Quick Voice Call */}
            <button
              type="button"
              className="gl-header-mobile-btn"
              onClick={() => initiateCall(selectedUser, 'audio')}
              title="Audio Call"
              aria-label="Audio Call"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F2D477" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>

            {/* 3-Dots Overflow Menu Trigger */}
            <button
              id="chat-header-more-btn"
              type="button"
              className="gl-header-mobile-btn"
              onClick={() => {
                setShowHeaderMuteSubmenu(false);
                setShowHeaderMenu(prev => !prev);
              }}
              aria-label="More actions"
              title="More actions"
              aria-expanded={showHeaderMenu}
            >
              <span style={{ fontSize: '1.25rem', lineHeight: 1, color: '#F2D477', fontWeight: 700 }}>⋮</span>
            </button>
          </div>

          {/* Unified Overflow Dropdown Menu (Desktop & Mobile) */}
          {showHeaderMenu && (() => {
            const chatSettings = chatSettingsMap?.[selectedUser._id] || {};
            const isLocked = Boolean(chatSettings.isLocked);
            const isFavourite = Boolean(chatSettings.isFavourite);
            const isMuted = Boolean(chatSettings.isMuted);
            const isPinnedChat = Boolean(chatSettings.isPinned);

            return (
              <div
                className="gl-header-dropdown-menu"
                role="menu"
                style={{
                  minWidth: '225px',
                  maxHeight: '78vh',
                  overflowY: 'auto',
                  padding: '6px',
                  gap: '2px',
                  zIndex: 120,
                }}
              >
                {/* Video Call (shown conveniently on mobile; also accessible from header on desktop) */}
                {typeof window !== 'undefined' && window.innerWidth < 768 && (
                  <button
                    type="button"
                    className="gl-header-dropdown-item"
                    style={{ minHeight: '38px', padding: '7px 12px' }}
                    onClick={() => {
                      setShowHeaderMenu(false);
                      initiateCall(selectedUser, 'video');
                    }}
                  >
                    <span className="icon">📹</span>
                    <span>Video Call</span>
                  </button>
                )}

                {/* Contact Info / Crew Info */}
                <button
                  type="button"
                  id="header-menu-info-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    if (onToggleRightSidebar) onToggleRightSidebar();
                  }}
                >
                  <span className="icon">ℹ️</span>
                  <span>{selectedUser.isGroup ? 'Crew info' : 'Contact info'}</span>
                </button>

                {/* Search Messages */}
                <button
                  type="button"
                  id="header-menu-search-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setIsSearchOpen(true);
                    setTimeout(() => inChatSearchInputRef.current?.focus(), 60);
                  }}
                >
                  <span className="icon">🔍</span>
                  <span>Search</span>
                </button>

                {/* Starred Messages */}
                <button
                  type="button"
                  id="header-menu-starred-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setShowStarredModal(true);
                  }}
                >
                  <span className="icon">⭐</span>
                  <span>Starred messages</span>
                </button>

                {/* Disappearing Messages */}
                <button
                  type="button"
                  id="header-menu-disappearing-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setShowDisappearingModal(true);
                  }}
                >
                  <span className="icon">⏱️</span>
                  <span>Disappearing messages</span>
                </button>

                {/* Lock / Unlock Chat */}
                <button
                  type="button"
                  id="header-menu-lock-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setHeaderPinInput('');
                    setHeaderPinError('');
                    setHeaderPinModalMode(isLocked ? 'unlock_remove' : 'lock');
                  }}
                >
                  <span className="icon">{isLocked ? '🔓' : '🔒'}</span>
                  <span>{isLocked ? 'Unlock chat' : 'Lock chat'}</span>
                </button>

                {/* Chat Theme */}
                <button
                  type="button"
                  id="header-menu-theme-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setThemeSearch('');
                    setShowThemeModal(true);
                  }}
                >
                  <span className="icon">🎨</span>
                  <span>Chat theme</span>
                </button>

                {/* Pin / Unpin Chat */}
                <button
                  type="button"
                  id="header-menu-pin-chat-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    updateChatAction(selectedUser._id, isPinnedChat ? 'unpin' : 'pin');
                  }}
                >
                  <span className="icon">📌</span>
                  <span>{isPinnedChat ? 'Unpin chat' : 'Pin chat'}</span>
                </button>

                {/* Add to / Remove from Favourites */}
                <button
                  type="button"
                  id="header-menu-favourite-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    updateChatAction(selectedUser._id, isFavourite ? 'unfavourite' : 'favourite');
                  }}
                >
                  <span className="icon">{isFavourite ? '💔' : '❤️'}</span>
                  <span>{isFavourite ? 'Remove from favourites' : 'Add to favourites'}</span>
                </button>

                {/* Mute Notifications */}
                <div>
                  <button
                    type="button"
                    id="header-menu-mute-btn"
                    className="gl-header-dropdown-item"
                    style={{ minHeight: '38px', padding: '7px 12px', justifyContent: 'space-between' }}
                    onClick={() => {
                      if (isMuted) {
                        setShowHeaderMenu(false);
                        updateMuteChat(selectedUser._id, 'unmute');
                      } else {
                        setShowHeaderMuteSubmenu(prev => !prev);
                      }
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="icon">{isMuted ? '🔔' : '🔇'}</span>
                      <span>{isMuted ? 'Unmute notifications' : 'Mute notifications'}</span>
                    </span>
                    {!isMuted && <span style={{ fontSize: '0.7rem', color: '#D4A72C' }}>{showHeaderMuteSubmenu ? '▾' : '▸'}</span>}
                  </button>
                  {showHeaderMuteSubmenu && !isMuted && (
                    <div style={{ background: 'rgba(3, 10, 20, 0.9)', borderRadius: '8px', margin: '2px 6px', padding: '2px 0' }}>
                      {[
                        { label: '8 hours', value: '8 hours' },
                        { label: '1 week', value: '1 week' },
                        { label: 'Always', value: 'always' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="gl-header-dropdown-item"
                          style={{ minHeight: '32px', padding: '5px 12px 5px 34px', fontSize: '0.8rem' }}
                          onClick={() => {
                            setShowHeaderMuteSubmenu(false);
                            setShowHeaderMenu(false);
                            updateMuteChat(selectedUser._id, opt.value);
                          }}
                        >
                          • {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Export Chat */}
                <button
                  type="button"
                  id="header-menu-export-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    handleExportChat();
                  }}
                >
                  <span className="icon">⬇️</span>
                  <span>Export chat</span>
                </button>

                {/* Close Chat */}
                <button
                  type="button"
                  id="header-menu-close-chat-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setSelectedUser(null);
                  }}
                >
                  <span className="icon">✖️</span>
                  <span>Close chat</span>
                </button>

                <div style={{ height: '1px', background: 'rgba(212, 167, 44, 0.25)', margin: '4px 0' }} />

                {/* Clear Chat */}
                <button
                  type="button"
                  id="header-menu-clear-chat-btn"
                  className="gl-header-dropdown-item"
                  style={{ minHeight: '38px', padding: '7px 12px', color: '#F5B041' }}
                  onClick={() => {
                    setShowHeaderMenu(false);
                    setConfirmClearChat(true);
                  }}
                >
                  <span className="icon">🧹</span>
                  <span>Clear chat</span>
                </button>

                {/* Block & Report actions for 1-to-1 chats */}
                {!selectedUser.isGroup && (
                  <>
                    {isBlockedByMe ? (
                      <button
                        type="button"
                        id="header-unblock-pirate-btn"
                        className="gl-header-dropdown-item"
                        style={{ minHeight: '38px', padding: '7px 12px', color: '#68D391' }}
                        onClick={() => {
                          setShowHeaderMenu(false);
                          unblockUser(selectedUser._id);
                        }}
                      >
                        <span className="icon">🔓</span>
                        <span>Unblock Pirate</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        id="header-block-pirate-btn"
                        className="gl-header-dropdown-item"
                        onClick={() => {
                          setShowHeaderMenu(false);
                          setConfirmBlockUser(selectedUser);
                        }}
                        style={{ minHeight: '38px', padding: '7px 12px', color: '#E74C3C' }}
                      >
                        <span className="icon">🚫</span>
                        <span>Block Pirate</span>
                      </button>
                    )}
                    <button
                      type="button"
                      id="header-report-pirate-btn"
                      className="gl-header-dropdown-item"
                      style={{ minHeight: '38px', padding: '7px 12px' }}
                      onClick={() => {
                        setShowHeaderMenu(false);
                        setReportTarget({ targetUser: selectedUser, messageId: null });
                      }}
                    >
                      <span className="icon">📜</span>
                      <span>Report Pirate</span>
                    </button>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── In-Chat Search Bar (Responsive full width under header) ── */}
      {isSearchOpen && (
        <div className="gl-inchat-search-bar" role="search" aria-label="In-chat message search">
          <div className="gl-inchat-search-input-wrapper">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              ref={inChatSearchInputRef}
              id="in-chat-search-input"
              className="gl-inchat-search-input"
              type="text"
              placeholder={`Search messages in ${selectedUser?.isGroup ? selectedUser.name : selectedUser?.fullName}...`}
              value={inChatSearchQuery}
              onChange={handleInChatSearchChange}
              onKeyDown={handleSearchKeyDown}
              autoFocus
              aria-label="Search messages in this chat"
            />
            {/* Status / Match Counter */}
            {isInChatSearching ? (
              <span className="gl-search-counter">
                <span className="gl-spinner-small" style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid rgba(212,167,44,0.3)', borderTopColor: '#D4A72C', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                <span>Searching...</span>
              </span>
            ) : inChatSearchError ? (
              <span className="gl-search-counter error" title={inChatSearchError}>
                ⚠️ {inChatSearchError}
              </span>
            ) : inChatSearchQuery.trim().length >= 2 ? (
              <span className="gl-search-counter" id="in-chat-match-counter">
                {inChatSearchResults.length === 0 ? 'No results' : `${inChatSearchIndex + 1} of ${inChatSearchTotal}`}
              </span>
            ) : null}
          </div>

          {/* Up (Prev) Arrow */}
          <button
            type="button"
            id="in-chat-search-prev-btn"
            className="gl-search-btn"
            onClick={handlePrevMatch}
            disabled={inChatSearchResults.length <= 1}
            title="Previous match (Shift+Enter)"
            aria-label="Previous match"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>

          {/* Down (Next) Arrow */}
          <button
            type="button"
            id="in-chat-search-next-btn"
            className="gl-search-btn"
            onClick={handleNextMatch}
            disabled={inChatSearchResults.length <= 1}
            title="Next match (Enter)"
            aria-label="Next match"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Close Button */}
          <button
            type="button"
            id="in-chat-search-close-btn"
            className="gl-search-btn"
            onClick={handleCloseSearch}
            title="Close search (Esc)"
            aria-label="Close search"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}

      {/* ── Pinned Message Banner ── */}
      {activePinnedMsg && (
        <div
          id="pinned-message-banner"
          role="button"
          tabIndex={0}
          onClick={() => handleScrollToMessage(activePinnedMsg._id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleScrollToMessage(activePinnedMsg._id);
            }
          }}
          title="Click to jump to pinned message"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '8px 14px',
            background: 'linear-gradient(135deg, rgba(14, 30, 49, 0.96), rgba(6, 17, 31, 0.96))',
            borderBottom: '1px solid rgba(212, 167, 44, 0.35)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
            cursor: 'pointer',
            position: 'relative',
            zIndex: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
            <span
              aria-hidden="true"
              style={{
                fontSize: '0.95rem',
                flexShrink: 0,
                filter: 'drop-shadow(0 0 4px rgba(212, 167, 44, 0.45))',
              }}
            >
              📌
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#F2D477',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  {currentPinnedMessages.length > 1
                    ? `Pinned Message (${safePinIndex + 1}/${currentPinnedMessages.length})`
                    : 'Pinned Message'}
                </span>
                {(activePinnedMsg.senderId === authUser?._id || activePinnedMsg.senderId?._id === authUser?._id || activePinnedMsg.senderName) && (
                  <span style={{ fontSize: '0.7rem', color: '#D6BD86', opacity: 0.9 }}>
                    • {(activePinnedMsg.senderId === authUser?._id || activePinnedMsg.senderId?._id === authUser?._id)
                      ? 'You'
                      : (activePinnedMsg.senderName || selectedUser?.fullName || 'Pirate')}
                  </span>
                )}
              </div>
              <p
                style={{
                  margin: '1px 0 0',
                  fontSize: '0.8rem',
                  color: '#FFF7E6',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {getPinnedSnippet(activePinnedMsg)}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {currentPinnedMessages.length > 1 && (
              <button
                type="button"
                id="pinned-msg-cycle-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  const nextIdx = (safePinIndex + 1) % currentPinnedMessages.length;
                  setActivePinIndex(nextIdx);
                  const nextMsg = currentPinnedMessages[nextIdx];
                  if (nextMsg?._id) handleScrollToMessage(nextMsg._id);
                }}
                title="Next pinned message"
                aria-label="Next pinned message"
                style={{
                  background: 'rgba(212, 167, 44, 0.15)',
                  border: '1px solid rgba(212, 167, 44, 0.4)',
                  color: '#F2D477',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Next ▾
              </button>
            )}
            <button
              type="button"
              id="pinned-msg-unpin-btn"
              onClick={(e) => {
                e.stopPropagation();
                unpinMessage(activePinnedMsg._id);
              }}
              title="Unpin message"
              aria-label="Unpin message"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(212, 167, 44, 0.3)',
                color: '#D6BD86',
                borderRadius: '6px',
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ── Conversation Message Section with Full Fixed Treasure Map Background ── */}
      <div
        className="gl-chat-conversation-wrapper"
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
        }}
      >
        {/* Fixed Stationary Background Layer covering 100% of the conversation area */}
        {activeChatTheme && (
          <div
            className="gl-chat-theme-layer"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              zIndex: 0,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                backgroundImage: `url('${activeChatTheme}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center center',
                backgroundRepeat: 'no-repeat',
              }}
            />
            {/* Subtle overlay so message bubbles and text remain crisp and high contrast */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(6, 17, 31, 0.2)',
              }}
            />
          </div>
        )}

        {/* ── Messages stream (Transparent backdrop so stationary wallpaper shows through) ── */}
        <div
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="gl-messages-container"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '16px 12px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            position: 'relative',
            zIndex: 1,
            background: 'transparent',
          }}
          aria-live="polite"
          aria-label="Messages"
        >
        {/* Themed Loading Older Messages Indicator */}
        {isLoadingOlder && (
          <div className="gl-loading-older-messages" role="status" aria-label="Loading older messages">
            <span className="gl-loading-older-spinner" aria-hidden="true">🧭</span>
            <span>Unfurling older logbook scrolls...</span>
          </div>
        )}

        {(() => {
          const dayGroups = [];
          messages.forEach((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            if (index === 0 || isDifferentCalendarDay(prevMsg?.createdAt, msg.createdAt)) {
              const dateLabel = formatDateSeparator(msg.createdAt);
              const dateKey = msg.createdAt
                ? `${new Date(msg.createdAt).toDateString()}_${index}`
                : `day_${index}`;
              dayGroups.push({
                key: dateKey,
                dateLabel,
                items: [],
              });
            }
            dayGroups[dayGroups.length - 1].items.push({ msg, index });
          });

          return dayGroups.map((group) => (
            <div key={group.key} className="gl-day-group">
              {group.dateLabel && (
                <div className="gl-date-separator">
                  <span className="gl-date-separator-pill">{group.dateLabel}</span>
                </div>
              )}
              {group.items.map(({ msg, index }) => {
                const isMine = msg.senderId === authUser._id;
                const senderPic = isMine
                  ? (authUser?.profilePic || assets.avatar_icon)
                  : (msg.senderPic || selectedUser?.profilePic || assets.avatar_icon);

                const isSeen = selectedUser?.isGroup
                  ? Boolean(msg.seen || (msg.seenBy && msg.seenBy.some(id => id.toString() !== authUser?._id?.toString())))
                  : (msg.status === 'seen' || Boolean(msg.seen));

                const isDelivered = isSeen || (msg.status === 'delivered');
                const isSystemMsg = Boolean(
                  msg.isSystem ||
                  msg.senderRole === 'System' ||
                  (msg.text && msg.text.includes("assembled!") && msg.text.includes("Let's set sail!"))
                );
                const isCrewSystemMsg = Boolean(msg.crewId && isSystemMsg);
                const paperMeta = getPaperBubbleMeta(msg._id || msg.tempId || index);
                const paperDirectionClass = isSystemMsg ? 'paper--system' : (isMine ? 'paper--sent' : 'paper--received');
                const paperClasses = `paper ${paperDirectionClass} paper-edge-${paperMeta.edgeVariant}`;
                const paperStyleVars = {
                  '--paper-x': paperMeta.x,
                  '--paper-y': paperMeta.y,
                  '--paper-flip': paperMeta.flip,
                };
                const shadowWrapClasses = `paper-shadow-wrap ${isSystemMsg ? 'paper-shadow-system' : (isMine ? 'paper-shadow-outgoing' : 'paper-shadow-incoming')} ${highlightedMsgId === msg._id ? 'msg-bubble-highlighted' : ''}`;
                const shadowWrapStyle = {
                  transform: isSystemMsg ? 'none' : `rotate(${paperMeta.rotation})`,
                };

                return (
                  <React.Fragment key={msg._id || index}>
                    <div
                      style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '8px',
                  justifyContent: isSystemMsg ? 'center' : (isMine ? 'flex-end' : 'flex-start'),
                  marginBottom: '2px',
                }}
              >
              {/* Avatar (incoming, hidden for centered system notes) */}
              {!isMine && !isSystemMsg && (
                <img
                  src={senderPic}
                  alt=""
                  className="gl-avatar-sm"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    border: '1.5px solid #D4A72C',
                    flexShrink: 0,
                    marginBottom: '2px',
                  }}
                />
              )}

              {/* Message bubble wrapper */}
              <div
                className={`msg-wrapper ${isSystemMsg ? 'msg-wrapper-system' : (isMine ? 'msg-wrapper-outgoing' : 'msg-wrapper-incoming')} ${inChatSearchResults.length > 0 && inChatSearchResults[inChatSearchIndex]?._id === msg._id ? 'gl-msg-active-match' : ''}`}
                id={`msg-${msg._id}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const spaceBelow = window.innerHeight - rect.bottom;
                  setMenuPosition(spaceBelow < 280 ? 'above' : 'below');
                  setActiveMenuMsgId((prev) => (prev === msg._id ? null : msg._id));
                }}
                onTouchStart={(e) => handleTouchStart(msg._id, e)}
                onTouchEnd={handleTouchEnd}
                onTouchMove={handleTouchEnd}
              >
                {/* Floating Action Menu (Reactions row, Reply, Copy, Forward, Edit, Delete) */}
                {!msg.isDeletedForAll && (
                  <div
                    className={`msg-actions-menu ${activeMenuMsgId === msg._id ? 'active' : ''} ${menuPosition === 'above' ? 'position-above' : 'position-below'}`}
                    onContextMenu={(e) => e.stopPropagation()}
                  >
                    {/* Quick Reaction Row */}
                    {!isCrewSystemMsg && (
                      <div className="msg-reaction-quick-row">
                        {['🏴‍☠️', '⚔️', '🍖', '🍊', '🔥', '👍', '😂', '❤️'].map((em) => {
                          const myReaction = (msg.reactions || []).find(r => {
                            const uid = r.userId?._id ? r.userId._id.toString() : (r.userId ? r.userId.toString() : '');
                            return uid === authUser?._id;
                          });
                          const isSelected = myReaction?.emoji === em;
                          return (
                            <button
                              key={em}
                              type="button"
                              className={`msg-reaction-quick-btn ${isSelected ? 'active' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReactToMessage(msg._id, em);
                              }}
                              title={isSelected ? `Remove ${em}` : `React with ${em}`}
                            >
                              {em}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="msg-actions-btn-group">
                      <button
                        type="button"
                        className="msg-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReplyingTo(msg);
                          setEditingMsg(null);
                          setActiveMenuMsgId(null);
                        }}
                        title="Reply"
                      >
                        <span className="msg-action-icon">↩</span>
                        <span className="msg-action-text">Reply</span>
                      </button>
                      {Boolean(msg.text) && (
                        <button
                          type="button"
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyMessage(msg.text);
                          }}
                          title="Copy text"
                        >
                          <span className="msg-action-icon">📋</span>
                          <span className="msg-action-text">Copy</span>
                        </button>
                      )}
                      {!isCrewSystemMsg && (
                        <button
                          type="button"
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenForwardModal(msg);
                          }}
                          title="Forward message"
                        >
                          <span className="msg-action-icon">↪</span>
                          <span className="msg-action-text">Forward</span>
                        </button>
                      )}
                      {!isCrewSystemMsg && !msg.isDeletedForAll && (
                        <button
                          type="button"
                          id={`msg-star-btn-${msg._id}`}
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStar(msg);
                            setActiveMenuMsgId(null);
                          }}
                          title={msg.isStarred ? "Unstar message" : "Star message"}
                        >
                          <span className="msg-action-icon" style={{ color: msg.isStarred ? '#FFD700' : 'inherit' }}>
                            {msg.isStarred ? '★' : '☆'}
                          </span>
                          <span className="msg-action-text">{msg.isStarred ? 'Unstar' : 'Star'}</span>
                        </button>
                      )}
                      {!isCrewSystemMsg && !msg.isDeletedForAll && (
                        <button
                          type="button"
                          id={`msg-pin-btn-${msg._id}`}
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePin(msg);
                            setActiveMenuMsgId(null);
                          }}
                          title={msg.isPinned ? "Unpin message" : "Pin message"}
                        >
                          <span className="msg-action-icon">📌</span>
                          <span className="msg-action-text">{msg.isPinned ? 'Unpin' : 'Pin'}</span>
                        </button>
                      )}
                      {isMine && !isCrewSystemMsg && !msg.isDeletedForAll && (
                        <button
                          type="button"
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenMessageInfo(msg);
                            setActiveMenuMsgId(null);
                          }}
                          title="Message Info"
                        >
                          <span className="msg-action-icon">ℹ️</span>
                          <span className="msg-action-text">Info</span>
                        </button>
                      )}
                      {isMine && Boolean(msg.text) && msg.messageType !== 'audio' && !isCrewSystemMsg && (Date.now() - new Date(msg.createdAt).getTime() <= 15 * 60 * 1000) && (
                        <button
                          type="button"
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(msg);
                          }}
                          title="Edit message"
                        >
                          <span className="msg-action-icon">✏️</span>
                          <span className="msg-action-text">Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="msg-action-btn msg-action-btn-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDeleteModal(msg);
                        }}
                        title="Delete message"
                      >
                        <span className="msg-action-icon">🗑️</span>
                        <span className="msg-action-text">Delete</span>
                      </button>
                      {!isMine && !isCrewSystemMsg && !msg.isDeletedForAll && (
                        <button
                          type="button"
                          id={`report-msg-${msg._id}`}
                          className="msg-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuMsgId(null);
                            const target = selectedUser.isGroup
                              ? { _id: msg.senderId?._id || msg.senderId, fullName: msg.senderName || 'Pirate' }
                              : selectedUser;
                            setReportTarget({
                              targetUser: target,
                              messageId: msg._id,
                            });
                          }}
                          title="Report message"
                        >
                          <span className="msg-action-icon">📜</span>
                          <span className="msg-action-text">Report</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ width: '100%' }}>
                  {/* Sender Name & Captain / Crewmate Badge for Group chat */}
                  {selectedUser.isGroup && !isMine && !isSystemMsg && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '3px',
                      paddingLeft: '2px',
                    }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#F2D477' }}>
                        {msg.senderName || 'Crewmate'}
                      </span>
                      {msg.senderRole === 'Captain' ? (
                        <span style={{
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          color: '#FFE28A',
                          background: 'rgba(212,167,44,0.25)',
                          border: '1px solid #D4A72C',
                          padding: '0 5px',
                          borderRadius: '4px',
                        }}>
                          👑 Captain
                        </span>
                      ) : (
                        <span style={{
                          fontSize: '0.62rem',
                          color: '#A9A79F',
                          background: 'rgba(255,255,255,0.06)',
                          padding: '0 5px',
                          borderRadius: '4px',
                        }}>
                          ⚓ Crewmate
                        </span>
                      )}
                    </div>
                  )}

                  {selectedUser.isGroup && isMine && !isSystemMsg && msg.senderRole === 'Captain' && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '4px',
                      marginBottom: '3px',
                      paddingRight: '2px',
                    }}>
                      <span style={{
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        color: '#FFE28A',
                        background: 'rgba(212,167,44,0.25)',
                        border: '1px solid #D4A72C',
                        padding: '0 5px',
                        borderRadius: '4px',
                      }}>
                        👑 Captain (You)
                      </span>
                    </div>
                  )}

                  {/* Forwarded label above bubble */}
                  {msg.isForwarded && !msg.isDeletedForAll && (
                    <div
                      className={`msg-forwarded-label ${isMine ? 'outgoing' : 'incoming'}`}
                      style={{
                        fontSize: '0.68rem',
                        fontStyle: 'italic',
                        color: '#D6BD86',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        marginBottom: '3px',
                        paddingLeft: isMine ? '0' : '4px',
                        paddingRight: isMine ? '4px' : '0',
                        justifyContent: isMine ? 'flex-end' : 'flex-start',
                        userSelect: 'none',
                      }}
                    >
                      <span style={{ fontStyle: 'normal', fontSize: '0.72rem' }}>↪</span> Forwarded
                    </div>
                  )}

                  {msg.isDeletedForAll ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-deleted ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{
                          ...paperStyleVars,
                          padding: '11px 18px',
                          fontStyle: 'italic',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span style={{ fontSize: '0.88rem' }} aria-hidden="true">🌊</span>
                        <span style={{ fontSize: '0.83rem' }}>This message was lost at sea</span>
                        <span className="msg-meta-row" style={{ marginLeft: '4px' }}>
                          <span className="msg-time-label">{formatMessageTime(msg.createdAt)}</span>
                        </span>
                      </div>
                    </div>
                  ) : (msg.messageType === 'image' || (!msg.messageType && msg.image)) ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-media ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 16px 10px 16px', flexDirection: 'column', gap: '6px' }}
                      >

                      {/* Status Reply Quote Block */}
                      {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                      {/* Quoted Reply Block */}
                      {msg.replyTo && (
                        <div
                          className="msg-quote-box"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScrollToMessage(msg.replyTo);
                          }}
                          role="button"
                          tabIndex={0}
                          title="Click to jump to quoted message"
                        >
                          <span className="msg-quote-sender">
                            {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                              ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                              : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                  ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                          </span>
                          <span className="msg-quote-text">
                            {renderQuoteSnippet(msg.replyTo)}
                          </span>
                        </div>
                      )}

                      {/* Image Thumbnail - Click opens full-screen MediaViewerModal */}
                      <div
                        className="gl-msg-media-wrapper"
                        onClick={() => handleOpenMediaViewer(msg._id)}
                        title="Click to expand photo"
                        style={{ cursor: 'pointer', position: 'relative' }}
                      >
                        <img
                          src={msg.mediaUrl || msg.image}
                          alt={msg.fileName || 'Shared photo'}
                          style={{
                            maxWidth: 'min(280px, 100%)',
                            width: 'auto',
                            maxHeight: '320px',
                            borderRadius: '6px',
                            border: isMine ? '1.5px solid rgba(212,167,44,0.5)' : '1.5px solid rgba(140,106,26,0.4)',
                            display: 'block',
                            objectFit: 'contain',
                          }}
                          loading="lazy"
                        />
                      </div>

                      {/* Caption */}
                      {msg.text && (
                        <span className="msg-text-content" style={{ padding: '2px 4px 0' }}>{renderMessageContent(msg)}</span>
                      )}

                      <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end', padding: '2px 4px 0' }}>
                        {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                        {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                        <span className="msg-time-label">
                          {formatMessageTime(msg.createdAt)}
                          {msg.editedAt && (
                            <span className="msg-edited-tag" title={`Edited ${formatMessageTime(msg.editedAt)}`}> edited</span>
                          )}
                        </span>
                        {isMine && (
                          <span
                            className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                            title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                          >
                            {isDelivered ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                    </div>
                  ) : msg.messageType === 'video' ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-video ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 16px 10px 16px', flexDirection: 'column', gap: '6px' }}
                      >

                      {/* Status Reply Quote Block */}
                      {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                      {/* Quoted Reply Block */}
                      {msg.replyTo && (
                        <div
                          className="msg-quote-box"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScrollToMessage(msg.replyTo);
                          }}
                          role="button"
                          tabIndex={0}
                          title="Click to jump to quoted message"
                        >
                          <span className="msg-quote-sender">
                            {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                              ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                              : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                  ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                          </span>
                          <span className="msg-quote-text">
                            {renderQuoteSnippet(msg.replyTo)}
                          </span>
                        </div>
                      )}

                      {/* Inline Video Player */}
                      <div className="gl-msg-video-wrapper" style={{ position: 'relative' }}>
                        <video
                          src={msg.mediaUrl}
                          controls
                          preload="metadata"
                          style={{
                            maxWidth: 'min(300px, 100%)',
                            maxHeight: '240px',
                            borderRadius: '6px',
                            border: isMine ? '1.5px solid rgba(212,167,44,0.5)' : '1.5px solid rgba(140,106,26,0.4)',
                            display: 'block',
                            backgroundColor: '#000',
                          }}
                        />
                      </div>

                      {/* Caption */}
                      {msg.text && (
                        <span className="msg-text-content" style={{ padding: '2px 4px 0' }}>{renderMessageContent(msg)}</span>
                      )}

                      <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end', padding: '2px 4px 0' }}>
                        {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                        {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                        <span className="msg-time-label">
                          {formatMessageTime(msg.createdAt)}
                          {msg.editedAt && (
                            <span className="msg-edited-tag" title={`Edited ${formatMessageTime(msg.editedAt)}`}> edited</span>
                          )}
                        </span>
                        {isMine && (
                          <span
                            className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                            title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                          >
                            {isDelivered ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                    </div>
                  ) : msg.messageType === 'document' ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-doc ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 18px 10px 18px', flexDirection: 'column', gap: '6px' }}
                      >

                      {/* Status Reply Quote Block */}
                      {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                      {/* Quoted Reply Block */}
                      {msg.replyTo && (
                        <div
                          className="msg-quote-box"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScrollToMessage(msg.replyTo);
                          }}
                          role="button"
                          tabIndex={0}
                          title="Click to jump to quoted message"
                        >
                          <span className="msg-quote-sender">
                            {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                              ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                              : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                  ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                          </span>
                          <span className="msg-quote-text">
                            {renderQuoteSnippet(msg.replyTo)}
                          </span>
                        </div>
                      )}

                      {/* Document Card */}
                      <a
                        href={msg.mediaUrl}
                        download={msg.fileName || 'document'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gl-msg-doc-card"
                        title={`Download ${msg.fileName || 'document'}`}
                      >
                        <div className="gl-doc-card-icon">
                          {getDocumentIcon(msg.fileName)}
                        </div>
                        <div className="gl-doc-card-info">
                          <span className="gl-doc-card-name" title={msg.fileName}>
                            {renderHighlightedText(msg.fileName || 'Document', inChatSearchQuery, inChatSearchResults.length > 0 && inChatSearchResults[inChatSearchIndex]?._id === msg._id)}
                          </span>
                          <span className="gl-doc-card-size">
                            {formatFileSize(msg.fileSize)}
                          </span>
                        </div>
                        <div className="gl-doc-card-download-btn" aria-label="Download file">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                          </svg>
                        </div>
                      </a>

                      {/* Caption */}
                      {msg.text && (
                        <span className="msg-text-content" style={{ padding: '0 4px' }}>{renderMessageContent(msg)}</span>
                      )}

                      <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end', padding: '2px 4px 0' }}>
                        {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                        {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                        <span className="msg-time-label">
                          {formatMessageTime(msg.createdAt)}
                          {msg.editedAt && (
                            <span className="msg-edited-tag" title={`Edited ${formatMessageTime(msg.editedAt)}`}> edited</span>
                          )}
                        </span>
                        {isMine && (
                          <span
                            className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                            title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                          >
                            {isDelivered ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                    </div>
                  ) : msg.messageType === 'audio' ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-audio ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 18px 10px 18px', flexDirection: 'column', gap: '6px' }}
                      >

                      {/* Status Reply Quote Block */}
                      {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                      {/* Quoted Reply Block */}
                      {msg.replyTo && (
                        <div
                          className="msg-quote-box"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScrollToMessage(msg.replyTo);
                          }}
                          role="button"
                          tabIndex={0}
                          title="Click to jump to quoted message"
                        >
                          <span className="msg-quote-sender">
                            {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                              ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                              : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                  ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                          </span>
                          <span className="msg-quote-text">
                            {renderQuoteSnippet(msg.replyTo)}
                          </span>
                        </div>
                      )}

                      {/* Voice Note Player */}
                      <VoiceMessageBubble
                        message={msg}
                        isMine={isMine}
                        authUser={authUser}
                        backendAxios={axios}
                      />

                      <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end', padding: '2px 4px 0' }}>
                        {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                        {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                        <span className="msg-time-label">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                        {isMine && (
                          <span
                            className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                            title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                          >
                            {isDelivered ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                    </div>
                  ) : msg.messageType === 'contact' && msg.contactData ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-contact ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 18px 10px 18px', flexDirection: 'column', gap: '8px', minWidth: 'min(220px, 64vw)' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={msg.contactData.profilePic || assets.avatar_icon}
                            alt={msg.contactData.fullName}
                            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #6b4a1f', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {msg.contactData.fullName}
                            </div>
                            <div style={{ fontSize: '0.72rem', opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {msg.contactData.bio || 'Shared Contact'}
                            </div>
                          </div>
                        </div>
                        {(() => {
                          const targetChat = (users || []).find(u => u._id === msg.contactData.userId);
                          if (!targetChat) return null;
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUser(targetChat);
                              }}
                              style={{
                                width: '100%',
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid rgba(92,54,18,0.45)',
                                background: 'rgba(43,26,10,0.12)',
                                color: '#2b1a0a',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              💬 Message {targetChat.fullName.split(' ')[0]}
                            </button>
                          );
                        })()}
                        <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end' }}>
                          <span className="msg-time-label">{formatMessageTime(msg.createdAt)}</span>
                          {isMine && (
                            <span className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}>
                              {isDelivered ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : msg.messageType === 'poll' && msg.pollData ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-poll ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '13px 18px 10px 18px', flexDirection: 'column', gap: '8px', minWidth: 'min(235px, 66vw)' }}
                      >
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                          <span>📊</span>
                          <span>{msg.pollData.question}</span>
                        </div>
                        <div style={{ fontSize: '0.68rem', opacity: 0.78, marginTop: '-4px' }}>
                          {msg.pollData.allowMultiple ? 'Select one or more' : 'Select one'}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                          {(() => {
                            const opts = msg.pollData.options || [];
                            const totalVotes = opts.reduce((acc, o) => acc + (o.votes?.length || 0), 0);
                            return opts.map((opt, oIdx) => {
                              const votes = opt.votes || [];
                              const hasVoted = votes.some(v => (v?._id || v)?.toString() === authUser?._id?.toString());
                              const pct = totalVotes > 0 ? Math.round((votes.length / totalVotes) * 100) : 0;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    votePoll(msg._id, oIdx);
                                  }}
                                  style={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    width: '100%',
                                    textAlign: 'left',
                                    padding: '7px 10px',
                                    borderRadius: '7px',
                                    border: hasVoted ? '1.5px solid #4a230d' : '1px solid rgba(92,54,18,0.38)',
                                    background: 'rgba(43,26,10,0.08)',
                                    color: 'inherit',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '8px',
                                  }}
                                >
                                  <span
                                    style={{
                                      position: 'absolute',
                                      left: 0,
                                      top: 0,
                                      bottom: 0,
                                      width: `${pct}%`,
                                      background: hasVoted ? 'rgba(92, 54, 18, 0.24)' : 'rgba(92, 54, 18, 0.12)',
                                      transition: 'width 0.25s ease',
                                      pointerEvents: 'none',
                                    }}
                                  />
                                  <span style={{ position: 'relative', zIndex: 1, fontSize: '0.8rem', fontWeight: hasVoted ? 700 : 600 }}>
                                    {hasVoted ? '☑ ' : '☐ '}{opt.text}
                                  </span>
                                  <span style={{ position: 'relative', zIndex: 1, fontSize: '0.72rem', fontWeight: 700, opacity: 0.85 }}>
                                    {votes.length} ({pct}%)
                                  </span>
                                </button>
                              );
                            });
                          })()}
                        </div>
                        <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end' }}>
                          <span className="msg-time-label">{formatMessageTime(msg.createdAt)}</span>
                          {isMine && (
                            <span className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}>
                              {isDelivered ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : msg.messageType === 'sticker' ? (
                    <div className={shadowWrapClasses} style={shadowWrapStyle}>
                      <div
                        className={`msg-bubble msg-bubble-sticker ${isMine ? 'msg-outgoing' : 'msg-incoming'} ${paperClasses}`}
                        style={{ ...paperStyleVars, padding: '12px 18px 10px 18px', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
                      >
                        {msg.stickerUrl ? (
                          <img
                            src={msg.stickerUrl}
                            alt="Sticker"
                            style={{ width: '110px', height: '110px', objectFit: 'contain', display: 'block', borderRadius: '8px' }}
                          />
                        ) : (
                          <span style={{ fontSize: '3.2rem', lineHeight: 1.1, userSelect: 'none' }}>
                            {msg.stickerEmoji || '🏴‍☠️'}
                          </span>
                        )}
                        <div className="msg-meta-row" style={{ width: '100%', justifyContent: 'flex-end' }}>
                          <span className="msg-time-label">{formatMessageTime(msg.createdAt)}</span>
                          {isMine && (
                            <span className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}>
                              {isDelivered ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (() => {
                    const emojiMeta = (!msg.messageType || msg.messageType === 'text') && !msg.image && !msg.mediaUrl
                      ? getEmojiOnlyMeta(msg.text)
                      : { isEmojiOnly: false };

                    if (emojiMeta.isEmojiOnly) {
                      return (
                        <div
                          className={`emoji-only-message ${isMine ? 'outgoing' : 'incoming'} ${emojiMeta.count === 1 ? 'single-emoji' : 'multi-emoji'} ${highlightedMsgId === msg._id ? 'msg-bubble-highlighted' : ''}`}
                          role="article"
                          aria-label={`${isMine ? 'You' : (selectedUser.isGroup ? (msg.senderName || 'Pirate') : selectedUser.fullName)}: ${msg.text}`}
                        >
                          {/* Status Reply Quote Block */}
                          {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                          {/* Quoted Reply Block */}
                          {msg.replyTo && (
                            <div
                              className="msg-quote-box"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleScrollToMessage(msg.replyTo);
                              }}
                              role="button"
                              tabIndex={0}
                              title="Click to jump to quoted message"
                            >
                              <span className="msg-quote-sender">
                                {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                                  ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                      ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                      : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                              </span>
                              <span className="msg-quote-text">
                                {renderQuoteSnippet(msg.replyTo)}
                              </span>
                            </div>
                          )}

                          {/* Emoji Glyph Container */}
                          <div className="emoji-glyph-container">
                            {emojiMeta.emojis.map((emojiChar, eIdx) => {
                              const animKey = `${msg._id || msg.tempId || index}_${eIdx}`;
                              const animState = animatingEmojis[animKey];
                              const defaultAnimClass = getEmojiAnimationClass(emojiChar);
                              const activeAnimClass = animState?.animClass || '';

                              return (
                                <span
                                  key={`${animKey}_${animState?.timestamp || 0}`}
                                  className={`emoji-glyph ${activeAnimClass}`}
                                  onClick={(e) => handleEmojiTapAnimate(e, animKey, defaultAnimClass)}
                                  role="button"
                                  tabIndex={0}
                                  aria-label={`Emoji ${emojiChar}`}
                                >
                                  {emojiChar}
                                </span>
                              );
                            })}
                          </div>

                          {/* Subtle Meta Row */}
                          <div className="emoji-meta-row">
                            {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                        {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                            <span className="msg-time-label">
                              {formatMessageTime(msg.createdAt)}
                              {msg.editedAt && (
                                <span className="msg-edited-tag" title={`Edited ${formatMessageTime(msg.editedAt)}`}> edited</span>
                              )}
                            </span>
                            {isMine && (
                              <span
                                className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                                title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                              >
                                {isDelivered ? '✓✓' : '✓'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className={shadowWrapClasses} style={shadowWrapStyle}>
                        <div
                          className={`msg-bubble ${isSystemMsg ? '' : (isMine ? 'msg-outgoing' : 'msg-incoming')} ${paperClasses}`}
                          style={paperStyleVars}
                          role="article"
                          aria-label={`${isSystemMsg ? 'System' : (isMine ? 'You' : (selectedUser.isGroup ? (msg.senderName || 'Pirate') : selectedUser.fullName))}: ${msg.text}`}
                        >
                          {/* Status Reply Quote Block */}
                          {Boolean(msg.statusReply && msg.statusReply.statusId) && renderStatusReplyQuote(msg.statusReply)}

                          {/* Quoted Reply Block */}
                          {msg.replyTo && (
                            <div
                              className="msg-quote-box"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleScrollToMessage(msg.replyTo);
                              }}
                              role="button"
                              tabIndex={0}
                              title="Click to jump to quoted message"
                            >
                              <span className="msg-quote-sender">
                                {typeof msg.replyTo === 'object' && msg.replyTo.senderName
                                  ? (msg.replyTo.senderId === authUser?._id || msg.replyTo.senderId?._id === authUser?._id ? 'You' : msg.replyTo.senderName)
                                  : (typeof msg.replyTo === 'object' && msg.replyTo.senderId?.fullName
                                      ? (msg.replyTo.senderId._id === authUser?._id ? 'You' : msg.replyTo.senderId.fullName)
                                      : (typeof msg.replyTo === 'object' && msg.replyTo.senderId === authUser?._id ? 'You' : (selectedUser.isGroup ? 'Pirate' : selectedUser.fullName)))}
                              </span>
                              <span className="msg-quote-text">
                                {renderQuoteSnippet(msg.replyTo)}
                              </span>
                            </div>
                          )}

                          <span className="msg-text-content">{renderMessageContent(msg)}</span>
                          <span className="msg-meta-row">
                            {msg.isPinned && <span className="msg-pin-badge" title="Pinned message" style={{ color: '#F2D477', marginRight: '4px', fontSize: '0.8em' }}>📌</span>}
                            {msg.isStarred && <span className="msg-gold-star" title="Starred by you" style={{ color: '#FFD700', marginRight: '4px', fontSize: '0.85em', textShadow: '0 0 3px rgba(255,215,0,0.5)' }}>★</span>}
                            <span className="msg-time-label">
                              {formatMessageTime(msg.createdAt)}
                              {msg.editedAt && (
                                <span className="msg-edited-tag" title={`Edited ${formatMessageTime(msg.editedAt)}`}> edited</span>
                              )}
                            </span>
                            {isMine && !isSystemMsg && (
                              <span
                                className={`msg-checks-label ${isSeen ? 'seen' : isDelivered ? 'delivered' : 'sent'}`}
                                title={isSeen ? 'Seen' : isDelivered ? 'Delivered' : 'Sent (User Offline)'}
                              >
                                {isDelivered ? '✓✓' : '✓'}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Reaction Chips Row under the bubble */}
                  {!msg.isDeletedForAll && Boolean(msg.reactions && msg.reactions.length > 0) && (() => {
                    const reactionGroups = (msg.reactions || []).reduce((acc, r) => {
                      if (!acc[r.emoji]) {
                        acc[r.emoji] = {
                          emoji: r.emoji,
                          count: 0,
                          users: [],
                          hasReacted: false,
                        };
                      }
                      acc[r.emoji].count += 1;
                      const uid = r.userId?._id ? r.userId._id.toString() : (r.userId ? r.userId.toString() : '');
                      const isMe = uid === authUser?._id;
                      const userName = isMe ? 'You' : (r.userId?.fullName || 'Pirate');
                      acc[r.emoji].users.push(userName);
                      if (isMe) acc[r.emoji].hasReacted = true;
                      return acc;
                    }, {});

                    const groups = Object.values(reactionGroups);
                    if (groups.length === 0) return null;

                    return (
                      <div
                        className={`gl-reaction-chips-row ${isMine ? 'outgoing' : 'incoming'}`}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px',
                          marginTop: '3px',
                          justifyContent: isMine ? 'flex-end' : 'flex-start',
                          position: 'relative'
                        }}
                      >
                        {groups.map((group) => {
                          const isPopupOpen = activeReactionPopup?.msgId === msg._id && activeReactionPopup?.emoji === group.emoji;
                          return (
                            <div key={group.emoji} style={{ position: 'relative' }}>
                              <button
                                type="button"
                                className={`gl-reaction-chip ${group.hasReacted ? 'gl-reaction-mine' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReactToMessage(msg._id, group.emoji);
                                }}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setActiveReactionPopup(isPopupOpen ? null : { msgId: msg._id, emoji: group.emoji, users: group.users });
                                }}
                                onTouchStart={() => handleChipTouchStart(msg._id, group)}
                                onTouchEnd={handleChipTouchEnd}
                                onTouchMove={handleChipTouchEnd}
                                title={`Reacted by: ${group.users.join(', ')} (Right-click or long-press to see pirates)`}
                                aria-label={`${group.emoji} ${group.count} reactions`}
                              >
                                <span className="gl-reaction-emoji">{group.emoji}</span>
                                <span className="gl-reaction-count">{group.count}</span>
                              </button>

                              {/* Themed Popup Plaque listing who reacted */}
                              {isPopupOpen && (
                                <div
                                  className="gl-reaction-popup"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="gl-reaction-popup-header">
                                    <span>{group.emoji} {group.count}</span>
                                    <button
                                      type="button"
                                      className="gl-reaction-popup-close"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveReactionPopup(null);
                                      }}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                  <div className="gl-reaction-popup-list">
                                    {group.users.map((uname, idx) => (
                                      <div key={idx} className="gl-reaction-popup-user">
                                        <span className="gl-reaction-user-bullet">⚔️</span>
                                        <span>{uname}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Failed send retry and delete action bar */}
                  {isMine && (msg.status === 'failed' || msg.failedToSend) && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginTop: '4px',
                        fontSize: '0.75rem',
                        justifyContent: 'flex-end',
                        fontFamily: 'Outfit, sans-serif',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          retrySendMessage(msg);
                        }}
                        style={{
                          background: 'rgba(214, 69, 69, 0.25)',
                          border: '1px solid #D64545',
                          color: '#FF8A8A',
                          borderRadius: '12px',
                          padding: '3px 10px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 600,
                        }}
                        title="Tap to retry sending this message"
                      >
                        <span>⚠️ Not sent, tap to retry</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFailedMessage(msg._id || msg.clientMessageId);
                        }}
                        style={{
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          color: '#D6BD86',
                          borderRadius: '12px',
                          padding: '3px 8px',
                          cursor: 'pointer',
                        }}
                        title="Delete unsent message"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Avatar (outgoing) */}
              {isMine && (
                <img
                  src={senderPic}
                  alt=""
                  className="gl-avatar-sm"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    border: '1.5px solid #D4A72C',
                    flexShrink: 0,
                    marginBottom: '2px',
                  }}
                />
              )}
                  </div>
                </React.Fragment>
                );
              })}
            </div>
          ));
        })()}
      </div>

      {/* ── Floating Controls: Scroll-To-Bottom & Unread Mention Jump ── */}
      <div style={{ position: 'relative', width: '100%', height: 0, zIndex: 12 }}>
        {selectedUser?.isGroup && (unreadMentions?.[selectedUser._id] > 0) && firstUnreadMention?.[selectedUser._id] && (
          <div className="gl-mention-jump-container">
            <button
              id="jump-to-mention-btn"
              type="button"
              className="gl-mention-jump-btn"
              onClick={() => handleScrollToMessage(firstUnreadMention[selectedUser._id])}
              aria-label="Jump to first unread mention"
              title="Jump to first unread mention"
            >
              <span className="gl-mention-jump-icon">@</span>
              <span className="gl-mention-jump-badge">
                {unreadMentions[selectedUser._id] > 99 ? '99+' : unreadMentions[selectedUser._id]}
              </span>
            </button>
          </div>
        )}

        {showScrollBottom && (
          <div className="gl-scroll-bottom-container">
            <button
              id="scroll-to-bottom-btn"
              type="button"
              className="gl-scroll-bottom-btn"
              onClick={handleScrollToBottom}
              aria-label="Scroll to bottom"
              title="Scroll to bottom"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
                <line x1="12" y1="5" x2="12" y2="15" />
              </svg>
              {unreadCount > 0 && (
                <span className="gl-scroll-unread-badge" aria-label={`${unreadCount} unread messages`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>
      </div>

      {/* ── Reply Preview Bar (above Composer) ── */}
      {replyingTo && (
        <div className="gl-reply-preview-bar">
          <div className="gl-reply-preview-left">
            <div className="gl-reply-preview-indicator" />
            <div className="gl-reply-preview-content">
              <span className="gl-reply-preview-author">
                Replying to {replyingTo.senderId === authUser?._id || replyingTo.senderId?._id === authUser?._id
                  ? 'Yourself'
                  : (replyingTo.senderName || selectedUser.fullName)}
              </span>
              <span className="gl-reply-preview-snippet">
                {replyingTo.text
                  ? (replyingTo.text.length > 60 ? replyingTo.text.slice(0, 60) + '...' : replyingTo.text)
                  : (replyingTo.messageType === 'audio'
                      ? `🎤 Voice message (${formatVoiceDuration(replyingTo.duration || 0)})`
                      : (replyingTo.messageType === 'image' || replyingTo.image
                          ? '📷 Photo'
                          : (replyingTo.messageType === 'video'
                              ? '🎥 Video'
                              : (replyingTo.messageType === 'document'
                                  ? `📄 ${replyingTo.fileName || 'Document'}`
                                  : ''))))}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="gl-reply-preview-close"
            onClick={() => setReplyingTo(null)}
            aria-label="Cancel reply (Esc)"
            title="Cancel reply (Esc)"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Edit Preview Bar (above Composer) ── */}
      {editingMsg && (
        <div className="gl-edit-preview-bar">
          <div className="gl-edit-preview-left">
            <span className="gl-edit-preview-icon" aria-hidden="true">✏️</span>
            <div className="gl-edit-preview-content">
              <span className="gl-edit-preview-title">Editing caption/message</span>
              <span className="gl-edit-preview-snippet">
                {editingMsg.text
                  ? (editingMsg.text.length > 60 ? editingMsg.text.slice(0, 60) + '...' : editingMsg.text)
                  : (editingMsg.messageType === 'image' || editingMsg.image
                      ? '📷 Add Caption'
                      : (editingMsg.messageType === 'video'
                          ? '🎥 Add Caption'
                          : (editingMsg.messageType === 'document'
                              ? `📄 ${editingMsg.fileName || 'Document'}`
                              : '')))}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="gl-edit-preview-close"
            onClick={handleCancelEdit}
            aria-label="Cancel edit (Esc)"
            title="Cancel edit (Esc)"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Message Composer (Floating Aged Parchment Bar) ── */}
      <div className="gl-composer" style={{ position: 'relative', zIndex: 10 }}>
        {isBlockedByMe ? (
          <div
            id="composer-blocked-notice"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              padding: '12px 18px',
              background: 'rgba(18, 10, 10, 0.95)',
              border: '1.5px solid rgba(231, 76, 60, 0.5)',
              borderRadius: '12px',
              color: '#F2D477',
              boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            }}
          >
            <span style={{ fontSize: '1.25rem' }}>🚫</span>
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#FFF7E6', fontFamily: 'Outfit, sans-serif' }}>
              You have blocked this pirate. Unblock to send messages.
            </span>
            <button
              type="button"
              id="composer-unblock-btn"
              onClick={() => unblockUser(selectedUser._id)}
              style={{
                background: 'linear-gradient(135deg, #8C1821 0%, #C72B32 100%)',
                border: '1.5px solid #F2D477',
                color: '#FFF7E6',
                borderRadius: '6px',
                padding: '6px 14px',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'Cinzel, serif',
                letterSpacing: '0.04em',
                boxShadow: '0 2px 8px rgba(140,24,33,0.5)',
              }}
            >
              Unblock
            </button>
          </div>
        ) : isRecording ? (
          <div className="gl-composer-recording-bar">
            <div className="gl-recording-indicator-wrap">
              <span className="gl-recording-pulse-dot" aria-hidden="true" />
              <span className="gl-recording-timer">
                {formatVoiceDuration(recordingSeconds)}
              </span>
              <span className="gl-recording-status-text">
                {isSlideCancelling ? '‹ Release to cancel' : 'Recording voice message...'}
              </span>
            </div>

            <div className="gl-recording-actions">
              <button
                type="button"
                id="cancel-recording-btn"
                className="gl-recording-cancel-btn"
                onClick={cancelRecording}
                title="Discard recording"
                aria-label="Discard recording"
              >
                🗑️
              </button>
              <button
                type="button"
                id="send-recording-btn"
                className="gl-recording-send-btn"
                onClick={stopRecording}
                title="Send voice message"
                aria-label="Send voice message"
                disabled={isUploadingAudio}
              >
                <PaperPlaneSVG />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
              <div
                ref={emojiPickerRef}
                className="gl-emoji-picker-popover"
                onClick={(e) => e.stopPropagation()}
              >
                <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: '#D4A72C' }}>⚓ Loading pirate emojis...</div>}>
                  <EmojiPicker
                    theme={Theme.DARK}
                    emojiStyle={EmojiStyle.NATIVE}
                    onEmojiClick={handleEmojiClick}
                    lazyLoadEmojis={true}
                    searchPlaceHolder="Search pirate emojis..."
                    width={typeof window !== 'undefined' && window.innerWidth < 420 ? '100%' : 320}
                    height={380}
                  />
                </Suspense>
              </div>
            )}

            {/* Mention Autocomplete Dropdown (Crews only) */}
            {showMentionDropdown && mentionCandidates.length > 0 && (
              <div
                className="gl-mention-dropdown"
                role="listbox"
                aria-label="Crew members mention suggestions"
                onMouseDown={(e) => e.preventDefault()}
              >
                <div className="gl-mention-dropdown-header">
                  <span className="font-cinzel" style={{ fontSize: '0.72rem', color: '#D4A72C', fontWeight: 700 }}>
                    🏴‍☠️ MENTION PIRATES
                  </span>
                  <span className="gl-mention-dropdown-count">{mentionCandidates.length}</span>
                </div>
                <div className="gl-mention-dropdown-list">
                  {mentionCandidates.map((candidate, idx) => {
                    const isSelected = idx === mentionActiveIndex;
                    return (
                      <div
                        key={candidate._id}
                        role="option"
                        aria-selected={isSelected}
                        className={`gl-mention-dropdown-item ${isSelected ? 'active' : ''}`}
                        onClick={() => handleSelectMention(candidate)}
                        onMouseEnter={() => setMentionActiveIndex(idx)}
                      >
                        {candidate.isEveryone ? (
                          <div className="gl-mention-avatar-everyone">
                            <span>📢</span>
                          </div>
                        ) : candidate.profilePic ? (
                          <img
                            src={candidate.profilePic}
                            alt=""
                            className="gl-mention-avatar-img"
                          />
                        ) : (
                          <div className="gl-mention-avatar-placeholder">
                            {(candidate.fullName || 'P').charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="gl-mention-item-info">
                          <span className="gl-mention-item-name">
                            {candidate.isEveryone ? '@everyone' : candidate.fullName}
                          </span>
                          <span className="gl-mention-item-role">
                            {candidate.role || 'Crewmate'}
                          </span>
                        </div>

                        {isSelected && (
                          <span className="gl-mention-item-hint">↵</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Attachment Button & Menu (Photos/Videos, Documents) */}
            <div className="gl-composer-attach-wrapper" ref={attachMenuRef} style={{ position: 'relative' }}>
              <button
                id="chat-attach-btn"
                type="button"
                className={`gl-composer-upload-btn ${showAttachMenu ? 'active' : ''}`}
                onClick={() => setShowAttachMenu((prev) => !prev)}
                aria-label="Attach files"
                title="Attach cargo (Photos, Videos, Documents)"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <PaperclipSVG />
              </button>

              {showAttachMenu && (
                <>
                  {/* Mobile Backdrop for bottom sheet */}
                  <div
                    className="gl-attach-menu-backdrop"
                    onClick={() => setShowAttachMenu(false)}
                  />

                  <div className="gl-attach-menu" role="menu" style={{ maxHeight: 'min(74vh, 430px)', overflowY: 'auto', minWidth: '220px' }}>
                    <button
                      type="button"
                      id="attach-docs-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        documentInputRef.current?.click();
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(139,92,246,0.18)', color: '#A78BFA', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>📄</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Document</span>
                        <span className="gl-attach-item-sub">PDF, DOC, XLS, ZIP (20MB)</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-photos-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        photoVideoInputRef.current?.click();
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(14,165,233,0.18)', color: '#38BDF8', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>🖼️</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Photos &amp; videos</span>
                        <span className="gl-attach-item-sub">Images (10MB), Videos (25MB)</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-camera-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        setShowCameraModal(true);
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(236,72,153,0.18)', color: '#F472B6', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>📷</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Camera</span>
                        <span className="gl-attach-item-sub">Take a photo</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-audio-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        audioInputRef.current?.click();
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(249,115,22,0.18)', color: '#FB923C', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>🎧</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Audio</span>
                        <span className="gl-attach-item-sub">MP3, WAV, M4A, OGG (20MB)</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-contact-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        setContactSearch('');
                        if (typeof getAllUsers === 'function') getAllUsers();
                        setShowContactModal(true);
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(6,182,212,0.18)', color: '#22D3EE', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>👤</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Contact</span>
                        <span className="gl-attach-item-sub">Share a pirate profile</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-poll-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        setPollQuestion('');
                        setPollOptions(['', '']);
                        setPollAllowMultiple(false);
                        setShowPollModal(true);
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(245,158,11,0.18)', color: '#FBBF24', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>📊</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">Poll</span>
                        <span className="gl-attach-item-sub">Ask a question with choices</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      id="attach-sticker-btn"
                      className="gl-attach-menu-item"
                      onClick={() => {
                        setShowAttachMenu(false);
                        setShowStickerModal(true);
                      }}
                      role="menuitem"
                    >
                      <span className="gl-attach-item-icon" style={{ background: 'rgba(16,185,129,0.18)', color: '#34D399', borderRadius: '8px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem', flexShrink: 0 }}>✨</span>
                      <div className="gl-attach-item-text">
                        <span className="gl-attach-item-title">New sticker</span>
                        <span className="gl-attach-item-sub">Send pirate or custom sticker</span>
                      </div>
                    </button>
                  </div>
                </>
              )}

              {/* Hidden inputs for multi-file selection */}
              <input
                ref={photoVideoInputRef}
                id="chat-media-input"
                type="file"
                multiple
                accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={handleFilesSelected}
              />
              <input
                ref={documentInputRef}
                id="chat-document-input"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
                style={{ display: 'none' }}
                onChange={handleFilesSelected}
              />
              <input
                ref={audioInputRef}
                id="chat-audio-input"
                type="file"
                multiple
                accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
                style={{ display: 'none' }}
                onChange={handleFilesSelected}
              />
              <input
                ref={cameraInputRef}
                id="chat-camera-input"
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => {
                  setShowCameraModal(false);
                  handleFilesSelected(e);
                }}
              />
              <input
                ref={stickerInputRef}
                id="chat-sticker-input"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleCustomStickerUpload}
              />
            </div>

            {/* Smiley / Emoji Button */}
            <button
              ref={emojiBtnRef}
              id="chat-emoji-btn"
              type="button"
              className={`gl-composer-emoji-btn ${showEmojiPicker ? 'active' : ''}`}
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              aria-label="Choose emoji"
              title="Choose emoji"
            >
              <SmileySVG />
            </button>

            {/* Text input */}
            <input
              ref={inputRef}
              id="message-input"
              type="text"
              className="gl-composer-input"
              placeholder={selectedUser?.isGroup ? "Type a message... (type @ to mention)" : "Type a message..."}
              value={input}
              onChange={handleInputChange}
              onClick={(e) => {
                cursorPositionRef.current = {
                  start: e.target.selectionStart,
                  end: e.target.selectionEnd,
                };
                checkMentionTrigger(e.target.value, e.target.selectionStart);
              }}
              onKeyUp={(e) => {
                cursorPositionRef.current = {
                  start: e.target.selectionStart,
                  end: e.target.selectionEnd,
                };
                checkMentionTrigger(e.target.value, e.target.selectionStart);
              }}
              onSelect={(e) => {
                cursorPositionRef.current = {
                  start: e.target.selectionStart,
                  end: e.target.selectionEnd,
                };
              }}
              onKeyDown={handleInputKeyDown}
              aria-label="Type a message"
            />

            {/* Voice Microphone Icon (Desktop Click, Mobile Press & Hold) */}
            <button
              type="button"
              id="chat-mic-btn"
              className="gl-composer-mic-btn"
              aria-label="Voice message (click or hold to record)"
              title="Voice message (click or hold to record)"
              onClick={startRecording}
              onTouchStart={handleMicTouchStart}
              onTouchMove={handleMicTouchMove}
              onTouchEnd={handleMicTouchEnd}
              onTouchCancel={handleMicTouchCancel}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2C1810" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            </button>

            {/* Circular Crimson Send Button */}
            <button
              id="send-message-btn"
              className="gl-send-btn"
              onClick={handleSendMessage}
              aria-label="Send message"
              title="Send"
            >
              <PaperPlaneSVG />
            </button>
          </>
        )}
      </div>

      {/* ── One Piece Themed Forward Message Modal ── */}
      {forwardingMsg && (
        <div
          className="gl-forward-modal-overlay"
          onClick={() => {
            if (!isForwarding) {
              setForwardingMsg(null);
              setForwardTargets([]);
            }
          }}
        >
          <div
            className="gl-forward-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gl-forward-modal-title"
          >
            {/* Header Plaque */}
            <div className="gl-forward-header">
              <div className="gl-forward-title-wrap">
                <span className="gl-forward-icon" aria-hidden="true">↪</span>
                <h3 id="gl-forward-modal-title" className="gl-forward-title">
                  Forward Message
                </h3>
              </div>
              <button
                type="button"
                className="gl-forward-close-btn"
                onClick={() => {
                  if (!isForwarding) {
                    setForwardingMsg(null);
                    setForwardTargets([]);
                  }
                }}
                aria-label="Close forward modal"
                disabled={isForwarding}
              >
                ✕
              </button>
            </div>

            {/* Message Snippet Preview */}
            <div className="gl-forward-preview-box">
              <span className="gl-forward-preview-label">Message:</span>
              <span className="gl-forward-preview-text">
                {forwardingMsg.text
                  ? (forwardingMsg.text.length > 70 ? forwardingMsg.text.slice(0, 70) + '...' : forwardingMsg.text)
                  : (forwardingMsg.messageType === 'audio'
                      ? `🎤 Voice message (${formatVoiceDuration(forwardingMsg.duration || 0)})`
                      : (forwardingMsg.messageType === 'image' || forwardingMsg.image
                          ? '📷 Photo'
                          : (forwardingMsg.messageType === 'video'
                              ? '🎥 Video'
                              : (forwardingMsg.messageType === 'document'
                                  ? `📄 ${forwardingMsg.fileName || 'Document'}`
                                  : 'Message'))))}
              </span>
            </div>

            {/* Search Box */}
            <div className="gl-forward-search-wrapper">
              <svg className="gl-forward-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#D4A72C" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="gl-forward-search-input"
                placeholder="Search pirates and crews..."
                value={forwardSearch}
                onChange={(e) => setForwardSearch(e.target.value)}
                disabled={isForwarding}
                autoFocus
              />
              {forwardSearch && (
                <button
                  type="button"
                  className="gl-forward-search-clear"
                  onClick={() => setForwardSearch('')}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Chats List (Pirates and Crews) */}
            <div className="gl-forward-list" role="listbox">
              {filteredChats.length === 0 ? (
                <div className="gl-forward-empty">
                  No matching chats found
                </div>
              ) : (
                filteredChats.map((chat) => {
                  const isSelected = forwardTargets.some(t => t.id === chat.id);
                  return (
                    <div
                      key={chat.id}
                      className={`gl-forward-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleToggleTarget(chat)}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <div className="gl-forward-item-avatar-wrap">
                        {chat.type === 'crew' ? (
                          chat.pic ? (
                            <img src={chat.pic} alt="" className="gl-forward-avatar" />
                          ) : (
                            <div className="gl-forward-avatar-placeholder">
                              {chat.flag || '⛵'}
                            </div>
                          )
                        ) : (
                          <img src={chat.pic} alt="" className="gl-forward-avatar" />
                        )}
                      </div>

                      <div className="gl-forward-item-info">
                        <div className="gl-forward-item-name">{chat.name}</div>
                        <div className="gl-forward-item-type">{chat.badge}</div>
                      </div>

                      <div className="gl-forward-checkbox-wrap">
                        <div className={`gl-forward-custom-check ${isSelected ? 'checked' : ''}`}>
                          {isSelected ? '✓' : ''}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="gl-forward-footer">
              <span className="gl-forward-count-label">
                {forwardTargets.length}/5 selected
              </span>
              <div className="gl-forward-btn-group">
                <button
                  type="button"
                  className="gl-forward-cancel-btn"
                  onClick={() => {
                    if (!isForwarding) {
                      setForwardingMsg(null);
                      setForwardTargets([]);
                    }
                  }}
                  disabled={isForwarding}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  id="confirm-forward-btn"
                  className="gl-forward-confirm-btn"
                  onClick={handleConfirmForward}
                  disabled={forwardTargets.length === 0 || isForwarding}
                >
                  {isForwarding ? 'Forwarding...' : (forwardTargets.length > 0 ? `Forward to ${forwardTargets.length}` : 'Forward (0)')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── One Piece Themed Delete Confirmation Modal ── */}
      {deletingMsg && (() => {
        const isSender = deletingMsg.senderId === authUser?._id || deletingMsg.senderId?._id === authUser?._id;
        const isSystemMsg = deletingMsg.isSystem || deletingMsg.senderRole === 'System';
        const msgAgeHours = (Date.now() - new Date(deletingMsg.createdAt).getTime()) / (1000 * 60 * 60);
        const isWithin1Hour = msgAgeHours <= 1;
        const isCaptain = selectedUser?.isGroup && (
          selectedUser?.captain?._id === authUser?._id ||
          selectedUser?.captain === authUser?._id ||
          selectedUser?.members?.some(m => (m._id === authUser?._id || m.user === authUser?._id) && m.role === 'Captain')
        );
        const canDeleteForEveryone = !isSystemMsg && ((isSender && isWithin1Hour) || (selectedUser?.isGroup && isCaptain));

        return (
          <div
            className="gl-delete-modal-overlay"
            onClick={() => {
              if (!isDeleting) setDeletingMsg(null);
            }}
          >
            <div
              className="gl-delete-modal"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="gl-delete-modal-title"
            >
              <div className="gl-delete-modal-header">
                <div className="gl-delete-title-wrap">
                  <span className="gl-delete-modal-skull" aria-hidden="true">☠️</span>
                  <h3 id="gl-delete-modal-title" className="gl-delete-modal-title">
                    Delete Message?
                  </h3>
                </div>
                <button
                  type="button"
                  className="gl-delete-modal-close"
                  onClick={() => {
                    if (!isDeleting) setDeletingMsg(null);
                  }}
                  disabled={isDeleting}
                  aria-label="Close delete modal"
                >
                  ✕
                </button>
              </div>

              <p className="gl-delete-modal-desc">
                Choose whether to cast this message into the sea only for yourself or for everyone aboard.
              </p>

              <div className="gl-delete-modal-preview">
                <span className="gl-delete-preview-snippet">
                  {deletingMsg.text
                    ? (deletingMsg.text.length > 70 ? deletingMsg.text.slice(0, 70) + '...' : deletingMsg.text)
                    : (deletingMsg.messageType === 'audio'
                        ? `🎤 Voice message (${formatVoiceDuration(deletingMsg.duration || 0)})`
                        : (deletingMsg.messageType === 'image' || deletingMsg.image
                            ? '📷 Photo'
                            : (deletingMsg.messageType === 'video'
                                ? '🎥 Video'
                                : (deletingMsg.messageType === 'document'
                                    ? `📄 ${deletingMsg.fileName || 'Document'}`
                                    : 'Message'))))}
                </span>
              </div>

              <div className="gl-delete-modal-actions">
                {canDeleteForEveryone && (
                  <button
                    type="button"
                    id="delete-for-everyone-btn"
                    className="gl-delete-btn gl-delete-everyone-btn"
                    onClick={() => handleConfirmDelete('for_everyone')}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete for Everyone'}
                  </button>
                )}
                <button
                  type="button"
                  id="delete-for-me-btn"
                  className="gl-delete-btn gl-delete-me-btn"
                  onClick={() => handleConfirmDelete('for_me')}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deleting...' : 'Delete for Me'}
                </button>
                <button
                  type="button"
                  className="gl-delete-btn gl-delete-cancel-btn"
                  onClick={() => {
                    if (!isDeleting) setDeletingMsg(null);
                  }}
                  disabled={isDeleting}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── One Piece Themed Message Info Modal (PART B) ── */}
      {messageInfoModalMsg && (
        <div
          className="gl-modal-overlay gl-msg-info-overlay"
          onClick={() => {
            setMessageInfoModalMsg(null);
            setMessageInfoData(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gl-msg-info-title"
        >
          <div
            className="gl-modal-card gl-msg-info-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="gl-sheet-handle-bar" aria-hidden="true" />

            {/* Modal Header */}
            <div className="gl-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>📜</span>
                <h3 id="gl-msg-info-title" className="gl-modal-title">
                  Message Info
                </h3>
              </div>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => {
                  setMessageInfoModalMsg(null);
                  setMessageInfoData(null);
                }}
                aria-label="Close message info"
              >
                ✕
              </button>
            </div>

            {/* Message Preview Box */}
            <div className="gl-msg-info-preview-box">
              <div className="gl-msg-info-bubble-preview">
                {messageInfoModalMsg.mediaUrl && (
                  <div style={{ marginBottom: '6px' }}>
                    {messageInfoModalMsg.messageType === 'image' && (
                      <img
                        src={messageInfoModalMsg.mediaUrl}
                        alt="Photo preview"
                        style={{ maxHeight: '110px', borderRadius: '4px', objectFit: 'cover' }}
                      />
                    )}
                    {messageInfoModalMsg.messageType === 'video' && (
                      <div style={{ fontSize: '0.8rem', color: '#F2D477' }}>🎥 Video</div>
                    )}
                    {messageInfoModalMsg.messageType === 'document' && (
                      <div style={{ fontSize: '0.8rem', color: '#F2D477' }}>
                        📄 {messageInfoModalMsg.fileName || 'Document'}
                      </div>
                    )}
                    {messageInfoModalMsg.messageType === 'audio' && (
                      <div style={{ fontSize: '0.8rem', color: '#F2D477' }}>
                        🎤 Voice message ({formatVoiceDuration(messageInfoModalMsg.duration || 0)})
                      </div>
                    )}
                  </div>
                )}
                {messageInfoModalMsg.text && (
                  <div className="gl-msg-info-text">
                    {renderMessageContent(messageInfoModalMsg)}
                  </div>
                )}
                <div className="gl-msg-info-sent-at">
                  ⚓ Sent: {formatReceiptTime(messageInfoModalMsg.createdAt)}
                </div>
              </div>
            </div>

            {/* Body: Loading or Info Data */}
            <div className="gl-msg-info-body">
              {isLoadingInfo ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: '#D6BD86' }}>
                  <div className="gl-spin-helm" style={{ fontSize: '1.8rem', marginBottom: '8px' }}>⚓</div>
                  <p style={{ margin: 0, fontStyle: 'italic', fontSize: '0.85rem' }}>Reading the log pose...</p>
                </div>
              ) : !messageInfoData ? (
                <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-muted)' }}>
                  Failed to load message details.
                </div>
              ) : !messageInfoData.isCrew ? (
                /* 1-to-1 Chat Info */
                <div className="gl-receipts-1to1-list">
                  <div className="gl-receipt-row">
                    <div className="gl-receipt-icon read">✓✓</div>
                    <div className="gl-receipt-details">
                      <span className="gl-receipt-label">Read</span>
                      <span className="gl-receipt-time">
                        {messageInfoData.readAt ? formatReceiptTime(messageInfoData.readAt) : 'Not read yet'}
                      </span>
                    </div>
                  </div>

                  <div className="gl-receipt-divider" />

                  <div className="gl-receipt-row">
                    <div className={`gl-receipt-icon ${messageInfoData.delivered ? 'delivered' : 'pending'}`}>
                      {messageInfoData.delivered ? '✓✓' : '✓'}
                    </div>
                    <div className="gl-receipt-details">
                      <span className="gl-receipt-label">Delivered</span>
                      <span className="gl-receipt-time">
                        {messageInfoData.deliveredAt ? formatReceiptTime(messageInfoData.deliveredAt) : 'Not delivered yet'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Crew Chat Info: Read by, Delivered to, Not delivered yet */
                <div className="gl-crew-receipts-container">
                  {/* Read by */}
                  <div className="gl-receipt-section">
                    <div className="gl-receipt-section-header">
                      <span className="gl-receipt-section-icon read">✓✓</span>
                      <span className="gl-receipt-section-title">
                        Read by ({messageInfoData.readBy?.length || 0})
                      </span>
                    </div>
                    <div className="gl-receipt-members-list">
                      {messageInfoData.readBy && messageInfoData.readBy.length > 0 ? (
                        messageInfoData.readBy.map((entry, idx) => (
                          <div key={idx} className="gl-receipt-member-item">
                            <div className="gl-receipt-member-avatar-slot">
                              {entry.user?.profilePic ? (
                                <img src={entry.user.profilePic} alt="" className="gl-receipt-avatar" />
                              ) : (
                                <div className="gl-receipt-avatar-placeholder">
                                  {(entry.user?.fullName || 'P').charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="gl-receipt-member-info">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className="gl-receipt-member-name">{entry.user?.fullName || 'Crewmate'}</span>
                                {entry.role && <span className="gl-receipt-role-tag">{entry.role}</span>}
                              </div>
                              <span className="gl-receipt-timestamp">{formatReceiptTime(entry.time)}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="gl-receipt-empty-note">No crewmates have read this yet</p>
                      )}
                    </div>
                  </div>

                  {/* Delivered to */}
                  <div className="gl-receipt-section">
                    <div className="gl-receipt-section-header">
                      <span className="gl-receipt-section-icon delivered">✓✓</span>
                      <span className="gl-receipt-section-title">
                        Delivered to ({messageInfoData.deliveredTo?.length || 0})
                      </span>
                    </div>
                    <div className="gl-receipt-members-list">
                      {messageInfoData.deliveredTo && messageInfoData.deliveredTo.length > 0 ? (
                        messageInfoData.deliveredTo.map((entry, idx) => (
                          <div key={idx} className="gl-receipt-member-item">
                            <div className="gl-receipt-member-avatar-slot">
                              {entry.user?.profilePic ? (
                                <img src={entry.user.profilePic} alt="" className="gl-receipt-avatar" />
                              ) : (
                                <div className="gl-receipt-avatar-placeholder">
                                  {(entry.user?.fullName || 'P').charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="gl-receipt-member-info">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className="gl-receipt-member-name">{entry.user?.fullName || 'Crewmate'}</span>
                                {entry.role && <span className="gl-receipt-role-tag">{entry.role}</span>}
                              </div>
                              <span className="gl-receipt-timestamp">{formatReceiptTime(entry.time)}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="gl-receipt-empty-note">No other crewmates delivered to yet</p>
                      )}
                    </div>
                  </div>

                  {/* Not delivered yet */}
                  <div className="gl-receipt-section">
                    <div className="gl-receipt-section-header">
                      <span className="gl-receipt-section-icon pending">⏳</span>
                      <span className="gl-receipt-section-title">
                        Not delivered yet ({messageInfoData.notDelivered?.length || 0})
                      </span>
                    </div>
                    <div className="gl-receipt-members-list">
                      {messageInfoData.notDelivered && messageInfoData.notDelivered.length > 0 ? (
                        messageInfoData.notDelivered.map((entry, idx) => (
                          <div key={idx} className="gl-receipt-member-item">
                            <div className="gl-receipt-member-avatar-slot">
                              {entry.user?.profilePic ? (
                                <img src={entry.user.profilePic} alt="" className="gl-receipt-avatar" />
                              ) : (
                                <div className="gl-receipt-avatar-placeholder">
                                  {(entry.user?.fullName || 'P').charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="gl-receipt-member-info">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className="gl-receipt-member-name">{entry.user?.fullName || 'Crewmate'}</span>
                                {entry.role && <span className="gl-receipt-role-tag">{entry.role}</span>}
                              </div>
                              <span className="gl-receipt-timestamp" style={{ fontStyle: 'italic', color: '#8E9EAB' }}>
                                Awaiting arrival in port...
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="gl-receipt-empty-note" style={{ color: '#68D391' }}>
                          ✓ Delivered to all eligible crewmates aboard!
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Media Preview & Direct Upload Modal ── */}
      <Suspense fallback={null}>
        <MediaPreviewModal
          isOpen={isPreviewModalOpen}
          initialFiles={previewFiles}
          onClose={() => {
            setIsPreviewModalOpen(false);
            setPreviewFiles([]);
          }}
          onSend={handleSendMediaBatch}
          backendAxios={axios}
        />
      </Suspense>

      {/* ── Full-screen Media Viewer (Lightbox) ── */}
      <Suspense fallback={null}>
        <MediaViewerModal
          isOpen={viewerState.isOpen}
          mediaList={chatMediaList}
          initialIndex={viewerState.initialIndex}
          onClose={() => setViewerState({ isOpen: false, initialIndex: 0 })}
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

      {/* ── Report Pirate or Message Dialog ── */}
      <Suspense fallback={null}>
        <ReportModal
          isOpen={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetUser={reportTarget?.targetUser}
          messageId={reportTarget?.messageId}
        />
      </Suspense>

      {/* ── Starred Messages Modal ── */}
      <Suspense fallback={null}>
        <StarredMessagesModal
          isOpen={showStarredModal}
          onClose={() => setShowStarredModal(false)}
          filterChatId={selectedUser?._id}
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

      {/* ── Chat Theme Picker Modal ── */}
      {showThemeModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowThemeModal(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '720px', width: '94vw', maxHeight: '86vh' }}>
            <div className="gl-modal-header">
              <div>
                <h3 className="gl-modal-title" style={{ fontSize: '1.05rem' }}>
                  <span>🎨</span>
                  <span>GRAND LINE CHAT WALLPAPERS</span>
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.74rem', color: '#D6BD86' }}>
                  Select a wallpaper for your chat with <strong style={{ color: '#F2D477' }}>{selectedUser?.fullName}</strong>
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
            <div className="gl-modal-body" style={{ gap: '12px', maxHeight: '70vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="gl-modal-input"
                  placeholder="Search wallpapers..."
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  style={{ flex: '1 1 180px', minWidth: 0 }}
                />
                <input
                  ref={themeFileInputRef}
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
                      setShowThemeModal(false);
                    } catch (err) {
                      toast.error(err.message || 'Could not load image');
                    }
                  }}
                />
                <button
                  id="upload-custom-theme-btn"
                  type="button"
                  onClick={() => themeFileInputRef.current?.click()}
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px' }}>
                {[...(customThemes || []), ...PRESET_THEMES].filter(t => !themeSearch || t.name.toLowerCase().includes(themeSearch.toLowerCase())).map((theme) => {
                  const currentUrl = chatThemes?.[selectedUser?._id] || defaultChatTheme;
                  const isActive = currentUrl === theme.url;
                  return (
                    <div
                      key={theme.id}
                      onClick={() => {
                        setChatTheme(selectedUser._id, theme.url);
                        toast.success(`Theme set to "${theme.name}"`, { icon: '🎨' });
                        setShowThemeModal(false);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setChatTheme(selectedUser._id, theme.url);
                          toast.success(`Theme set to "${theme.name}"`, { icon: '🎨' });
                          setShowThemeModal(false);
                        }
                      }}
                      style={{
                        position: 'relative',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        border: isActive ? '2px solid #F2D477' : '1px solid rgba(212,167,44,0.3)',
                        background: '#061426',
                        padding: 0,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        textAlign: 'left',
                      }}
                    >
                      {theme.isCustom && (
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
                            position: 'absolute',
                            top: '5px',
                            right: '5px',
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
                            zIndex: 2,
                          }}
                        >
                          ✕
                        </button>
                      )}
                      <div
                        style={{
                          height: '86px',
                          width: '100%',
                          backgroundImage: `url('${theme.preview || theme.url}')`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      />
                      <div style={{ padding: '6px 8px', fontSize: '0.72rem', fontWeight: 700, color: isActive ? '#F2D477' : '#FFF7E6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {isActive ? '✓ ' : ''}{theme.isCustom ? '🖼️ ' : ''}{theme.name}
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

      {/* ── Lock / Unlock Chat 4-Digit PIN Modal ── */}
      {headerPinModalMode && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isHeaderPinSubmitting) setHeaderPinModalMode(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '360px' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>
                {headerPinModalMode === 'lock' ? '🔒 LOCK CHAT' : '🔓 UNLOCK CHAT'}
              </h3>
              <button
                type="button"
                onClick={() => !isHeaderPinSubmitting && setHeaderPinModalMode(null)}
                style={{ background: 'none', border: 'none', color: '#D6BD86', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!/^\d{4}$/.test(headerPinInput.trim())) {
                  setHeaderPinError('Enter a 4-digit numeric PIN');
                  return;
                }
                setIsHeaderPinSubmitting(true);
                setHeaderPinError('');
                try {
                  const res = await updateChatAction(selectedUser._id, headerPinModalMode, { pin: headerPinInput.trim() });
                  if (res?.success) setHeaderPinModalMode(null);
                  else setHeaderPinError(res?.message || 'Failed');
                } finally {
                  setIsHeaderPinSubmitting(false);
                }
              }}
              style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#D6BD86', lineHeight: 1.4 }}>
                {headerPinModalMode === 'lock'
                  ? `Set a 4-digit PIN to lock "${selectedUser?.fullName}".`
                  : `Enter your 4-digit PIN to unlock "${selectedUser?.fullName}".`}
              </p>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={headerPinInput}
                onChange={(e) => setHeaderPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                autoFocus
                className="gl-modal-input"
                style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '0.45em', fontWeight: 700 }}
              />
              {headerPinError && (
                <p style={{ margin: 0, fontSize: '0.76rem', color: '#FF6B6B', textAlign: 'center' }}>{headerPinError}</p>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={isHeaderPinSubmitting}
                  onClick={() => setHeaderPinModalMode(null)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.35)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isHeaderPinSubmitting || headerPinInput.length !== 4}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  {isHeaderPinSubmitting ? 'Checking...' : (headerPinModalMode === 'lock' ? 'Lock Chat' : 'Unlock')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Camera Capture Modal ── */}
      {showCameraModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCameraModal(false); }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '460px', width: '94vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>📷 CAMERA SNAPSHOT</h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowCameraModal(false)}
                aria-label="Close camera modal"
              >
                ✕
              </button>
            </div>
            <div className="gl-modal-body" style={{ gap: '12px', alignItems: 'center' }}>
              {cameraError ? (
                <p style={{ color: '#FFB4B4', fontSize: '0.84rem', textAlign: 'center', margin: '10px 0' }}>
                  {cameraError}
                </p>
              ) : (
                <div style={{ width: '100%', borderRadius: '10px', overflow: 'hidden', background: '#030A14', border: '1px solid rgba(212,167,44,0.35)' }}>
                  <video
                    ref={cameraVideoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', maxHeight: '320px', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px', width: '100%', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.45)', background: 'rgba(10,30,53,0.8)', color: '#F2D477', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  📁 Pick from Device
                </button>
                {!cameraError && (
                  <button
                    type="button"
                    disabled={!isCameraReady}
                    onClick={handleCaptureCameraPhoto}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, fontSize: '0.82rem', cursor: isCameraReady ? 'pointer' : 'not-allowed', opacity: isCameraReady ? 1 : 0.6 }}
                  >
                    📸 Capture Photo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Share Contact Modal ── */}
      {showContactModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setShowContactModal(false); }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '420px', width: '94vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>👤 SHARE CONTACT</h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowContactModal(false)}
                aria-label="Close contact modal"
              >
                ✕
              </button>
            </div>
            <div className="gl-modal-body" style={{ gap: '10px' }}>
              <input
                type="text"
                className="gl-modal-input"
                placeholder="Search pirates..."
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                autoFocus
              />
              <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(() => {
                  const map = new Map();
                  [...(users || []), ...(allUsers || [])].forEach((u) => {
                    if (u?._id && u._id !== authUser?._id && !map.has(u._id)) map.set(u._id, u);
                  });
                  const list = Array.from(map.values()).filter((u) =>
                    !contactSearch.trim() || u.fullName?.toLowerCase().includes(contactSearch.toLowerCase().trim())
                  );
                  if (list.length === 0) {
                    return <p style={{ textAlign: 'center', color: '#A9A79F', fontSize: '0.82rem', margin: '18px 0' }}>No matching pirates found.</p>;
                  }
                  return list.map((u) => (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => handleSendContactCard(u)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(212,167,44,0.28)',
                        background: 'rgba(8,22,38,0.8)',
                        color: '#FFF7E6',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <img
                        src={u.profilePic || assets.avatar_icon}
                        alt={u.fullName}
                        style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #D4A72C' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.fullName}
                        </div>
                        {u.bio && (
                          <div style={{ fontSize: '0.72rem', color: '#D6BD86', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {u.bio}
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize: '0.72rem', color: '#F2D477', fontWeight: 700 }}>Send ➜</span>
                    </button>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Create Poll Modal ── */}
      {showPollModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPollModal(false); }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '430px', width: '94vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>📊 CREATE POLL</h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowPollModal(false)}
                aria-label="Close poll modal"
              >
                ✕
              </button>
            </div>
            <form className="gl-modal-body" onSubmit={handleSendPoll} style={{ gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', color: '#F2D477', fontWeight: 700, marginBottom: '4px' }}>Question</label>
                <input
                  type="text"
                  className="gl-modal-input"
                  placeholder="Ask your question..."
                  maxLength={200}
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.74rem', color: '#F2D477', fontWeight: 700 }}>Options</label>
                {pollOptions.map((opt, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="gl-modal-input"
                      placeholder={`Option ${idx + 1}`}
                      maxLength={80}
                      value={opt}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPollOptions(prev => prev.map((p, i) => (i === idx ? val : p)));
                      }}
                      style={{ flex: 1 }}
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions(prev => prev.filter((_, i) => i !== idx))}
                        style={{ background: 'none', border: 'none', color: '#FF8A8A', cursor: 'pointer', fontSize: '0.95rem', padding: '4px' }}
                        title="Remove option"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions(prev => [...prev, ''])}
                    style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: '#F2D477', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', padding: '2px 0' }}
                  >
                    + Add option
                  </button>
                )}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#D6BD86', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={pollAllowMultiple}
                  onChange={(e) => setPollAllowMultiple(e.target.checked)}
                />
                <span>Allow multiple answers</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowPollModal(false)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.35)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingPoll}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#D4A72C', color: '#061426', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  {isSendingPoll ? 'Sending...' : 'Send Poll'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Stickers & Custom Sticker Modal ── */}
      {showStickerModal && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setShowStickerModal(false); }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '400px', width: '94vw' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>✨ STICKERS</h3>
              <button
                type="button"
                className="gl-modal-close"
                onClick={() => setShowStickerModal(false)}
                aria-label="Close sticker modal"
              >
                ✕
              </button>
            </div>
            <div className="gl-modal-body" style={{ gap: '12px' }}>
              <button
                type="button"
                disabled={isUploadingSticker}
                onClick={() => stickerInputRef.current?.click()}
                style={{
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid #D4A72C',
                  background: 'rgba(212,167,44,0.16)',
                  color: '#F2D477',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                {isUploadingSticker ? 'Uploading sticker...' : '🖼️ Upload Custom Image Sticker'}
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {['🏴‍☠️', '👒', '⚓', '🧭', '⛵', '🪙', '🍖', '⚔️', '🔥', '😂', '❤️', '🥳'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleSendSticker({ emoji: st })}
                    style={{
                      fontSize: '2rem',
                      padding: '10px',
                      borderRadius: '10px',
                      border: '1px solid rgba(212,167,44,0.25)',
                      background: 'rgba(8,22,38,0.85)',
                      cursor: 'pointer',
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Clear Chat Confirmation Modal ── */}
      {confirmClearChat && createPortal(
        <div
          className="gl-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClearChat(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="gl-modal-card" style={{ maxWidth: '380px' }}>
            <div className="gl-modal-header">
              <h3 className="gl-modal-title" style={{ fontSize: '1rem' }}>🧹 CLEAR CHAT</h3>
              <button
                type="button"
                onClick={() => setConfirmClearChat(false)}
                style={{ background: 'none', border: 'none', color: '#D6BD86', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#FFF7E6', lineHeight: 1.45 }}>
                Clear all messages in <strong>{selectedUser?.fullName}</strong> for you?
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setConfirmClearChat(false)}
                  style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,167,44,0.35)', background: 'transparent', color: '#D6BD86', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmClearChat(false);
                    await updateChatAction(selectedUser._id, 'clear');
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
    </div>
  );
};

export default ChatContainer;
