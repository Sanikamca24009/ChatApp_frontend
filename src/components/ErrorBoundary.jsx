import React from 'react';

/**
 * One Piece Grand Line Themed Error Boundary
 * Catches any render crashes across the StrawChat component tree,
 * logs the error details to the console, and presents a pirate-themed
 * recovery screen with "Reload" and "Clear session and reload" actions.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Ensure error is clearly logged to console as requested
    console.error('🏴‍☠️ [StrawChat ErrorBoundary] Caught render crash:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleClearSessionAndReload = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      console.error('Failed to clear storage:', e);
    }
    // Hard navigate back to the home/login entry point
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.message || 'An unexpected navigational anomaly occurred.';
      const errorStack = this.state.error?.stack || this.state.errorInfo?.componentStack || '';
      const isCompact = this.props.compact === true;

      return (
        <div
          role="alert"
          style={{
            minHeight: isCompact ? '100%' : '100vh',
            height: isCompact ? '100%' : 'auto',
            width: '100%',
            backgroundColor: '#06111F',
            backgroundImage: 'radial-gradient(ellipse at 50% 25%, #0F2744 0%, #06111F 75%, #02070D 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isCompact ? '20px 12px' : '24px 16px',
            boxSizing: 'border-box',
            fontFamily: 'Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            color: '#FFF7E6',
            borderRadius: isCompact ? '16px' : '0',
          }}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: 'rgba(11, 29, 48, 0.95)',
              border: '2px solid #D4A72C',
              borderRadius: '20px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(212, 167, 44, 0.25)',
              padding: '36px 28px',
              textAlign: 'center',
              boxSizing: 'border-box',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Top decorative pirate emblem */}
            <div
              style={{
                width: '76px',
                height: '76px',
                margin: '0 auto 18px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #1A365D, #0A192F)',
                border: '2px solid #F2D477',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(0,0,0,0.5), 0 0 16px rgba(242, 212, 119, 0.3)',
                fontSize: '36px',
              }}
              aria-hidden="true"
            >
              🏴‍☠️
            </div>

            {/* Pirate-themed headline */}
            <h1
              style={{
                fontFamily: 'Cinzel, Georgia, serif',
                fontSize: '1.6rem',
                fontWeight: 900,
                letterSpacing: '0.08em',
                color: '#F2D477',
                margin: '0 0 10px 0',
                textTransform: 'uppercase',
                textShadow: '0 2px 10px rgba(0,0,0,0.8)',
              }}
            >
              Shipwreck in the Grand Line!
            </h1>

            {/* Subtitle / explanation */}
            <p
              style={{
                fontSize: '0.92rem',
                lineHeight: 1.55,
                color: '#D6BD86',
                margin: '0 0 22px 0',
              }}
            >
              A sudden storm struck our ship and caused an unexpected render crash.
              Don’t abandon ship — you can reload the deck or clear your session cache below.
            </p>

            {/* Error summary banner */}
            <div
              style={{
                backgroundColor: 'rgba(199, 43, 50, 0.15)',
                border: '1px solid rgba(199, 43, 50, 0.45)',
                borderRadius: '10px',
                padding: '10px 14px',
                marginBottom: '24px',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#FF7B7B', fontSize: '0.8rem', fontWeight: 600 }}>
                <span>⚠️</span>
                <span>Error details:</span>
              </div>
              <div
                style={{
                  fontFamily: 'Consolas, Monaco, monospace',
                  fontSize: '0.78rem',
                  color: '#FFD2D2',
                  marginTop: '4px',
                  wordBreak: 'break-word',
                }}
              >
                {errorMessage}
              </div>
            </div>

            {/* Action Buttons */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                marginTop: '10px',
              }}
            >
              {/* Reload Button */}
              <button
                type="button"
                id="strawchat-error-reload-btn"
                onClick={this.handleReload}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '13px 20px',
                  backgroundColor: '#D4A72C',
                  color: '#06111F',
                  border: 'none',
                  borderRadius: '10px',
                  fontFamily: 'Cinzel, Georgia, serif',
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(212, 167, 44, 0.35)',
                  transition: 'transform 0.15s ease, filter 0.15s ease',
                }}
                onMouseOver={(e) => { e.currentTarget.style.filter = 'brightness(1.1)'; }}
                onMouseOut={(e) => { e.currentTarget.style.filter = 'brightness(1)'; }}
              >
                <span>🔄</span>
                <span>Reload</span>
              </button>

              {/* Clear Session and Reload Button */}
              <button
                type="button"
                id="strawchat-error-clear-session-btn"
                onClick={this.handleClearSessionAndReload}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '12px 20px',
                  backgroundColor: 'rgba(199, 43, 50, 0.2)',
                  color: '#FFA8A8',
                  border: '1.5px solid rgba(199, 43, 50, 0.65)',
                  borderRadius: '10px',
                  fontFamily: 'Outfit, sans-serif',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(199, 43, 50, 0.35)';
                  e.currentTarget.style.borderColor = '#FF5252';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(199, 43, 50, 0.2)';
                  e.currentTarget.style.borderColor = 'rgba(199, 43, 50, 0.65)';
                }}
              >
                <span>🧹</span>
                <span>Clear session and reload</span>
              </button>
            </div>

            {/* Optional Collapsible Technical Stack Trace */}
            {errorStack && (
              <div style={{ marginTop: '20px', textAlign: 'left' }}>
                <button
                  type="button"
                  onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#8E9EAB',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  {this.state.showDetails ? 'Hide technical log ▲' : 'Show technical log ▼'}
                </button>
                {this.state.showDetails && (
                  <pre
                    style={{
                      marginTop: '8px',
                      padding: '10px',
                      backgroundColor: 'rgba(0, 0, 0, 0.4)',
                      borderRadius: '8px',
                      color: '#A9B7C6',
                      fontSize: '0.7rem',
                      lineHeight: 1.4,
                      overflowX: 'auto',
                      maxHeight: '160px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {errorStack}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
