import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, CalendarPlus, Edit3, Eye, Send } from 'lucide-react';
import { EVENT_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { api } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { EventSearchInput } from '../../components/ui/EventSearchInput.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { ConfirmationDialog } from '../../components/ui/Overlays.jsx';
import { Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: EVENT_STATUS.PUBLISHED, label: 'Published' },
  { key: EVENT_STATUS.DRAFT, label: 'Draft' },
  { key: EVENT_STATUS.COMPLETED, label: 'Completed' },
  { key: EVENT_STATUS.CANCELLED, label: 'Cancelled' },
];

export default function OrganizerEvents() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [tab, setTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 250);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getOrganizerEvents(user.id);
      setEvents(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handlePublish = async (ev) => {
    setBusyId(ev.id);
    try {
      await api.publishEvent(user, ev.id);
      showToast({
        title: 'Event published',
        description: `"${ev.title}" is now visible to campus attendees.`,
        type: 'success',
      });
      await loadEvents();
    } catch (err) {
      showToast({
        title: 'Cannot publish event',
        description: err.message,
        type: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelEvent = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    try {
      const res = await api.cancelEvent(user, cancelTarget.id, 'Cancelled by organizer');
      showToast({
        title: 'Event cancelled',
        description: `Cancelled ${res.cancelledRegistrations} active registration(s) and notified attendees.`,
        emailSimulated: res.emailSimulated,
        type: 'info',
      });
      setCancelTarget(null);
      await loadEvents();
    } catch (err) {
      showToast({ title: 'Cancel failed', description: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return events
      .filter((e) => (tab === 'all' ? true : e.status === tab))
      .filter((e) => {
        if (!q) return true;
        return (
          (e.title || '').toLowerCase().includes(q) ||
          (e.description || '').toLowerCase().includes(q)
        );
      });
  }, [events, tab, debouncedQuery]);

  const columns = [
    {
      key: 'title',
      label: 'Event',
      sortable: true,
      render: (row) => (
        <div>
          <Link to={`/organizer/events/${row.id}`} style={{ fontWeight: 700 }}>
            {row.title}
          </Link>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {row.categoryName} · {row.venueName}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Schedule',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">
          {formatDate(row.date)} · {formatTimeRange(row.startTime, row.endTime)}
        </span>
      ),
    },
    {
      key: 'seatsUsed',
      label: 'Seats',
      sortable: true,
      numeric: true,
      render: (row) => (
        <span className="tabular-nums">
          {row.seatsUsed}/{row.seatLimit}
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
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => {
        const editable =
          row.status === EVENT_STATUS.DRAFT || row.status === EVENT_STATUS.PUBLISHED;
        return (
          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Link to={`/organizer/events/${row.id}`} className="btn btn-sm btn-secondary">
              <Eye size={14} aria-hidden="true" />
              <span>Manage</span>
            </Link>
            {editable && (
              <Link to={`/organizer/events/${row.id}/edit`} className="btn btn-sm btn-ghost">
                <Edit3 size={14} aria-hidden="true" />
                <span>Edit</span>
              </Link>
            )}
            {row.status === EVENT_STATUS.DRAFT && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={busyId === row.id}
                onClick={() => handlePublish(row)}
              >
                <Send size={14} aria-hidden="true" />
                <span>Publish</span>
              </button>
            )}
            {editable && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => setCancelTarget(row)}
              >
                <Ban size={14} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'My Events' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">My Events</h1>
            <p className="page-subtitle">
              Create drafts, validate venue schedules on publish, or manage active events.
            </p>
          </div>
          <Link to="/organizer/events/new" className="btn btn-primary">
            <CalendarPlus size={16} aria-hidden="true" />
            <span>Create Draft Event</span>
          </Link>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <Tabs
            tabs={STATUS_TABS}
            activeKey={tab}
            onChange={setTab}
            layoutId="org-events-tabs"
          />
          <div style={{ width: 'min(340px, 100%)' }}>
            <EventSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              resultCount={filtered.length}
              placeholder="Filter by title or description..."
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadEvents} />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            emptyTitle="No events in this status"
            emptyDescription="Create a new draft event to get started."
            emptyAction={
              <Link to="/organizer/events/new" className="btn btn-primary">
                Create Event
              </Link>
            }
          />
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelEvent}
        loading={Boolean(busyId)}
        title="Cancel this event?"
        message={`Cancelling "${cancelTarget?.title}" will automatically cancel every Pending and Approved registration and notify all attendees.`}
        confirmLabel="Cancel event & notify"
        cancelLabel="Keep event"
      />
    </DashboardLayout>
  );
}
