import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { Modal } from '../../components/ui/Overlays.jsx';
import { SearchBar, Tabs } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: REG_STATUS.PENDING, label: 'Pending' },
  { key: REG_STATUS.APPROVED, label: 'Approved' },
  { key: REG_STATUS.REJECTED, label: 'Rejected' },
  { key: REG_STATUS.CANCELLED, label: 'Cancelled' },
];

export default function OrganizerRegistrations() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [regs, setRegs] = useState([]);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadRegs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getOrganizerRegistrations(user.id);
      setRegs(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadRegs();
  }, [loadRegs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return regs
      .filter((r) => (tab === 'all' ? true : r.status === tab))
      .filter((r) => {
        if (!q) return true;
        const hay = `${r.reference} ${r.user?.name} ${r.user?.email} ${r.event?.title}`.toLowerCase();
        return hay.includes(q);
      });
  }, [regs, tab, query]);

  const handleReview = async (reg, decision, reason = '') => {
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
      await loadRegs();
    } catch (err) {
      showToast({ title: 'Action failed', description: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: 'reference',
      label: 'Ref',
      sortable: true,
      render: (r) => <span className="mono">{r.reference}</span>,
    },
    {
      key: 'attendee',
      label: 'Attendee',
      sortable: true,
      sortValue: (r) => r.user?.name || '',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.user?.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.user?.department} · {r.user?.email}
          </div>
        </div>
      ),
    },
    {
      key: 'event',
      label: 'Event',
      sortable: true,
      sortValue: (r) => r.event?.title || '',
      render: (r) => (
        <Link to={`/organizer/events/${r.eventId}`} style={{ fontWeight: 600 }}>
          {r.event?.title}
        </Link>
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
              onClick={() => handleReview(r, 'approve')}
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
            {r.reason || 'Reviewed'}
          </span>
        ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'Registrations' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Registrations Queue</h1>
            <p className="page-subtitle">
              Approve or reject Pending attendee requests across all your campus events.
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <Tabs
            tabs={STATUS_TABS}
            activeKey={tab}
            onChange={setTab}
            layoutId="org-all-regs-tabs"
          />
          <div style={{ width: 'min(320px, 100%)' }}>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search name, ref, or event..."
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadRegs} />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            emptyTitle="No matching registrations"
            emptyDescription="Try switching the status tab or clearing your search query."
          />
        )}
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason('');
        }}
        title="Decline registration"
        subtitle={`${rejectTarget?.user?.name} (${rejectTarget?.reference}) — seat will be freed.`}
      >
        <FormInput
          label="Reason (optional)"
          multiline
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Optional note sent to the attendee..."
        />
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setRejectTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => handleReview(rejectTarget, 'reject', rejectReason)}
          >
            Confirm Reject
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
