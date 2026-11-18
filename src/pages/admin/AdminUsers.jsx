import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldOff, UserCheck } from 'lucide-react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { SelectField } from '../../components/ui/FormControls.jsx';
import { SearchBar } from '../../components/ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getAllUsers();
      setUsers(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleActive = async (target) => {
    setBusyId(target.id);
    try {
      const updated = await api.toggleUserActive(currentUser, target.id);
      showToast({
        title: updated.active ? 'Account activated' : 'Account deactivated',
        description: `${updated.name} (${updated.email})`,
        type: 'info',
      });
      await loadUsers();
    } catch (err) {
      showToast({ title: 'Action blocked', description: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.active) return false;
      if (statusFilter === 'inactive' && u.active) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.department} ${u.organization}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, query, roleFilter, statusFilter]);

  const columns = [
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>
            {r.name}{' '}
            {r.id === currentUser.id && (
              <span style={{ fontSize: 'var(--text-caption)', color: 'var(--accent-highlight)' }}>
                (You)
              </span>
            )}
          </div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.email}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (r) => (
        <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
          {r.role}
          {r.role === USER_ROLES.ORGANIZER && !r.organizerApproved ? ' (Pending)' : ''}
        </span>
      ),
    },
    {
      key: 'organization',
      label: 'Department / Society',
      render: (r) => (
        <div>
          <div>{r.organization}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.department}
          </div>
        </div>
      ),
    },
    {
      key: 'active',
      label: 'Status',
      sortable: true,
      sortValue: (r) => (r.active ? 1 : 0),
      render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'actions',
      label: 'Control',
      align: 'right',
      render: (r) => {
        const isSelf = r.id === currentUser.id;
        return (
          <button
            type="button"
            className={`btn btn-sm ${r.active ? 'btn-danger' : 'btn-success'}`}
            disabled={isSelf || busyId === r.id}
            title={isSelf ? 'Administrators cannot deactivate their own account' : undefined}
            onClick={() => handleToggleActive(r)}
          >
            {r.active ? <ShieldOff size={14} aria-hidden="true" /> : <UserCheck size={14} aria-hidden="true" />}
            <span>{isSelf ? 'Self protected' : r.active ? 'Deactivate' : 'Activate'}</span>
          </button>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Admin', to: '/admin' },
        { label: 'User Management' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">User Management</h1>
            <p className="page-subtitle">
              Search campus users, filter by role or status, and activate or deactivate accounts.
            </p>
          </div>
        </div>

        <div className="filter-panel">
          <div className="form-field">
            <span className="form-label">Search Users</span>
            <SearchBar value={query} onChange={setQuery} placeholder="Name, email, society..." />
          </div>
          <SelectField
            label="Role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            placeholder="All roles"
            options={[
              { value: USER_ROLES.ATTENDEE, label: 'Attendee' },
              { value: USER_ROLES.ORGANIZER, label: 'Organizer' },
              { value: USER_ROLES.ADMIN, label: 'Administrator' },
            ]}
          />
          <SelectField
            label="Account Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="All statuses"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={5} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadUsers} />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            emptyTitle="No matching users"
            emptyDescription="Adjust your search or role filters."
          />
        )}
      </div>
    </DashboardLayout>
  );
}
