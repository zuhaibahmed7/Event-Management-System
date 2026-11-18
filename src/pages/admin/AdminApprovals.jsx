import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { Modal } from '../../components/ui/Overlays.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AdminApprovals() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getPendingOrganizers();
      setApplicants(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const handleDecision = async (applicant, approve, declineReason = '') => {
    setBusy(true);
    try {
      const res = await api.reviewOrganizerApplication(user, applicant.id, {
        approve,
        reason: declineReason,
      });
      showToast({
        title: approve ? 'Organizer approved' : 'Application declined',
        description: `${applicant.name} (${applicant.organization})`,
        emailSimulated: res.emailSimulated,
        type: approve ? 'success' : 'info',
      });
      setRejectTarget(null);
      setReason('');
      await loadApprovals();
    } catch (err) {
      showToast({ title: 'Review failed', description: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Applicant',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.email}
          </div>
        </div>
      ),
    },
    {
      key: 'organization',
      label: 'Society / Department',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.organization}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.department}
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Applied',
      sortable: true,
      render: (r) => <span className="tabular-nums">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: () => <StatusBadge status="Pending" />,
    },
    {
      key: 'actions',
      label: 'Review',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm btn-success"
            disabled={busy}
            onClick={() => handleDecision(r, true)}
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
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Admin', to: '/admin' },
        { label: 'Organizer Approvals' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Organizer Approvals</h1>
            <p className="page-subtitle">
              Verify campus societies and faculty coordinators before granting event publishing rights.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadApprovals} />
        ) : (
          <DataTable
            columns={columns}
            rows={applicants}
            emptyTitle="No pending organizer applications"
            emptyDescription="All society organizer requests have been reviewed."
            emptyAction={
              <span className="status-badge status-badge--success">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Queue clear</span>
              </span>
            }
          />
        )}
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setReason('');
        }}
        title="Decline organizer application"
        subtitle={`${rejectTarget?.name} — ${rejectTarget?.organization}`}
      >
        <FormInput
          label="Reason (optional)"
          multiline
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Society charter not registered with Student Affairs."
        />
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setRejectTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => handleDecision(rejectTarget, false, reason)}
          >
            Confirm Decline
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
