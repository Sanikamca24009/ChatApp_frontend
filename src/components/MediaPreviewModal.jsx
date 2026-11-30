import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { formatFileSize, getDocumentIcon } from "../lib/utils";
import { UploadQueueManager } from "../lib/mediaUploader";

export const MediaPreviewModal = ({
  isOpen,
  initialFiles = [],
  onClose,
  onSend,
  backendAxios,
}) => {
  const [caption, setCaption] = useState("");
  const [items, setItems] = useState([]);
  const queueManagerRef = useRef(null);

  useEffect(() => {
    if (!isOpen || initialFiles.length === 0) {
      setItems([]);
      setCaption("");
      return;
    }

    // Limit to at most 10 files
    const allowedBatch = initialFiles.slice(0, 10);

    const manager = new UploadQueueManager({
      maxConcurrent: 3,
      backendAxios,
      onFileUpdate: (updatedItem) => {
        setItems((prev) =>
          prev.map((i) => (i.id === updatedItem.id ? { ...updatedItem } : i))
        );
      },
      onAllCompleted: (allQueueItems) => {
        // Updated items state will reflect in UI
      },
    });

    queueManagerRef.current = manager;
    const initialItems = manager.addFiles(allowedBatch);
    setItems(initialItems);

    return () => {
      manager.clear();
      queueManagerRef.current = null;
    };
  }, [isOpen, initialFiles, backendAxios]);

  const handleCancelFile = (id) => {
    queueManagerRef.current?.cancelFile(id);
  };

  const handleRetryFile = (id) => {
    queueManagerRef.current?.retryFile(id);
  };

  const handleRemoveFile = (id) => {
    queueManagerRef.current?.removeFile(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleSend = () => {
    const completedItems = items
      .filter((i) => i.status === "completed" && i.result)
      .map((i) => i.result);

    if (completedItems.length === 0) return;

    onSend({
      text: caption.trim(),
      media: completedItems,
    });

    onClose();
  };

  if (!isOpen) return null;

  const isUploadingAny = items.some((i) => i.status === "uploading" || i.status === "pending");
  const hasErrors = items.some((i) => i.status === "error" || i.status === "cancelled");
  const completedCount = items.filter((i) => i.status === "completed").length;
  const canSend = !isUploadingAny && completedCount > 0 && !hasErrors;

  return createPortal(
    <div
      className="gl-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isUploadingAny) {
          queueManagerRef.current?.clear();
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-preview-title"
    >
      <div
        className="gl-modal-card gl-media-preview-card"
        style={{
          maxWidth: "680px",
          width: "95vw",
          maxHeight: "88dvh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div className="gl-modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "1.2rem" }}>⚓</span>
            <h3
              id="media-preview-title"
              className="gl-modal-title"
              style={{ fontSize: "1.05rem", textTransform: "uppercase" }}
            >
              PREPARE CARGO ({items.length}/10 FILES)
            </h3>
          </div>
          <button
            type="button"
            className="gl-modal-close"
            onClick={() => {
              queueManagerRef.current?.clear();
              onClose();
            }}
            aria-label="Close media preview"
            disabled={isUploadingAny}
          >
            ✕
          </button>
        </div>

        {/* Notice if truncated */}
        {initialFiles.length > 10 && (
          <div className="gl-media-notice-banner">
            ⚠️ Only the first 10 files were selected (maximum 10 files per send).
          </div>
        )}

        {/* Files Grid / List */}
        <div className="gl-media-preview-body">
          <div className="gl-media-preview-grid">
            {items.map((item) => {
              const isImage = item.resourceType === "image";
              const isVideo = item.resourceType === "video";

              return (
                <div
                  key={item.id}
                  className={`gl-media-preview-item ${item.status}`}
                >
                  {/* Remove Button */}
                  <button
                    type="button"
                    className="gl-media-item-remove"
                    onClick={() => handleRemoveFile(item.id)}
                    title="Remove file"
                    aria-label="Remove file"
                  >
                    ✕
                  </button>

                  {/* Thumbnail / Icon */}
                  <div className="gl-media-thumb-wrap">
                    {isImage && item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="gl-media-thumb-img"
                      />
                    ) : isVideo ? (
                      <div className="gl-media-thumb-icon video">
                        <span>🎥</span>
                      </div>
                    ) : (
                      <div className="gl-media-thumb-icon doc">
                        <span className="gl-media-doc-emoji">{getDocumentIcon(item.name)}</span>
                        <span className="gl-media-doc-badge">
                          {(item.name.split('.').pop() || "DOC").toUpperCase().slice(0, 4)}
                        </span>
                      </div>
                    )}

                    {/* Status Overlay */}
                    {item.status === "uploading" && (
                      <div className="gl-media-thumb-overlay">
                        <span className="gl-media-percent-badge">
                          {item.progress}%
                        </span>
                      </div>
                    )}
                    {item.status === "completed" && (
                      <div className="gl-media-thumb-overlay success">
                        <span>✓</span>
                      </div>
                    )}
                  </div>

                  {/* Info & Progress */}
                  <div className="gl-media-item-details">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <p className="gl-media-item-name" title={item.name}>
                        {item.name}
                      </p>
                      {item.status === "completed" && (
                        <span style={{ fontSize: '0.72rem', color: '#2ECC71', fontWeight: 700, flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          ✓ Ready
                        </span>
                      )}
                    </div>
                    <p className="gl-media-item-size">
                      {formatFileSize(item.size)}
                    </p>

                    {/* Progress Bar */}
                    {item.status === "uploading" && (
                      <div className="gl-media-progress-bar-bg">
                        <div
                          className="gl-media-progress-bar-fill"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {/* Error message */}
                    {item.error && (
                      <p className="gl-media-item-error" title={item.error}>
                        ⚠️ {item.error}
                      </p>
                    )}

                    {/* Action buttons (Cancel / Retry) */}
                    <div className="gl-media-item-actions">
                      {item.status === "uploading" && (
                        <button
                          type="button"
                          className="gl-media-item-btn cancel"
                          onClick={() => handleCancelFile(item.id)}
                        >
                          Cancel
                        </button>
                      )}
                      {(item.status === "error" || item.status === "cancelled") && (
                        <button
                          type="button"
                          className="gl-media-item-btn retry"
                          onClick={() => handleRetryFile(item.id)}
                        >
                          🔄 Retry
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional Caption Input (attached to the first file) */}
          <div className="gl-media-caption-box">
            <label className="gl-modal-label" htmlFor="media-caption-input" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>📜</span>
              <span>CAPTION (ATTACHES TO FIRST FILE)</span>
            </label>
            <input
              id="media-caption-input"
              type="text"
              placeholder="Add a parchment note or dispatch caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={1000}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="gl-modal-footer" style={{ justifyContent: "space-between" }}>
          <div className="gl-media-footer-status">
            {isUploadingAny && (
              <span className="gl-media-status-text uploading">
                ⚓ Uploading cargo ({completedCount}/{items.length})...
              </span>
            )}
            {!isUploadingAny && hasErrors && (
              <span className="gl-media-status-text error">
                ⚠️ Resolve or remove failed cargo before dispatch.
              </span>
            )}
            {!isUploadingAny && !hasErrors && (
              <span className="gl-media-status-text ready">
                ✓ Ready to sail with {completedCount} item{completedCount === 1 ? "" : "s"}.
              </span>
            )}
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              className="gl-modal-cancel-btn"
              onClick={() => {
                queueManagerRef.current?.clear();
                onClose();
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              id="media-send-btn"
              className="gl-modal-submit-btn"
              onClick={handleSend}
              disabled={!canSend}
            >
              <span>⛵</span>
              <span>
                {isUploadingAny
                  ? "Uploading..."
                  : `Send (${completedCount})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default MediaPreviewModal;
