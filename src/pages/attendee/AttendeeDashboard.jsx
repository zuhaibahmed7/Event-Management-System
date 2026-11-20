import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CalendarCheck, CheckCircle2, Clock, Ticket } from 'lucide-react';
import { REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatDateTime, formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DashboardCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { RemindMeControl } from '../../components/ui/RemindMeControl.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AttendeeDashboard() {
  const { user } = useAuth();
  const { notifications, unreadCount } = useNotifications();
  const [registrations, setRegistrations] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [list, wl] = await Promise.all([
          api.getMyRegistrations(user.id),
          api.getUserWaitlist(user.id),
        ]);
        setRegistrations(list);
        setWaitlist(wl);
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
    loadData(false);
    return subscribeStore(() => {
      loadData(true);
    });
  }, [loadData]);

  const approvedCount = registrations.filter((r) => r.status === REG_STATUS.APPROVED).length;
  const pendingCount = registrations.filter((r) => r.status === REG_STATUS.PENDING).length;
  const upcomingRegs = registrations.filter(
    (r) =>
      (r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.PENDING) &&
      r.event &&
      r.event.status === 'Published'
  );

  return (
    <DashboardLayout breadcrumbs={[{ label: 'Attendee', to: '/attendee' }, { label: 'Overview' }]}>
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Welcome, {(user?.name || 'User').split(' ')[0]}</h1>
            <p className="page-subtitle">
              {user.department} {user.studentId ? `· ${user.studentId}` : ''} · Track your seats,
              approvals, and campus notifications.
            </p>
          </div>
          <Link to="/attendee/browse" className="btn btn-primary">
            <span>Browse Events</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid-stats">
          <StatCard
            label="Total Registrations"
            value={registrations.length}
            meta="All historical & active records"
            icon={Ticket}
          />
          <StatCard
            label="Approved Seats"
            value={approvedCount}
            meta="Confirmed event passes"
            icon={CheckCircle2}
          />
          <StatCard
            label="Pending Review"
            value={pendingCount}
            meta="Awaiting organizer decision"
            icon={Clock}
          />
          <StatCard
            label="Unread Alerts"
            value={unreadCount}
            meta="In-app campus notifications"
            icon={Bell}
          />
        </div>

        {waitlist.some((w) => w.status === 'Notified' && !w.event?.isFull) && (
          <div className="alert-banner alert-banner--success">
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <strong>Spot opened on your waitlist!</strong>
              <p style={{ marginTop: 4 }}>
                A seat became available for{' '}
                {waitlist
                  .filter((w) => w.status === 'Notified' && !w.event?.isFull)
                  .map((w) => w.event?.title)
                  .join(', ')}
                . Visit My Registrations &rarr; Waitlist to claim your spot.
              </p>
            </div>
            <Link to="/attendee/registrations" className="btn btn-sm btn-primary">
              View Waitlist
            </Link>
          </div>
        )}

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={() => loadData(false)} />
        ) : (
          <div className="grid-2">
            <DashboardCard
              title="Upcoming Registered Events"
              subtitle={
                waitlist.length > 0
                  ? `Your active upcoming passes · ${waitlist.length} event${waitlist.length === 1 ? '' : 's'} on waitlist`
                  : 'Your active upcoming passes'
              }
              action={
                <Link to="/attendee/registrations" className="btn btn-sm btn-ghost">
                  View all
                </Link>
              }
            >
              {upcomingRegs.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title="No upcoming registered events"
                  description="Explore campus workshops and seminars to reserve your seat."
                  action={
                    <Link to="/attendee/browse" className="btn btn-sm btn-primary">
                      Explore events
                    </Link>
                  }
                />
              ) : (
                <div className="stack-v" style={{ gap: 12 }}>
                  {upcomingRegs.slice(0, 4).map((reg) => (
                    <div
                      key={reg.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <Link
                        to={`/attendee/registrations/${reg.id}`}
                        style={{ minWidth: 0, flex: '1 1 200px' }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                          {reg.event?.title}
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}
                        >
                          {reg.reference} · {formatShortDate(reg.event?.date)} ·{' '}
                          {formatTimeRange(reg.event?.startTime, reg.event?.endTime)}
                        </div>
                      </Link>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <RemindMeControl event={reg.event} registration={reg} variant="compact" />
                        <StatusBadge status={reg.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>

            <DashboardCard
              title="Recent Activity & Alerts"
              subtitle="Latest updates on your registrations"
              action={
                <Link to="/attendee/notifications" className="btn btn-sm btn-ghost">
                  All notifications
                </Link>
              }
            >
              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notifications yet"
                  description="Registration confirmations and event changes will appear here."
                />
              ) : (
                <div className="stack-v" style={{ gap: 12 }}>
                  {notifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: n.read ? 'var(--bg-secondary)' : 'var(--bg-unread)',
                        border: `1px solid ${n.read ? 'var(--border-subtle)' : 'var(--border-glow)'}`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 4,
                        }}
                      >
                        <strong style={{ fontSize: 'var(--text-label)' }}>{n.title}</strong>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}
                        >
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                        {n.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
