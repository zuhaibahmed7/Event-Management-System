import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Power } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';
import { Modal } from '../../components/ui/Overlays.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function AdminVenues() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    id: null,
    name: '',
    building: '',
    capacity: 100,
    facilities: '',
  });

  const loadVenues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getVenues({ activeOnly: false });
      setVenues(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  const openNew = () => {
    setForm({ id: null, name: '', building: '', capacity: 100, facilities: '' });
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setForm({
      id: v.id,
      name: v.name,
      building: v.building,
      capacity: v.capacity,
      facilities: v.facilities,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await api.saveVenue(user, form);
      showToast({
        title: form.id ? 'Venue updated' : 'Venue added',
        description: `${saved.name} (Capacity: ${saved.capacity})`,
        type: 'success',
      });
      setModalOpen(false);
      await loadVenues();
    } catch (err) {
      showToast({ title: 'Save failed', description: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (v) => {
    try {
      const updated = await api.toggleVenueActive(user, v.id);
      showToast({
        title: updated.active ? 'Venue reactivated' : 'Venue deactivated',
        description: `${updated.name} — historical event records remain intact.`,
        type: 'info',
      });
      await loadVenues();
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: err.message || 'Could not update venue status.',
        type: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Venue',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.building}
          </div>
        </div>
      ),
    },
    {
      key: 'capacity',
      label: 'Capacity',
      sortable: true,
      numeric: true,
      render: (r) => <span className="tabular-nums">{r.capacity}</span>,
    },
    {
      key: 'facilities',
      label: 'Facilities',
      render: (r) => (
        <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-caption)' }}>
          {r.facilities}
        </span>
      ),
    },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(r)}>
            <Edit3 size={14} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${r.active ? 'btn-danger' : 'btn-success'}`}
            onClick={() => handleToggle(r)}
          >
            <Power size={14} aria-hidden="true" />
            <span>{r.active ? 'Deactivate' : 'Reactivate'}</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Admin', to: '/admin' },
        { label: 'Venues' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Campus Venues</h1>
            <p className="page-subtitle">
              Add or edit room capacities. Venues are deactivated rather than deleted to preserve history.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} aria-hidden="true" />
            <span>Add Venue</span>
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadVenues} />
        ) : (
          <DataTable columns={columns} rows={venues} emptyTitle="No venues configured" />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Venue' : 'Add Campus Venue'}
      >
        <form onSubmit={handleSave} className="stack-v" style={{ gap: 14 }}>
          <FormInput
            label="Venue Name"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Lecture Theatre C-101"
          />
          <FormInput
            label="Building"
            required
            value={form.building}
            onChange={(e) => setForm((p) => ({ ...p, building: e.target.value }))}
            placeholder="e.g. Academic Block C"
          />
          <FormInput
            label="Capacity"
            type="number"
            min={1}
            required
            value={form.capacity}
            onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
          />
          <FormInput
            label="Facilities"
            value={form.facilities}
            onChange={(e) => setForm((p) => ({ ...p, facilities: e.target.value }))}
            placeholder="Projector, Microphones, Accessibility Access"
          />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Venue'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
