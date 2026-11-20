import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Dumbbell,
  Layers,
  LayoutDashboard,
  LogIn,
  MapPin,
  Mic2,
  Palette,
  Quote,
  Search,
  Sparkles,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import { BRAND, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fadeUpViewport, useMotionPreference } from '../../motion/presets.js';
import { api } from '../../services/api.js';
import { formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { HeroFallbackBackground } from '../../components/backgrounds/HeroScene3D.jsx';
import { GlowOrbs, ParticleDots } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';
import { ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
import { StatCard } from '../../components/ui/DashboardCards.jsx';
import { ErrorBoundary, lazyWithRetry } from '../../components/ui/ErrorBoundary.jsx';
import { EventCard } from '../../components/ui/EventCard.jsx';
import { LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { CustomSelect } from '../../components/ui/FormControls.jsx';
import { Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { CampusMapSvg } from '../../components/ui/CampusMapSvg.jsx';

const HeroScene3D = lazyWithRetry(() => import('../../components/backgrounds/HeroScene3D.jsx'));

const CATEGORY_ICONS = {
  Seminar: Mic2,
  Workshop: Cpu,
  Competition: Award,
  Sports: Dumbbell,
  Cultural: Palette,
  'Career Fair': Building2,
  'Society Meeting': Users,
};

const SOCIETIES_MARQUEE = [
  'SIBAU Computing & AI Society',
  'IBA Literary & Debating Society',
  'Robotics & Mechatronics Society',
  'SIBAU Sports Directorate',
  'Career Development Center (CDC)',
  'ORIC Innovation & Incubation',
  'IEEE SIBAU Student Branch',
  'Indus Arts & Heritage Circle',
];

const TESTIMONIALS = [
  {
    quote:
      'Before CampusHub, our SIBAU lab workshop registrations lived in three separate spreadsheets and half our seats went to no-shows. Now capacity limits, wait approvals, and CSV attendance exports take under five minutes.',
    name: 'Bilal Siddiqui',
    role: 'President, SIBAU Computing & AI Society',
    outcome: '94% seat utilization across 4 semester workshops',
  },
  {
    quote:
      'Discovering departmental seminars at Sukkur IBA University and tracking whether my registration was approved used to mean checking notice boards. Having one QR reference ticket and instant status updates saves hours every week.',
    name: 'Ayesha Tariq',
    role: 'BS Computer Science (SIBAU Batch 2024)',
    outcome: 'Attended 6 verified workshops & panels this semester',
  },
  {
    quote:
      'Automated venue clash detection stopped double-bookings in Nisar Ahmed Siddiqui Auditorium and Academic Block II Seminar Hall before they ever reached event day.',
    name: 'Dr. Farhan Mahmood',
    role: 'Directorate of Student Affairs, Sukkur IBA University',
    outcome: 'Zero venue scheduling conflicts across 14 campus events',
  },
];

const FEATURE_TABS = [
  {
    key: 'attendees',
    label: 'For Attendees',
    heading: 'One campus pass for every seminar, tournament, and workshop',
    points: [
      'Filter verified SIBAU campus events by category, venue, or date range in seconds.',
      'See real-time seat availability before you commit your schedule.',
      'Track Pending vs. Approved requests with clear reference codes like R-0001.',
      'Cancel seats cleanly ahead of start time if your lab schedule shifts.',
    ],
    ctaLabel: 'Explore upcoming events',
    ctaTo: '/events',
  },
  {
    key: 'organizers',
    label: 'For Organizers',
    heading: 'Publish conflict-free events with automated capacity guardrails',
    points: [
      'Draft events privately, then validate venue clashes and room limits on publish.',
      'Approve or decline attendee requests with optional reasons that free seats.',
      'Mark Present or Absent attendance once the event begins and export clean CSVs.',
      'Monitor fill rates and attendance metrics directly in your organizer studio.',
    ],
    ctaLabel: 'Open Organizer Studio',
    ctaTo: '/organizer',
    requiredRole: USER_ROLES.ORGANIZER,
    presetKey: 'organizer',
  },
  {
    key: 'admins',
    label: 'For Admins',
    heading: 'Govern campus venues, organizer approvals, and audit trails cleanly',
    points: [
      'Review pending society & faculty organizer requests before events go live.',
      'Manage venue capacities and category taxonomies from one control table.',
      'Prevent overlapping bookings in auditoriums and labs automatically.',
      'Inspect system-wide activity logs and attendance ratios in real time.',
    ],
    ctaLabel: 'Explore Admin Console',
    ctaTo: '/admin',
    requiredRole: USER_ROLES.ADMIN,
    presetKey: 'admin',
  },
];

const AUDIENCE_PREVIEWS = {
  attendees: {
    title: 'Live Ticket Preview',
    status: 'Approved',
    detail: 'Reference R-0002 · Full-Stack Web Systems Hands-On Workshop · CS Computing Lab 04',
    value: 3,
    max: 4,
    progressLabel: 'Seat allocation',
  },
  organizers: {
    title: 'Live Clash & Capacity Guard',
    status: 'Published',
    detail: 'Nisar Ahmed Siddiqui Auditorium (Cap: 450) · Seat limit 320 validated · Zero overlapping Published events',
    value: 320,
    max: 450,
    progressLabel: 'Venue capacity utilized',
  },
  admins: {
    title: 'Governance & Approval Queue',
    status: 'Pending',
    detail: '2 organizer requests awaiting review · 6 SIBAU venues synchronized · 100% audit coverage',
    value: 14,
    max: 16,
    progressLabel: 'Verified semester schedule readiness',
  },
};

function getMonthDay(dateStr) {
  const parts = String(dateStr || '').split('-');
  if (parts.length !== 3) return { month: 'TBD', day: '--' };
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return { month: 'TBD', day: '--' };
  return {
    month: date.toLocaleString('en-US', { month: 'short' }),
    day: String(date.getDate()).padStart(2, '0'),
  };
}

export default function Landing() {
  const { reduced } = useMotionPreference();
  const { isGuest, user, switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const heroRef = useRef(null);
  const howRef = useRef(null);
  const carouselRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hero compact search state
  const [keyword, setKeyword] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Interactive UI states
  const [scrollProgress, setScrollProgress] = useState(0);
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });
  const [audienceTab, setAudienceTab] = useState('attendees');
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [registeringId, setRegisteringId] = useState(null);

  const { scrollYProgress: howProgress } = useScroll({
    target: howRef,
    offset: ['start 85%', 'end 55%'],
  });
  const lineScaleX = useTransform(howProgress, [0, 1], [0, 1]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getPublicEvents(),
      api.getCategories({ activeOnly: true }),
      api.getPlatformStats(),
    ])
      .then(([evs, cats, st]) => {
        if (!active) return;
        setEvents(evs);
        setCategories(cats);
        setStats(st);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const maxH = Math.max(1, window.innerHeight * 1.4);
      setScrollProgress(Math.min(1, window.scrollY / maxH));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reduced) return;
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

  const handleQuickRegister = async (event) => {
    if (isGuest) {
      navigate('/login', { state: { from: { pathname: `/events/${event.id}` } } });
      return;
    }
    setRegisteringId(event.id);
    try {
      const res = await api.registerForEvent(user, event.id);
      showToast({
        title: `Registered (${res.registration.reference})`,
        description: `${event.title} — status: ${res.registration.status}.`,
        emailSimulated: res.emailSimulated,
        type: 'success',
      });
      const updated = await api.getPublicEvents();
      setEvents(updated);
    } catch (err) {
      showToast({
        title: 'Registration unavailable',
        description: err.message,
        type: 'warning',
      });
    } finally {
      setRegisteringId(null);
    }
  };

  const scrollCarousel = (dir) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir * 380, behavior: reduced ? 'auto' : 'smooth' });
  };

  const featuredEvents = events.filter((e) => e.featured).slice(0, 6);
  const previewCluster = events.slice(0, 3);
  const upcomingList = events.slice(0, 4);
  const headlineWords = BRAND.tagline.split(' ');
  const activeAudience = FEATURE_TABS.find((t) => t.key === audienceTab) || FEATURE_TABS[0];
  const currentTestimonial = TESTIMONIALS[testimonialIdx];

  const myPortalPath =
    user?.role === USER_ROLES.ADMIN
      ? '/admin'
      : user?.role === USER_ROLES.ORGANIZER
        ? '/organizer'
        : '/attendee';

  const handleAudienceCta = async (audienceItem) => {
    if (!audienceItem.requiredRole) {
      navigate(audienceItem.ctaTo);
      return;
    }
    if (
      user?.role === audienceItem.requiredRole &&
      (audienceItem.requiredRole !== USER_ROLES.ORGANIZER || user.organizerApproved)
    ) {
      navigate(audienceItem.ctaTo);
      return;
    }
    const switched = await switchDemoRole(audienceItem.presetKey);
    showToast({
      title: `Switched to ${audienceItem.label.replace(/^For\s+/i, '')} Demo`,
      description: `Previewing as ${switched.name}.`,
      type: 'info',
    });
    navigate(audienceItem.ctaTo);
  };

  return (
    <div className="landing-root">
      {/* =========================================================
          1. 3D HERO SECTION
         ========================================================= */}
      <section ref={heroRef} className="hero-section">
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
            <motion.div
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${pointerShift.x * 0.4}px, ${pointerShift.y * 0.4}px, 0)`,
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
                  <span>Explore Events</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to={isGuest ? '/signup' : myPortalPath} className="btn btn-lg btn-ghost">
                  {isGuest ? (
                    <UserPlus size={18} aria-hidden="true" />
                  ) : (
                    <LayoutDashboard size={18} aria-hidden="true" />
                  )}
                  <span>{isGuest ? 'Get Started' : 'My Campus Portal'}</span>
                </Link>
              </div>

              {/* Compact Glass Search Bar */}
              <form className="hero-search-bar glass-surface" onSubmit={handleHeroSearch}>
                <div>
                  <label htmlFor="hero-kw" className="sr-only">
                    Search event keyword
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search
                      size={16}
                      style={{ position: 'absolute', left: 12, color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="hero-kw"
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: 36, minHeight: 42 }}
                      placeholder="Search AI summit, CodeFest, cricket, debate..."
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                    />
                  </div>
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
                    style={{ minHeight: 42 }}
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
                    style={{ minHeight: 42 }}
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ minHeight: 42 }}>
                  <Search size={16} aria-hidden="true" />
                  <span>Find</span>
                </button>
              </form>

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

            {/* Floating Live Preview Card Cluster */}
            <div
              className="hero-preview-cluster"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${-pointerShift.x * 0.65}px, ${pointerShift.y * 0.65}px, 0)`,
                      transition: 'transform 0.22s ease-out',
                    }
              }
            >
              <div className="hero-cluster-label">
                <span>Upcoming Live Preview</span>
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

              {previewCluster.map((ev, idx) => (
                <motion.div
                  key={ev.id}
                  className="preview-mini-card glass-surface"
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  animate={
                    reduced
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          y: [0, idx % 2 === 0 ? -5 : 5, 0],
                        }
                  }
                  transition={
                    reduced
                      ? undefined
                      : {
                          opacity: { duration: 0.45, delay: 0.2 + idx * 0.1 },
                          y: { duration: 5 + idx, repeat: Infinity, ease: 'easeInOut' },
                        }
                  }
                  whileHover={reduced ? undefined : { scale: 1.02, rotateY: -3 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'var(--text-caption)',
                        color: 'var(--accent-highlight)',
                        fontWeight: 700,
                      }}
                    >
                      {ev.categoryName} · {formatShortDate(ev.date)}
                    </span>
                    <StatusBadge
                      status={ev.isFull ? 'Warning' : ev.status}
                      label={ev.isFull ? 'Full · Waitlist' : ev.status}
                    />
                  </div>
                  <Link
                    to={`/events/${ev.id}`}
                    style={{ fontWeight: 700, fontSize: 'var(--text-h4)', color: 'var(--text-main)' }}
                  >
                    {ev.title}
                  </Link>
                  <div
                    style={{
                      fontSize: 'var(--text-caption)',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <MapPin size={13} aria-hidden="true" />
                    <span>{ev.venueName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ev.startTime}</span>
                  </div>
                  <ProgressBar value={ev.seatsUsed} max={ev.seatLimit} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. PLATFORM STATISTICS (Computed from mock API)
         ========================================================= */}
      <motion.section className="landing-section" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="grid-stats">
            <StatCard
              label="Events Hosted"
              value={stats?.eventsHosted ?? 12}
              meta="Published & completed campus events"
              icon={CalendarCheck}
            />
            <StatCard
              label="Active Registrations"
              value={stats?.registrationsCount ?? 15}
              meta="Verified student & staff seats"
              icon={Ticket}
            />
            <StatCard
              label="Active Societies"
              value={stats?.activeSocieties ?? 3}
              meta="Approved student & faculty organizers"
              icon={Users}
            />
            <StatCard
              label="Campus Venues"
              value={stats?.venuesCount ?? 6}
              meta="Auditoriums, labs, halls & grounds"
              icon={MapPin}
            />
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          3. FEATURED EVENTS CAROUSEL
         ========================================================= */}
      <motion.section className="landing-section" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">Curated Highlights</span>
              <h2 className="section-title">Featured Campus Events</h2>
              <p className="section-subtitle">
                Curated summits, technical workshops, and inter-university competitions open for registration.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn-icon"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll featured events left"
              >
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-icon"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll featured events right"
              >
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : (
            <div ref={carouselRef} className="carousel-track" aria-label="Featured events carousel">
              {featuredEvents.map((ev) => (
                <div key={ev.id} className="carousel-slide">
                  <EventCard event={ev} tilt />
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.section>

      {/* =========================================================
          4. BENTO CATEGORIES GRID
         ========================================================= */}
      <motion.section className="landing-section landing-section--banded" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">Disciplines & Clubs</span>
              <h2 className="section-title">Browse by Category</h2>
              <p className="section-subtitle">
                Jump directly into the sessions that match your academic or co-curricular interests.
              </p>
            </div>
            <Link to="/events" className="btn btn-secondary">
              <span>All events</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="bento-categories">
            {(stats?.categoryCounts || categories).map((cat, idx) => {
              const Icon = CATEGORY_ICONS[cat.name] || Layers;
              const wide = idx === 0 || idx === 3;
              return (
                <Link
                  key={cat.id}
                  to={`/events?category=${cat.id}`}
                  className={`bento-tile ${wide ? 'bento-tile--wide' : ''}`.trim()}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="stat-card-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span
                      className="tabular-nums"
                      style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', fontWeight: 700 }}
                    >
                      {cat.eventCount ?? 0} live
                    </span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 'var(--text-h4)', fontWeight: 700, marginBottom: 4 }}>
                      {cat.name}
                    </h3>
                    <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                      {cat.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          5. UPCOMING EVENTS QUICK REGISTER
         ========================================================= */}
      <motion.section className="landing-section" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">This Week on Campus</span>
              <h2 className="section-title">Upcoming Schedule</h2>
              <p className="section-subtitle">
                Soonest published sessions across campus with one-click seat reservation.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/events?view=calendar" className="btn btn-secondary">
                <Calendar size={16} aria-hidden="true" />
                <span>Calendar view</span>
              </Link>
              <Link to="/events" className="btn btn-ghost">
                <span>Full schedule</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="stack-v" style={{ gap: 14 }}>
            {upcomingList.map((ev) => {
              const { month, day } = getMonthDay(ev.date);
              return (
                <div key={ev.id} className="card schedule-row">
                  <div className="schedule-main">
                    <div className="schedule-date-badge" aria-hidden="true">
                      <span className="schedule-date-month">{month}</span>
                      <span className="schedule-date-day">{day}</span>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="event-card-meta-line" style={{ marginBottom: 4 }}>
                        <span>{ev.categoryName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatTimeRange(ev.startTime, ev.endTime)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.venueName}</span>
                      </div>
                      <Link
                        to={`/events/${ev.id}`}
                        style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}
                      >
                        {ev.title}
                      </Link>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <span
                      className="tabular-nums"
                      style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}
                    >
                      {ev.isFull
                        ? `${ev.waitlistCount || 0} on waitlist`
                        : `${ev.seatsRemaining} / ${ev.seatLimit} seats left`}
                    </span>
                    {ev.isFull ? (
                      <Link to={`/events/${ev.id}`} className="btn btn-sm btn-secondary">
                        <Clock size={14} aria-hidden="true" />
                        <span>Join waitlist</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={registeringId === ev.id}
                        onClick={() => handleQuickRegister(ev)}
                      >
                        {isGuest ? (
                          <LogIn size={14} aria-hidden="true" />
                        ) : (
                          <Ticket size={14} aria-hidden="true" />
                        )}
                        <span>
                          {registeringId === ev.id
                            ? 'Submitting...'
                            : isGuest
                              ? 'Sign in to register'
                              : 'Quick register'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          6. INTERACTIVE CAMPUS MAP
         ========================================================= */}
      <motion.section className="landing-section landing-section--banded" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">Campus Venues</span>
              <h2 className="section-title">Interactive Campus Map</h2>
              <p className="section-subtitle">
                Click any venue pin on the schematic to inspect building capacity and live events happening there.
              </p>
            </div>
            <Link to="/events?view=map" className="btn btn-secondary">
              <MapPin size={16} aria-hidden="true" />
              <span>Open full map explorer</span>
            </Link>
          </div>

          <CampusMapSvg compact />
        </div>
      </motion.section>

      {/* =========================================================
          7. HOW IT WORKS (4 Steps + Scroll-Drawn Line)
         ========================================================= */}
      <section ref={howRef} className="landing-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">Four-Step Workflow</span>
              <h2 className="section-title">How CampusHub Works</h2>
              <p className="section-subtitle">
                From browsing society announcements to verified attendance records in four clear steps.
              </p>
            </div>
          </div>

          <div className="how-grid">
            <div className="how-line-track" aria-hidden="true">
              <motion.div
                className="how-line-fill"
                style={{ scaleX: reduced ? 1 : lineScaleX }}
              />
            </div>

            {[
              {
                step: '01. Discover',
                title: 'Search & Filter',
                desc: 'Browse published seminars, workshops, and sports fixtures by date, category, or venue.',
                Icon: Compass,
              },
              {
                step: '02. Register',
                title: 'Reserve Your Seat',
                desc: 'Submit your registration before the deadline and receive a unique reference ID.',
                Icon: Ticket,
              },
              {
                step: '03. Get Approved',
                title: 'Instant or Reviewed',
                desc: 'Open events confirm immediately; selective labs notify you upon organizer approval.',
                Icon: CheckCircle2,
              },
              {
                step: '04. Attend',
                title: 'Join & Check In',
                desc: 'Arrive at the assigned campus venue where organizers record verified attendance.',
                Icon: Sparkles,
              },
            ].map((item, idx) => {
              const Icon = item.Icon;
              return (
                <motion.div
                  key={item.step}
                  className="how-step-card"
                  initial={reduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ delay: idx * 0.08, duration: 0.4 }}
                >
                  <div className="how-step-icon" aria-hidden="true">
                    <Icon size={22} />
                  </div>
                  <span
                    style={{
                      fontSize: 'var(--text-caption)',
                      fontWeight: 700,
                      color: 'var(--accent-highlight)',
                    }}
                  >
                    {item.step}
                  </span>
                  <h3 style={{ fontSize: 'var(--text-h4)', fontWeight: 700 }}>{item.title}</h3>
                  <p style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          7. FOR ATTENDEES / FOR ORGANIZERS SPLIT TABBED SHOWCASE
         ========================================================= */}
      <motion.section className="landing-section" {...(reduced ? {} : fadeUpViewport)}>
        <div className="container">
          <div className="card card--glow" style={{ padding: 'var(--space-8)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
                marginBottom: 28,
              }}
            >
              <div>
                <span className="section-kicker">Campus Portals</span>
                <h2 className="section-title">Built for Every Role on Campus</h2>
              </div>
              <Tabs
                tabs={FEATURE_TABS.map((t) => ({ key: t.key, label: t.label }))}
                activeKey={audienceTab}
                onChange={setAudienceTab}
                layoutId="landing-audience-tab"
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeAudience.key}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="grid-2"
                style={{ alignItems: 'center' }}
              >
                <div className="stack-v" style={{ gap: 16 }}>
                  <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>
                    {activeAudience.heading}
                  </h3>
                  <ul
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    {activeAudience.points.map((pt) => (
                      <li
                        key={pt}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <CheckCircle2
                          size={18}
                          style={{ color: 'var(--status-success-text)', flexShrink: 0, marginTop: 3 }}
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleAudienceCta(activeAudience)}
                    >
                      <span>{activeAudience.ctaLabel}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {(() => {
                  const preview = AUDIENCE_PREVIEWS[activeAudience.key] || AUDIENCE_PREVIEWS.attendees;
                  return (
                    <div
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xl)',
                        padding: 'var(--space-6)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 14,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                          {preview.title}
                        </span>
                        <StatusBadge status={preview.status} />
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                        {preview.detail}
                      </p>
                      <ProgressBar
                        value={preview.value}
                        max={preview.max}
                        label={preview.progressLabel}
                      />
                    </div>
                  );
                })()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>

      {/* =========================================================
          8. CAMPUS COMMUNITY MARQUEE & TESTIMONIAL SLIDER
         ========================================================= */}
      <section className="landing-section">
        <div className="marquee-shell" aria-label="Campus societies and offices">
          <div className="marquee-track">
            {[...SOCIETIES_MARQUEE, ...SOCIETIES_MARQUEE].map((name, i) => (
              <span key={`${name}-${i}`} className="marquee-item">
                <span>{name}</span>
                <span className="marquee-dot" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>

        <div className="container" style={{ marginTop: 'var(--space-12)' }}>
          <div className="card" style={{ padding: 'var(--space-8)' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 20,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <span className="section-kicker">Voices from Campus</span>
                <h2 className="section-title" style={{ fontSize: 'var(--text-h3)' }}>
                  From Campus Organizers & Students
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="testimonial-dots" role="tablist" aria-label="Select testimonial">
                  {TESTIMONIALS.map((item, idx) => (
                    <button
                      key={item.name}
                      type="button"
                      role="tab"
                      aria-selected={idx === testimonialIdx}
                      aria-label={`Testimonial from ${item.name}`}
                      className="testimonial-dot"
                      data-active={idx === testimonialIdx}
                      onClick={() => setTestimonialIdx(idx)}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label="Previous testimonial"
                    onClick={() =>
                      setTestimonialIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                    }
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label="Next testimonial"
                    onClick={() => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length)}
                  >
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.blockquote
                key={currentTestimonial.name}
                initial={reduced ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24 }}
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <Quote size={24} style={{ color: 'var(--accent-primary)', opacity: 0.75 }} aria-hidden="true" />
                <p className="testimonial-quote">“{currentTestimonial.quote}”</p>
                <footer
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    color: 'var(--text-secondary)',
                    fontSize: 'var(--text-label)',
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--text-main)' }}>{currentTestimonial.name}</strong>{' '}
                    · {currentTestimonial.role}
                  </div>
                  <span style={{ color: 'var(--status-success-text)', fontWeight: 600 }}>
                    {currentTestimonial.outcome}
                  </span>
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* =========================================================
          9. FINAL CTA BAND + FOOTER
         ========================================================= */}
      <section className="landing-section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div className="stack-v" style={{ gap: 14, position: 'relative', zIndex: 2 }}>
              <h2 className="section-title">Ready to host or join your next campus event?</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '50ch' }}>
                Use the Demo Role Switcher in the top-right menu at any time to preview Attendee,
                Approved Organizer, Pending Organizer, or Administrator portals.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
                <Link to="/events" className="btn btn-lg btn-primary">
                  <Calendar size={18} aria-hidden="true" />
                  <span>Browse Campus Events</span>
                </Link>
                <Link to="/signup" className="btn btn-lg btn-secondary">
                  <UserPlus size={18} aria-hidden="true" />
                  <span>Create Account</span>
                </Link>
              </div>
            </div>

            {/* Rotating Ring & Orbs Accent */}
            <div
              style={{
                display: 'grid',
                placeItems: 'center',
                minHeight: 190,
                position: 'relative',
              }}
              aria-hidden="true"
            >
              <motion.svg
                viewBox="0 0 220 220"
                style={{ width: 190, height: 190 }}
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="110"
                  cy="110"
                  r="82"
                  stroke="url(#ctaRing)"
                  strokeWidth="3"
                  strokeDasharray="18 10"
                  fill="none"
                />
                <circle cx="192" cy="110" r="9" fill="var(--accent-secondary-text)" />
                <circle cx="28" cy="110" r="7" fill="var(--accent-primary)" />
                <defs>
                  <linearGradient id="ctaRing" x1="0" y1="0" x2="220" y2="220">
                    <stop offset="0%" stopColor="var(--accent-primary)" />
                    <stop offset="100%" stopColor="var(--accent-secondary-text)" />
                  </linearGradient>
                </defs>
              </motion.svg>
              <div
                style={{
                  position: 'absolute',
                  width: 82,
                  height: 82,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 30%, var(--orb-specular), var(--orb-core) 60%, var(--bg-secondary))',
                  boxShadow: '0 0 40px var(--orb-shadow-color)',
                }}
              />
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
