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

export default function AdminCategories() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ id: null, name: '', description: '' });

  const loadCats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getCategories({ activeOnly: false });
      setCategories(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCats();
  }, [loadCats]);

  const openNew = () => {
    setForm({ id: null, name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setForm({ id: c.id, name: c.name, description: c.description });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await api.saveCategory(user, form);
      showToast({
        title: form.id ? 'Category updated' : 'Category created',
        description: saved.name,
        type: 'success',
      });
      setModalOpen(false);
      await loadCats();
    } catch (err) {
      showToast({ title: 'Save failed', description: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c) => {
    try {
      const updated = await api.toggleCategoryActive(user, c.id);
      showToast({
        title: updated.active ? 'Category reactivated' : 'Category deactivated',
        description: `${updated.name} — existing historical events remain intact.`,
        type: 'info',
      });
      await loadCats();
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: err.message || 'Could not update category status.',
        type: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Category',
      sortable: true,
      render: (r) => <strong>{r.name}</strong>,
    },
    {
      key: 'description',
      label: 'Description',
      render: (r) => <span style={{ color: 'var(--text-secondary)' }}>{r.description}</span>,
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
        { label: 'Categories' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Event Categories</h1>
            <p className="page-subtitle">
              Manage campus event classifications. Categories are deactivated, never deleted.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} aria-hidden="true" />
            <span>Add Category</span>
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadCats} />
        ) : (
          <DataTable columns={columns} rows={categories} emptyTitle="No categories configured" />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Category' : 'Add Event Category'}
      >
        <form onSubmit={handleSave} className="stack-v" style={{ gap: 14 }}>
          <FormInput
            label="Category Name"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Research Colloquium"
          />
          <FormInput
            label="Description"
            multiline
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Short summary shown to students and organizers..."
          />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
