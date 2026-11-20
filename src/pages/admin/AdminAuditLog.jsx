import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { ArchivalPdfModal } from '../../components/admin/ArchivalPdfModal.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { EventSearchInput } from '../../components/ui/EventSearchInput.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { CustomSelect } from '../../components/ui/FormControls.jsx';

export default function AdminAuditLog() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);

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

  const actionOptions = useMemo(() => {
    const actions = Array.from(new Set(entries.map((e) => e.action).filter(Boolean))).sort();
    return actions.map((act) => ({ value: act, label: act }));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (actionFilter && entry.action !== actionFilter) return false;
      if (!q) return true;
      const hay = `${entry.actorName} ${entry.actorRole} ${entry.action} ${entry.target} ${entry.details}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, actionFilter, debouncedQuery]);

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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setExportOpen(true)}
          >
            <FileDown size={16} aria-hidden="true" />
            <span>Export Archival PDF</span>
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: 210, maxWidth: 280 }}>
            <CustomSelect
              size="sm"
              aria-label="Filter audit log by action"
              placeholder="All Actions"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              options={actionOptions}
            />
          </div>
          <div style={{ width: 'min(360px, 100%)' }}>
            <EventSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              resultCount={filteredEntries.length}
              placeholder="Search actor, target, or details..."
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadLog} />
        ) : (
          <DataTable
            columns={columns}
            rows={filteredEntries}
            emptyTitle="No matching audit records"
            emptyDescription="Adjust your action filter or search keyword to view records."
          />
        )}
      </div>

      <ArchivalPdfModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        defaultScope="full"
        onExportComplete={loadLog}
      />
    </DashboardLayout>
  );
}
