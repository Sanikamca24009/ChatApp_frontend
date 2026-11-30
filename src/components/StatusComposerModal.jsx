import React, { useState, useRef, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChatContext } from '../../context/ChatContext';
import { AuthContext } from '../../context/AuthContext';
import { uploadFileToCloudinary } from '../lib/mediaUploader';
import toast from 'react-hot-toast';

export const STATUS_BG_PALETTE = [
  { id: 'parchment', label: 'Parchment', gradient: 'linear-gradient(135deg, #42301C 0%, #2A1D10 100%)', color: '#FFF7E6', accent: '#D4A72C' },
  { id: 'navy', label: 'Navy', gradient: 'linear-gradient(135deg, #0A1E35 0%, #040D18 100%)', color: '#FFF7E6', accent: '#4A90E2' },
  { id: 'crimson', label: 'Crimson', gradient: 'linear-gradient(135deg, #5C1017 0%, #2A060A 100%)', color: '#FFF7E6', accent: '#FF5C67' },
  { id: 'gold', label: 'Gold', gradient: 'linear-gradient(135deg, #7A5C10 0%, #3D2D06 100%)', color: '#FFF7E6', accent: '#F2D477' },
  { id: 'sea-teal', label: 'Sea Teal', gradient: 'linear-gradient(135deg, #0D403E 0%, #062221 100%)', color: '#FFF7E6', accent: '#38D9A9' }
];

export const STATUS_FONTS = [
  { id: 'classic', label: 'Classic', fontFamily: 'Outfit, sans-serif' },
  { id: 'pirate', label: 'Pirate', fontFamily: 'Cinzel, Georgia, serif' },
  { id: 'typewriter', label: 'Typewriter', fontFamily: "'Courier New', Courier, monospace" }
];

export const StatusComposerModal = ({ isOpen, onClose }) => {
  const { createStatus, statusFeed } = useContext(ChatContext);
  const { axios: backendAxios } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState('text'); // 'text' | 'media'

  // Text status state
  const [textContent, setTextContent] = useState('');
  const [selectedBg, setSelectedBg] = useState('navy');
  const [selectedFont, setSelectedFont] = useState('classic');

  // Media status state
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [mediaType, setMediaType] = useState('image'); // 'image' | 'video'
  const [videoDuration, setVideoDuration] = useState(0);
  const [caption, setCaption] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const abortControllerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Active status limit check
  const activeCount = statusFeed?.myStatuses?.length || 0;
  const isLimitReached = activeCount >= 20;

  useEffect(() => {
    if (!isOpen) {
      // Clean up preview object URL
      if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(filePreviewUrl);
      }
      setTextContent('');
      setSelectedFile(null);
      setFilePreviewUrl(null);
      setCaption('');
      setUploadProgress(0);
      setIsUploading(false);
      setUploadError(null);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentBgConfig = STATUS_BG_PALETTE.find(b => b.id === selectedBg) || STATUS_BG_PALETTE[1];
  const currentFontConfig = STATUS_FONTS.find(f => f.id === selectedFont) || STATUS_FONTS[0];

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');

    if (!isImage && !isVideo) {
      toast.error('Only images and videos are supported for status updates');
      return;
    }

    if (isVideo) {
      if (file.size > 25 * 1024 * 1024) {
        toast.error('Video status cannot exceed 25MB');
        return;
      }

      // Check duration using temporary video element
      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.onloadedmetadata = () => {
        window.URL.revokeObjectURL(tempVideo.src);
        if (tempVideo.duration > 30.5) { // tiny margin for decimal roundoff
          toast.error(`Video is ${Math.round(tempVideo.duration)}s long. Max 30 seconds allowed.`);
          setSelectedFile(null);
          setFilePreviewUrl(null);
        } else {
          setVideoDuration(tempVideo.duration);
          setSelectedFile(file);
          setMediaType('video');
          setFilePreviewUrl(URL.createObjectURL(file));
        }
      };
      tempVideo.onerror = () => {
        toast.error('Could not read video metadata');
      };
      tempVideo.src = URL.createObjectURL(file);
    } else {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image status cannot exceed 10MB');
        return;
      }
      setSelectedFile(file);
      setMediaType('image');
      setFilePreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsUploading(false);
    setUploadProgress(0);
    setUploadError('Upload cancelled');
  };

  const handlePostTextStatus = async () => {
    if (isLimitReached) {
      toast.error('You have reached the maximum limit of 20 active statuses');
      return;
    }

    const trimmed = textContent.trim();
    if (!trimmed) {
      toast.error('Please enter status text');
      return;
    }

    if (trimmed.length > 700) {
      toast.error('Status text exceeds 700 characters');
      return;
    }

    if (/<[^>]*>/i.test(trimmed)) {
      toast.error('HTML tags are not allowed in status text');
      return;
    }

    setIsUploading(true);
    try {
      const res = await createStatus({
        type: 'text',
        text: trimmed,
        bgColor: selectedBg,
        font: selectedFont
      });

      if (res?.success) {
        onClose();
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handlePostMediaStatus = async () => {
    if (isLimitReached) {
      toast.error('You have reached the maximum limit of 20 active statuses');
      return;
    }

    if (!selectedFile) {
      toast.error('Please choose an image or video first');
      return;
    }

    const trimmedCaption = caption.trim();
    if (trimmedCaption.length > 200) {
      toast.error('Caption exceeds 200 characters');
      return;
    }

    if (/<[^>]*>/i.test(trimmedCaption)) {
      toast.error('HTML tags are not allowed in status caption');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // 1. Direct signed upload to Cloudinary
      const uploadResult = await uploadFileToCloudinary({
        file: selectedFile,
        backendAxios,
        onProgress: (pct) => setUploadProgress(pct),
        signal: abortController.signal
      });

      // 2. Post status record to server (server verifies Cloudinary resource)
      const res = await createStatus({
        type: mediaType,
        caption: trimmedCaption || undefined,
        mediaPublicId: uploadResult.mediaPublicId,
        mediaUrl: uploadResult.mediaUrl
      });

      if (res?.success) {
        onClose();
      }
    } catch (err) {
      if (err.name === 'CanceledError' || err.message?.includes('cancel')) {
        setUploadError('Upload cancelled');
      } else {
        const msg = err.response?.data?.message || err.message || 'Failed to upload status media';
        setUploadError(msg);
        toast.error(msg);
      }
    } finally {
      setIsUploading(false);
      abortControllerRef.current = null;
    }
  };

  return createPortal(
    <div
      className="gl-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isUploading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-composer-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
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
          maxWidth: '520px',
          width: '100%',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#0A1E35',
          border: '2px solid #D4A72C',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.85), 0 0 30px rgba(212,167,44,0.25)',
          overflow: 'hidden',
          color: '#FFF7E6',
          fontFamily: 'Outfit, sans-serif',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(212,167,44,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, rgba(212,167,44,0.15) 0%, transparent 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.4rem' }}>📜</span>
            <div>
              <h2
                id="status-composer-title"
                style={{
                  margin: 0,
                  fontFamily: 'Cinzel, Georgia, serif',
                  fontSize: '1.18rem',
                  fontWeight: 800,
                  color: '#F2D477',
                  letterSpacing: '0.03em',
                }}
              >
                Log Post (24h Status)
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#BBAA88' }}>
                Active: {activeCount}/20 statuses • Disappears in 24 hours
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            style={{
              background: 'none',
              border: 'none',
              color: '#D4A72C',
              fontSize: '1.2rem',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              padding: '4px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Tab Selection */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid rgba(212,167,44,0.2)',
            backgroundColor: 'rgba(6, 17, 31, 0.4)',
          }}
        >
          <button
            type="button"
            disabled={isUploading}
            onClick={() => setActiveTab('text')}
            style={{
              flex: 1,
              padding: '12px 16px',
              border: 'none',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              fontSize: '0.85rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              color: activeTab === 'text' ? '#061426' : '#D6BD86',
              backgroundColor: activeTab === 'text' ? '#D4A72C' : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <span>✍️</span> Text Status
          </button>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => setActiveTab('media')}
            style={{
              flex: 1,
              padding: '12px 16px',
              border: 'none',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              fontSize: '0.85rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              color: activeTab === 'media' ? '#061426' : '#D6BD86',
              backgroundColor: activeTab === 'media' ? '#D4A72C' : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📷</span> Photo / Video
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {isLimitReached && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '10px', padding: '10px 14px', fontSize: '0.78rem', color: '#FCA5A5' }}>
              ⚠️ Maximum 20 active statuses reached. Please wait for an existing status to expire or delete one to post again.
            </div>
          )}

          {activeTab === 'text' ? (
            <>
              {/* Live Preview Card */}
              <div
                style={{
                  height: '240px',
                  borderRadius: '16px',
                  background: currentBgConfig.gradient,
                  border: `2px solid ${currentBgConfig.accent}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  position: 'relative',
                  boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    fontFamily: currentFontConfig.fontFamily,
                    color: currentBgConfig.color,
                    fontSize: textContent.length > 300 ? '1rem' : textContent.length > 150 ? '1.15rem' : '1.35rem',
                    textAlign: 'center',
                    wordBreak: 'break-word',
                    maxHeight: '100%',
                    overflowY: 'auto',
                    lineHeight: 1.45,
                    textShadow: '0 2px 6px rgba(0,0,0,0.6)',
                  }}
                >
                  {textContent || <span style={{ opacity: 0.5, fontStyle: 'italic' }}>Type your status message below...</span>}
                </div>
              </div>

              {/* Text Input */}
              <div>
                <textarea
                  id="status-text-input"
                  value={textContent}
                  disabled={isUploading || isLimitReached}
                  onChange={(e) => setTextContent(e.target.value.slice(0, 700))}
                  placeholder="What's happening on your voyage? (Plain text, max 700 chars)"
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: 'rgba(3, 9, 18, 0.7)',
                    border: '1px solid rgba(212,167,44,0.3)',
                    borderRadius: '12px',
                    color: '#FFF7E6',
                    fontSize: '0.86rem',
                    fontFamily: 'Outfit, sans-serif',
                    resize: 'none',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', fontSize: '0.72rem', color: '#BBAA88' }}>
                  <span>No HTML allowed</span>
                  <span style={{ color: textContent.length >= 650 ? '#FF5C67' : '#BBAA88' }}>
                    {textContent.length}/700
                  </span>
                </div>
              </div>

              {/* Background Palette Picker */}
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#F2D477', display: 'block', marginBottom: '8px' }}>
                  🎨 Background Theme:
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {STATUS_BG_PALETTE.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      disabled={isUploading}
                      onClick={() => setSelectedBg(bg.id)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: selectedBg === bg.id ? '2px solid #F2D477' : '1px solid rgba(212,167,44,0.3)',
                        background: bg.gradient,
                        color: '#FFF7E6',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: selectedBg === bg.id ? `0 0 10px ${bg.accent}` : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Style Picker */}
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#F2D477', display: 'block', marginBottom: '8px' }}>
                  ✍️ Font Style:
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {STATUS_FONTS.map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      disabled={isUploading}
                      onClick={() => setSelectedFont(font.id)}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: selectedFont === font.id ? '2px solid #F2D477' : '1px solid rgba(212,167,44,0.3)',
                        backgroundColor: selectedFont === font.id ? 'rgba(212,167,44,0.2)' : 'rgba(3, 9, 18, 0.6)',
                        color: selectedFont === font.id ? '#F2D477' : '#D6BD86',
                        fontFamily: font.fontFamily,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {font.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Media Status Tab */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />

              {!filePreviewUrl ? (
                <div
                  onClick={() => !isUploading && !isLimitReached && fileInputRef.current?.click()}
                  style={{
                    height: '220px',
                    border: '2px dashed rgba(212,167,44,0.4)',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    cursor: (isUploading || isLimitReached) ? 'not-allowed' : 'pointer',
                    backgroundColor: 'rgba(3, 9, 18, 0.4)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span style={{ fontSize: '2.4rem' }}>📷</span>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, fontWeight: 700, color: '#F2D477', fontSize: '0.92rem' }}>
                      Click to choose Photo or Video
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '0.74rem', color: '#BBAA88' }}>
                      Images up to 10MB • Videos up to 30s & 25MB
                    </p>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Media Preview Box */}
                  <div
                    style={{
                      height: '240px',
                      backgroundColor: '#030912',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      border: '1px solid rgba(212,167,44,0.3)',
                    }}
                  >
                    {mediaType === 'image' ? (
                      <img
                        src={filePreviewUrl}
                        alt="Preview"
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <video
                        src={filePreviewUrl}
                        controls
                        style={{ maxWidth: '100%', maxHeight: '100%' }}
                      />
                    )}

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setSelectedFile(null);
                        setFilePreviewUrl(null);
                        setCaption('');
                      }}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: '#FFF',
                        border: '1px solid rgba(255,255,255,0.3)',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem',
                      }}
                      title="Remove media"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Caption Input */}
                  <div>
                    <input
                      id="status-caption-input"
                      type="text"
                      value={caption}
                      disabled={isUploading}
                      onChange={(e) => setCaption(e.target.value.slice(0, 200))}
                      placeholder="Add an optional caption (max 200 chars)..."
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        backgroundColor: 'rgba(3, 9, 18, 0.7)',
                        border: '1px solid rgba(212,167,44,0.3)',
                        borderRadius: '10px',
                        color: '#FFF7E6',
                        fontSize: '0.84rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px', fontSize: '0.72rem', color: caption.length >= 190 ? '#FF5C67' : '#BBAA88' }}>
                      {caption.length}/200
                    </div>
                  </div>
                </div>
              )}

              {/* Upload Progress & Retry/Cancel */}
              {isUploading && (
                <div style={{ backgroundColor: 'rgba(3, 9, 18, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(212,167,44,0.2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#F2D477', marginBottom: '6px' }}>
                    <span>Uploading media directly to Cloudinary...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${uploadProgress}%`,
                        backgroundColor: '#D4A72C',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      style={{
                        background: 'none',
                        border: '1px solid #FF5C67',
                        color: '#FF5C67',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel Upload
                    </button>
                  </div>
                </div>
              )}

              {uploadError && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '8px', padding: '8px 12px', fontSize: '0.76rem', color: '#FCA5A5' }}>
                  <span>{uploadError}</span>
                  <button
                    type="button"
                    onClick={handlePostMediaStatus}
                    style={{
                      background: '#FF5C67',
                      border: 'none',
                      color: '#FFF',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Retry
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid rgba(212,167,44,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            background: 'rgba(6, 17, 31, 0.4)',
          }}
        >
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(212,167,44,0.4)',
              backgroundColor: 'transparent',
              color: '#D6BD86',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: isUploading ? 'not-allowed' : 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            id="status-publish-btn"
            type="button"
            disabled={isUploading || isLimitReached || (activeTab === 'text' ? !textContent.trim() : !selectedFile)}
            onClick={activeTab === 'text' ? handlePostTextStatus : handlePostMediaStatus}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: (isUploading || isLimitReached || (activeTab === 'text' ? !textContent.trim() : !selectedFile)) ? 'rgba(212,167,44,0.3)' : '#D4A72C',
              color: '#061426',
              fontSize: '0.84rem',
              fontWeight: 800,
              cursor: (isUploading || isLimitReached || (activeTab === 'text' ? !textContent.trim() : !selectedFile)) ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(212,167,44,0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            {isUploading ? (
              <>
                <span>⚓</span> Posting...
              </>
            ) : (
              <>
                <span>⛵</span> Share Status
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
