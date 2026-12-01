export function formatMessageTime(date) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

export function formatLastSeen(date) {
  if (!date) return "Offline";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "Offline";

  const now = new Date();
  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return `Last seen today at ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  if (isYesterday) {
    return `Last seen yesterday at ${timeStr}`;
  }

  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `Last seen on ${dateStr} at ${timeStr}`;
}

export function formatPresence(isOnline, lastSeen) {
  if (isOnline) return "● Online";
  return formatLastSeen(lastSeen);
}

export function formatChatTime(date) {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  if (isYesterday) {
    return "Yesterday";
  }

  return d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export function formatFileSize(bytes) {
  if (!bytes || isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDocumentIcon(fileName = "") {
  const ext = (fileName.split('.').pop() || "").toLowerCase();
  switch (ext) {
    case 'pdf': return '📕';
    case 'doc':
    case 'docx': return '📘';
    case 'xls':
    case 'xlsx': return '📗';
    case 'ppt':
    case 'pptx': return '📙';
    case 'zip': return '🗜️';
    case 'txt': return '📄';
    default: return '📜';
  }
}

export function formatVoiceDuration(seconds) {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.round(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function formatMessagePreview(msg, myId, isGroup = false) {
  if (!msg) return "";

  const isMine = msg.senderId === myId;
  let content = msg.text || "";

  if (msg.messageType === 'audio') {
    content = `🎤 Voice message (${formatVoiceDuration(msg.duration || 0)})`;
  } else if (msg.messageType === 'image' || msg.image) {
    content = msg.text ? `📷 ${msg.text}` : "📷 Photo";
  } else if (msg.messageType === 'video') {
    content = msg.text ? `🎥 ${msg.text}` : "🎥 Video";
  } else if (msg.messageType === 'document') {
    content = `📄 ${msg.fileName || "Document"}`;
  } else if (msg.statusReply && msg.statusReply.statusId) {
    content = msg.text ? `📜 ${msg.text}` : "📜 Status reply";
  }

  if (isMine) {
    return `You: ${content}`;
  }

  if (isGroup && msg.senderName) {
    const firstName = msg.senderName.trim().split(" ")[0];
    return `${firstName}: ${content}`;
  }

  return content;
}

export function formatCrewTyping(typingList) {
  if (!typingList || typingList.length === 0) return null;
  const isRecording = typingList.some(u => u.action === 'recording');
  const actionWord = isRecording ? "recording a voice message..." : "typing...";
  if (typingList.length === 1) {
    const name = typingList[0].name?.trim().split(" ")[0] || "Pirate";
    return isRecording ? `${name} is recording a voice message...` : `${name} is typing...`;
  }
  if (typingList.length === 2) {
    const name1 = typingList[0].name?.trim().split(" ")[0] || "Pirate";
    const name2 = typingList[1].name?.trim().split(" ")[0] || "Pirate";
    return `${name1} and ${name2} are ${actionWord}`;
  }
  return `${typingList.length} pirates are ${actionWord}`;
}

export function formatDateSeparator(date) {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  const now = new Date();

  // Calendar day comparisons in the user's local timezone
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) return "Today";

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return "Yesterday";

  // Formatted like "12 Oct 2026"
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = d.getDate();
  const month = MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function isDifferentCalendarDay(dateA, dateB) {
  if (!dateA || !dateB) return true;
  const a = new Date(dateA);
  const b = new Date(dateB);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return true;
  return (
    a.getFullYear() !== b.getFullYear() ||
    a.getMonth() !== b.getMonth() ||
    a.getDate() !== b.getDate()
  );
}

// ── Emoji-Only Detection & Character Animation Mapping ──
const EMOJI_TEST_REGEX = /^[\s\p{Extended_Pictographic}\uFE0F\uFE0E\u200D\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]+$/u;
const graphemeSegmenter = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter('en', { granularity: 'grapheme' })
  : null;

export function getEmojiOnlyMeta(text) {
  if (!text || typeof text !== 'string') {
    return { isEmojiOnly: false, count: 0, emojis: [] };
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return { isEmojiOnly: false, count: 0, emojis: [] };
  }
  if (!EMOJI_TEST_REGEX.test(trimmed)) {
    return { isEmojiOnly: false, count: 0, emojis: [] };
  }
  // Must contain at least one actual pictographic glyph
  if (!/\p{Extended_Pictographic}/u.test(trimmed)) {
    return { isEmojiOnly: false, count: 0, emojis: [] };
  }

  const emojis = graphemeSegmenter
    ? [...graphemeSegmenter.segment(trimmed)].map(s => s.segment).filter(s => s.trim().length > 0)
    : [trimmed];

  return {
    isEmojiOnly: true,
    count: emojis.length,
    emojis
  };
}

export function getEmojiAnimationClass(emojiText) {
  if (!emojiText) return 'gl-anim-pop';

  // Heartbeat: ❤️ 💕 💖 💗 💓 💘 💝 💟 💌
  if (/[\u2764\u{1F495}\u{1F496}\u{1F497}\u{1F498}\u{1F499}\u{1F49A}\u{1F49B}\u{1F49C}\u{1F49D}\u{1F49E}\u{1F49F}\u{1F5A4}\u{1FA75}\u{1FA76}\u{1FA77}]/u.test(emojiText)) {
    return 'gl-anim-heartbeat';
  }
  // Laugh / Playful shake: 😂 🤣 😆 😹 😜 🤪
  if (/[\u{1F602}\u{1F923}\u{1F606}\u{1F639}\u{1F61C}\u{1F92A}]/u.test(emojiText)) {
    return 'gl-anim-shake';
  }
  // Smile / Gentle bounce: 😀 😁 😊 😃 😄 😺 😸 ☺️ 🙂
  if (/[\u{1F600}\u{1F601}\u{1F60A}\u{1F603}\u{1F604}\u{1F63A}\u{1F638}\u263A\u{1F642}]/u.test(emojiText)) {
    return 'gl-anim-bounce';
  }
  // Love / Pulse: 😍 🥰 😘 😻 😚 😙
  if (/[\u{1F60D}\u{1F970}\u{1F618}\u{1F63B}\u{1F61A}\u{1F619}]/u.test(emojiText)) {
    return 'gl-anim-pulse';
  }
  // Sad / Downward wobble: 😢 😭 🥺 🥹 😿 😞 😔 🙁 ☹️ 😥 😓
  if (/[\u{1F622}\u{1F62D}\u{1F97A}\u{1F979}\u{1F63F}\u{1F61E}\u{1F614}\u{1F641}\u2639\u{1F625}\u{1F613}]/u.test(emojiText)) {
    return 'gl-anim-wobble';
  }
  // Gasp / Pop: 😮 😲 🤯 😱 🙀 😳 😯 🥱
  if (/[\u{1F62E}\u{1F632}\u{1F92F}\u{1F631}\u{1F640}\u{1F633}\u{1F62F}\u{1F971}]/u.test(emojiText)) {
    return 'gl-anim-gasp';
  }
  // Thumbs up / Hand gestures: 👍 👏 🙌 🤝 ✌️ 👊 🤙 ✋ 👌
  if (/[\u{1F44D}\u{1F44F}\u{1F64C}\u{1F91D}\u270C\u{1F44A}\u{1F919}\u270B\u{1F44C}]/u.test(emojiText)) {
    return 'gl-anim-pop';
  }

  // Default pop/bounce for others
  return 'gl-anim-pop';
}

/**
 * Deterministically compute per-message parchment paper crop, flip, torn-edge variant, and tilt angle.
 */
export function getPaperBubbleMeta(id) {
  const str = String(id || '0');
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positiveHash = hash >>> 0;
  const x = (positiveHash * 37) % 101;
  const y = (positiveHash * 53) % 101;
  const edgeVariant = (positiveHash % 3) + 1;
  const flip = ((positiveHash >>> 3) & 1) === 1 ? -1 : 1;
  const rotation = (((positiveHash % 25) - 12) / 10).toFixed(2);
  return {
    x: `${x}%`,
    y: `${y}%`,
    edgeVariant,
    flip,
    rotation: `${rotation}deg`,
  };
}

/**
 * Read a user-selected image file and compress/resize it cleanly to a JPEG Data URL
 * suitable for persistent localStorage chat wallpaper storage.
 */
export function readAndCompressWallpaperFile(file, maxDimension = 1600, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WEBP, GIF).'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Wallpaper image must be smaller than 15MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
