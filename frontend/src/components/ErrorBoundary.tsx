import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level safety net ensuring unexpected rendering errors turn into a clear,
 * recoverable Neo-Brutalist notice instead of a blank screen.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error ? error.message : 'Unexpected display error.',
    };
  }

  override componentDidCatch(error: unknown): void {
    console.error('[BreatheWise UI Recovery]', error);
  }

  private handleResetAndReload = (): void => {
    try {
      localStorage.removeItem('breathewise_last_air_bundle_v1');
      localStorage.removeItem('breathewise_selected_city_v1');
      localStorage.removeItem('breathewise_household_profile_v1');
    } catch {
      // Ignore storage clear errors
    }
    window.location.reload();
  };

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          background: '#fbf9f3',
          color: '#121318',
          padding: '48px 20px',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: 540,
            width: '100%',
            background: '#ffffff',
            border: '3px solid #121318',
            boxShadow: '6px 6px 0 #ff7daf',
            borderRadius: 16,
            padding: 24,
          }}
        >
          <img
            src="/forlightmode.svg"
            alt="BreatheWise"
            width={136}
            height={34}
            style={{ marginBottom: 12 }}
          />
          <span
            style={{
              display: 'inline-block',
              background: '#ffd84d',
              border: '2px solid #121318',
              borderRadius: 999,
              padding: '3px 10px',
              fontWeight: 800,
              fontSize: '0.76rem',
              marginBottom: 10,
            }}
          >
            Graceful Recovery · BreatheWise
          </span>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800 }}>
            Something unexpected tripped up the page
          </h1>
          <p style={{ margin: '0 0 14px', fontSize: '0.94rem', lineHeight: 1.5 }}>
            Instead of showing a blank screen, BreatheWise paused cleanly. You can reload
            right away—or clear saved browser data if cached settings caused the hiccup.
          </p>
          {this.state.errorMessage && (
            <pre
              style={{
                background: '#fff7d6',
                border: '2px solid #121318',
                borderRadius: 8,
                padding: '8px 10px',
                fontSize: '0.8rem',
                whiteSpace: 'pre-wrap',
                margin: '0 0 16px',
              }}
            >
              {this.state.errorMessage}
            </pre>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                background: '#5bc9fe',
                color: '#121318',
                border: '2px solid #121318',
                boxShadow: '3px 3px 0 #121318',
                borderRadius: 8,
                padding: '9px 16px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              style={{
                background: '#ffffff',
                color: '#121318',
                border: '2px solid #121318',
                boxShadow: '3px 3px 0 #121318',
                borderRadius: 8,
                padding: '9px 16px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reset cached data &amp; reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
