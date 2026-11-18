import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { MeshGradient } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';

export default function NotFound() {
  return (
    <>
      <main className="page-wrap" style={{ display: 'flex', alignItems: 'center' }}>
        <MeshGradient />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="state-box" style={{ maxWidth: 580, marginInline: 'auto' }}>
            <span className="status-badge status-badge--info">404 · Page not found</span>
            <h1 style={{ fontSize: 'var(--text-h1)', fontWeight: 800 }}>
              This campus route does not exist.
            </h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '42ch' }}>
              The page or event link you followed may have moved. Head back home or explore live
              published campus events.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to="/" className="btn btn-primary">
                <Home size={16} aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
              <Link to="/events" className="btn btn-secondary">
                <Compass size={16} aria-hidden="true" />
                <span>Explore Events</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
