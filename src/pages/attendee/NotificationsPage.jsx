import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Check, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { EmptyState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();
  const { showToast } = useToast();

  const handleMarkAll = async () => {
    await markAllRead();
    showToast({ title: 'All notifications marked as read', type: 'success' });
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Attendee', to: '/attendee' },
        { label: 'Notifications' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle tabular-nums">
              {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}.
            </p>
          </div>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-secondary" onClick={handleMarkAll}>
              <CheckCheck size={16} aria-hidden="true" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You are all caught up"
            description="Event approvals, cancellations, and reminders appear here."
          />
        ) : (
          <div className="stack-v" style={{ gap: 12 }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="card"
                style={{
                  padding: '18px 20px',
                  borderColor: n.read ? 'var(--border-subtle)' : 'var(--border-glow-strong)',
                  background: n.read ? 'var(--bg-card)' : 'var(--bg-unread)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <strong>{n.title}</strong>
                    {!n.read && (
                      <span className="status-badge status-badge--info">Unread</span>
                    )}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                    {n.message}
                  </p>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 'var(--text-caption)', color: 'var(--text-muted)', marginTop: 6 }}
                  >
                    {formatDateTime(n.createdAt)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {n.link && (
                    <Link to={n.link} className="btn btn-sm btn-secondary">
                      <span>Open</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => markRead(n.id)}
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Mark read</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
