import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { downloadCsvFile } from '../../utils/formatters.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ChartCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';

const PIE_PATTERN_IDS = ['orgPie0', 'orgPie1', 'orgPie2', 'orgPie3'];
const PIE_LEGEND_TYPES = ['circle', 'diamond', 'triangle', 'square'];

export default function OrganizerReports() {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [evList, regList] = await Promise.all([
        api.getOrganizerEvents(user.id),
        api.getOrganizerRegistrations(user.id),
      ]);
      setEvents(evList);
      setRegs(regList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const statusData = [
    { name: 'Approved', value: regs.filter((r) => r.status === REG_STATUS.APPROVED).length },
    { name: 'Pending', value: regs.filter((r) => r.status === REG_STATUS.PENDING).length },
    { name: 'Rejected', value: regs.filter((r) => r.status === REG_STATUS.REJECTED).length },
    { name: 'Cancelled', value: regs.filter((r) => r.status === REG_STATUS.CANCELLED).length },
  ];

  const fillRateData = events.slice(0, 6).map((e) => ({
    name: e.title.length > 18 ? `${e.title.slice(0, 18)}…` : e.title,
    fillRate: e.seatLimit > 0 ? Math.round((e.seatsUsed / e.seatLimit) * 100) : 0,
  }));

  const approvedCount = statusData[0].value;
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
    const csv = await api.generateParticipantCsv(firstEvent.id);
    downloadCsvFile('organizer-participants-report.csv', csv);
    showToast({
      title: 'CSV report downloaded',
      description: `Exported participants for ${firstEvent.title}.`,
      type: 'success',
    });
  };

  const series = tokens.chartSeries;
  const tooltipStyle = {
    backgroundColor: tokens.tooltipBg,
    border: `1px solid ${tokens.tooltipBorder}`,
    borderRadius: 12,
    color: tokens.tooltipText,
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Organizer', to: '/organizer' },
        { label: 'Reports' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Organizer Reports</h1>
            <p className="page-subtitle">
              Real-time analytics computed directly from your society registrations and attendance.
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
          <StatCard label="Hosted Events" value={events.length} />
          <StatCard label="Total Registrations" value={regs.length} />
          <StatCard label="Seat Fill Rate" value={avgFillRate} suffix="%" />
          <StatCard label="Attendance Rate" value={attendanceRate} suffix="%" />
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadReports} />
        ) : (
          <div className="grid-2">
            <ChartCard
              title="Registrations by Status"
              subtitle="Distribution across Approved, Pending, Rejected, and Cancelled"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    <pattern id="orgPie0" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[0]} />
                    </pattern>
                    <pattern id="orgPie1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="8" height="8" fill={series[1]} />
                      <line x1="0" y1="0" x2="0" y2="8" stroke={tokens.tooltipBg} strokeWidth="2" strokeOpacity="0.35" />
                    </pattern>
                    <pattern id="orgPie2" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[2]} />
                      <circle cx="4" cy="4" r="1.6" fill={tokens.tooltipBg} fillOpacity="0.4" />
                    </pattern>
                    <pattern id="orgPie3" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[3]} />
                      <path d="M0 4 H8 M4 0 V8" stroke={tokens.tooltipBg} strokeWidth="1.2" strokeOpacity="0.35" />
                    </pattern>
                  </defs>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                    label={({ name, value }) => (value > 0 ? `${name}: ${value}` : '')}
                    labelLine={false}
                  >
                    {statusData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={`url(#${PIE_PATTERN_IDS[idx % PIE_PATTERN_IDS.length]})`}
                        stroke={tokens.bgCard}
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <Legend
                    payload={statusData.map((entry, idx) => ({
                      value: `${entry.name} (${entry.value})`,
                      type: PIE_LEGEND_TYPES[idx % PIE_LEGEND_TYPES.length],
                      color: series[idx % series.length],
                    }))}
                  />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: tokens.tooltipText }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Seat Fill Rate by Event (%)"
              subtitle="Active Pending + Approved registrations divided by seat limit"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fillRateData} margin={{ top: 18, right: 16, left: -12, bottom: 10 }}>
                  <defs>
                    <pattern id="orgFillBar" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="10" height="10" fill={series[0]} />
                      <line x1="0" y1="0" x2="0" y2="10" stroke={tokens.tooltipBg} strokeWidth="2" strokeOpacity="0.22" />
                    </pattern>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} />
                  <XAxis dataKey="name" tick={{ fill: tokens.axisTick, fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: tokens.axisTick, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: tokens.tooltipText }} />
                  <Bar dataKey="fillRate" name="Fill Rate (%)" fill="url(#orgFillBar)" radius={[6, 6, 0, 0]}>
                    <LabelList
                      dataKey="fillRate"
                      position="top"
                      formatter={(v) => `${v}%`}
                      fill={tokens.axisTick}
                      fontSize={11}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
