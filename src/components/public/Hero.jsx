import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Layers,
  LayoutDashboard,
  MapPin,
  Search,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BRAND, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMotionPreference } from '../../motion/presets.js';
import { formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { HeroFallbackBackground } from '../backgrounds/HeroScene3D.jsx';
import { GlowOrbs, ParticleDots } from '../backgrounds/PageBackgrounds.jsx';
import { ProgressBar } from '../ui/BasicPrimitives.jsx';
import { ErrorBoundary, lazyWithRetry } from '../ui/ErrorBoundary.jsx';
import { EventCoverArt } from '../ui/EventCoverArt.jsx';
import { LoadingSkeleton } from '../ui/FeedbackStates.jsx';
import { CustomSelect } from '../ui/FormControls.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

const HeroScene3D = lazyWithRetry(() => import('../backgrounds/HeroScene3D.jsx'));

export function Hero({ events = [], categories = [], loading = false }) {
  const { reduced } = useMotionPreference();
  const { isGuest, user } = useAuth();
  const navigate = useNavigate();

  const heroRef = useRef(null);
  const [keyword, setKeyword] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [activeFeaturedIdx, setActiveFeaturedIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });

  const featuredList = useMemo(() => {
    const featured = events.filter((e) => e.featured);
    return (featured.length > 0 ? featured : events).slice(0, 3);
  }, [events]);

  useEffect(() => {
    if (activeFeaturedIdx >= featuredList.length) {
      setActiveFeaturedIdx(0);
    }
  }, [activeFeaturedIdx, featuredList.length]);

  useEffect(() => {
    const onScroll = () => {
      const maxH = Math.max(1, window.innerHeight * 1.4);
      setScrollProgress(Math.min(1, window.scrollY / maxH));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const x = (e.clientX / window.innerWidth - 0.5) * 12;
      const y = (e.clientY / window.innerHeight - 0.5) * 10;
      setPointerShift({ x, y });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (catFilter) params.set('category', catFilter);
    if (dateFilter) params.set('dateFrom', dateFilter);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const myPortalPath =
    user?.role === USER_ROLES.ADMIN
      ? '/admin'
      : user?.role === USER_ROLES.ORGANIZER
        ? '/organizer'
        : '/attendee';

  const headlineWords = BRAND.tagline.split(' ');
  const activeEvent = featuredList[activeFeaturedIdx] || featuredList[0] || null;
  const quickCategories = categories.slice(0, 4);

  return (
    <section ref={heroRef} className="hero-section" aria-label="Featured university events and search">
      <ErrorBoundary fallback={<HeroFallbackBackground />}>
        <Suspense fallback={<HeroFallbackBackground />}>
          <HeroScene3D
            reducedMotion={reduced}
            heroRef={heroRef}
            scrollProgress={scrollProgress}
          />
        </Suspense>
      </ErrorBoundary>
      <GlowOrbs intensity={0.7} />
      <ParticleDots />

      <div className="container">
        <div className="hero-grid">
          {/* Left Column: Editorial Headline, CTAs & Prominent Search */}
          <motion.div
            style={
              reduced
                ? undefined
                : {
                    transform: `translate3d(${pointerShift.x * 0.35}px, ${pointerShift.y * 0.35}px, 0)`,
                    transition: 'transform 0.18s ease-out',
                  }
            }
          >
            <p className="hero-kicker">
              <span className="hero-kicker-dot" aria-hidden="true" />
              <span>
                {BRAND.university} · {BRAND.city}
              </span>
            </p>

            <h1 className="hero-headline">
              {headlineWords.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={reduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.11, duration: 0.45 }}
                  style={{ display: 'inline-block', marginRight: '0.26em' }}
                  className={idx === 2 ? 'text-gradient' : undefined}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <p className="hero-subheadline">{BRAND.subtitle}</p>

            <div className="hero-ctas">
              <Link to="/events" className="btn btn-lg btn-primary">
                <span>Browse All Events</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to={isGuest ? '/signup' : myPortalPath} className="btn btn-lg btn-ghost">
                {isGuest ? (
                  <UserPlus size={18} aria-hidden="true" />
                ) : (
                  <LayoutDashboard size={18} aria-hidden="true" />
                )}
                <span>{isGuest ? 'Create Account' : 'My Campus Portal'}</span>
              </Link>
            </div>

            {/* Prominent Multi-Filter Search Bar */}
            <form
              className="hero-search-bar glass-surface"
              onSubmit={handleHeroSearch}
              role="search"
              aria-label="Search university events"
            >
              <div className="hero-search-input-wrap">
                <label htmlFor="hero-kw" className="sr-only">
                  Search event keyword
                </label>
                <Search size={17} className="hero-search-icon" aria-hidden="true" />
                <input
                  id="hero-kw"
                  type="text"
                  className="form-control hero-search-input"
                  placeholder="Search AI summit, CodeFest, workshop, venue..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
                {keyword && (
                  <button
                    type="button"
                    className="hero-search-clear"
                    aria-label="Clear search keyword"
                    onClick={() => setKeyword('')}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="hero-cat" className="sr-only">
                  Event category
                </label>
                <CustomSelect
                  id="hero-cat"
                  aria-label="Event category"
                  leadingIcon={Layers}
                  placeholder="All categories"
                  style={{ minHeight: 44 }}
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                />
              </div>

              <div>
                <label htmlFor="hero-date" className="sr-only">
                  From date
                </label>
                <input
                  id="hero-date"
                  type="date"
                  className="form-control"
                  style={{ minHeight: 44 }}
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary hero-search-submit">
                <Search size={16} aria-hidden="true" />
                <span>Search</span>
              </button>
            </form>

            {quickCategories.length > 0 && (
              <div className="hero-quick-cats" aria-label="Popular event categories">
                <span className="hero-quick-label">Popular:</span>
                {quickCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/events?category=${cat.id}`}
                    className="hero-quick-link"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <CheckCircle2 size={14} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                <span>Instant seat confirmation</span>
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={14} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                <span>Automated venue clash guard</span>
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={14} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                <span>Smart waitlist & reminders</span>
              </span>
            </div>
          </motion.div>

          {/* Right Column: Featured University Events Spotlight */}
          <div
            className="hero-preview-cluster"
            style={
              reduced
                ? undefined
                : {
                    transform: `translate3d(${-pointerShift.x * 0.55}px, ${pointerShift.y * 0.55}px, 0)`,
                    transition: 'transform 0.22s ease-out',
                  }
            }
          >
            <div className="hero-cluster-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} aria-hidden="true" />
                <span>Featured University Events</span>
              </span>
              <Link
                to="/events?view=calendar"
                style={{
                  color: 'var(--accent-highlight)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Calendar size={13} aria-hidden="true" />
                <span>Calendar</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <div className="preview-mini-card glass-surface">
                <LoadingSkeleton count={2} />
              </div>
            ) : activeEvent ? (
              <>
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeEvent.id}
                    className="hero-spotlight-card glass-surface"
                    initial={reduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.24 }}
                  >
                    <Link
                      to={`/events/${activeEvent.id}`}
                      className="hero-spotlight-media"
                      aria-label={`Inspect ${activeEvent.title}`}
                    >
                      <EventCoverArt
                        palette={activeEvent.coverPalette}
                        category={activeEvent.categoryName}
                        title={activeEvent.title}
                        coverImage={activeEvent.coverImage}
                      />
                      <span className="hero-spotlight-badge">
                        <Sparkles size={12} aria-hidden="true" />
                        <span>Featured</span>
                      </span>
                    </Link>

                    <div className="hero-spotlight-body">
                      <div className="hero-spotlight-top">
                        <span className="hero-spotlight-date tabular-nums">
                          {formatShortDate(activeEvent.date)} ·{' '}
                          {formatTimeRange(activeEvent.startTime, activeEvent.endTime)}
                        </span>
                        <StatusBadge
                          status={activeEvent.isFull ? 'Warning' : activeEvent.status}
                          label={activeEvent.isFull ? 'Full · Waitlist' : activeEvent.status}
                        />
                      </div>

                      <Link to={`/events/${activeEvent.id}`} className="hero-spotlight-title">
                        {activeEvent.title}
                      </Link>

                      <div className="hero-spotlight-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <MapPin size={13} aria-hidden="true" />
                          <span>{activeEvent.venueName}</span>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Users size={13} aria-hidden="true" />
                          <span>{activeEvent.organizerName}</span>
                        </span>
                      </div>

                      <ProgressBar
                        value={activeEvent.seatsUsed}
                        max={activeEvent.seatLimit}
                        label={
                          activeEvent.isFull
                            ? 'Full · Waitlist open'
                            : `${activeEvent.seatsRemaining} of ${activeEvent.seatLimit} seats remaining`
                        }
                      />

                      <div className="hero-spotlight-footer">
                        <Link
                          to={`/events/${activeEvent.id}`}
                          className="btn btn-sm btn-primary"
                          style={{ width: '100%' }}
                        >
                          <span>View Event & Register</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                </AnimatePresence>

                {featuredList.length > 1 && (
                  <div className="hero-featured-list" role="tablist" aria-label="Select featured event">
                    {featuredList.map((ev, idx) => {
                      const selected = idx === activeFeaturedIdx;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          className="hero-featured-item glass-surface"
                          data-active={selected}
                          onClick={() => setActiveFeaturedIdx(idx)}
                        >
                          <div className="hero-featured-item-top">
                            <span className="hero-featured-item-cat">{ev.categoryName}</span>
                            <span className="hero-featured-item-date tabular-nums">
                              {formatShortDate(ev.date)}
                            </span>
                          </div>
                          <div className="hero-featured-item-title">{ev.title}</div>
                          <div className="hero-featured-item-venue">{ev.venueName}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="preview-mini-card glass-surface">
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                  No upcoming events published yet. Check back soon or explore past highlights.
                </p>
                <Link to="/events" className="btn btn-sm btn-secondary">
                  <span>Browse Events</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
