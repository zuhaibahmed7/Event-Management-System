import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Home, LayoutDashboard, ShieldAlert } from 'lucide-react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { GridGlow } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';

function getPortalTarget(pathname = '') {
  if (pathname.startsWith('/admin')) {
    return { presetKey: 'admin', label: 'Admin Console', defaultPath: '/admin' };
  }
  if (pathname.startsWith('/organizer')) {
    return { presetKey: 'organizer', label: 'Organizer Studio', defaultPath: '/organizer' };
  }
  if (pathname.startsWith('/attendee')) {
    return { presetKey: 'attendee', label: 'Attendee Hub', defaultPath: '/attendee' };
  }
  return null;
}

export default function Forbidden() {
  const { user, isGuest, switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);

  const fromLocation = location.state?.from;
  const fromPath = fromLocation
    ? `${fromLocation.pathname || ''}${fromLocation.search || ''}`
    : '';
  const targetPortal = getPortalTarget(fromPath);

  const ownPortalPath =
    user?.role === USER_ROLES.ADMIN
      ? '/admin'
      : user?.role === USER_ROLES.ORGANIZER
        ? '/organizer'
        : user?.role === USER_ROLES.ATTENDEE
          ? '/attendee'
          : null;

  const handleSwitchToTarget = async () => {
    if (!targetPortal || switching) return;
    setSwitching(true);
    try {
      const switched = await switchDemoRole(targetPortal.presetKey);
      showToast({
        title: `Switched to ${targetPortal.label}`,
        description: `Previewing as ${switched.name}.`,
        type: 'info',
      });
      navigate(fromPath || targetPortal.defaultPath, { replace: true });
    } finally {
      setSwitching(false);
    }
  };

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
                ? 'Please sign in or choose a demo role to preview this campus portal.'
                : `Your current role (${user.role}) cannot access ${targetPortal ? targetPortal.label : 'this section'}. Switch demo role below or return to your portal.`}
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              {targetPortal && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={switching}
                  onClick={handleSwitchToTarget}
                >
                  <span>
                    {switching
                      ? 'Switching...'
                      : `Preview ${targetPortal.label}`}
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
              {ownPortalPath ? (
                <Link to={ownPortalPath} className="btn btn-secondary">
                  <LayoutDashboard size={16} aria-hidden="true" />
                  <span>Open My Portal</span>
                </Link>
              ) : (
                <Link to="/login" className="btn btn-secondary">
                  <span>Sign in</span>
                </Link>
              )}
              <Link to="/" className="btn btn-ghost">
                <Home size={16} aria-hidden="true" />
                <span>Return Home</span>
              </Link>
              <Link to="/events" className="btn btn-ghost">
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
