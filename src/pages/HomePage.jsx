import React, { useContext, useState, useRef, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import ChatContainer from '../components/ChatContainer';
import RightSidebar from '../components/RightSidebar';
import ErrorBoundary from '../components/ErrorBoundary';
import { ChatContext } from '../../context/ChatContext';

const HomePage = () => {
  const { selectedUser, setSelectedUser } = useContext(ChatContext);

  // Responsive breakpoint tracking (< 768px Phone, 768px-1100px Tablet, > 1100px Desktop)
  const [windowWidth, setWindowWidth] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1200));

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isPhone = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth <= 1100;
  const isDesktop = windowWidth > 1100;

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('gl_sidebar_width');
      return saved ? Math.max(240, Math.min(380, parseInt(saved, 10))) : 280;
    } catch {
      return 280;
    }
  });

  const [rightPanelWidth, setRightPanelWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('gl_right_width');
      return saved ? Math.max(240, Math.min(360, parseInt(saved, 10))) : 260;
    } catch {
      return 260;
    }
  });

  const [showRightSidebar, setShowRightSidebar] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth > 1100;
    }
    return true;
  });

  const [isResizingLeft, setIsResizingLeft] = useState(false);
  const [isResizingRight, setIsResizingRight] = useState(false);
  const containerRef = useRef(null);

  // Sync mobile browser history state for hardware/browser back button support
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isPhone && selectedUser) {
      if (!window.history.state?.strawchat_view) {
        window.history.pushState({ strawchat_view: 'chat' }, '');
      }
    }

    const handlePopState = () => {
      if (showRightSidebar && isPhone) {
        setShowRightSidebar(false);
        return;
      }
      if (selectedUser) {
        setSelectedUser(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isPhone, selectedUser, showRightSidebar, setSelectedUser]);

  // Unified back handler for header back button on phone
  const handleBackToSidebar = useCallback(() => {
    if (showRightSidebar && isPhone) {
      setShowRightSidebar(false);
      return;
    }
    if (isPhone && window.history.state?.strawchat_view === 'chat') {
      window.history.back();
    } else {
      setSelectedUser(null);
    }
  }, [isPhone, showRightSidebar, setSelectedUser]);

  // Drag handler for left sidebar divider (Tablet & Desktop)
  useEffect(() => {
    if (!isResizingLeft) return;

    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = Math.max(220, Math.min(480, e.clientX - rect.left));
      setSidebarWidth(newWidth);
      try { localStorage.setItem('gl_sidebar_width', newWidth); } catch {}
    };

    const handleMouseUp = () => {
      setIsResizingLeft(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingLeft]);

  // Drag handler for right panel divider (Desktop only)
  useEffect(() => {
    if (!isResizingRight || !isDesktop) return;

    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = Math.max(220, Math.min(420, rect.right - e.clientX));
      setRightPanelWidth(newWidth);
      try { localStorage.setItem('gl_right_width', newWidth); } catch {}
    };

    const handleMouseUp = () => {
      setIsResizingRight(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingRight, isDesktop]);

  return (
    <div className="gl-home" style={{ backgroundColor: '#06111F' }}>
      {/* Solid deep ocean background */}
      <div className="gl-home-bg" aria-hidden="true" />

      {/* Main chat layout */}
      <div
        ref={containerRef}
        className="gl-home-layout"
        style={{
          userSelect: isResizingLeft || isResizingRight ? 'none' : 'auto',
        }}
      >
        {/* ── Left Sidebar (List of chats / home screen) ── */}
        {/* On Phone: Shown only when !selectedUser */}
        {/* On Tablet & Desktop: Always shown side-by-side */}
        {(!isPhone || !selectedUser) && (
          <div
            className="gl-sidebar-wrapper"
            style={{
              width: isPhone ? '100%' : `${sidebarWidth}px`,
              flexShrink: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Sidebar />
          </div>
        )}

        {/* Interactive Adjustment Line between Sidebar and Chatbox (Tablet & Desktop only) */}
        {!isPhone && (
          <div
            className={`gl-adjust-line gl-adjust-line-left ${isResizingLeft ? 'active' : ''}`}
            onMouseDown={() => setIsResizingLeft(true)}
            onDoubleClick={() => { setSidebarWidth(280); try { localStorage.setItem('gl_sidebar_width', 280); } catch {} }}
            title="Drag to adjust sidebar width (double-click to reset)"
            role="separator"
            aria-orientation="vertical"
          >
            <div className="gl-adjust-handle" />
          </div>
        )}

        {/* ── Center ChatContainer (Chat Pane) ── */}
        {/* On Phone: Shown only when selectedUser is present */}
        {/* On Tablet & Desktop: Always shown */}
        {(!isPhone || selectedUser) && (
          <div
            className="gl-chat-wrapper"
            style={{
              flex: 1,
              minWidth: isPhone ? '100%' : '320px',
              height: '100%',
              maxHeight: '100dvh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <ErrorBoundary compact={true}>
              <ChatContainer
                onToggleRightSidebar={() => setShowRightSidebar(prev => !prev)}
                isRightSidebarOpen={showRightSidebar}
                onBack={handleBackToSidebar}
              />
            </ErrorBoundary>
          </div>
        )}

        {/* ── Right Panel: Desktop 3-pane mode (>1100px) ── */}
        {isDesktop && selectedUser && showRightSidebar && (
          <>
            <div
              className={`gl-adjust-line gl-adjust-line-right ${isResizingRight ? 'active' : ''}`}
              onMouseDown={() => setIsResizingRight(true)}
              onDoubleClick={() => { setRightPanelWidth(260); try { localStorage.setItem('gl_right_width', 260); } catch {} }}
              title="Drag to adjust contact info width (double-click to reset)"
              role="separator"
              aria-orientation="vertical"
            >
              <div className="gl-adjust-handle" />
            </div>
            <div
              className="gl-right-wrapper"
              style={{
                width: `${rightPanelWidth}px`,
                flexShrink: 0,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <RightSidebar onClose={() => setShowRightSidebar(false)} />
            </div>
          </>
        )}

        {/* ── Right Panel: Tablet Overlay Drawer (768px - 1100px) ── */}
        {isTablet && selectedUser && showRightSidebar && (
          <>
            <div
              className="gl-tablet-info-backdrop"
              onClick={() => setShowRightSidebar(false)}
              aria-hidden="true"
            />
            <div className="gl-tablet-info-drawer" role="dialog" aria-modal="true" aria-label="Contact Information">
              <RightSidebar onClose={() => setShowRightSidebar(false)} />
            </div>
          </>
        )}

        {/* ── Right Panel: Phone Full-Screen Drawer / Bottom Sheet (< 768px) ── */}
        {isPhone && selectedUser && showRightSidebar && (
          <div className="gl-phone-info-overlay" role="dialog" aria-modal="true" aria-label="Contact Information">
            <RightSidebar onClose={() => setShowRightSidebar(false)} />
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;