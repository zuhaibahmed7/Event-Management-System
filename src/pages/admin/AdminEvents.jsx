import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Eye, FileDown, RotateCcw } from 'lucide-react';
import { EVENT_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { api } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { ArchivalPdfModal } from '../../components/admin/ArchivalPdfModal.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { EventSearchInput } from '../../components/ui/EventSearchInput.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { ConfirmationDialog } from '../../components/ui/Overlays.jsx';
import { Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const TABS = [
  { key: 'all', label: 'All' },
  { key: EVENT_STATUS.PUBLISHED, label: 'Published' },
  { key: EVENT_STATUS.DRAFT, label: 'Draft' },
  { key: EVENT_STATUS.CANCELLED, label: 'Cancelled' },
  { key: EVENT_STATUS.COMPLETED, label: 'Completed' },
];

export default function AdminEvents() {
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
  const [exportOpen, setExportOpen] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getAllEventsAdmin();
      setEvents(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleUnpublish = async (ev) => {
    setBusyId(ev.id);
    try {
      await api.unpublishEvent(user, ev.id);
      showToast({
        title: 'Event unpublished',
        description: `"${ev.title}" moved back to Draft.`,
        type: 'info',
      });
      await loadEvents();
    } catch (err) {
      showToast({ title: 'Action failed', description: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    try {
      const res = await api.cancelEvent(user, cancelTarget.id, 'Cancelled by campus administration');
      showToast({
        title: 'Event cancelled by admin',
        description: `Cancelled ${res.cancelledRegistrations} active registration(s).`,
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
      render: (r) => (
        <div>
          <Link to={`/events/${r.id}`} style={{ fontWeight: 700 }}>
            {r.title}
          </Link>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.organizerName} · {r.venueName}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Schedule',
      sortable: true,
      render: (r) => (
        <span className="tabular-nums">
          {formatDate(r.date)} · {formatTimeRange(r.startTime, r.endTime)}
        </span>
      ),
    },
    {
      key: 'seatsUsed',
      label: 'Seats',
      numeric: true,
      render: (r) => (
        <span className="tabular-nums">
          {r.seatsUsed}/{r.seatLimit}
        </span>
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
      label: 'Admin Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Link to={`/events/${r.id}`} className="btn btn-sm btn-secondary">
            <Eye size={14} aria-hidden="true" />
            <span>View</span>
          </Link>
          {r.status === EVENT_STATUS.PUBLISHED && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              disabled={busyId === r.id}
              onClick={() => handleUnpublish(r)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Unpublish</span>
            </button>
          )}
          {(r.status === EVENT_STATUS.DRAFT || r.status === EVENT_STATUS.PUBLISHED) && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              disabled={busyId === r.id}
              onClick={() => setCancelTarget(r)}
            >
              <Ban size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Admin', to: '/admin' },
        { label: 'All Events' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">All Campus Events</h1>
            <p className="page-subtitle">
              Oversee every event across campus; unpublish drafts for review or cancel events cleanly.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setExportOpen(true)}
          >
            <FileDown size={16} aria-hidden="true" />
            <span>Export PDF Archive</span>
          </button>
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
          <Tabs tabs={TABS} activeKey={tab} onChange={setTab} layoutId="admin-events-tabs" />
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
          <DataTable columns={columns} rows={filtered} emptyTitle="No events found" />
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={Boolean(busyId)}
        title="Cancel event as administrator?"
        message={`Cancelling "${cancelTarget?.title}" cancels every active registration and notifies affected attendees.`}
        confirmLabel="Cancel Event"
        cancelLabel="Keep Event"
      />

      <ArchivalPdfModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        defaultScope="full"
      />
    </DashboardLayout>
  );
}
