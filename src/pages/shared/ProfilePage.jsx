import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Avatar } from '../../components/ui/BasicPrimitives.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user.name || '');
  const [department, setDepartment] = useState(user.department || '');
  const [organization, setOrganization] = useState(user.organization || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user.name || '');
    setDepartment(user.department || '');
    setOrganization(user.organization || '');
  }, [user.id, user.name, user.department, user.organization]);

  const portalLabel =
    user.role === USER_ROLES.ADMIN
      ? 'Admin'
      : user.role === USER_ROLES.ORGANIZER
        ? 'Organizer'
        : 'Attendee';

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, department, organization });
      showToast({
        title: 'Profile updated',
        description: 'Your campus profile details have been saved.',
        type: 'success',
      });
    } catch (err) {
      showToast({ title: 'Update failed', description: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout breadcrumbs={[{ label: portalLabel }, { label: 'Profile' }]}>
      <div className="stack-v" style={{ maxWidth: 680 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Profile Settings</h1>
            <p className="page-subtitle">Manage your campus display details and role credentials.</p>
          </div>
        </div>

        <div className="card stack-v" style={{ gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <Avatar name={user.name} size="lg" />
            <div>
              <div style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>{user.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
                {user.email}
              </div>
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <StatusBadge status="Active" label={`Role: ${portalLabel}`} />
                {user.role === USER_ROLES.ORGANIZER && (
                  <StatusBadge
                    status={user.organizerApproved ? 'Approved' : 'Pending'}
                    label={user.organizerApproved ? 'Organizer Approved' : 'Approval Pending'}
                  />
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="stack-v" style={{ gap: 16 }}>
            <FormInput
              label="Full Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FormInput
              label="Campus Email"
              value={user.email}
              disabled
              hint="Email identifiers are managed by university directory administration."
            />
            <FormInput
              label="Department / Program"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
            <FormInput
              label="Society / Organization"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
