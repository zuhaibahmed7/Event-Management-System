import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function OrganizerPendingGate() {
  const { user } = useAuth();
  const isRejected = user.organizerStatus === 'Rejected';

  return (
    <DashboardLayout breadcrumbs={[{ label: 'Organizer' }, { label: 'Approval Status' }]}>
      <div className="state-box" style={{ maxWidth: 640, marginInline: 'auto', marginTop: 24 }}>
        <div
          className="state-icon"
          style={
            isRejected
              ? {
                  background: 'var(--status-error-bg)',
                  borderColor: 'var(--status-error-border)',
                  color: 'var(--status-error)',
                }
              : {
                  background: 'var(--status-warning-bg)',
                  borderColor: 'var(--status-warning-border)',
                  color: 'var(--status-warning)',
                }
          }
          aria-hidden="true"
        >
          {isRejected ? <ShieldAlert size={26} /> : <Clock size={26} />}
        </div>

        <StatusBadge
          status={isRejected ? 'Rejected' : 'Pending'}
          label={isRejected ? 'Application Declined' : 'Approval Pending'}
        />

        <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 800 }}>
          {isRejected
            ? 'Organizer access was declined'
            : 'Your organizer account is awaiting administrator approval'}
        </h1>

        <p style={{ color: 'var(--text-secondary)', maxWidth: '50ch' }}>
          {isRejected
            ? `The Student Affairs administrator declined organizer privileges for ${user.organization}. Contact CampusHub support if you believe this is an error.`
            : `Registered for ${user.organization}. Once an administrator approves your society charter, event creation, registrations, and attendance tools will unlock automatically.`}
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/events" className="btn btn-primary">
            Browse Public Events
          </Link>
          <Link to="/organizer/profile" className="btn btn-secondary">
            View Profile
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
