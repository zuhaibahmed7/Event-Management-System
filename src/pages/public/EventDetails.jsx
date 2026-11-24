import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  Mail,
  Map,
  MapPin,
  QrCode,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { EVENT_STATUS, REG_STATUS, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatDateTime, formatTimeRange } from '../../utils/formatters.js';
import { MeshGradient } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';
import { Avatar, Breadcrumbs, ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
import { EventBanner } from '../../components/ui/EventCard.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { ConfirmationDialog, Modal } from '../../components/ui/Overlays.jsx';
import { QrCheckInPass } from '../../components/ui/QrCheckInPass.jsx';
import { RemindMeControl } from '../../components/ui/RemindMeControl.jsx';
import { SocialShare } from '../../components/ui/SocialShare.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function EventDetails() {
  const { id } = useParams();
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState(null);
  const [organizer, setOrganizer] = useState(null);
  const [venue, setVenue] = useState(null);
  const [userReg, setUserReg] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState({ count: 0, queuePosition: null, entry: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const submitting = Boolean(actionLoading);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const [ev, wl, venues] = await Promise.all([
        api.getEventById(id),
        api.getEventWaitlistStatus(id, !isGuest && user?.id ? user.id : null),
        api.getVenues(),
      ]);
      if (!ev) {
        setError('Event not found.');
        setEvent(null);
        setOrganizer(null);
        setVenue(null);
        return;
      }

      const [orgUser, reg] = await Promise.all([
        ev.organizerId ? api.getUserById(ev.organizerId) : Promise.resolve(null),
        !isGuest && user?.id ? api.getUserEventRegistration(user.id, id) : Promise.resolve(null),
      ]);

      setEvent(ev);
      setOrganizer(orgUser);
      setVenue(venues.find((v) => v.id === ev.venueId) || null);
      setWaitlistStatus(wl);
      setUserReg(reg);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load event details.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [id, isGuest, user?.id]);

  useEffect(() => {
    loadData(false);
    return subscribeStore(() => {
      loadData(true);
    });
  }, [loadData]);

  const handleRegister = async () => {
    if (submitting || !event) return;
    if (isGuest) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setActionLoading('register');
    try {
      const res = await api.registerForEvent(user, event.id);
      showToast({
        title: `Registration ${res.registration.status}`,
        description: `Reference ${res.registration.reference} created for ${event.title}.`,
        emailSimulated: res.emailSimulated,
        type: res.registration.status === REG_STATUS.APPROVED ? 'success' : 'info',
      });
      await loadData(true);
    } catch (err) {
      showToast({
        title: 'Could not register',
        description: err.message,
        type: 'error',
      });
    } finally {
      setActionLoading('');
    }
  };

  const handleCancelRegistration = async () => {
    if (!userReg || submitting) return;
    setActionLoading('cancel');
    try {
      const res = await api.cancelRegistration(user, userReg.id);
      showToast({
        title: 'Registration cancelled',
        description: `Seat for ${event.title} (${userReg.reference}) has been released.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setConfirmCancelOpen(false);
      await loadData(true);
    } catch (err) {
      showToast({ title: 'Unable to cancel', description: err.message, type: 'error' });
    } finally {
      setActionLoading('');
    }
  };

  const handleJoinWaitlist = async () => {
    if (submitting || !event) return;
    if (isGuest) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setActionLoading('waitlist');
    try {
      const res = await api.joinWaitlist(user, event.id);
      showToast({
        title: `Added to waitlist (#${res.position})`,
        description: `We will notify you automatically if a seat opens for ${event.title}.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      await loadData(true);
    } catch (err) {
      showToast({
        title: 'Could not join waitlist',
        description: err.message,
        type: 'error',
      });
    } finally {
      setActionLoading('');
    }
  };

  const handleLeaveWaitlist = async () => {
    if (submitting || isGuest || !event) return;
    setActionLoading('waitlist');
    try {
      await api.leaveWaitlist(user, event.id);
      showToast({
        title: 'Removed from waitlist',
        description: `You left the waitlist for ${event.title}.`,
        type: 'info',
      });
      await loadData(true);
    } catch (err) {
      showToast({
        title: 'Could not leave waitlist',
        description: err.message,
        type: 'error',
      });
    } finally {
      setActionLoading('');
    }
  };

  const canRegisterDirectly = Boolean(
    event &&
      event.status === EVENT_STATUS.PUBLISHED &&
      !event.deadlinePassed &&
      !event.isFull &&
      (!userReg || userReg.status === REG_STATUS.CANCELLED)
  );

  const canManageEvent = Boolean(
    event &&
      !isGuest &&
      user &&
      (user.role === USER_ROLES.ADMIN ||
        (user.role === USER_ROLES.ORGANIZER && event.organizerId === user.id))
  );

  const renderOpenRegistrationAction = (ctaText = 'Register Now') => {
    if (event.deadlinePassed) {
      return (
        <div className="alert-banner alert-banner--warning">
          <Clock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Registration Closed</strong>
            <p style={{ marginTop: 4 }}>
              The registration deadline ({formatDateTime(event.registrationDeadline)}) has passed.
            </p>
          </div>
        </div>
      );
    }

    if (event.isFull) {
      const inQueue = Boolean(waitlistStatus?.entry);
      return (
        <div className="stack-v" style={{ gap: 12 }}>
          <div className={`alert-banner ${inQueue ? 'alert-banner--info' : 'alert-banner--warning'}`}>
            <Users size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <strong>
                {inQueue
                  ? `On Waitlist · Position #${waitlistStatus.queuePosition}`
                  : 'Event Full — Waitlist Open'}
              </strong>
              <p style={{ marginTop: 4 }}>
                {inQueue
                  ? `You are #${waitlistStatus.queuePosition} of ${waitlistStatus.count} in the queue. You will receive an automated in-app notification if a spot opens up.`
                  : `All ${event.seatLimit} seats are currently filled (${waitlistStatus.count} waiting). Join the queue to get notified automatically if a seat opens.`}
              </p>
            </div>
          </div>

          {inQueue ? (
            <button
              type="button"
              className="btn btn-ghost"
              disabled={submitting}
              aria-busy={actionLoading === 'waitlist'}
              onClick={handleLeaveWaitlist}
              style={{ width: '100%' }}
            >
              {actionLoading === 'waitlist' ? (
                <Loader2 size={16} className="btn-spin" aria-hidden="true" />
              ) : (
                <XCircle size={16} aria-hidden="true" />
              )}
              <span>{actionLoading === 'waitlist' ? 'Updating waitlist...' : 'Leave Waitlist'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-lg btn-primary"
              disabled={submitting || event.hasStarted}
              aria-busy={actionLoading === 'waitlist'}
              onClick={handleJoinWaitlist}
              style={{ width: '100%' }}
            >
              {actionLoading === 'waitlist' ? (
                <Loader2 size={18} className="btn-spin" aria-hidden="true" />
              ) : (
                <Clock size={18} aria-hidden="true" />
              )}
              <span>
                {actionLoading === 'waitlist'
                  ? 'Joining waitlist...'
                  : isGuest
                    ? 'Sign in to join waitlist'
                    : 'Join Waitlist'}
              </span>
            </button>
          )}
        </div>
      );
    }

    const spotOpenedForUser = waitlistStatus?.entry?.status === 'Notified';

    return (
      <div className="stack-v" style={{ gap: 12 }}>
        {spotOpenedForUser && (
          <div className="alert-banner alert-banner--success">
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <strong>A spot opened up from the waitlist!</strong>
              <p style={{ marginTop: 4 }}>
                A seat is currently available — register now to claim your spot.
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          className="btn btn-lg btn-primary"
          disabled={submitting}
          aria-busy={actionLoading === 'register'}
          onClick={handleRegister}
          style={{ width: '100%' }}
        >
          {actionLoading === 'register' ? (
            <Loader2 size={18} className="btn-spin" aria-hidden="true" />
          ) : (
            <Ticket size={18} aria-hidden="true" />
          )}
          <span>
            {actionLoading === 'register'
              ? 'Registering...'
              : isGuest
                ? 'Sign in to Register Now'
                : ctaText}
          </span>
        </button>
        <p className="form-hint" style={{ textAlign: 'center' }}>
          {event.approvalRequired
            ? 'Requires organizer approval — seat reserved while Pending.'
            : 'Instant seat confirmation upon registration.'}
        </p>
      </div>
    );
  };

  const renderRegistrationPanel = () => {
    if (!event) return null;

    if (event.status === EVENT_STATUS.CANCELLED) {
      return (
        <div className="alert-banner alert-banner--error">
          <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Event Cancelled</strong>
            <p style={{ marginTop: 4 }}>
              This event was cancelled. Registration is closed and all active tickets were cancelled.
            </p>
          </div>
        </div>
      );
    }

    if (event.status === EVENT_STATUS.COMPLETED) {
      return (
        <div className="alert-banner alert-banner--info">
          <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Event Completed</strong>
            <p style={{ marginTop: 4 }}>
              This event has already taken place and no longer accepts registrations.
            </p>
          </div>
        </div>
      );
    }

    if (event.status === EVENT_STATUS.DRAFT) {
      return (
        <div className="alert-banner alert-banner--warning">
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Draft Preview</strong>
            <p style={{ marginTop: 4 }}>
              This event is still in Draft status and is not open for public registration yet.
            </p>
          </div>
        </div>
      );
    }

    if (userReg) {
      if (userReg.status === REG_STATUS.REJECTED) {
        return (
          <div className="stack-v" style={{ gap: 12 }}>
            <div className="alert-banner alert-banner--error">
              <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <strong>Registration Rejected ({userReg.reference})</strong>
                <p style={{ marginTop: 4 }}>
                  {userReg.reason || 'Your request was declined by the organizer.'} Rejected
                  registrations cannot be resubmitted for this event.
                </p>
              </div>
            </div>
            <Link to={`/attendee/registrations/${userReg.id}`} className="btn btn-secondary">
              <Ticket size={15} aria-hidden="true" />
              <span>View registration record</span>
            </Link>
          </div>
        );
      }

      if (userReg.status === REG_STATUS.PENDING || userReg.status === REG_STATUS.APPROVED) {
        const isPending = userReg.status === REG_STATUS.PENDING;
        return (
          <div className="stack-v" style={{ gap: 14 }}>
            <div className={`alert-banner ${isPending ? 'alert-banner--warning' : 'alert-banner--success'}`}>
              <Ticket size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <strong>
                  {isPending ? 'Pending Approval' : 'Seat Confirmed'} · Ref{' '}
                  <span className="mono">{userReg.reference}</span>
                </strong>
                <p style={{ marginTop: 4 }}>
                  {isPending
                    ? 'The organizer is reviewing your registration request. You will be notified once decided.'
                    : 'You are registered for this event. Present your university ID or QR pass at the venue.'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {!isPending && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setQrModalOpen(true)}
                >
                  <QrCode size={15} aria-hidden="true" />
                  <span>Show QR Pass</span>
                </button>
              )}
              <Link to={`/attendee/registrations/${userReg.id}`} className="btn btn-secondary">
                <FileText size={15} aria-hidden="true" />
                <span>Registration details</span>
              </Link>
              <button
                type="button"
                className="btn btn-danger"
                disabled={event.hasStarted || submitting}
                aria-busy={actionLoading === 'cancel'}
                onClick={() => setConfirmCancelOpen(true)}
                title={
                  event.hasStarted
                    ? 'Cannot cancel after the event has started'
                    : 'Cancel this registration'
                }
              >
                {actionLoading === 'cancel' ? (
                  <Loader2 size={15} className="btn-spin" aria-hidden="true" />
                ) : (
                  <XCircle size={15} aria-hidden="true" />
                )}
                <span>{actionLoading === 'cancel' ? 'Cancelling...' : 'Cancel registration'}</span>
              </button>
            </div>
            {event.hasStarted && (
              <span className="form-hint">
                Cancellation is disabled because the event has already started.
              </span>
            )}
          </div>
        );
      }

      if (userReg.status === REG_STATUS.CANCELLED) {
        return (
          <div className="stack-v" style={{ gap: 12 }}>
            <div className="alert-banner alert-banner--info">
              <Info size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <strong>Previously Cancelled ({userReg.reference})</strong>
                <p style={{ marginTop: 4 }}>
                  You cancelled an earlier registration. You may register again while seats remain.
                </p>
              </div>
            </div>
            {renderOpenRegistrationAction('Register Now')}
          </div>
        );
      }
    }

    return renderOpenRegistrationAction('Register Now');
  };

  const venueName = venue?.name || event?.venueName || 'TBA';
  const venueBuilding = venue?.building || event?.venueBuilding || 'Main Campus';
  const venueCapacity = venue?.capacity || event?.venueCapacity || event?.seatLimit;
  const venueFacilities = venue?.facilities || '';

  const organizerOrg = organizer?.organization || event?.organizerName || 'Campus Society';
  const organizerLead = organizer?.name || '';
  const organizerDept = organizer?.department || '';
  const organizerEmail = organizer?.email || '';

  const bannerActions = canRegisterDirectly ? (
    <button
      type="button"
      className="btn btn-lg btn-primary"
      disabled={submitting}
      aria-busy={actionLoading === 'register'}
      onClick={handleRegister}
    >
      {actionLoading === 'register' ? (
        <Loader2 size={18} className="btn-spin" aria-hidden="true" />
      ) : (
        <Ticket size={18} aria-hidden="true" />
      )}
      <span>
        {actionLoading === 'register'
          ? 'Registering...'
          : isGuest
            ? 'Sign in to Register Now'
            : 'Register Now'}
      </span>
    </button>
  ) : null;

  return (
    <>
      <main className="page-wrap">
        <MeshGradient />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Events', to: '/events' },
              { label: event ? event.title : 'Event details' },
            ]}
          />

          <div className="event-detail-topbar">
            <Link to="/events" className="btn btn-sm btn-ghost">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to events</span>
            </Link>

            {canManageEvent && (
              <Link to={`/organizer/events/${event.id}`} className="btn btn-sm btn-secondary">
                <Settings size={15} aria-hidden="true" />
                <span>Manage event</span>
              </Link>
            )}
          </div>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error || !event ? (
            <ErrorState title="Event unavailable" description={error} onRetry={loadData} />
          ) : (
            <div className="stack-v" style={{ gap: 28 }}>
              <EventBanner event={event} actions={bannerActions} />

              <div className="event-detail-layout">
                {/* Left: Full Description, Schedule & Venue Location, Organizer Details */}
                <div className="stack-v" style={{ gap: 20 }}>
                  <section className="card">
                    <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 12 }}>
                      About this Event
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                      {event.description}
                    </p>

                    <div className="event-meta-highlights">
                      <div className="event-meta-chip">
                        <span className="event-meta-chip-label">Category</span>
                        <span className="event-meta-chip-value">{event.categoryName}</span>
                      </div>
                      <div className="event-meta-chip">
                        <span className="event-meta-chip-label">Admission</span>
                        <span className="event-meta-chip-value">
                          {event.approvalRequired ? 'Organizer approval' : 'Instant confirmation'}
                        </span>
                      </div>
                      <div className="event-meta-chip">
                        <span className="event-meta-chip-label">Entry Fee</span>
                        <span className="event-meta-chip-value">{event.feeNote || 'Free entry'}</span>
                      </div>
                    </div>
                  </section>

                  <section className="card">
                    <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 16 }}>
                      Schedule & Venue Location
                    </h2>
                    <div className="grid-2" style={{ gap: 18 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Calendar size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                        <div>
                          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                            Date & Time
                          </div>
                          <div className="tabular-nums" style={{ fontWeight: 600 }}>
                            {formatDate(event.date)}
                          </div>
                          <div className="tabular-nums" style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)' }}>
                            {formatTimeRange(event.startTime, event.endTime)}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Clock size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                        <div>
                          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                            Registration Deadline
                          </div>
                          <div className="tabular-nums" style={{ fontWeight: 600 }}>
                            {formatDateTime(event.registrationDeadline)}
                          </div>
                          <div style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)' }}>
                            {event.deadlinePassed ? 'Deadline passed' : 'Open for submissions'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="event-venue-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                          <MapPin size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                          <div>
                            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                              Venue Location
                            </div>
                            <div style={{ fontWeight: 700, fontSize: 'var(--text-body)' }}>{venueName}</div>
                            <div style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)', marginTop: 2 }}>
                              {venueBuilding} · Room capacity {venueCapacity} seats
                            </div>
                            {venueFacilities && (
                              <div className="event-venue-facilities">
                                Facilities: {venueFacilities}
                              </div>
                            )}
                          </div>
                        </div>

                        <Link
                          to={`/events?view=map&venue=${event.venueId}`}
                          className="btn btn-sm btn-secondary"
                        >
                          <Map size={14} aria-hidden="true" />
                          <span>Campus Map</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </section>

                  <section className="card">
                    <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 16 }}>
                      Organizer Details
                    </h2>
                    <div className="event-organizer-card">
                      <Avatar name={organizerLead || organizerOrg} size="md" />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 'var(--text-h4)' }}>
                            {organizerOrg}
                          </span>
                          {organizer?.organizerApproved && (
                            <span className="status-badge status-badge--success">
                              <ShieldCheck size={12} aria-hidden="true" />
                              <span>Verified Organizer</span>
                            </span>
                          )}
                        </div>

                        {(organizerLead || organizerDept) && (
                          <div className="event-organizer-meta">
                            {organizerLead && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <Users size={13} aria-hidden="true" />
                                <span>Coordinator: {organizerLead}</span>
                              </span>
                            )}
                            {organizerDept && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <Building2 size={13} aria-hidden="true" />
                                <span>{organizerDept}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {organizerEmail && (
                          <div style={{ marginTop: 8 }}>
                            <a
                              href={`mailto:${organizerEmail}`}
                              className="event-organizer-email"
                            >
                              <Mail size={14} aria-hidden="true" />
                              <span>{organizerEmail}</span>
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right: Seat Status, Prominent Register Now Action & Social Share */}
                <div className="stack-v event-detail-sidebar" style={{ gap: 20 }}>
                  <aside className="card card--glow stack-v" style={{ gap: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>Registration</h2>
                      <StatusBadge
                        status={event.isFull && event.status === 'Published' ? 'Warning' : event.status}
                        label={event.isFull && event.status === 'Published' ? 'Full' : event.status}
                      />
                    </div>

                    <ProgressBar
                      value={event.seatsUsed}
                      max={event.seatLimit}
                      label={`${event.seatsRemaining} of ${event.seatLimit} seats remaining`}
                    />

                    {renderRegistrationPanel()}

                    <RemindMeControl event={event} registration={userReg} variant="card" />
                  </aside>

                  <SocialShare event={event} />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <ConfirmationDialog
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelRegistration}
        loading={actionLoading === 'cancel'}
        title="Cancel your registration?"
        message={`Your seat (${userReg?.reference}) for "${event?.title}" will be released immediately. You can re-register later if seats remain.`}
        confirmLabel="Yes, cancel seat"
        cancelLabel="Keep registration"
      />

      <Modal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title="Event Check-In Pass"
        subtitle={event ? `${event.title} · Present this QR code at entry.` : ''}
      >
        {userReg && <QrCheckInPass registration={userReg} />}
      </Modal>

      <Footer />
    </>
  );
}
