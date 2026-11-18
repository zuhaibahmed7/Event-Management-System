import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';

export default function AdminAuditLog() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getAuditLog();
      setEntries(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLog();
  }, [loadLog]);

  const columns = [
    {
      key: 'timestamp',
      label: 'Timestamp',
      sortable: true,
      render: (r) => <span className="tabular-nums">{formatDateTime(r.timestamp)}</span>,
    },
    {
      key: 'actorName',
      label: 'Actor',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.actorName}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.actorRole}
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      sortable: true,
      render: (r) => <strong style={{ color: 'var(--accent-highlight)' }}>{r.action}</strong>,
    },
    {
      key: 'target',
      label: 'Target',
      render: (r) => <span>{r.target}</span>,
    },
    {
      key: 'details',
      label: 'Details',
      render: (r) => (
        <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-caption)' }}>
          {r.details}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Admin', to: '/admin' },
        { label: 'Audit Log' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Audit Log</h1>
            <p className="page-subtitle">
              Immutable record of organizer approvals, user status changes, event cancellations, and venue updates.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadLog} />
        ) : (
          <DataTable columns={columns} rows={entries} emptyTitle="No audit records yet" />
        )}
      </div>
    </DashboardLayout>
  );
}
