import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Download, QrCode, UserCheck, UserX, Users } from 'lucide-react';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { downloadCsvFile, formatDate, formatTimeRange } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { StatCard } from '../../components/ui/DashboardCards.jsx';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';
import { SelectField } from '../../components/ui/FormControls.jsx';
import { QrCheckInScanner } from '../../components/ui/QrCheckInScanner.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export default function OrganizerAttendance() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '';

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(true);

  const loadEventsAndRegs = useCallback(
    async (eventIdOverride, silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const evList = await api.getOrganizerEvents(user.id);
        setEvents(evList);
        const targetId =
          eventIdOverride ||
          selectedEventId ||
          evList.find((e) => e.hasStarted)?.id ||
          evList[0]?.id ||
          '';
        setSelectedEventId(targetId);
        if (targetId) {
          const list = await api.getEventRegistrations(targetId);
          setRegs(list.filter((r) => r.status === REG_STATUS.APPROVED));
        } else {
          setRegs([]);
        }
      } catch (err) {
        if (!silent) setError(err.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user.id, selectedEventId]
  );

  useEffect(() => {
    loadEventsAndRegs(initialEventId);
  }, [user.id, initialEventId]);

  useEffect(() => {
    return subscribeStore(() => {
      if (selectedEventId) {
        api.getEventRegistrations(selectedEventId).then((list) => {
          setRegs(list.filter((r) => r.status === REG_STATUS.APPROVED));
        });
      }
    });
  }, [selectedEventId]);

  const handleSelectEvent = async (nextId) => {
    setSelectedEventId(nextId);
    setLoading(true);
    setError('');
    try {
      const list = await api.getEventRegistrations(nextId);
      setRegs(list.filter((r) => r.status === REG_STATUS.APPROVED));
    } catch (err) {
      setError(err.message || 'Could not load attendance records.');
    } finally {
      setLoading(false);
    }
  };

  const selectedEvent = events.find((e) => e.id === selectedEventId) || null;

  const handleMark = async (reg, status) => {
    setBusyId(reg.id);
    try {
      await api.markAttendance(user, reg.id, status);
      showToast({
        title: `Marked ${status}`,
        description: `${reg.user?.name} (${reg.reference})`,
        type: 'success',
      });
      await handleSelectEvent(selectedEventId);
    } catch (err) {
      showToast({ title: 'Cannot mark attendance', description: err.message, type: 'warning' });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedEvent) return;
    try {
      const csv = await api.generateParticipantCsv(selectedEvent.id);
      downloadCsvFile(
        `${selectedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-attendance.csv`,
        csv
      );
      showToast({
        title: 'Attendance CSV downloaded',
        description: 'Includes Name, Email, Registration Status, and Attendance.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Export failed',
        description: err.message || 'Could not export participant CSV.',
        type: 'error',
      });
    }
  };

  const presentCount = regs.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length;
  const absentCount = regs.filter((r) => r.attendance === ATTENDANCE_STATUS.ABSENT).length;
  const unmarkedCount = regs.filter((r) => r.attendance === ATTENDANCE_STATUS.UNMARKED).length;

  const columns = [
    {
      key: 'reference',
      label: 'Reference',
      render: (r) => <span className="mono">{r.reference}</span>,
    },
    {
      key: 'name',
      label: 'Approved Attendee',
      sortable: true,
      sortValue: (r) => r.user?.name || '',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.user?.name}</div>
          <div style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
            {r.user?.email}
          </div>
        </div>
      ),
    },
    {
      key: 'attendance',
      label: 'Attendance',
      sortable: true,
      render: (r) => <StatusBadge status={r.attendance} />,
    },
    {
      key: 'actions',
      label: 'Mark Attendance',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${r.attendance === ATTENDANCE_STATUS.PRESENT ? 'btn-success' : 'btn-secondary'}`}
            disabled={!selectedEvent?.hasStarted || busyId === r.id}
            onClick={() => handleMark(r, ATTENDANCE_STATUS.PRESENT)}
          >
            <UserCheck size={14} aria-hidden="true" />
            <span>Present</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${r.attendance === ATTENDANCE_STATUS.ABSENT ? 'btn-danger' : 'btn-ghost'}`}
            disabled={!selectedEvent?.hasStarted || busyId === r.id}
            onClick={() => handleMark(r, ATTENDANCE_STATUS.ABSENT)}
          >
            <UserX size={14} aria-hidden="true" />
            <span>Absent</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'Attendance' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Attendance & QR Check-In</h1>
            <p className="page-subtitle">
              Scan attendee QR passes or mark Present/Absent once the event start time is reached.
            </p>
          </div>
          {selectedEvent && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn ${scannerOpen ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => setScannerOpen((open) => !open)}
              >
                <QrCode size={16} aria-hidden="true" />
                <span>{scannerOpen ? 'Hide QR Scanner' : 'Open QR Scanner'}</span>
              </button>
              <button type="button" className="btn btn-primary" onClick={handleExportCsv}>
                <Download size={16} aria-hidden="true" />
                <span>Export Participant CSV</span>
              </button>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 'var(--space-5)' }}>
          <SelectField
            label="Select Event"
            value={selectedEventId}
            onChange={(e) => handleSelectEvent(e.target.value)}
            options={events.map((e) => ({
              value: e.id,
              label: `${e.title} (${formatDate(e.date)} · ${e.startTime})`,
            }))}
          />
        </div>

        {selectedEvent && scannerOpen && (
          <QrCheckInScanner
            event={selectedEvent}
            organizerUser={user}
            approvedCount={regs.length}
            presentCount={presentCount}
            onCheckedIn={(reg) => {
              showToast({
                title: `Checked in ${reg.reference}`,
                description: `${reg.user?.name} marked Present.`,
                type: 'success',
              });
              loadEventsAndRegs(selectedEventId, true);
            }}
          />
        )}

        {selectedEvent && !scannerOpen && !selectedEvent.hasStarted && (
          <div className="alert-banner alert-banner--warning">
            <Clock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <strong>Attendance Locked Until Event Starts</strong>
              <p style={{ marginTop: 4 }}>
                Scheduled for {formatDate(selectedEvent.date)} at{' '}
                {formatTimeRange(selectedEvent.startTime, selectedEvent.endTime)}. Present/Absent
                toggles activate automatically when the event begins.
              </p>
            </div>
          </div>
        )}

        <div className="grid-stats">
          <StatCard label="Approved Attendees" value={regs.length} icon={Users} />
          <StatCard label="Present" value={presentCount} icon={UserCheck} />
          <StatCard label="Absent" value={absentCount} icon={UserX} />
          <StatCard label="Unmarked" value={unmarkedCount} icon={Clock} />
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={() => loadEventsAndRegs()} />
        ) : (
          <DataTable
            columns={columns}
            rows={regs}
            emptyTitle="No approved attendees for this event"
            emptyDescription="Attendance can only be recorded for Approved registrations."
          />
        )}
      </div>
    </DashboardLayout>
  );
}
