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
import { CalendarDays, Ticket, UserCheck, Users } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { api } from '../../services/api.js';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { ChartCard, StatCard } from '../../components/ui/DashboardCards.jsx';
import { ErrorState, LoadingSkeleton } from '../../components/ui/FeedbackStates.jsx';

const REG_PATTERN_IDS = ['admPie0', 'admPie1', 'admPie2', 'admPie3'];
const REG_LEGEND_TYPES = ['circle', 'diamond', 'triangle', 'square'];

export default function AdminReports() {
  const { tokens } = useTheme();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rep = await api.getSystemReports();
      setReports(rep);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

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
        { label: 'Admin', to: '/admin' },
        { label: 'System Reports' },
      ]}
    >
      <div className="stack-v">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">System Reports</h1>
            <p className="page-subtitle">
              University-wide totals and engagement metrics computed directly from active records.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : error || !reports ? (
          <ErrorState description={error} onRetry={loadReports} />
        ) : (
          <>
            <div className="grid-stats">
              <StatCard label="Total Events" value={reports.totals.events} icon={CalendarDays} />
              <StatCard label="Total Registrations" value={reports.totals.registrations} icon={Ticket} />
              <StatCard label="Verified Present" value={reports.totals.presentCount} icon={UserCheck} />
              <StatCard label="Active Users" value={reports.totals.activeUsers} icon={Users} />
            </div>

            <div className="grid-2">
              <ChartCard
                title="Events & Active Registrations by Category"
                subtitle="Published and historical campus activity"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reports.eventsByCategory}
                    margin={{ top: 18, right: 14, left: -14, bottom: 10 }}
                  >
                    <defs>
                      <pattern id="admBarRegs" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="8" height="8" fill={series[1]} />
                        <line x1="0" y1="0" x2="0" y2="8" stroke={tokens.tooltipBg} strokeWidth="2" strokeOpacity="0.3" />
                      </pattern>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} />
                    <XAxis dataKey="name" tick={{ fill: tokens.axisTick, fontSize: 11 }} />
                    <YAxis tick={{ fill: tokens.axisTick, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: tokens.tooltipText }} />
                    <Legend />
                    <Bar
                      dataKey="events"
                      name="Events"
                      fill={series[0]}
                      legendType="square"
                      radius={[5, 5, 0, 0]}
                    >
                      <LabelList dataKey="events" position="top" fill={tokens.axisTick} fontSize={11} />
                    </Bar>
                    <Bar
                      dataKey="registrations"
                      name="Active Regs"
                      fill="url(#admBarRegs)"
                      legendType="diamond"
                      radius={[5, 5, 0, 0]}
                    >
                      <LabelList dataKey="registrations" position="top" fill={tokens.axisTick} fontSize={11} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Registrations Breakdown"
                subtitle="System-wide count across all four registration states"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>
                      <pattern id="admPie0" width="8" height="8" patternUnits="userSpaceOnUse">
                        <rect width="8" height="8" fill={series[0]} />
                      </pattern>
                      <pattern id="admPie1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="8" height="8" fill={series[1]} />
                        <line x1="0" y1="0" x2="0" y2="8" stroke={tokens.tooltipBg} strokeWidth="2" strokeOpacity="0.35" />
                      </pattern>
                      <pattern id="admPie2" width="8" height="8" patternUnits="userSpaceOnUse">
                        <rect width="8" height="8" fill={series[2]} />
                        <circle cx="4" cy="4" r="1.6" fill={tokens.tooltipBg} fillOpacity="0.4" />
                      </pattern>
                      <pattern id="admPie3" width="8" height="8" patternUnits="userSpaceOnUse">
                        <rect width="8" height="8" fill={series[3]} />
                        <path d="M0 4 H8 M4 0 V8" stroke={tokens.tooltipBg} strokeWidth="1.2" strokeOpacity="0.35" />
                      </pattern>
                    </defs>
                    <Pie
                      data={reports.regsByStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="48%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={4}
                      label={({ status, count }) => (count > 0 ? `${status}: ${count}` : '')}
                      labelLine={false}
                    >
                      {reports.regsByStatus.map((entry, idx) => (
                        <Cell
                          key={entry.status}
                          fill={`url(#${REG_PATTERN_IDS[idx % REG_PATTERN_IDS.length]})`}
                          stroke={tokens.bgCard}
                          strokeWidth={1.5}
                        />
                      ))}
                    </Pie>
                    <Legend
                      payload={reports.regsByStatus.map((entry, idx) => ({
                        value: `${entry.status} (${entry.count})`,
                        type: REG_LEGEND_TYPES[idx % REG_LEGEND_TYPES.length],
                        color: series[idx % series.length],
                      }))}
                    />
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: tokens.tooltipText }} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
