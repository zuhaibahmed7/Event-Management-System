import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, Eye, Ticket, XCircle } from 'lucide-react';
import { REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { ConfirmationDialog } from '../../components/ui/Overlays.jsx';
import { RemindMeControl } from '../../components/ui/RemindMeControl.jsx';
import { Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: REG_STATUS.APPROVED, label: 'Approved' },
  { key: REG_STATUS.PENDING, label: 'Pending' },
  { key: REG_STATUS.REJECTED, label: 'Rejected' },
  { key: REG_STATUS.CANCELLED, label: 'Cancelled' },
];

export default function MyRegistrations() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRegs = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [regList, wlList] = await Promise.all([
          api.getMyRegistrations(user.id),
          api.getUserWaitlist(user.id),
        ]);
        setRegistrations(regList);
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
    [user.id]
  );

  useEffect(() => {
    loadRegs(false);
    return subscribeStore(() => {
      loadRegs(true);
    });
  }, [loadRegs]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.cancelRegistration(user, cancelTarget.id);
      showToast({
        title: `Registration ${cancelTarget.reference} cancelled`,
        description:
          res.notifiedWaitlistCount > 0
            ? `Your seat for ${cancelTarget.event?.title} has been freed and the next waitlisted attendee was notified.`
            : `Your seat for ${cancelTarget.event?.title} has been freed.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setCancelTarget(null);
      await loadRegs(true);
    } catch (err) {
      showToast({ title: 'Cancel failed', description: err.message, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  const handleLeaveWaitlist = async (entry) => {
    try {
      await api.leaveWaitlist(user, entry.eventId);
      showToast({
        title: 'Removed from waitlist',
        description: `Left waitlist for ${entry.event?.title || 'event'}.`,
        type: 'info',
      });
      await loadRegs(true);
    } catch (err) {
      showToast({ title: 'Unable to leave waitlist', description: err.message, type: 'error' });
    }
  };

  const tabs = [
    ...FILTER_TABS,
    { key: 'waitlist', label: `Waitlist (${waitlist.length})`, icon: Clock },
  ];

  const filtered =
    tab === 'all' ? registrations : registrations.filter((r) => r.status === tab);

  const columns = [
    {
      key: 'reference',
      label: 'Reference',
      sortable: true,
      render: (row) => <span className="mono">{row.reference}</span>,
    },
    {
      key: 'eventTitle',
      label: 'Event',
      sortable: true,
      sortValue: (row) => row.event?.title || '',
      render: (row) => (
        <div>
          <Link to={`/attendee/registrations/${row.id}`} style={{ fontWeight: 700 }}>
            {row.event?.title || 'Event'}
          </Link>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {row.event?.venueName}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      sortValue: (row) => row.event?.date || '',
      render: (row) => (
        <span className="tabular-nums">
          {formatDate(row.event?.date)} · {formatTimeRange(row.event?.startTime, row.event?.endTime)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'reminder',
      label: 'Remind Me',
      render: (row) => (
        <RemindMeControl event={row.event} registration={row} variant="compact" />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => {
        const canCancelStatus =
          row.status === REG_STATUS.PENDING || row.status === REG_STATUS.APPROVED;
        const started = Boolean(row.event?.hasStarted);
        return (
          <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Link to={`/attendee/registrations/${row.id}`} className="btn btn-sm btn-secondary">
              <Eye size={14} aria-hidden="true" />
              <span>Details</span>
            </Link>
            {canCancelStatus && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                disabled={started}
                title={
                  started
                    ? 'Cancellation is disabled after the event start time'
                    : 'Cancel this registration'
                }
                onClick={() => setCancelTarget(row)}
              >
                <XCircle size={14} aria-hidden="true" />
                <span>{started ? 'Started' : 'Cancel'}</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const waitlistColumns = [
    {
      key: 'position',
      label: 'Queue Position',
      render: (row) => (
        <span className="mono" style={{ fontWeight: 700 }}>
          #{row.queuePosition} of {row.totalWaiting}
        </span>
      ),
    },
    {
      key: 'eventTitle',
      label: 'Event',
      render: (row) => (
        <div>
          <Link to={`/events/${row.eventId}`} style={{ fontWeight: 700 }}>
            {row.event?.title || 'Event'}
          </Link>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {row.event?.venueName}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      render: (row) => (
        <span className="tabular-nums">
          {formatDate(row.event?.date)} · {formatTimeRange(row.event?.startTime, row.event?.endTime)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Waitlist Status',
      render: (row) => (
        <StatusBadge
          status={row.status}
          label={row.status === 'Notified' ? 'Spot Open' : 'Waiting'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Link
            to={`/events/${row.eventId}`}
            className={`btn btn-sm ${row.status === 'Notified' && !row.event?.isFull ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Eye size={14} aria-hidden="true" />
            <span>{row.status === 'Notified' && !row.event?.isFull ? 'Claim Seat' : 'View Event'}</span>
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => handleLeaveWaitlist(row)}
          >
            <XCircle size={14} aria-hidden="true" />
            <span>Leave</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Attendee', to: '/attendee' },
        { label: 'My Registrations' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">My Registrations</h1>
            <p className="page-subtitle">
              View ticket references, check approval status, manage waitlist entries, or cancel before an event starts.
            </p>
          </div>
          <Link to="/attendee/browse" className="btn btn-primary">
            <Ticket size={16} aria-hidden="true" />
            <span>Register for another event</span>
          </Link>
        </div>

        <div>
          <Tabs
            tabs={tabs}
            activeKey={tab}
            onChange={setTab}
            layoutId="attendee-reg-tabs"
          />
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={() => loadRegs(false)} />
        ) : tab === 'waitlist' ? (
          <DataTable
            columns={waitlistColumns}
            rows={waitlist}
            emptyTitle="No active waitlist entries"
            emptyDescription="When an event reaches capacity, you can join its waitlist to be notified if a spot opens."
            emptyAction={
              <Link to="/attendee/browse" className="btn btn-primary">
                <Compass size={16} aria-hidden="true" />
                <span>Browse events</span>
              </Link>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            emptyTitle="No registrations in this category"
            emptyDescription="When you register for campus events, your reference tickets appear here."
            emptyAction={
              <Link to="/attendee/browse" className="btn btn-primary">
                <Compass size={16} aria-hidden="true" />
                <span>Browse events</span>
              </Link>
            }
          />
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title="Cancel registration?"
        message={`Are you sure you want to cancel registration ${cancelTarget?.reference} for "${cancelTarget?.event?.title}"? Note: registrations cannot be cancelled once an event starts.`}
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep seat"
      />
    </DashboardLayout>
  );
}
