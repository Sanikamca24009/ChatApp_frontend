import React, { useState, useContext } from 'react';
import { createPortal } from 'react-dom';
import { ChatContext } from '../../context/ChatContext';

const REASONS = [
  { value: 'Spam', label: 'Spam or unwanted messages' },
  { value: 'Harassment', label: 'Harassment or bullying' },
  { value: 'Inappropriate content', label: 'Inappropriate or harmful content' },
  { value: 'Other', label: 'Other violation' },
];

export const ReportModal = ({ isOpen, onClose, targetUser, messageId = null, messageText = '' }) => {
  const { reportPirateOrMessage } = useContext(ChatContext);
  const [reason, setReason] = useState('Spam');
  const [details, setDetails] = useState('');
  const [blockPirate, setBlockPirate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !targetUser) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (details.length > 300) return;

    setIsSubmitting(true);
    try {
      const res = await reportPirateOrMessage({
        targetUserId: targetUser._id,
        messageId: messageId || null,
        reason,
        details: details.trim(),
        blockPirate,
      });
      if (res?.success) {
        onClose();
        setDetails('');
        setBlockPirate(false);
      }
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
      aria-labelledby="report-modal-title"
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
          maxWidth: '480px',
          width: '100%',
          backgroundColor: '#0A1E35',
          border: '2px solid #D4A72C',
          borderRadius: '18px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 25px rgba(212,167,44,0.2)',
          padding: '24px 22px',
          color: '#FFF7E6',
          fontFamily: 'Outfit, sans-serif',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid rgba(212,167,44,0.3)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.4rem' }}>📜</span>
            <h3
              id="report-modal-title"
              style={{
                margin: 0,
                fontFamily: 'Cinzel, Georgia, serif',
                fontSize: '1.15rem',
                color: '#F2D477',
                letterSpacing: '0.04em',
                fontWeight: 800,
              }}
            >
              Report to Admiralty
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              background: 'none',
              border: 'none',
              color: '#D4A72C',
              fontSize: '1.2rem',
              cursor: 'pointer',
              padding: '4px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Target Info */}
          <div
            style={{
              backgroundColor: 'rgba(212,167,44,0.1)',
              border: '1px solid rgba(212,167,44,0.25)',
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '0.85rem',
              color: '#E6D7B8',
            }}
          >
            <div>Reporting pirate: <strong style={{ color: '#FFF' }}>{targetUser.fullName}</strong></div>
            {messageText && (
              <div style={{ marginTop: '4px', fontSize: '0.78rem', color: '#BBAA88', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Message: "{messageText}"
              </div>
            )}
          </div>

          {/* Reason Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#F2D477', marginBottom: '8px' }}>
              Reason for report:
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {REASONS.map((r) => (
                <label
                  key={r.value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    backgroundColor: reason === r.value ? 'rgba(212,167,44,0.18)' : 'rgba(10,30,53,0.5)',
                    border: reason === r.value ? '1px solid #D4A72C' : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    color: reason === r.value ? '#FFF' : '#C2B69D',
                  }}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={(e) => setReason(e.target.value)}
                    style={{ accentColor: '#D4A72C' }}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Details Textarea */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#F2D477' }}>
                Additional Details (Optional):
              </label>
              <span style={{ fontSize: '0.72rem', color: details.length > 280 ? '#FF8888' : '#8E9EAB' }}>
                {details.length}/300
              </span>
            </div>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 300))}
              placeholder="Explain the issue briefly (max 300 chars, plain text)..."
              rows={3}
              style={{
                width: '100%',
                backgroundColor: '#061426',
                border: '1px solid rgba(212,167,44,0.35)',
                borderRadius: '8px',
                padding: '8px 10px',
                color: '#FFF7E6',
                fontFamily: 'Outfit, sans-serif',
                fontSize: '0.82rem',
                resize: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Also block checkbox */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 10px',
              backgroundColor: 'rgba(199,43,50,0.12)',
              border: '1px solid rgba(199,43,50,0.3)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.84rem',
              color: '#FFA8A8',
            }}
          >
            <input
              type="checkbox"
              checked={blockPirate}
              onChange={(e) => setBlockPirate(e.target.checked)}
              style={{ accentColor: '#C72B32' }}
            />
            <span>Also block this pirate immediately</span>
          </label>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
                color: '#CCC',
                cursor: 'pointer',
                fontFamily: 'Outfit, sans-serif',
                fontWeight: 600,
                fontSize: '0.85rem',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: '#C72B32',
                border: '1px solid #E54B52',
                borderRadius: '8px',
                color: '#FFF',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                fontFamily: 'Cinzel, serif',
                fontWeight: 700,
                fontSize: '0.88rem',
                letterSpacing: '0.04em',
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting ? 'Filing Report...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
