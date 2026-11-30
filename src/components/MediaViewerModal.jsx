import React, { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";

export const MediaViewerModal = ({
  isOpen,
  mediaList = [],
  initialIndex = 0,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const touchStartXRef = useRef(0);
  const touchEndXRef = useRef(0);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  const currentItem = mediaList[currentIndex];

  const handleNext = useCallback(() => {
    if (mediaList.length > 0) {
      setCurrentIndex((prev) => (prev + 1) % mediaList.length);
    }
  }, [mediaList.length]);

  const handlePrev = useCallback(() => {
    if (mediaList.length > 0) {
      setCurrentIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
    }
  }, [mediaList.length]);

  // Keyboard navigation: Escape to close, ArrowLeft / ArrowRight to navigate
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleNext, handlePrev, onClose]);

  // Touch swipe handling for mobile
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.changedTouches[0].screenX;
  };

  const handleTouchEnd = (e) => {
    touchEndXRef.current = e.changedTouches[0].screenX;
    const diff = touchStartXRef.current - touchEndXRef.current;
    if (diff > 50) {
      handleNext(); // Swiped left -> next
    } else if (diff < -50) {
      handlePrev(); // Swiped right -> prev
    }
  };

  const handleDownload = async () => {
    if (!currentItem?.url) return;
    try {
      const response = await fetch(currentItem.url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = currentItem.fileName || "strawchat_media";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(currentItem.url, "_blank");
    }
  };

  if (!isOpen || !currentItem) return null;

  const isVideo = currentItem.type === "video" || currentItem.messageType === "video";

  return createPortal(
    <div
      className="gl-media-viewer-overlay"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen Media Viewer"
    >
      {/* Top Header Bar */}
      <div
        className="gl-media-viewer-header"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gl-media-viewer-info">
          <span className="gl-media-viewer-counter">
            {currentIndex + 1} / {mediaList.length}
          </span>
          {currentItem.fileName && (
            <span className="gl-media-viewer-filename">
              {currentItem.fileName}
            </span>
          )}
        </div>

        <div className="gl-media-viewer-actions">
          {/* Download Button */}
          <button
            type="button"
            className="gl-media-viewer-btn"
            onClick={handleDownload}
            title="Download media"
            aria-label="Download media"
          >
            ⚓ Download
          </button>

          {/* Close Button */}
          <button
            type="button"
            className="gl-media-viewer-close"
            onClick={onClose}
            title="Close viewer (Esc)"
            aria-label="Close viewer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        className="gl-media-viewer-content"
        onClick={(e) => e.stopPropagation()}
      >
        {isVideo ? (
          <video
            key={currentItem.url}
            src={currentItem.url}
            controls
            autoPlay
            preload="metadata"
            className="gl-media-viewer-video"
          />
        ) : (
          <img
            key={currentItem.url}
            src={currentItem.url}
            alt={currentItem.fileName || "Full-screen media view"}
            className="gl-media-viewer-image"
          />
        )}
      </div>

      {/* Navigation Arrows (if multiple media) */}
      {mediaList.length > 1 && (
        <>
          <button
            type="button"
            className="gl-media-viewer-nav prev"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            title="Previous media (Left arrow)"
            aria-label="Previous media"
          >
            ❮
          </button>
          <button
            type="button"
            className="gl-media-viewer-nav next"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            title="Next media (Right arrow)"
            aria-label="Next media"
          >
            ❯
          </button>
        </>
      )}

      {/* Caption Bar if present */}
      {currentItem.caption && (
        <div
          className="gl-media-viewer-caption"
          onClick={(e) => e.stopPropagation()}
        >
          <p>{currentItem.caption}</p>
        </div>
      )}
    </div>,
    document.body
  );
};

export default MediaViewerModal;
