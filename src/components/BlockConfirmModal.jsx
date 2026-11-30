import React, { useState } from 'react';
import { createPortal } from 'react-dom';

export const BlockConfirmModal = ({ isOpen, onClose, targetUser, onConfirm }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !targetUser) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm(targetUser);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="gl-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="block-confirm-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10001,
        backgroundColor: 'rgba(3, 9, 18, 0.88)',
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
          maxWidth: '420px',
          width: '100%',
          backgroundColor: '#0A1E35',
          border: '2px solid #C72B32',
          borderRadius: '18px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.85), 0 0 25px rgba(199,43,50,0.3)',
          padding: '24px 22px',
          textAlign: 'center',
          color: '#FFF7E6',
          fontFamily: 'Outfit, sans-serif',
        }}
      >
        <div style={{ fontSize: '2.4rem', marginBottom: '8px' }}>🚫</div>
        <h3
          id="block-confirm-title"
          style={{
            margin: '0 0 10px',
            fontFamily: 'Cinzel, Georgia, serif',
            fontSize: '1.25rem',
            fontWeight: 800,
            color: '#FF6B6B',
            letterSpacing: '0.04em',
          }}
        >
          Block {targetUser.fullName}?
        </h3>
        <p
          style={{
            margin: '0 0 20px',
            fontSize: '0.84rem',
            color: '#D6BD86',
            lineHeight: 1.5,
          }}
        >
          Blocking this pirate will remove their direct chat from your sidebar, suspend direct messages, calls, and reactions, and hide each other's online presence.
          Existing crew channels will remain visible.
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              flex: 1,
              padding: '10px',
              backgroundColor: 'transparent',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              color: '#CCC',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            style={{
              flex: 1,
              padding: '10px',
              backgroundColor: '#C72B32',
              border: 'none',
              borderRadius: '8px',
              color: '#FFF',
              fontFamily: 'Cinzel, serif',
              fontWeight: 800,
              fontSize: '0.85rem',
              letterSpacing: '0.04em',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(199,43,50,0.4)',
            }}
          >
            {isSubmitting ? 'Blocking...' : 'Confirm Block'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
