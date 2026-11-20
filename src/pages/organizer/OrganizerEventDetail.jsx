import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Info,
  QrCode,
  Send,
  UserCheck,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { ATTENDANCE_STATUS, EVENT_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { downloadCsvFile, formatDate, formatDateTime, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { EventBanner } from '../../components/ui/EventCard.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { ConfirmationDialog, Modal } from '../../components/ui/Overlays.jsx';
import { QrCheckInScanner } from '../../components/ui/QrCheckInScanner.jsx';
import { Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { SocialShare } from '../../components/ui/SocialShare.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function OrganizerEventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [regs, setRegs] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [tab, setTab] = useState('registrations');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reject reason modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [cancelModal, setCancelModal] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [ev, regList, wlList] = await Promise.all([
          api.getEventById(id),
          api.getEventRegistrations(id),
          api.getEventWaitlist(id),
        ]);
        if (!ev) {
          setError('Event not found.');
          return;
        }
        setEvent(ev);
        setRegs(regList);
        setWaitlist(wlList);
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
    loadData(false);
    return subscribeStore(() => {
      loadData(true);
    });
  }, [loadData]);

  const handlePublish = async () => {
    setBusy(true);
    try {
      await api.publishEvent(user, event.id);
      showToast({
        title: 'Event published',
        description: 'Passed venue clash check and is now live.',
        type: 'success',
      });
      await loadData();
    } catch (err) {
      showToast({ title: 'Publish blocked', description: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelEvent = async () => {
    setBusy(true);
    try {
      const res = await api.cancelEvent(user, event.id, 'Cancelled by organizer');
      showToast({
        title: 'Event cancelled',
        description: `${res.cancelledRegistrations} active registration(s) cancelled.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setCancelModal(false);
      await loadData();
    } catch (err) {
      showToast({ title: 'Cancel failed', description: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (reg, decision, reason = '') => {
    setBusy(true);
    try {
      const res = await api.reviewRegistration(user, reg.id, { decision, reason });
      showToast({
        title: `Registration ${res.registration.status}`,
        description: `${reg.user?.name} (${reg.reference})`,
        emailSimulated: res.emailSimulated,
        type: decision === 'approve' ? 'success' : 'info',
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      showToast({ title: 'Review failed', description: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAttendance = async (reg, status) => {
    setBusy(true);
    try {
      await api.markAttendance(user, reg.id, status);
      showToast({
        title: `Marked ${status}`,
        description: `${reg.user?.name} (${reg.reference})`,
        type: 'success',
      });
      await loadData();
    } catch (err) {
      showToast({ title: 'Attendance locked', description: err.message, type: 'warning' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    const csv = await api.generateParticipantCsv(event.id);
    downloadCsvFile(`${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-participants.csv`, csv);
    showToast({
      title: 'CSV downloaded',
      description: 'Exported Name, Email, Registration Status, and Attendance.',
      type: 'success',
    });
  };

  const approvedRegs = regs.filter((r) => r.status === REG_STATUS.APPROVED);
  const canEdit =
    event &&
    (event.status === EVENT_STATUS.DRAFT || event.status === EVENT_STATUS.PUBLISHED);

  const regColumns = [
    {
      key: 'reference',
      label: 'Ref',
      sortable: true,
      render: (r) => <span className="mono">{r.reference}</span>,
    },
    {
      key: 'name',
      label: 'Attendee',
      sortable: true,
      sortValue: (r) => r.user?.name || '',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.user?.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.user?.email}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Decision',
      align: 'right',
      render: (r) =>
        r.status === REG_STATUS.PENDING ? (
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-success"
              disabled={busy}
              onClick={() => handleDecision(r, 'approve')}
            >
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Approve</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              disabled={busy}
              onClick={() => setRejectTarget(r)}
            >
              <XCircle size={14} aria-hidden="true" />
              <span>Reject</span>
            </button>
          </div>
        ) : (
          <span style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.reason || 'Finalized'}
          </span>
        ),
    },
  ];

  const attendanceColumns = [
    {
      key: 'reference',
      label: 'Ref',
      render: (r) => <span className="mono">{r.reference}</span>,
    },
    {
      key: 'name',
      label: 'Approved Attendee',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.user?.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.user?.email}
          </div>
        </div>
      ),
    },
    {
      key: 'attendance',
      label: 'Attendance',
      render: (r) => <StatusBadge status={r.attendance} />,
    },
    {
      key: 'toggle',
      label: 'Mark',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${r.attendance === ATTENDANCE_STATUS.PRESENT ? 'btn-success' : 'btn-secondary'}`}
            disabled={!event?.hasStarted || busy}
            onClick={() => handleMarkAttendance(r, ATTENDANCE_STATUS.PRESENT)}
          >
            <UserCheck size={14} aria-hidden="true" />
            <span>Present</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${r.attendance === ATTENDANCE_STATUS.ABSENT ? 'btn-danger' : 'btn-ghost'}`}
            disabled={!event?.hasStarted || busy}
            onClick={() => handleMarkAttendance(r, ATTENDANCE_STATUS.ABSENT)}
          >
            <UserX size={14} aria-hidden="true" />
            <span>Absent</span>
          </button>
        </div>
      ),
    },
  ];

  const waitlistColumns = [
    {
      key: 'position',
      label: 'Position',
      render: (w) => <span className="mono">#{w.position}</span>,
    },
    {
      key: 'name',
      label: 'Waitlisted Student',
      render: (w) => (
        <div>
          <div style={{ fontWeight: 700 }}>{w.user?.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {w.user?.email}
            {w.user?.department ? ` · ${w.user.department}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Queue Status',
      render: (w) => (
        <StatusBadge
          status={w.status}
          label={w.status === 'Notified' ? 'Spot Open Notified' : 'Waiting'}
        />
      ),
    },
    {
      key: 'joinedAt',
      label: 'Joined Queue',
      render: (w) => <span className="tabular-nums">{formatDateTime(w.createdAt)}</span>,
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'My Events', to: '/organizer/events' },
        { label: event ? event.title : 'Event Management' },
      ]}
    >
      <div className="stack-v">
        <div>
          <Link to="/organizer/events" className="btn btn-sm btn-ghost">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to my events</span>
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error || !event ? (
          <ErrorState description={error} onRetry={loadData} />
        ) : (
          <>
            <EventBanner
              event={event}
              actions={
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {event.status === EVENT_STATUS.DRAFT && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={handlePublish}
                    >
                      <Send size={15} aria-hidden="true" />
                      <span>Publish Event</span>
                    </button>
                  )}
                  {canEdit && (
                    <Link to={`/organizer/events/${event.id}/edit`} className="btn btn-secondary">
                      <Edit3 size={15} aria-hidden="true" />
                      <span>Edit Details</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setTab('qr-checkin')}
                  >
                    <QrCode size={15} aria-hidden="true" />
                    <span>QR Check-In</span>
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
                    <Download size={15} aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => setCancelModal(true)}
                    >
                      <Ban size={15} aria-hidden="true" />
                      <span>Cancel Event</span>
                    </button>
                  )}
                </div>
              }
            />

            <div className="card">
              <ProgressBar
                value={event.seatsUsed}
                max={event.seatLimit}
                label={`Seat allocation (${event.seatsUsed} Pending + Approved of ${event.seatLimit})`}
              />
            </div>

            {event.status !== EVENT_STATUS.CANCELLED && (
              <SocialShare event={event} title="Share Event Link" />
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <Tabs
                tabs={[
                  { key: 'registrations', label: `Registrations (${regs.length})`, icon: Users },
                  { key: 'waitlist', label: `Waitlist (${waitlist.length})`, icon: Clock },
                  { key: 'attendance', label: `Attendance (${approvedRegs.length})`, icon: UserCheck },
                  { key: 'qr-checkin', label: 'QR Check-In', icon: QrCode },
                ]}
                activeKey={tab}
                onChange={setTab}
                layoutId="org-event-detail-tabs"
              />
            </div>

            {tab === 'registrations' ? (
              <DataTable
                columns={regColumns}
                rows={regs}
                emptyTitle="No registrations yet"
                emptyDescription="Once published, student registrations will appear here."
              />
            ) : tab === 'waitlist' ? (
              <div className="stack-v" style={{ gap: 14 }}>
                <div className="alert-banner alert-banner--info">
                  <Info size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>
                    When a seat opens through attendee cancellation, rejection, or increased capacity, the next student in FIFO order is automatically notified.
                  </span>
                </div>
                <DataTable
                  columns={waitlistColumns}
                  rows={waitlist}
                  emptyTitle="Waitlist is empty"
                  emptyDescription="Students who join the queue after this event reaches seat capacity will appear here."
                />
              </div>
            ) : tab === 'qr-checkin' ? (
              <QrCheckInScanner
                event={event}
                organizerUser={user}
                approvedCount={approvedRegs.length}
                presentCount={
                  approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length
                }
                onCheckedIn={(reg) => {
                  showToast({
                    title: `Checked in ${reg.reference}`,
                    description: `${reg.user?.name} marked Present.`,
                    type: 'success',
                  });
                  loadData(true);
                }}
              />
            ) : (
              <div className="stack-v" style={{ gap: 14 }}>
                {!event.hasStarted && (
                  <div className="alert-banner alert-banner--info">
                    <Clock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                    <span>
                      Attendance marking is disabled until the event start time (
                      {formatDate(event.date)} · {formatTimeRange(event.startTime, event.endTime)}).
                    </span>
                  </div>
                )}
                <DataTable
                  columns={attendanceColumns}
                  rows={approvedRegs}
                  emptyTitle="No approved attendees"
                  emptyDescription="Only Approved registrations can have attendance marked."
                />
              </div>
            )}
          </>
        )}
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason('');
        }}
        title="Reject registration"
        subtitle={`${rejectTarget?.user?.name} (${rejectTarget?.reference}) — rejection frees the seat immediately.`}
      >
        <FormInput
          label="Reason (optional)"
          multiline
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Lab seats reserved for final-year students."
        />
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setRejectTarget(null)}
          >
            Keep Pending
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => handleDecision(rejectTarget, 'reject', rejectReason)}
          >
            Confirm Rejection
          </button>
        </div>
      </Modal>

      <ConfirmationDialog
        open={cancelModal}
        onClose={() => setCancelModal(false)}
        onConfirm={handleCancelEvent}
        loading={busy}
        title="Cancel this event?"
        message={`Cancelling "${event?.title}" cancels all active registrations and notifies every affected attendee.`}
        confirmLabel="Cancel Event"
        cancelLabel="Keep Event"
      />
    </DashboardLayout>
  );
}
