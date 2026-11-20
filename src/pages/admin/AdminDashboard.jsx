import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FileDown, ShieldCheck, Ticket, Users } from 'lucide-react';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { ArchivalPdfModal } from '../../components/admin/ArchivalPdfModal.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DashboardCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AdminDashboard() {
  const [reports, setReports] = useState(null);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rep, log] = await Promise.all([api.getSystemReports(), api.getAuditLog()]);
      setReports(rep);
      setAudit(log);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  return (
    <DashboardLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Overview' }]}>
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Administration Console</h1>
            <p className="page-subtitle">
              Campus-wide governance across user accounts, organizer approvals, venues, and events.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setExportOpen(true)}
            >
              <FileDown size={16} aria-hidden="true" />
              <span>Export PDF Archive</span>
            </button>
            <Link to="/admin/approvals" className="btn btn-primary">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Review Approvals ({reports?.totals?.pendingOrganizers ?? 0})</span>
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error || !reports ? (
          <ErrorState description={error} onRetry={loadAdminOverview} />
        ) : (
          <>
            <div className="grid-stats">
              <StatCard
                label="Total Users"
                value={reports.totals.users}
                meta={`${reports.totals.activeUsers} active accounts`}
                icon={Users}
              />
              <StatCard
                label="Organizers Pending"
                value={reports.totals.pendingOrganizers}
                meta="Awaiting charter approval"
                icon={ShieldCheck}
              />
              <StatCard
                label="Total Events"
                value={reports.totals.events}
                meta="Across all four statuses"
                icon={CalendarDays}
              />
              <StatCard
                label="Total Registrations"
                value={reports.totals.registrations}
                meta={`${reports.totals.presentCount} marked present`}
                icon={Ticket}
              />
            </div>

            <div className="grid-2">
              <DashboardCard
                title="Events by Status"
                subtitle="Consistent totals computed from live campus records"
                action={
                  <Link to="/admin/events" className="btn btn-sm btn-ghost">
                    Manage events
                  </Link>
                }
              >
                <div className="stack-v" style={{ gap: 10 }}>
                  {reports.eventsByStatus.map((row) => (
                    <div
                      key={row.status}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <StatusBadge status={row.status} />
                      <span className="tabular-nums" style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              </DashboardCard>

              <DashboardCard
                title="Recent Audit Activity"
                subtitle="Latest administrative and organizer actions"
                action={
                  <Link to="/admin/audit-log" className="btn btn-sm btn-ghost">
                    Full audit log
                  </Link>
                }
              >
                <div className="stack-v" style={{ gap: 10 }}>
                  {audit.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 'var(--text-label)' }}>{entry.action}</strong>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}
                        >
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                        {entry.target} · by {entry.actorName}
                      </div>
                    </div>
                  ))}
                </div>
              </DashboardCard>
            </div>
          </>
        )}
      </div>

      <ArchivalPdfModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        defaultScope="full"
        onExportComplete={loadAdminOverview}
      />
    </DashboardLayout>
  );
}
