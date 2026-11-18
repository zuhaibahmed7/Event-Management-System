import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { GridGlow } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';

export default function Forbidden() {
  const { user, isGuest } = useAuth();

  return (
    <>
      <main className="page-wrap" style={{ display: 'flex', alignItems: 'center' }}>
        <GridGlow />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="state-box" style={{ maxWidth: 580, marginInline: 'auto' }}>
            <div
              className="state-icon"
              style={{
                background: 'var(--status-error-bg)',
                borderColor: 'var(--status-error-border)',
                color: 'var(--status-error)',
              }}
              aria-hidden="true"
            >
              <ShieldAlert size={24} />
            </div>
            <span className="status-badge status-badge--error">403 · Access restricted</span>
            <h1 style={{ fontSize: 'var(--text-h1)', fontWeight: 800 }}>
              You do not have permission to view this portal.
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch' }}>
              {isGuest
                ? 'Please sign in with an authorized campus account.'
                : `Your current role (${user.role}) cannot access this section. Use the Demo Role Switcher in the top menu to preview other roles.`}
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to="/" className="btn btn-primary">
                <Home size={16} aria-hidden="true" />
                <span>Return Home</span>
              </Link>
              <Link to="/events" className="btn btn-secondary">
                Browse Events
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
