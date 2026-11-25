import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileDown,
  Lock,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDateTime } from '../../utils/formatters.js';
import { ArchivalPdfModal } from '../../components/admin/ArchivalPdfModal.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Avatar, ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
import { DashboardCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { Modal } from '../../components/ui/Overlays.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AdminDashboard() {
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const isAuthorizedAdmin = Boolean(
    !isGuest && user && user.role === USER_ROLES.ADMIN && user.active !== false
  );

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const [reviewBusyId, setReviewBusyId] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAdminOverview = useCallback(
    async (silent = false) => {
      if (!isAuthorizedAdmin) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await api.getAdminDashboardSummary(user);
        setSummary(data);
      } catch (err) {
        setError(err.message || 'Failed to load administration dashboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthorizedAdmin, user]
  );

  useEffect(() => {
    if (!isAuthorizedAdmin) return undefined;
    loadAdminOverview(false);
    return subscribeStore(() => {
      loadAdminOverview(true);
    });
  }, [isAuthorizedAdmin, loadAdminOverview]);

  if (isGuest) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAuthorizedAdmin) {
    return <Navigate to="/403" replace state={{ from: location }} />;
  }

  const handleOrganizerDecision = async (applicant, approve, reason = '') => {
    if (reviewBusyId) return;
    setReviewBusyId(applicant.id);
    try {
      const res = await api.reviewOrganizerApplication(user, applicant.id, {
        approve,
        reason,
      });
      showToast({
        title: approve ? 'Organizer approved' : 'Application declined',
        description: `${applicant.name} (${applicant.organization})`,
        emailSimulated: res.emailSimulated,
        type: approve ? 'success' : 'info',
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadAdminOverview(true);
    } catch (err) {
      showToast({
        title: 'Unable to process request',
        description: err.message,
        type: 'error',
      });
    } finally {
      setReviewBusyId('');
    }
  };

  const pendingOrganizers = summary?.pendingOrganizers || [];
  const registrationStats = summary?.registrationStats;
  const auditSummary = summary?.auditSummary;
  const totals = summary?.totals;

  return (
    <DashboardLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Overview' }]}>
      <div className="stack-v">
        {/* Header & Security Indicator */}
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="admin-security-badge">
              <Lock size={12} aria-hidden="true" />
              <span>Admin Access Verified · {user.name}</span>
            </div>
            <h1 className="page-title">Administration Console</h1>
            <p className="page-subtitle">
              Aggregated governance metrics across campus registration statistics, pending organizer
              approvals, and immutable audit logs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={loading || refreshing}
              onClick={() => loadAdminOverview(true)}
            >
              <RefreshCw
                size={15}
                className={refreshing ? 'btn-spin' : ''}
                aria-hidden="true"
              />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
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
              <span>Review Approvals ({totals?.pendingOrganizers ?? 0})</span>
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error || !summary ? (
          <ErrorState
            title="Unable to load admin metrics"
            description={error}
            onRetry={() => loadAdminOverview(false)}
          />
        ) : (
          <>
            {/* Top-Level Aggregated KPI Data Cards */}
            <div className="grid-stats">
              <StatCard
                label="Total Registrations"
                value={registrationStats.total}
                meta={`${registrationStats.approved} approved · ${registrationStats.pending} pending`}
                icon={Ticket}
              />
              <StatCard
                label="Attendance Check-Ins"
                value={registrationStats.presentCount}
                meta={`${registrationStats.attendanceRate}% of approved seats checked in`}
                icon={UserCheck}
              />
              <StatCard
                label="Pending Organizer Requests"
                value={totals.pendingOrganizers}
                meta={`${totals.approvedOrganizers} verified organizers active`}
                icon={ShieldCheck}
              />
              <StatCard
                label="Audit Log Events"
                value={auditSummary.totalEntries}
                meta={`${auditSummary.last7DaysCount} recorded in last 7 days`}
                icon={ClipboardList}
              />
            </div>

            {/* Aggregated Breakdown Cards: Registration Statistics + Audit Log Metrics */}
            <div className="grid-2">
              <DashboardCard
                title="Registration Statistics"
                subtitle="System-wide seat distribution, approval rate, and check-in attendance"
                action={
                  <Link to="/admin/reports" className="btn btn-sm btn-ghost">
                    Full reports
                  </Link>
                }
              >
                <div className="admin-mini-grid">
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Active Seats</span>
                    <strong className="admin-mini-value tabular-nums">
                      {registrationStats.activeSeats}
                    </strong>
                    <span className="admin-mini-hint">Approved + Pending</span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Approval Rate</span>
                    <strong className="admin-mini-value tabular-nums">
                      {registrationStats.approvalRate}%
                    </strong>
                    <span className="admin-mini-hint">
                      {registrationStats.approved} of {registrationStats.total} total
                    </span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Waitlist Queue</span>
                    <strong className="admin-mini-value tabular-nums">
                      {registrationStats.waitlistCount}
                    </strong>
                    <span className="admin-mini-hint">Waiting / Notified</span>
                  </div>
                </div>

                <ProgressBar
                  value={registrationStats.presentCount}
                  max={Math.max(1, registrationStats.approved)}
                  label={`Attendance check-in rate: ${registrationStats.presentCount} of ${registrationStats.approved} approved (${registrationStats.attendanceRate}%)`}
                />

                <div className="stack-v" style={{ gap: 8 }}>
                  {registrationStats.byStatus.map((row) => (
                    <div key={row.status} className="admin-list-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <StatusBadge status={row.status} />
                        <span className="admin-row-subtext tabular-nums">
                          {row.share}% of total
                        </span>
                      </div>
                      <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="admin-card-footer-note">
                  <span>
                    Marked Present: <strong className="tabular-nums">{registrationStats.presentCount}</strong>
                  </span>
                  <span>
                    Absent: <strong className="tabular-nums">{registrationStats.absentCount}</strong>
                  </span>
                  <span>
                    Unmarked: <strong className="tabular-nums">{registrationStats.unmarkedCount}</strong>
                  </span>
                </div>
              </DashboardCard>

              <DashboardCard
                title="Audit Log Summary"
                subtitle="Aggregated governance activity by actor role and action category"
                action={
                  <Link to="/admin/audit-log" className="btn btn-sm btn-ghost">
                    Full audit log
                  </Link>
                }
              >
                <div className="admin-mini-grid">
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Admin Actions</span>
                    <strong className="admin-mini-value tabular-nums">
                      {auditSummary.byRole.Admin}
                    </strong>
                    <span className="admin-mini-hint">Governance & approvals</span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Organizer Actions</span>
                    <strong className="admin-mini-value tabular-nums">
                      {auditSummary.byRole.Organizer}
                    </strong>
                    <span className="admin-mini-hint">Events & check-ins</span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Last 24 Hours</span>
                    <strong className="admin-mini-value tabular-nums">
                      {auditSummary.last24HoursCount}
                    </strong>
                    <span className="admin-mini-hint">
                      {auditSummary.distinctActionsCount} action types
                    </span>
                  </div>
                </div>

                <div className="stack-v" style={{ gap: 10 }}>
                  <div className="admin-section-label">
                    <Activity size={13} aria-hidden="true" />
                    <span>Top Logged Actions</span>
                  </div>
                  {auditSummary.topActions.length === 0 ? (
                    <div className="admin-empty-inline">No audit activity recorded yet.</div>
                  ) : (
                    auditSummary.topActions.map((item) => (
                      <div key={item.action} className="admin-bar-item">
                        <div className="admin-bar-header">
                          <span style={{ fontWeight: 600, fontSize: 'var(--text-label)' }}>
                            {item.action}
                          </span>
                          <span className="tabular-nums admin-row-subtext">
                            {item.count} ({item.share}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${Math.max(6, item.share)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="admin-card-footer-note">
                  <span>
                    Latest entry:{' '}
                    <strong className="tabular-nums">
                      {auditSummary.latestTimestamp
                        ? formatDateTime(auditSummary.latestTimestamp)
                        : 'N/A'}
                    </strong>
                  </span>
                </div>
              </DashboardCard>
            </div>

            {/* Actionable Queue & Streams: Pending Organizer Requests + Recent Audit Trail */}
            <div className="grid-2">
              <DashboardCard
                title="Pending Organizer Approval Requests"
                subtitle="Verify societies and faculty coordinators before granting event publishing access"
                action={
                  <Link to="/admin/approvals" className="btn btn-sm btn-ghost">
                    All approvals ({pendingOrganizers.length})
                  </Link>
                }
              >
                {pendingOrganizers.length === 0 ? (
                  <div className="admin-empty-inline admin-empty-inline--clear">
                    <ShieldCheck size={20} aria-hidden="true" />
                    <div>
                      <strong>Approval queue is clear</strong>
                      <p>All organizer charter requests have been reviewed.</p>
                    </div>
                  </div>
                ) : (
                  <div className="stack-v" style={{ gap: 10 }}>
                    {pendingOrganizers.slice(0, 4).map((applicant) => {
                      const isRowBusy = reviewBusyId === applicant.id;
                      return (
                        <div key={applicant.id} className="admin-request-card">
                          <div className="admin-request-head">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <Avatar name={applicant.name} size="sm" />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 700, fontSize: 'var(--text-body)' }}>
                                  {applicant.name}
                                </div>
                                <div className="admin-row-subtext">
                                  {applicant.organization} · {applicant.department}
                                </div>
                              </div>
                            </div>
                            <StatusBadge status={applicant.organizerStatus || 'Pending'} />
                          </div>

                          <div className="admin-request-meta">
                            <span>{applicant.email}</span>
                            <span className="tabular-nums">
                              Applied {formatDateTime(applicant.createdAt)}
                            </span>
                          </div>

                          <div className="admin-request-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={Boolean(reviewBusyId)}
                              onClick={() => handleOrganizerDecision(applicant, true)}
                            >
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <span>{isRowBusy ? 'Processing...' : 'Approve'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              disabled={Boolean(reviewBusyId)}
                              onClick={() => setRejectTarget(applicant)}
                            >
                              <XCircle size={14} aria-hidden="true" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="admin-card-footer-note">
                  <span>
                    Approved: <strong className="tabular-nums">{totals.approvedOrganizers}</strong>
                  </span>
                  <span>
                    Pending: <strong className="tabular-nums">{totals.pendingOrganizers}</strong>
                  </span>
                  <span>
                    Declined: <strong className="tabular-nums">{totals.rejectedOrganizers}</strong>
                  </span>
                </div>
              </DashboardCard>

              <DashboardCard
                title="Recent Audit Activity"
                subtitle="Latest administrative and organizer actions recorded in the system"
                action={
                  <Link to="/admin/audit-log" className="btn btn-sm btn-ghost">
                    Inspect log
                  </Link>
                }
              >
                <div className="stack-v" style={{ gap: 10 }}>
                  {summary.recentAudit.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="admin-audit-item">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 'var(--text-label)' }}>{entry.action}</strong>
                          <span className="admin-role-chip">{entry.actorRole}</span>
                        </div>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}
                        >
                          <Clock size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 4 }}>
                        <strong style={{ color: 'var(--text-main)' }}>{entry.target}</strong> · by{' '}
                        {entry.actorName}
                      </div>
                      {entry.details && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {entry.details}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </DashboardCard>
            </div>

            {/* Campus Inventory & Event Status Overview */}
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
                <div className="stack-v" style={{ gap: 8 }}>
                  {summary.eventsByStatus.map((row) => (
                    <div key={row.status} className="admin-list-row">
                      <StatusBadge status={row.status} />
                      <span className="tabular-nums" style={{ fontWeight: 600, fontSize: '1.05rem' }}>
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              </DashboardCard>

              <DashboardCard
                title="Platform Directory & Resources"
                subtitle="User account health, venues, and active event categories"
                action={
                  <Link to="/admin/users" className="btn btn-sm btn-ghost">
                    Manage users
                  </Link>
                }
              >
                <div className="admin-mini-grid">
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Total Users</span>
                    <strong className="admin-mini-value tabular-nums">{totals.users}</strong>
                    <span className="admin-mini-hint">
                      {totals.activeUsers} active · {totals.inactiveUsers} deactivated
                    </span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Active Venues</span>
                    <strong className="admin-mini-value tabular-nums">{totals.activeVenues}</strong>
                    <span className="admin-mini-hint">
                      <Link to="/admin/venues" style={{ color: 'var(--accent-highlight)' }}>
                        Configure venues
                      </Link>
                    </span>
                  </div>
                  <div className="admin-mini-metric">
                    <span className="admin-mini-label">Categories</span>
                    <strong className="admin-mini-value tabular-nums">
                      {totals.activeCategories}
                    </strong>
                    <span className="admin-mini-hint">
                      <Link to="/admin/categories" style={{ color: 'var(--accent-highlight)' }}>
                        Manage taxonomy
                      </Link>
                    </span>
                  </div>
                </div>
                <div className="admin-quick-links">
                  <Link to="/admin/events" className="btn btn-sm btn-secondary">
                    <CalendarDays size={14} aria-hidden="true" />
                    <span>All Events ({totals.events})</span>
                  </Link>
                  <Link to="/admin/users" className="btn btn-sm btn-secondary">
                    <Users size={14} aria-hidden="true" />
                    <span>User Directory ({totals.users})</span>
                  </Link>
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
        onExportComplete={() => loadAdminOverview(true)}
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason('');
        }}
        title="Decline organizer application"
        subtitle={rejectTarget ? `${rejectTarget.name} — ${rejectTarget.organization}` : ''}
      >
        <FormInput
          label="Reason (optional)"
          multiline
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Society charter not registered with Student Affairs."
        />
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setRejectTarget(null);
              setRejectReason('');
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={Boolean(reviewBusyId)}
            onClick={() => handleOrganizerDecision(rejectTarget, false, rejectReason)}
          >
            {reviewBusyId ? 'Declining...' : 'Confirm Decline'}
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
