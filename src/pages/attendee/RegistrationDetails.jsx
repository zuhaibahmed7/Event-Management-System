import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, ShieldAlert, Ticket, Users, XCircle } from 'lucide-react';
import { REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatDateTime, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { ConfirmationDialog } from '../../components/ui/Overlays.jsx';
import { QrCheckInPass } from '../../components/ui/QrCheckInPass.jsx';
import { RemindMeControl } from '../../components/ui/RemindMeControl.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function RegistrationDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadReg = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const data = await api.getRegistrationById(id);
        if (!data) {
          setError('Registration record not found.');
          return;
        }
        setReg(data);
      } catch (err) {
        if (!silent) {
          setError(err.message);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    loadReg(false);
    return subscribeStore(() => {
      loadReg(true);
    });
  }, [loadReg]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await api.cancelRegistration(user, reg.id);
      showToast({
        title: `Registration ${reg.reference} cancelled`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setConfirmOpen(false);
      await loadReg();
    } catch (err) {
      showToast({ title: 'Unable to cancel', description: err.message, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  const canCancel =
    reg &&
    (reg.status === REG_STATUS.PENDING || reg.status === REG_STATUS.APPROVED) &&
    !reg.event?.hasStarted;

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Attendee', to: '/attendee' },
        { label: 'Registrations', to: '/attendee/registrations' },
        { label: reg ? reg.reference : 'Details' },
      ]}
    >
      <div className="stack-v">
        <div>
          <Link to="/attendee/registrations" className="btn btn-sm btn-ghost">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to registrations</span>
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={3} />
        ) : error || !reg ? (
          <ErrorState description={error} onRetry={loadReg} />
        ) : (
          <div className="card card--glow stack-v" style={{ gap: 22 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 'var(--text-label)',
                    color: 'var(--accent-highlight)',
                    fontWeight: 700,
                    marginBottom: 4,
                  }}
                >
                  Reference {reg.reference}
                </div>
                <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 800 }}>
                  {reg.event?.title}
                </h1>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <StatusBadge status={reg.status} />
                <StatusBadge status={reg.attendance} label={`Attendance: ${reg.attendance}`} />
              </div>
            </div>

            {reg.status === REG_STATUS.REJECTED && (
              <div className="alert-banner alert-banner--error">
                <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Registration Rejected</strong>
                  <p style={{ marginTop: 4 }}>
                    {reg.reason || 'Declined by event organizer.'} Rejected registrations cannot be
                    resubmitted for this event.
                  </p>
                </div>
              </div>
            )}

            <div className="grid-2" style={{ gap: 16 }}>
              <div className="card" style={{ background: 'var(--bg-secondary)', padding: 16 }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Schedule
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontWeight: 600 }}>
                  <Calendar size={16} aria-hidden="true" />
                  <span className="tabular-nums">
                    {formatDate(reg.event?.date)} ·{' '}
                    {formatTimeRange(reg.event?.startTime, reg.event?.endTime)}
                  </span>
                </div>
              </div>

              <div className="card" style={{ background: 'var(--bg-secondary)', padding: 16 }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Venue
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontWeight: 600 }}>
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    {reg.event?.venueName} ({reg.event?.venueBuilding})
                  </span>
                </div>
              </div>

              <div className="card" style={{ background: 'var(--bg-secondary)', padding: 16 }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Submitted At
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontWeight: 600 }}>
                  <Clock size={16} aria-hidden="true" />
                  <span className="tabular-nums">{formatDateTime(reg.createdAt)}</span>
                </div>
              </div>

              <div className="card" style={{ background: 'var(--bg-secondary)', padding: 16 }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  Organizer
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontWeight: 600 }}>
                  <Users size={16} aria-hidden="true" />
                  <span>{reg.event?.organizerName}</span>
                </div>
              </div>
            </div>

            {reg.event?.hasStarted &&
              (reg.status === REG_STATUS.PENDING || reg.status === REG_STATUS.APPROVED) && (
                <div className="alert-banner alert-banner--info">
                  <Ticket size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>
                    Cancellation is unavailable because this event has already started.
                  </span>
                </div>
              )}

            <QrCheckInPass registration={reg} />

            <RemindMeControl event={reg.event} registration={reg} variant="card" />

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to={`/events/${reg.eventId}`} className="btn btn-secondary">
                <Calendar size={16} aria-hidden="true" />
                <span>View event page</span>
              </Link>
              {canCancel && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirmOpen(true)}
                >
                  <XCircle size={16} aria-hidden="true" />
                  <span>Cancel registration</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel registration?"
        message={`Release your seat (${reg?.reference}) for "${reg?.event?.title}"?`}
        confirmLabel="Cancel registration"
        cancelLabel="Keep seat"
      />
    </DashboardLayout>
  );
}
