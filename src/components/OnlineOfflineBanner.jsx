import React, { useState, useEffect } from 'react';

/**
 * Online / Offline & Socket Reconnecting Banner
 * Displays non-intrusive status bar when browser loses internet or socket is reconnecting.
 */
const OnlineOfflineBanner = ({ socket }) => {
  const [isBrowserOnline, setIsBrowserOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSocketConnected, setIsSocketConnected] = useState(true);
  const [justRestored, setJustRestored] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsBrowserOnline(true);
      setJustRestored(true);
      setTimeout(() => setJustRestored(false), 3000);
    };

    const handleOffline = () => {
      setIsBrowserOnline(false);
      setJustRestored(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      setIsSocketConnected(true);
      setJustRestored(true);
      setTimeout(() => setJustRestored(false), 3000);
    };

    const handleDisconnect = () => {
      setIsSocketConnected(false);
      setJustRestored(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    // Initial state check
    setIsSocketConnected(Boolean(socket.connected));

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, [socket]);

  // If fully connected and not just restored, hide
  if (isBrowserOnline && isSocketConnected && !justRestored) {
    return null;
  }

  let text = '';
  let bgColor = '#D64545';
  let icon = '⚠️';

  if (!isBrowserOnline) {
    text = "You're offline. Check your internet connection.";
    bgColor = '#C72B32'; // Pirate crimson
    icon = '📡';
  } else if (!isSocketConnected) {
    text = 'Reconnecting to the Grand Line...';
    bgColor = '#D4A72C'; // Gold/Amber
    icon = '🔄';
  } else if (justRestored) {
    text = 'Connection restored! Back in the Grand Line.';
    bgColor = '#20C997'; // Marine green
    icon = '⚓';
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        backgroundColor: bgColor,
        color: bgColor === '#D4A72C' ? '#06111F' : '#FFF7E6',
        padding: '6px 16px',
        fontSize: '0.82rem',
        fontWeight: 600,
        fontFamily: 'Outfit, sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
        transition: 'background-color 0.3s ease',
      }}
    >
      <span style={{ fontSize: '0.95rem' }}>{icon}</span>
      <span>{text}</span>
    </div>
  );
};

export default OnlineOfflineBanner;
