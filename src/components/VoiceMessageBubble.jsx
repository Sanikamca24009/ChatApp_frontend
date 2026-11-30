import React, { useState, useRef, useEffect, useCallback } from 'react';
import { formatVoiceDuration, generateFallbackWaveform } from '../lib/audioRecorder';

/**
 * Global Voice Note Audio Player Coordinator
 * Ensures only ONE voice message plays at a time across the entire application.
 */
let activeAudioEl = null;
let activeMessageId = null;

export function stopAllVoiceNotes() {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
    activeAudioEl = null;
    activeMessageId = null;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('strawchat:voice-stop-all'));
  }
}

const SPEED_OPTIONS = [1, 1.5, 2];

const VoiceMessageBubble = ({
  message,
  isMine = false,
  authUser,
  backendAxios,
  onPlayStateChange,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(message.duration || 0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Check if unplayed by the current user
  const isReceived = !isMine;
  const currentUserId = authUser?._id?.toString() || authUser?.toString();
  const initiallyPlayed = Array.isArray(message.playedBy) && currentUserId
    ? message.playedBy.some(id => (id?._id ? id._id.toString() : id.toString()) === currentUserId)
    : false;

  const [hasPlayedLocally, setHasPlayedLocally] = useState(initiallyPlayed);

  const audioRef = useRef(null);
  const waveformRef = useRef(null);

  // Normalized waveform peaks
  const waveformData = Array.isArray(message.waveform) && message.waveform.length > 0
    ? message.waveform
    : generateFallbackWaveform(42);

  // Create or update HTML5 Audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(Math.round(audio.duration));
      }
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      if (!isScrubbing) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
      if (activeAudioEl === audio) {
        activeAudioEl = null;
        activeMessageId = null;
      }
    };

    const handleWaiting = () => {
      setIsLoading(true);
    };

    const handleCanPlay = () => {
      setIsLoading(false);
    };

    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setHasError(true);
      if (activeAudioEl === audio) {
        activeAudioEl = null;
        activeMessageId = null;
      }
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);

    if (message.mediaUrl) {
      audio.src = message.mediaUrl;
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
      audio.pause();
      audio.src = '';
      if (activeAudioEl === audio) {
        activeAudioEl = null;
        activeMessageId = null;
      }
    };
  }, [message.mediaUrl, isScrubbing]);

  // Global listener: stop playback when another audio starts or chat is switched
  useEffect(() => {
    const handleGlobalVoicePlay = (e) => {
      if (e.detail?.messageId !== message._id) {
        if (audioRef.current && isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        }
      }
    };

    const handleGlobalVoiceStop = () => {
      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };

    window.addEventListener('strawchat:voice-play', handleGlobalVoicePlay);
    window.addEventListener('strawchat:voice-stop-all', handleGlobalVoiceStop);

    return () => {
      window.removeEventListener('strawchat:voice-play', handleGlobalVoicePlay);
      window.removeEventListener('strawchat:voice-stop-all', handleGlobalVoiceStop);
    };
  }, [message._id, isPlaying]);

  // Mark audio played on server when started
  const markAsPlayed = useCallback(async () => {
    if (hasPlayedLocally) return;
    setHasPlayedLocally(true);

    if (backendAxios && message._id) {
      try {
        await backendAxios.post(`/api/messages/${message._id}/play`);
      } catch (err) {
        console.warn("Could not mark audio played on server:", err);
      }
    }
  }, [backendAxios, message._id, hasPlayedLocally]);

  // Toggle Play / Pause
  const handleTogglePlay = async () => {
    if (hasError) {
      // Retry loading
      setHasError(false);
      setIsLoading(true);
      if (audioRef.current) {
        audioRef.current.src = message.mediaUrl;
        audioRef.current.load();
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      if (activeAudioEl === audio) {
        activeAudioEl = null;
        activeMessageId = null;
      }
    } else {
      // Pause any previously playing audio across the entire app
      if (activeAudioEl && activeAudioEl !== audio) {
        try {
          activeAudioEl.pause();
        } catch {}
      }

      window.dispatchEvent(
        new CustomEvent('strawchat:voice-play', { detail: { messageId: message._id } })
      );

      activeAudioEl = audio;
      activeMessageId = message._id;
      audio.playbackRate = playbackRate;

      try {
        setIsLoading(true);
        await audio.play();
        setIsPlaying(true);
        setIsLoading(false);
        markAsPlayed();
        if (onPlayStateChange) onPlayStateChange(true);
      } catch (err) {
        console.warn("Audio playback interrupted or failed:", err);
        setIsPlaying(false);
        setIsLoading(false);
      }
    }
  };

  // Cycle playback speed 1x -> 1.5x -> 2x -> 1x
  const handleCycleSpeed = (e) => {
    e.stopPropagation();
    const currentIndex = SPEED_OPTIONS.indexOf(playbackRate);
    const nextSpeed = SPEED_OPTIONS[(currentIndex + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  // Seek on waveform (mouse or touch)
  const calculateSeekTime = (clientX) => {
    if (!waveformRef.current) return 0;
    const rect = waveformRef.current.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const percent = clickX / rect.width;
    const targetDuration = duration || message.duration || 1;
    return percent * targetDuration;
  };

  const handleWaveformClick = (e) => {
    const seekTime = calculateSeekTime(e.clientX);
    setCurrentTime(seekTime);
    if (audioRef.current) {
      audioRef.current.currentTime = seekTime;
    }
  };

  // Touch scrubbing support on phones
  const handleTouchStart = (e) => {
    setIsScrubbing(true);
    const seekTime = calculateSeekTime(e.touches[0].clientX);
    setCurrentTime(seekTime);
  };

  const handleTouchMove = (e) => {
    if (!isScrubbing) return;
    const seekTime = calculateSeekTime(e.touches[0].clientX);
    setCurrentTime(seekTime);
  };

  const handleTouchEnd = () => {
    if (isScrubbing && audioRef.current) {
      audioRef.current.currentTime = currentTime;
      setIsScrubbing(false);
    }
  };

  // Progress percentage (0 to 100)
  const totalDuration = duration || message.duration || 1;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / totalDuration) * 100));

  return (
    <div
      className={`gl-voice-bubble ${isMine ? 'outgoing' : 'incoming'} ${hasError ? 'has-error' : ''}`}
      role="region"
      aria-label="Voice message player"
    >
      {/* Play / Pause / Retry Button */}
      <button
        type="button"
        className={`gl-voice-play-btn ${isPlaying ? 'playing' : ''} ${isLoading ? 'loading' : ''}`}
        onClick={handleTogglePlay}
        aria-label={hasError ? "Retry voice message" : (isPlaying ? "Pause voice message" : "Play voice message")}
        title={hasError ? "Retry" : (isPlaying ? "Pause" : "Play")}
        disabled={isLoading}
      >
        {isLoading ? (
          <span className="gl-voice-spinner" aria-hidden="true" />
        ) : hasError ? (
          <span style={{ fontSize: '13px' }} aria-hidden="true">⚠️</span>
        ) : isPlaying ? (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1.5" />
            <rect x="14" y="4" width="4" height="16" rx="1.5" />
          </svg>
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
        )}
      </button>

      {/* Center Waveform & Scrubber */}
      <div className="gl-voice-content">
        <div
          ref={waveformRef}
          className="gl-voice-waveform-track"
          onClick={handleWaveformClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          role="slider"
          aria-valuemin="0"
          aria-valuemax={Math.round(totalDuration)}
          aria-valuenow={Math.round(currentTime)}
          aria-label="Audio scrubber"
        >
          {waveformData.map((peak, idx) => {
            const barPercent = (idx / waveformData.length) * 100;
            const isPlayed = barPercent <= progressPercent;
            const barHeight = Math.max(4, Math.round(peak * 26));

            return (
              <div
                key={idx}
                className={`gl-voice-wave-bar ${isPlayed ? 'played' : 'unplayed'}`}
                style={{
                  height: `${barHeight}px`,
                }}
              />
            );
          })}
        </div>

        {/* Time row & unplayed dot */}
        <div className="gl-voice-info-row">
          <span className="gl-voice-timer">
            {isPlaying || currentTime > 0
              ? `${formatVoiceDuration(currentTime)} / ${formatVoiceDuration(totalDuration)}`
              : formatVoiceDuration(totalDuration)}
          </span>

          {/* Unplayed Gold Dot for received voice notes */}
          {isReceived && !hasPlayedLocally && (
            <span
              className="gl-voice-unplayed-dot"
              title="Unplayed voice message"
              aria-label="Unplayed voice note"
            />
          )}

          {/* Playback speed toggle button */}
          <button
            type="button"
            className="gl-voice-speed-pill"
            onClick={handleCycleSpeed}
            aria-label={`Playback speed ${playbackRate}x. Click to change.`}
            title="Change speed"
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceMessageBubble;
