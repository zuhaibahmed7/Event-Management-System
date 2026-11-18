import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { BRAND } from '../../config/brand.js';
import { useToast } from '../../context/ToastContext.jsx';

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
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="navbar-brand" style={{ marginBottom: 12 }}>
              <span className="navbar-brand-mark" aria-hidden="true">
                <span className="navbar-brand-mark-inner">CH</span>
              </span>
              <span>{BRAND.name}</span>
            </Link>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', maxWidth: '34ch' }}>
              Official campus event discovery, registration, and society operations portal for{' '}
              {BRAND.university}, {BRAND.city}.
            </p>
          </div>

          <div>
            <h3 className="footer-heading">Platform</h3>
            <div className="footer-links">
              <Link to="/events">Explore Events</Link>
              <Link to="/about">About CampusHub</Link>
              <Link to="/login">Sign in</Link>
              <Link to="/signup">Register Society</Link>
            </div>
          </div>

          <div>
            <h3 className="footer-heading">Campus Portals</h3>
            <div className="footer-links">
              <Link to="/attendee">Attendee Hub</Link>
              <Link to="/organizer">Organizer Studio</Link>
              <Link to="/admin">Admin Console</Link>
              <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
            </div>
          </div>

          <div>
            <h3 className="footer-heading">Weekly Campus Digest</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-caption)', marginBottom: 10 }}>
              Receive Friday summaries of upcoming seminars, workshops, and society drives.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: 8 }}>
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address for campus digest
              </label>
              <input
                id="footer-newsletter"
                type="email"
                className="form-control"
                style={{ minHeight: 42, padding: '8px 12px', fontSize: 'var(--text-label)' }}
                placeholder="you@nits.edu.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" aria-label="Subscribe">
                <Mail size={16} aria-hidden="true" />
                <span>Join</span>
              </button>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {BRAND.copyrightYear} {BRAND.name} · {BRAND.university}
          </span>
          <div style={{ display: 'flex', gap: 18 }}>
            <Link to="/about">Campus Guidelines</Link>
            <Link to="/events">Venue Directory</Link>
            <a href={`mailto:${BRAND.supportEmail}`}>Support</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
