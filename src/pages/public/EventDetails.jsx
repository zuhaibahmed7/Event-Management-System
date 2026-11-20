import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Map,
  MapPin,
  QrCode,
  ShieldAlert,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { EVENT_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatDateTime, formatTimeRange } from '../../utils/formatters.js';
import { FloatingShapes, MeshGradient } from '../../components/backgrounds/PageBackgrounds.jsx';
import { Footer } from '../../components/layout/Footer.jsx';
import { Breadcrumbs, ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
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
  const [userReg, setUserReg] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState({ count: 0, queuePosition: null, entry: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const [ev, wl] = await Promise.all([
        api.getEventById(id),
        api.getEventWaitlistStatus(id, !isGuest && user?.id ? user.id : null),
      ]);
      if (!ev) {
        setError('Event not found.');
        setEvent(null);
        return;
      }
      setEvent(ev);
      setWaitlistStatus(wl);
      if (!isGuest && user?.id) {
        const reg = await api.getUserEventRegistration(user.id, id);
        setUserReg(reg);
      } else {
        setUserReg(null);
      }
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
    if (submitting) return;
    if (isGuest) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.registerForEvent(user, event.id);
      showToast({
        title: `Registration ${res.registration.status}`,
        description: `Reference ${res.registration.reference} created for ${event.title}.`,
        emailSimulated: res.emailSimulated,
        type: res.registration.status === REG_STATUS.APPROVED ? 'success' : 'info',
      });
      await loadData();
    } catch (err) {
      showToast({
        title: 'Could not register',
        description: err.message,
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!userReg) return;
    setSubmitting(true);
    try {
      const res = await api.cancelRegistration(user, userReg.id);
      showToast({
        title: 'Registration cancelled',
        description: `Seat for ${event.title} (${userReg.reference}) has been released.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setConfirmCancelOpen(false);
      await loadData();
    } catch (err) {
      showToast({ title: 'Unable to cancel', description: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (submitting) return;
    if (isGuest) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setSubmitting(true);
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
      setSubmitting(false);
    }
  };

  const handleLeaveWaitlist = async () => {
    if (submitting || isGuest) return;
    setSubmitting(true);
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
      setSubmitting(false);
    }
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

    // User already has a registration record for this event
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
                    : 'You are registered for this event. Present your university ID at the venue.'}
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
                onClick={() => setConfirmCancelOpen(true)}
                title={
                  event.hasStarted
                    ? 'Cannot cancel after the event has started'
                    : 'Cancel this registration'
                }
              >
                <XCircle size={15} aria-hidden="true" />
                <span>Cancel registration</span>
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

      // Cancelled registration CAN re-register!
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
            {renderOpenRegistrationAction('Re-register for this event')}
          </div>
        );
      }
    }

    return renderOpenRegistrationAction(
      event.approvalRequired ? 'Request Registration' : 'Register Now'
    );
  };

  const renderOpenRegistrationAction = (ctaText) => {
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
              onClick={handleLeaveWaitlist}
              style={{ width: '100%' }}
            >
              <span>{submitting ? 'Updating...' : 'Leave Waitlist'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-lg btn-primary"
              disabled={submitting || event.hasStarted}
              onClick={handleJoinWaitlist}
              style={{ width: '100%' }}
            >
              <Clock size={18} aria-hidden="true" />
              <span>
                {submitting
                  ? 'Joining...'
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
          onClick={handleRegister}
          style={{ width: '100%' }}
        >
          <Ticket size={18} aria-hidden="true" />
          <span>
            {submitting
              ? 'Processing...'
              : isGuest
                ? 'Sign in to register'
                : ctaText}
          </span>
        </button>
        <p className="form-hint" style={{ textAlign: 'center' }}>
          {event.approvalRequired
            ? 'Requires organizer approval — seat held while Pending.'
            : 'Instant confirmation upon registration.'}
        </p>
      </div>
    );
  };

  return (
    <>
      <main className="page-wrap">
        <MeshGradient />
        <FloatingShapes />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Events', to: '/events' },
              { label: event ? event.title : 'Event details' },
            ]}
          />

          <div style={{ marginBottom: 18 }}>
            <Link to="/events" className="btn btn-sm btn-ghost">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to events</span>
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error || !event ? (
            <ErrorState title="Event unavailable" description={error} onRetry={loadData} />
          ) : (
            <div className="stack-v" style={{ gap: 28 }}>
              <EventBanner event={event} />

              <div className="event-detail-layout">
                {/* Left: Description & Schedule Details */}
                <div className="stack-v" style={{ gap: 20 }}>
                  <section className="card">
                    <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 12 }}>
                      About this Event
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {event.description}
                    </p>
                  </section>

                  <section className="card">
                    <h2 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, marginBottom: 16 }}>
                      Schedule & Logistics
                    </h2>
                    <div className="grid-2" style={{ gap: 16 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Calendar size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2 }} aria-hidden="true" />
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
                        <MapPin size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2 }} aria-hidden="true" />
                        <div>
                          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                            Campus Venue
                          </div>
                          <div style={{ fontWeight: 600 }}>{event.venueName}</div>
                          <div style={{ fontSize: 'var(--text-label)', color: 'var(--text-secondary)' }}>
                            {event.venueBuilding} · Room cap {event.venueCapacity}
                          </div>
                          <Link
                            to={`/events?view=map&venue=${event.venueId}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              marginTop: 4,
                              fontSize: 'var(--text-caption)',
                              fontWeight: 700,
                              color: 'var(--accent-secondary-text)',
                            }}
                          >
                            <Map size={13} aria-hidden="true" />
                            <span>View on campus map</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Users size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2 }} aria-hidden="true" />
                        <div>
                          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                            Hosted by
                          </div>
                          <div style={{ fontWeight: 600 }}>{event.organizerName}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Clock size={18} style={{ color: 'var(--accent-highlight)', marginTop: 2 }} aria-hidden="true" />
                        <div>
                          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                            Registration Deadline
                          </div>
                          <div className="tabular-nums" style={{ fontWeight: 600 }}>
                            {formatDateTime(event.registrationDeadline)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {event.feeNote && (
                      <div
                        style={{
                          marginTop: 18,
                          paddingTop: 14,
                          borderTop: '1px solid var(--border-subtle)',
                          fontSize: 'var(--text-label)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <strong>Fee note (informational only):</strong> {event.feeNote}. No online
                        payment is collected on CampusHub.
                      </div>
                    )}
                  </section>
                </div>

                {/* Right: Seat Status, Registration Action & Social Share */}
                <div className="stack-v" style={{ gap: 20 }}>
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
        loading={submitting}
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
