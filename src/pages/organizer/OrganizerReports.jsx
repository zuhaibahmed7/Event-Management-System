import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Download, Gauge, Ticket, UserCheck } from 'lucide-react';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { downloadCsvFile } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { AnalyticsDashboard } from '../../components/organizer/AnalyticsDashboard.jsx';
import { StatCard } from '../../components/ui/DashboardCards.jsx';

export default function OrganizerReports() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(
    async (silent = false) => {
      if (!user?.id) return;
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [evList, regList] = await Promise.all([
          api.getOrganizerEvents(user.id),
          api.getOrganizerRegistrations(user.id),
        ]);
        setEvents(evList);
        setRegs(regList);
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
    [user?.id]
  );

  useEffect(() => {
    loadReports(false);
    return subscribeStore(() => loadReports(true));
  }, [loadReports]);

  const approvedCount = regs.filter((r) => r.status === REG_STATUS.APPROVED).length;
  const presentCount = regs.filter(
    (r) => r.status === REG_STATUS.APPROVED && r.attendance === ATTENDANCE_STATUS.PRESENT
  ).length;
  const attendanceRate = approvedCount > 0 ? Math.round((presentCount / approvedCount) * 100) : 0;

  const totalSeats = events.reduce((acc, e) => acc + e.seatLimit, 0);
  const totalUsed = events.reduce((acc, e) => acc + e.seatsUsed, 0);
  const avgFillRate = totalSeats > 0 ? Math.round((totalUsed / totalSeats) * 100) : 0;

  const handleExportSummary = async () => {
    const firstEvent = events[0];
    if (!firstEvent) return;
    try {
      const csv = await api.generateParticipantCsv(firstEvent.id);
      downloadCsvFile('organizer-participants-report.csv', csv);
      showToast({
        title: 'CSV report downloaded',
        description: `Exported participants for ${firstEvent.title}.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Export failed',
        description: err?.message || 'Unable to generate participant CSV.',
        type: 'error',
      });
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'Reports & Analytics' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Reports &amp; Analytics</h1>
            <p className="page-subtitle">
              Real-time registration trends, Sukkur IBA attendee demographics, and event performance.
            </p>
          </div>
          {events.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={handleExportSummary}>
              <Download size={16} aria-hidden="true" />
              <span>Download Latest Event CSV</span>
            </button>
          )}
        </div>

        <div className="grid-stats">
          <StatCard label="Hosted Events" value={events.length} icon={CalendarDays} />
          <StatCard label="Total Registrations" value={regs.length} icon={Ticket} />
          <StatCard label="Seat Fill Rate" value={avgFillRate} suffix="%" icon={Gauge} />
          <StatCard label="Attendance Rate" value={attendanceRate} suffix="%" icon={UserCheck} />
        </div>

        <AnalyticsDashboard
          events={events}
          registrations={regs}
          loading={loading}
          error={error}
          onRetry={() => loadReports(false)}
        />
      </div>
    </DashboardLayout>
  );
}
