import React, { lazy } from 'react';
import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react';

const CHUNK_RELOAD_KEY = 'campushub_chunk_reload_v1';

function isChunkLoadError(error) {
  const msg = String(error?.message || error || '');
  return (
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Loading chunk .* failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg)
  );
}

/**
 * Wraps React.lazy with an automatic single-attempt retry and clean stale-chunk reload guard
 * so transient dev/cache module hiccups never strand the user on a crash screen.
 */
export function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      const mod = await importer();
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
          // ignore storage access issues
        }
      }
      return mod;
    } catch (err) {
      if (isChunkLoadError(err) && typeof window !== 'undefined') {
        let hasReloaded = false;
        try {
          hasReloaded = window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1';
          if (!hasReloaded) {
            window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
            window.location.reload();
            return new Promise(() => {});
          }
        } catch {
          // ignore storage access issues
        }
      }
      // Retry direct dynamic import once before surfacing to ErrorBoundary
      return importer();
    }
  });
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && this.props.resetKey !== prevProps.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback !== undefined) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback({ error: this.state.error, reset: this.handleReset })
        : this.props.fallback;
    }

    const chunkError = isChunkLoadError(this.state.error);

    return (
      <main className="page-wrap" style={{ display: 'flex', alignItems: 'center' }}>
        <div className="container">
          <div className="state-box" role="alert" style={{ maxWidth: 580, marginInline: 'auto' }}>
            <div
              className="state-icon"
              style={{
                background: 'var(--status-error-bg)',
                borderColor: 'var(--status-error-border)',
                color: 'var(--status-error)',
              }}
              aria-hidden="true"
            >
              <AlertTriangle size={24} />
            </div>
            <span className="status-badge status-badge--error">
              {chunkError ? 'Update required' : 'Screen interrupted'}
            </span>
            <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 800 }}>
              {chunkError
                ? 'A newer version of this view is available.'
                : 'Something interrupted loading this screen.'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch' }}>
              {chunkError
                ? 'Please reload the page to load the latest portal modules cleanly.'
                : this.state.error?.message ||
                  'An unexpected rendering issue occurred. You can retry or return to the home page.'}
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleReset}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Reload Page</span>
              </button>
              <a href="/" className="btn btn-ghost">
                <Home size={16} aria-hidden="true" />
                <span>Return Home</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    );
  }
}
