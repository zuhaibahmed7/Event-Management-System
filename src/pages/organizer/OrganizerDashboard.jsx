import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckSquare,
  Clock,
  QrCode,
  Users,
} from 'lucide-react';
import { ATTENDANCE_STATUS, EVENT_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ProgressBar } from '../../components/ui/BasicPrimitives.jsx';
import { DashboardCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { DashboardWidget } from '../../components/ui/DashboardWidget.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [evs, regList] = await Promise.all([
          api.getOrganizerEvents(user.id),
          api.getOrganizerRegistrations(user.id),
        ]);
        setEvents(evs);
        setRegs(regList);
      } catch (err) {
        if (!silent) setError(err.message);
      } finally {
        if (!silent) setLoading(false);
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

  const publishedCount = events.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length;
  const draftCount = events.filter((e) => e.status === EVENT_STATUS.DRAFT).length;
  const pendingRegs = regs.filter((r) => r.status === REG_STATUS.PENDING);
  const approvedRegs = regs.filter((r) => r.status === REG_STATUS.APPROVED);
  const presentCount = approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length;
  const attendancePct =
    approvedRegs.length > 0 ? Math.round((presentCount / approvedRegs.length) * 100) : 0;

  return (
    <DashboardLayout breadcrumbs={[{ label: 'Organizer', to: '/organizer' }, { label: 'Overview' }]}>
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">{user.organization}</h1>
            <p className="page-subtitle">
              Manage event drafts, venue schedules, registration approvals, and attendance.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/organizer/attendance" className="btn btn-secondary">
              <QrCode size={16} aria-hidden="true" />
              <span>QR Check-In</span>
            </Link>
            <Link to="/organizer/registrations" className="btn btn-secondary">
              <CheckSquare size={16} aria-hidden="true" />
              <span>Review Queue ({pendingRegs.length})</span>
            </Link>
            <Link to="/organizer/events/new" className="btn btn-primary">
              <CalendarPlus size={16} aria-hidden="true" />
              <span>Create Event</span>
            </Link>
          </div>
        </div>

        <div className="grid-stats">
          <StatCard
            label="Total Events"
            value={events.length}
            meta={`${publishedCount} Published · ${draftCount} Draft`}
            icon={CalendarDays}
          />
          <StatCard
            label="Awaiting Approval"
            value={pendingRegs.length}
            meta="Pending attendee requests"
            icon={Clock}
          />
          <StatCard
            label="Approved Attendees"
            value={approvedRegs.length}
            meta="Confirmed seats across events"
            icon={Users}
          />
          <StatCard
            label="Marked Present"
            value={attendancePct}
            suffix="%"
            meta={`${presentCount} of ${approvedRegs.length} approved`}
            icon={CheckSquare}
          />
        </div>

        <DashboardWidget
          registrations={regs}
          events={events}
          loading={loading}
          error={error}
          onRetry={() => loadData(false)}
        />

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={() => loadData(false)} />
        ) : (
          <div className="grid-2">
            <DashboardCard
              title="Events by Status & Capacity"
              subtitle="Click any event to manage registrations, attendance, or publishing"
              action={
                <Link to="/organizer/events" className="btn btn-sm btn-ghost">
                  All events
                </Link>
              }
            >
              {events.length === 0 ? (
                <EmptyState
                  title="No events yet"
                  description="Create your first draft event to begin."
                  action={
                    <Link to="/organizer/events/new" className="btn btn-sm btn-primary">
                      Create Event
                    </Link>
                  }
                />
              ) : (
                <div className="stack-v" style={{ gap: 12 }}>
                  {events.slice(0, 5).map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/organizer/events/${ev.id}`}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                        <strong style={{ fontSize: 'var(--text-label)' }}>{ev.title}</strong>
                        <StatusBadge status={ev.status} />
                      </div>
                      <div
                        className="tabular-nums"
                        style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}
                      >
                        {formatShortDate(ev.date)} · {formatTimeRange(ev.startTime, ev.endTime)} ·{' '}
                        {ev.venueName}
                      </div>
                      <ProgressBar value={ev.seatsUsed} max={ev.seatLimit} />
                    </Link>
                  ))}
                </div>
              )}
            </DashboardCard>

            <DashboardCard
              title="Registrations Awaiting Approval"
              subtitle="Pending requests requiring your review"
              action={
                <Link to="/organizer/registrations" className="btn btn-sm btn-ghost">
                  Manage queue
                </Link>
              }
            >
              {pendingRegs.length === 0 ? (
                <EmptyState
                  icon={CheckSquare}
                  title="Approval queue is clear"
                  description="No pending registrations require attention right now."
                />
              ) : (
                <div className="stack-v" style={{ gap: 12 }}>
                  {pendingRegs.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                          {r.user?.name}{' '}
                          <span className="mono" style={{ color: 'var(--accent-highlight)' }}>
                            ({r.reference})
                          </span>
                        </div>
                        <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                          {r.event?.title}
                        </div>
                      </div>
                      <Link
                        to={`/organizer/events/${r.eventId}`}
                        className="btn btn-sm btn-secondary"
                      >
                        <span>Review</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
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
