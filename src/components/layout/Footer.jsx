import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, MapPin } from 'lucide-react';
import { BRAND, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { BrandLogo } from '../ui/BrandLogo.jsx';

const PORTAL_ITEMS = [
  {
    label: 'Attendee Hub',
    to: '/attendee',
    role: USER_ROLES.ATTENDEE,
    presetKey: 'attendee',
  },
  {
    label: 'Organizer Studio',
    to: '/organizer',
    role: USER_ROLES.ORGANIZER,
    presetKey: 'organizer',
  },
  {
    label: 'Admin Console',
    to: '/admin',
    role: USER_ROLES.ADMIN,
    presetKey: 'admin',
  },
];

export function Footer() {
  const { user, switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');

  const handlePortalClick = async (e, portal) => {
    e.preventDefault();
    if (
      user?.role === portal.role &&
      (portal.role !== USER_ROLES.ORGANIZER || user.organizerApproved)
    ) {
      navigate(portal.to);
      return;
    }
    const switched = await switchDemoRole(portal.presetKey);
    showToast({
      title: `Switched to ${portal.label}`,
      description: `Previewing as ${switched.name}.`,
      type: 'info',
    });
    navigate(portal.to);
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast({
        title: 'Enter a valid email address',
        description: 'Use your university or personal email to subscribe.',
        type: 'warning',
      });
      return;
    }
    showToast({
      title: 'Subscribed to weekly campus digest',
      description: `Event alerts will be sent to ${email.trim()}.`,
      emailSimulated: `Subscription confirmation queued for ${email.trim()}`,
      type: 'success',
    });
    setEmail('');
  };

  return (
    <footer className="footer">
      <div className="container footer-shell">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <Link to="/" className="navbar-brand" aria-label={`${BRAND.name} home`}>
              <BrandLogo size="lg" showTagline tagline={`${BRAND.city} · Campus Events`} />
            </Link>
            <p className="footer-brand-desc">
              Official campus event discovery, registration, and society operations portal for{' '}
              <strong style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                {BRAND.university}
              </strong>
              , {BRAND.city}.
            </p>
            <div className="footer-campus-tag">
              <MapPin size={13} aria-hidden="true" />
              <span>
                {BRAND.university} · {BRAND.city}
              </span>
            </div>
          </div>

          <div>
            <span className="footer-kicker">Explore</span>
            <h3 className="footer-heading">Platform</h3>
            <nav className="footer-links" aria-label="Footer platform links">
              <Link to="/events">Explore Events</Link>
              <Link to="/events?view=map">Campus Map</Link>
              <Link to="/events?view=calendar">Event Calendar</Link>
              <Link to="/about">About CampusHub</Link>
              <Link to="/signup">Register Society</Link>
            </nav>
          </div>

          <div>
            <span className="footer-kicker">Access</span>
            <h3 className="footer-heading">Campus Portals</h3>
            <nav className="footer-links" aria-label="Footer portal links">
              {PORTAL_ITEMS.map((portal) => (
                <a
                  key={portal.to}
                  href={portal.to}
                  onClick={(e) => handlePortalClick(e, portal)}
                >
                  {portal.label}
                </a>
              ))}
              <Link to="/login">Sign in</Link>
              <a href={`mailto:${BRAND.supportEmail}`} className="footer-email-link">
                {BRAND.supportEmail}
              </a>
            </nav>
          </div>

          <div className="footer-digest-card">
            <span className="footer-kicker">Dispatch</span>
            <h3 className="footer-heading" style={{ marginBottom: 10 }}>
              Weekly Campus Digest
            </h3>
            <p className="footer-digest-copy">
              Receive Friday summaries of upcoming seminars, workshops, and society drives at{' '}
              {BRAND.shortUniversity}.
            </p>
            <form onSubmit={handleSubscribe} className="footer-digest-form">
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address for campus digest
              </label>
              <input
                id="footer-newsletter"
                type="email"
                className="form-control"
                style={{ minHeight: 40, padding: '8px 12px', fontSize: 'var(--text-label)' }}
                placeholder="you@iba-suk.edu.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" aria-label="Subscribe">
                <Mail size={15} aria-hidden="true" />
                <span>Join</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <span className="footer-copyright">
            © <span className="mono">{BRAND.copyrightYear}</span>{' '}
            <strong className="footer-copyright-brand">{BRAND.name}</strong> · {BRAND.university}
          </span>
          <div className="footer-bottom-links">
            <Link to="/about">Campus Guidelines</Link>
            <Link to="/events?view=map">Campus Map</Link>
            <Link to="/events">Venue Directory</Link>
            <a href={`mailto:${BRAND.supportEmail}`}>Support</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
