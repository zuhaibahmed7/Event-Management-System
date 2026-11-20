import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Compass, ShieldCheck, Sparkles, UserPlus, Users } from 'lucide-react';
import { BRAND } from '../../config/brand.js';
import { MeshGradient } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';

export default function About() {
  return (
    <>
      <main className="page-wrap">
        <MeshGradient />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="stack-v" style={{ gap: 32 }}>
            <section className="card card--glow" style={{ padding: 'var(--space-10)' }}>
              <p style={{ color: 'var(--accent-highlight)', fontWeight: 700, marginBottom: 8 }}>
                About {BRAND.name}
              </p>
              <h1 className="page-title" style={{ maxWidth: '22ch', marginBottom: 14 }}>
                Built for transparent, conflict-free campus life.
              </h1>
              <p className="page-subtitle" style={{ maxWidth: '64ch' }}>
                {BRAND.name} connects student societies, academic departments, faculty advisors, and
                university administration at {BRAND.university} ({BRAND.city}) in one shared system.
              </p>
            </section>

            <div className="grid-events">
              <div className="card stack-v" style={{ gap: 12 }}>
                <span className="stat-card-icon" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <h2 style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}>
                  For Students & Guests
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                  Explore upcoming seminars, workshops, sports tournaments, and cultural evenings with
                  live seat counts and instant registration references.
                </p>
              </div>

              <div className="card stack-v" style={{ gap: 12 }}>
                <span className="stat-card-icon" aria-hidden="true">
                  <Users size={18} />
                </span>
                <h2 style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}>
                  For Approved Societies
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                  Create draft proposals, validate venue schedules against published events, approve
                  delegates, mark attendance, and download participant CSVs.
                </p>
              </div>

              <div className="card stack-v" style={{ gap: 12 }}>
                <span className="stat-card-icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <h2 style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}>
                  For Campus Administration
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                  Verify organizer charters, manage campus venue capacities, preserve audit logs, and
                  monitor university-wide participation metrics.
                </p>
              </div>
            </div>

            <section className="card">
              <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 16 }}>
                Campus Governance Principles
              </h2>
              <div className="grid-2" style={{ gap: 14 }}>
                {[
                  'Every organizer account requires Student Affairs approval before publishing.',
                  'Venue schedules enforce non-overlapping published bookings while permitting back-to-back sessions.',
                  'Venues and categories are deactivated rather than deleted so past attendance reports stay intact.',
                  'All event fees shown are informational only; CampusHub never collects online payments.',
                ].map((rule) => (
                  <div key={rule} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <CheckCircle2
                      size={18}
                      style={{ color: 'var(--status-success)', flexShrink: 0, marginTop: 2 }}
                      aria-hidden="true"
                    />
                    <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                      {rule}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/events" className="btn btn-primary">
                  <Compass size={16} aria-hidden="true" />
                  <span>Browse Events</span>
                </Link>
                <Link to="/signup" className="btn btn-secondary">
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Register Account</span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
