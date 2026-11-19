import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin } from 'lucide-react';
import { BRAND } from '../../config/brand.js';
import { useToast } from '../../context/ToastContext.jsx';
import { BrandLogo } from '../ui/BrandLogo.jsx';

export function Footer() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');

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
              {BRAND.university}, {BRAND.city}.
            </p>
            <div className="footer-campus-tag">
              <MapPin size={13} aria-hidden="true" />
              <span>
                {BRAND.university} · {BRAND.city}
              </span>
            </div>
          </div>

          <div>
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
            <h3 className="footer-heading">Campus Portals</h3>
            <nav className="footer-links" aria-label="Footer portal links">
              <Link to="/attendee">Attendee Hub</Link>
              <Link to="/organizer">Organizer Studio</Link>
              <Link to="/admin">Admin Console</Link>
              <Link to="/login">Sign in</Link>
              <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
            </nav>
          </div>

          <div className="footer-digest-card">
            <h3 className="footer-heading" style={{ marginBottom: 8 }}>
              Weekly Campus Digest
            </h3>
            <p className="footer-digest-copy">
              Receive Friday summaries of upcoming seminars, workshops, and society drives.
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
                placeholder="you@nits.edu.pk"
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
            © {BRAND.copyrightYear} <strong style={{ color: 'var(--text-main)' }}>{BRAND.name}</strong> ·{' '}
            {BRAND.university}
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
