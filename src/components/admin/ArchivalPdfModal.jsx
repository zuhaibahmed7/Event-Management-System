import React, { useState } from 'react';
import { FileDown, FileText } from 'lucide-react';
import { EVENT_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { exportAdminArchivePdf } from '../../utils/pdfExport.js';
import { DatePicker, FormInput, SelectField } from '../ui/FormControls.jsx';
import { Modal } from '../ui/Overlays.jsx';

const SCOPE_OPTIONS = [
  {
    value: 'full',
    label: 'Full System Archive (Audit Log & Event History)',
    hint: 'Recommended for official Sukkur IBA University record-keeping',
  },
  {
    value: 'audit',
    label: 'System Audit Log Only',
    hint: 'Immutable log of approvals, cancellations, and account changes',
  },
  {
    value: 'events',
    label: 'Campus Event History Only',
    hint: 'All campus events with schedules, venues, capacities, and attendance',
  },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Event Statuses' },
  { value: EVENT_STATUS.PUBLISHED, label: 'Published Events' },
  { value: EVENT_STATUS.COMPLETED, label: 'Completed Events' },
  { value: EVENT_STATUS.CANCELLED, label: 'Cancelled Events' },
  { value: EVENT_STATUS.DRAFT, label: 'Draft Events' },
];

export function ArchivalPdfModal({
  open,
  onClose,
  defaultScope = 'full',
  onExportComplete,
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [scope, setScope] = useState(defaultScope);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [archiveNote, setArchiveNote] = useState('');
  const [exporting, setExporting] = useState(false);

  const includeAudit = scope === 'full' || scope === 'audit';
  const includeEvents = scope === 'full' || scope === 'events';

  const handleExport = async (e) => {
    e.preventDefault();
    if (dateFrom && dateTo && dateFrom > dateTo) {
      showToast({
        title: 'Invalid date range',
        description: 'Start date must be on or before end date.',
        type: 'warning',
      });
      return;
    }

    setExporting(true);
    try {
      const scopeLabel =
        SCOPE_OPTIONS.find((opt) => opt.value === scope)?.label ||
        'System Audit Log & Event History';
      const data = await api.getArchivalExportData(user, {
        scopeLabel,
        note: archiveNote,
      });

      const result = exportAdminArchivePdf({
        data,
        includeAudit,
        includeEvents,
        statusFilter,
        dateFrom,
        dateTo,
        archiveNote,
      });

      showToast({
        title: 'Archival PDF downloaded',
        description: `Saved ${result.filename} (${result.pageCount} page${result.pageCount === 1 ? '' : 's'} · ${result.eventCount} events, ${result.auditCount} audit entries).`,
        type: 'success',
      });

      if (onExportComplete) {
        await onExportComplete(result);
      }
      onClose();
    } catch (err) {
      showToast({
        title: 'PDF export failed',
        description: err.message || 'Could not generate archival PDF.',
        type: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !exporting && onClose()}
      title="Export Official University PDF Archive"
    >
      <form onSubmit={handleExport} className="stack-v" style={{ gap: 16 }}>
        <div className="alert-banner alert-banner--info">
          <FileText size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Sukkur IBA University Record-Keeping</strong>
            <p style={{ marginTop: 4 }}>
              Generates a formatted A4 landscape PDF ledger with institutional headers, summary
              totals, event history, and immutable audit entries. This export is automatically logged
              in the system audit trail.
            </p>
          </div>
        </div>

        <SelectField
          label="Archive Scope"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          options={SCOPE_OPTIONS}
        />

        {includeEvents && (
          <SelectField
            label="Event History Status Filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_OPTIONS}
          />
        )}

        <div className="form-grid-2">
          <DatePicker
            label="From Date (Optional)"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <DatePicker
            label="To Date (Optional)"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>

        <FormInput
          label="Archival Note / Reference (Optional)"
          value={archiveNote}
          onChange={(e) => setArchiveNote(e.target.value)}
          placeholder="e.g. DSA Fall 2026 Governance Review & Semester Audit"
          hint="Printed on the official document header block."
        />

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={exporting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={exporting}>
            <FileDown size={16} aria-hidden="true" />
            <span>{exporting ? 'Generating PDF...' : 'Download PDF Archive'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
