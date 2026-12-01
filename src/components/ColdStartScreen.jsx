import React from 'react';

/**
 * Friendly One Piece Themed Cold Start Screen
 * Shown while waiting for Render's free web service instance to wake from sleep.
 * Features elapsed time tracking, animated progress, and manual retry.
 */
const ColdStartScreen = ({ elapsedSeconds = 0, onRetry, isRetrying, wakeError, backendUrl }) => {
  // Approximate a 60-second wake-up curve
  const progressPercent = wakeError ? 100 : Math.min(95, Math.max(5, (elapsedSeconds / 60) * 100));
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: '#06111F',
        backgroundImage: 'radial-gradient(ellipse at 50% 30%, #0F2744 0%, #06111F 70%, #02070D 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        boxSizing: 'border-box',
        fontFamily: 'Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#FFF7E6',
      }}
    >
      <div
        style={{
          maxWidth: '520px',
          width: '100%',
          backgroundColor: 'rgba(11, 29, 48, 0.96)',
          border: '2px solid #D4A72C',
          borderRadius: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.85), 0 0 32px rgba(212, 167, 44, 0.25)',
          padding: '40px 32px',
          textAlign: 'center',
          boxSizing: 'border-box',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Animated Pirate Ship Emblem */}
        <div
          style={{
            width: '84px',
            height: '84px',
            margin: '0 auto 20px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1E3A8A, #0B1D30)',
            border: '2px solid #F5D37B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 24px rgba(245, 211, 123, 0.35)',
            fontSize: '40px',
            animation: 'gl-ship-bob 3s ease-in-out infinite',
          }}
          aria-hidden="true"
        >
          ⚓
        </div>

        {/* Heading */}
        <h1
          style={{
            fontFamily: 'Cinzel, Georgia, serif',
            fontSize: '1.65rem',
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: '#F5D37B',
            margin: '0 0 12px 0',
            textTransform: 'uppercase',
            textShadow: '0 2px 12px rgba(0, 0, 0, 0.8)',
          }}
        >
          {wakeError ? 'Connection Blocked by CORS' : "Waking the Ship's Engines..."}
        </h1>

        {/* Subtitle / explanation */}
        <p
          style={{
            fontSize: '0.92rem',
            lineHeight: 1.6,
            color: wakeError ? '#FFB4B4' : '#D6BD86',
            margin: '0 0 24px 0',
          }}
        >
          {wakeError ? (
            <>
              The backend at <strong>{backendUrl || 'same origin'}</strong> is awake, but blocked requests from{' '}
              <strong>{currentOrigin}</strong>. Add <code>{currentOrigin}</code> to your backend{' '}
              <code>CLIENT_URL</code> environment variable on Render and redeploy.
            </>
          ) : (
            <>
              StrawChat's backend is hosted on Render's free tier. When sleeping, waking the ship's engines can take up to a minute.
              Please hold tight — we're setting sail momentarily!
            </>
          )}
        </p>

        {/* Progress bar container */}
        <div
          style={{
            width: '100%',
            height: '10px',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '10px',
            overflow: 'hidden',
            marginBottom: '16px',
            border: '1px solid rgba(212, 167, 44, 0.3)',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, #D4A72C 0%, #F5D37B 50%, #20C997 100%)',
              borderRadius: '10px',
              transition: 'width 0.4s ease-out',
            }}
          />
        </div>

        {/* Elapsed Timer Info */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.8rem',
            color: '#A9A79F',
            marginBottom: '26px',
          }}
        >
          <span>
            {wakeError
              ? 'Backend rejected origin (403 CORS)'
              : elapsedSeconds > 75
                ? `Still trying to reach ${backendUrl || 'server'}...`
                : 'Connecting to server...'}
          </span>
          <span style={{ fontWeight: 600, color: '#F5D37B' }}>
            {elapsedSeconds}s elapsed
          </span>
        </div>

        {/* Action Button: Manual Retry */}
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            width: '100%',
            padding: '13px 24px',
            backgroundColor: '#D4A72C',
            color: '#06111F',
            border: 'none',
            borderRadius: '12px',
            fontFamily: 'Cinzel, Georgia, serif',
            fontSize: '0.92rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            cursor: isRetrying ? 'not-allowed' : 'pointer',
            opacity: isRetrying ? 0.7 : 1,
            boxShadow: '0 4px 16px rgba(212, 167, 44, 0.35)',
            transition: 'all 0.15s ease',
          }}
          onMouseOver={(e) => {
            if (!isRetrying) e.currentTarget.style.filter = 'brightness(1.1)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.filter = 'brightness(1)';
          }}
        >
          <span style={{ display: 'inline-block', animation: isRetrying ? 'spin 1s linear infinite' : 'none' }}>
            🔄
          </span>
          <span>{isRetrying ? 'Checking connection...' : 'Retry Connection Now'}</span>
        </button>

        {/* Footer tip */}
        <p
          style={{
            margin: '20px 0 0',
            fontSize: '0.74rem',
            color: 'rgba(214, 189, 134, 0.65)',
            fontStyle: 'italic',
          }}
        >
          Tip: Once the engine wakes up, all subsequent calls and chats are instantaneous!
        </p>
      </div>

      <style>{`
        @keyframes gl-ship-bob {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(-3deg); }
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ColdStartScreen;
