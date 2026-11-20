import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CalendarDays, CalendarPlus, ChevronRight, Users } from 'lucide-react';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { api, subscribeStore } from '../../services/api.js';
import { formatShortDate } from '../../utils/formatters.js';
import { ChartCard, DashboardCard } from '../ui/DashboardCards.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../ui/FeedbackStates.jsx';
import { CustomSelect } from '../ui/FormControls.jsx';
import { Tabs } from '../ui/SearchFilterPagination.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

const TREND_WINDOW_TABS = [
  { key: '7d', label: '7 Days' },
  { key: '14d', label: '14 Days' },
  { key: 'all', label: 'All Time' },
];

const DEMOGRAPHIC_TABS = [
  { key: 'department', label: 'Departments' },
  { key: 'cohort', label: 'Batch Cohorts' },
];

const COHORT_PATTERN_IDS = ['anlCohort0', 'anlCohort1', 'anlCohort2', 'anlCohort3'];
const COHORT_LEGEND_TYPES = ['circle', 'diamond', 'triangle', 'square'];

function toLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDayShort(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function extractBatchLabel(studentId) {
  const match = String(studentId || '').match(/(20\d{2})/);
  return match ? `Batch ${match[1]}` : 'Faculty / Other';
}

function shortenLabel(text, max = 18) {
  const str = String(text || '');
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function AnalyticsTooltip({ active, payload, label, tokens, unit = '' }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      className="analytics-tooltip"
      style={{
        backgroundColor: tokens.tooltipBg,
        border: `1px solid ${tokens.tooltipBorder}`,
        color: tokens.tooltipText,
      }}
    >
      <div className="analytics-tooltip-title">{label || payload[0]?.payload?.fullName || payload[0]?.name}</div>
      <div className="analytics-tooltip-list">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="analytics-tooltip-row">
            <span className="analytics-tooltip-name">{entry.name}</span>
            <strong className="tabular-nums">
              {entry.value}
              {unit}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsDashboard({
  organizerId,
  events: propEvents,
  registrations: propRegistrations,
  loading: propLoading,
  error: propError,
  onRetry: propOnRetry,
}) {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const targetOrganizerId = organizerId || user?.id;
  const isControlled = propEvents !== undefined && propRegistrations !== undefined;

  const [fetchedEvents, setFetchedEvents] = useState([]);
  const [fetchedRegs, setFetchedRegs] = useState([]);
  const [internalLoading, setInternalLoading] = useState(!isControlled);
  const [internalError, setInternalError] = useState('');

  const [trendWindow, setTrendWindow] = useState('7d');
  const [eventFilter, setEventFilter] = useState('');
  const [demographicMode, setDemographicMode] = useState('department');

  const loadAnalyticsData = useCallback(
    async (silent = false) => {
      if (isControlled || !targetOrganizerId) return;
      if (!silent) {
        setInternalLoading(true);
        setInternalError('');
      }
      try {
        const [evList, regList] = await Promise.all([
          api.getOrganizerEvents(targetOrganizerId),
          api.getOrganizerRegistrations(targetOrganizerId),
        ]);
        setFetchedEvents(evList);
        setFetchedRegs(regList);
      } catch (err) {
        if (!silent) setInternalError(err.message || 'Could not load organizer analytics.');
      } finally {
        if (!silent) setInternalLoading(false);
      }
    },
    [isControlled, targetOrganizerId]
  );

  useEffect(() => {
    if (isControlled) return undefined;
    loadAnalyticsData(false);
    return subscribeStore(() => {
      loadAnalyticsData(true);
    });
  }, [isControlled, loadAnalyticsData]);

  const events = isControlled ? propEvents : fetchedEvents;
  const registrations = isControlled ? propRegistrations : fetchedRegs;
  const loading = isControlled ? Boolean(propLoading) : internalLoading;
  const error = isControlled ? propError || '' : internalError;
  const handleRetry = propOnRetry || (() => loadAnalyticsData(false));

  const eventOptions = useMemo(() => {
    const seen = new Set();
    return events
      .filter((ev) => ev && !seen.has(ev.id) && seen.add(ev.id))
      .map((ev) => ({ value: ev.id, label: ev.title }));
  }, [events]);

  const scopedRegistrations = useMemo(() => {
    if (!eventFilter) return registrations;
    return registrations.filter((r) => r.eventId === eventFilter);
  }, [registrations, eventFilter]);

  const scopedEvents = useMemo(() => {
    if (!eventFilter) return events;
    return events.filter((e) => e.id === eventFilter);
  }, [events, eventFilter]);

  // 1. Registration Trends Series (Approved vs Pending vs Other + Cumulative)
  const trendData = useMemo(() => {
    const valid = scopedRegistrations
      .map((reg) => {
        const dt = new Date(reg.createdAt);
        return Number.isNaN(dt.getTime()) ? null : { reg, dt };
      })
      .filter(Boolean);

    if (trendWindow === 'all') {
      const byDay = new Map();
      valid.forEach(({ reg, dt }) => {
        const key = toLocalDateKey(dt);
        if (!byDay.has(key)) {
          byDay.set(key, {
            dateKey: key,
            label: formatDayShort(dt),
            approved: 0,
            pending: 0,
            other: 0,
            total: 0,
          });
        }
        const b = byDay.get(key);
        b.total += 1;
        if (reg.status === REG_STATUS.APPROVED) b.approved += 1;
        else if (reg.status === REG_STATUS.PENDING) b.pending += 1;
        else b.other += 1;
      });
      const sorted = Array.from(byDay.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
      let running = 0;
      return sorted.map((row) => {
        running += row.total;
        return { ...row, cumulative: running };
      });
    }

    const spanDays = trendWindow === '14d' ? 14 : 7;
    const now = new Date();
    let anchorEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const windowStart = new Date(
      anchorEnd.getFullYear(),
      anchorEnd.getMonth(),
      anchorEnd.getDate() - (spanDays - 1)
    );

    const hasInWindow = valid.some(({ dt }) => dt >= windowStart);
    if (!hasInWindow && valid.length > 0) {
      const latest = valid.reduce((max, item) => (item.dt > max ? item.dt : max), valid[0].dt);
      anchorEnd = new Date(latest.getFullYear(), latest.getMonth(), latest.getDate());
    }

    const buckets = [];
    const bucketMap = new Map();
    for (let offset = spanDays - 1; offset >= 0; offset -= 1) {
      const d = new Date(anchorEnd.getFullYear(), anchorEnd.getMonth(), anchorEnd.getDate() - offset);
      const key = toLocalDateKey(d);
      const row = {
        dateKey: key,
        label: formatDayShort(d),
        approved: 0,
        pending: 0,
        other: 0,
        total: 0,
      };
      buckets.push(row);
      bucketMap.set(key, row);
    }

    valid.forEach(({ reg, dt }) => {
      const key = toLocalDateKey(dt);
      const row = bucketMap.get(key);
      if (!row) return;
      row.total += 1;
      if (reg.status === REG_STATUS.APPROVED) row.approved += 1;
      else if (reg.status === REG_STATUS.PENDING) row.pending += 1;
      else row.other += 1;
    });

    let running = 0;
    return buckets.map((row) => {
      running += row.total;
      return { ...row, cumulative: running };
    });
  }, [scopedRegistrations, trendWindow]);

  // 2. Attendee Demographics (Department & Batch Cohort)
  const demographics = useMemo(() => {
    const deptMap = new Map();
    const cohortMap = new Map();
    const uniqueUsers = new Set();

    scopedRegistrations.forEach((reg) => {
      const uid = reg.user?.id || reg.userId;
      if (uid) uniqueUsers.add(uid);

      const deptName = reg.user?.department || 'General Studies';
      const existingDept = deptMap.get(deptName) || {
        fullName: deptName,
        name: shortenLabel(deptName.replace(/^BS\s+/i, '').replace(/^BBA\s+/i, 'BBA '), 20),
        registrations: 0,
        present: 0,
        userIds: new Set(),
      };
      existingDept.registrations += 1;
      if (uid) existingDept.userIds.add(uid);
      if (reg.status === REG_STATUS.APPROVED && reg.attendance === ATTENDANCE_STATUS.PRESENT) {
        existingDept.present += 1;
      }
      deptMap.set(deptName, existingDept);

      const batch = extractBatchLabel(reg.user?.studentId);
      const existingCohort = cohortMap.get(batch) || { name: batch, value: 0 };
      existingCohort.value += 1;
      cohortMap.set(batch, existingCohort);
    });

    const totalRegs = scopedRegistrations.length;
    const byDepartment = Array.from(deptMap.values())
      .map((d) => ({
        fullName: d.fullName,
        name: d.name,
        registrations: d.registrations,
        uniqueAttendees: d.userIds.size,
        present: d.present,
        sharePct: totalRegs > 0 ? Math.round((d.registrations / totalRegs) * 100) : 0,
      }))
      .sort((a, b) => b.registrations - a.registrations || a.fullName.localeCompare(b.fullName));

    const byCohort = Array.from(cohortMap.values()).sort(
      (a, b) => b.value - a.value || a.name.localeCompare(b.name)
    );

    return {
      byDepartment,
      byCohort,
      uniqueAttendeeCount: uniqueUsers.size,
      departmentCount: byDepartment.length,
    };
  }, [scopedRegistrations]);

  // 3. Event Performance Breakdown
  const eventPerformance = useMemo(() => {
    return scopedEvents.map((ev) => {
      const evRegs = registrations.filter((r) => r.eventId === ev.id);
      const approved = evRegs.filter((r) => r.status === REG_STATUS.APPROVED).length;
      const pending = evRegs.filter((r) => r.status === REG_STATUS.PENDING).length;
      const present = evRegs.filter(
        (r) => r.status === REG_STATUS.APPROVED && r.attendance === ATTENDANCE_STATUS.PRESENT
      ).length;
      const fillRate = ev.seatLimit > 0 ? Math.min(100, Math.round((ev.seatsUsed / ev.seatLimit) * 100)) : 0;
      const attendanceRate = approved > 0 ? Math.round((present / approved) * 100) : 0;

      return {
        id: ev.id,
        fullName: ev.title,
        name: shortenLabel(ev.title, 18),
        date: ev.date,
        venueName: ev.venueName,
        categoryName: ev.categoryName,
        status: ev.status,
        seatsUsed: ev.seatsUsed,
        seatLimit: ev.seatLimit,
        waitlistCount: ev.waitlistCount || 0,
        approved,
        pending,
        present,
        fillRate,
        attendanceRate,
      };
    });
  }, [scopedEvents, registrations]);

  const series = tokens.chartSeries;
  const tooltipStyle = {
    backgroundColor: tokens.tooltipBg,
    border: `1px solid ${tokens.tooltipBorder}`,
    borderRadius: 12,
    color: tokens.tooltipText,
  };

  if (loading) {
    return <LoadingSkeleton variant="table" count={5} />;
  }

  if (error) {
    return <ErrorState description={error} onRetry={handleRetry} />;
  }

  if (events.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No organizer analytics available yet"
        description="Create and publish an event to start tracking registration trends, Sukkur IBA attendee demographics, and seat performance."
        action={
          <Link to="/organizer/events/new" className="btn btn-primary btn-sm">
            <CalendarPlus size={15} aria-hidden="true" />
            <span>Create First Event</span>
          </Link>
        }
      />
    );
  }

  const trendTotal = trendData.reduce((sum, r) => sum + r.total, 0);
  const topDepartment = demographics.byDepartment[0];
  const topPerformingEvent = [...eventPerformance].sort((a, b) => b.fillRate - a.fillRate)[0];

  return (
    <div className="stack-v" aria-label="Organizer analytics dashboard">
      {/* Toolbar */}
      <div className="analytics-toolbar">
        <div className="analytics-toolbar-meta">
          <span className="tabular-nums">
            <strong>{scopedEvents.length}</strong> event{scopedEvents.length === 1 ? '' : 's'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            <strong>{scopedRegistrations.length}</strong> registration{scopedRegistrations.length === 1 ? '' : 's'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            <strong>{demographics.uniqueAttendeeCount}</strong> unique student{demographics.uniqueAttendeeCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className="analytics-toolbar-controls">
          {eventOptions.length > 0 && (
            <div style={{ minWidth: 200, maxWidth: 270 }}>
              <CustomSelect
                size="sm"
                aria-label="Filter analytics by event"
                leadingIcon={CalendarDays}
                placeholder="All Society Events"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                options={eventOptions}
                minMenuWidth={250}
              />
            </div>
          )}
          <Tabs
            tabs={TREND_WINDOW_TABS}
            activeKey={trendWindow}
            onChange={setTrendWindow}
            layoutId="analytics-trend-window-tabs"
          />
        </div>
      </div>

      {/* Registration Trend (Full-width primary visual) */}
      <DashboardCard
        title="Registration Velocity & Approval Pipeline"
        subtitle={`${trendTotal} registration${trendTotal === 1 ? '' : 's'} across ${trendWindow === 'all' ? 'full event history' : `the ${trendWindow === '14d' ? '14-day' : '7-day'} window`} · Approved vs. Pending inflow`}
      >
        {trendData.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No registrations in this filter"
            description="Select All Society Events or expand the time window to view sign-up activity."
          />
        ) : (
          <div style={{ width: '100%', height: 280, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 14, right: 16, left: -16, bottom: 4 }}>
                <defs>
                  <linearGradient id="anlApprovedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={series[0]} stopOpacity={0.34} />
                    <stop offset="95%" stopColor={series[0]} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="anlPendingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={series[1]} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={series[1]} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tokens.axisTick, fontSize: 11 }}
                  axisLine={{ stroke: tokens.gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tokens.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<AnalyticsTooltip tokens={tokens} />} />
                <Legend verticalAlign="top" height={32} />
                <Area
                  type="monotone"
                  dataKey="approved"
                  name="Approved"
                  stroke={series[0]}
                  strokeWidth={2.5}
                  fill="url(#anlApprovedFill)"
                  activeDot={{ r: 5, fill: series[0], stroke: tokens.bgCard, strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="pending"
                  name="Pending Review"
                  stroke={series[1]}
                  strokeWidth={2.1}
                  fill="url(#anlPendingFill)"
                  activeDot={{ r: 5, fill: series[1], stroke: tokens.bgCard, strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Daily Total"
                  stroke={series[2]}
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </DashboardCard>

      {/* Demographics & Event Performance Split */}
      <div className="grid-2">
        {/* Pillar 2: Attendee Demographics */}
        <DashboardCard
          title="Attendee Demographics"
          subtitle={
            topDepartment
              ? `Top department: ${topDepartment.fullName} (${topDepartment.sharePct}% of sign-ups)`
              : 'Breakdown by Sukkur IBA academic department and batch cohort'
          }
          action={
            <Tabs
              tabs={DEMOGRAPHIC_TABS}
              activeKey={demographicMode}
              onChange={setDemographicMode}
              layoutId="analytics-demographics-tabs"
            />
          }
        >
          {scopedRegistrations.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No attendee demographics yet"
              description="Student department and cohort distributions appear once attendees register."
            />
          ) : demographicMode === 'department' ? (
            <div style={{ width: '100%', height: 270, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={demographics.byDepartment}
                  layout="vertical"
                  margin={{ top: 8, right: 28, left: 6, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: tokens.axisTick, fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={126}
                    tick={{ fill: tokens.axisTick, fontSize: 11 }}
                  />
                  <Tooltip content={<AnalyticsTooltip tokens={tokens} />} />
                  <Bar
                    dataKey="registrations"
                    name="Registrations"
                    fill={series[1]}
                    radius={[0, 6, 6, 0]}
                    barSize={20}
                  >
                    <LabelList
                      dataKey="registrations"
                      position="right"
                      fill={tokens.axisTick}
                      fontSize={11}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ width: '100%', height: 270, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    <pattern id="anlCohort0" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[0]} />
                    </pattern>
                    <pattern id="anlCohort1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="8" height="8" fill={series[1]} />
                      <line x1="0" y1="0" x2="0" y2="8" stroke={tokens.tooltipBg} strokeWidth="2" strokeOpacity="0.35" />
                    </pattern>
                    <pattern id="anlCohort2" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[2]} />
                      <circle cx="4" cy="4" r="1.6" fill={tokens.tooltipBg} fillOpacity="0.4" />
                    </pattern>
                    <pattern id="anlCohort3" width="8" height="8" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill={series[3]} />
                      <path d="M0 4 H8 M4 0 V8" stroke={tokens.tooltipBg} strokeWidth="1.2" strokeOpacity="0.35" />
                    </pattern>
                  </defs>
                  <Pie
                    data={demographics.byCohort}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="47%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {demographics.byCohort.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={`url(#${COHORT_PATTERN_IDS[idx % COHORT_PATTERN_IDS.length]})`}
                        stroke={tokens.bgCard}
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <Legend
                    payload={demographics.byCohort.map((entry, idx) => ({
                      value: `${entry.name} (${entry.value})`,
                      type: COHORT_LEGEND_TYPES[idx % COHORT_LEGEND_TYPES.length],
                      color: series[idx % series.length],
                    }))}
                  />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: tokens.tooltipText }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardCard>

        {/* Pillar 3: Event Performance Chart */}
        <ChartCard
          title="Event Performance: Fill Rate vs. Turnout"
          subtitle={
            topPerformingEvent
              ? `Highest demand: ${shortenLabel(topPerformingEvent.fullName, 26)} (${topPerformingEvent.fillRate}% filled)`
              : 'Seat utilization (%) compared with verified attendance rate (%)'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={eventPerformance.slice(0, 6)}
              margin={{ top: 18, right: 16, left: -12, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} />
              <XAxis dataKey="name" tick={{ fill: tokens.axisTick, fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: tokens.axisTick, fontSize: 11 }} />
              <Tooltip content={<AnalyticsTooltip tokens={tokens} unit="%" />} />
              <Legend verticalAlign="top" height={30} />
              <Bar
                dataKey="fillRate"
                name="Seat Fill Rate"
                fill={series[0]}
                radius={[6, 6, 0, 0]}
                barSize={24}
              >
                <LabelList
                  dataKey="fillRate"
                  position="top"
                  formatter={(v) => `${v}%`}
                  fill={tokens.axisTick}
                  fontSize={11}
                />
              </Bar>
              <Line
                type="monotone"
                dataKey="attendanceRate"
                name="Attendance Turnout"
                stroke={series[1]}
                strokeWidth={2.5}
                dot={{ r: 4, fill: series[1], stroke: tokens.bgCard, strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Event Performance Breakdown Table */}
      <DashboardCard
        title="Event Performance Scorecard"
        subtitle="Capacity utilization, waitlist demand, and verified check-in turnout per event"
      >
        <div className="analytics-perf-list">
          {eventPerformance.map((ev) => (
            <Link key={ev.id} to={`/organizer/events/${ev.id}`} className="analytics-perf-row">
              <div className="analytics-perf-main">
                <div className="analytics-perf-title">{ev.fullName}</div>
                <div className="analytics-perf-meta tabular-nums">
                  <span>{ev.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDate(ev.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.venueName}</span>
                </div>
              </div>

              <div className="analytics-perf-metrics tabular-nums">
                <div className="analytics-perf-stat">
                  <span className="analytics-perf-stat-label">Seats</span>
                  <strong>
                    {ev.seatsUsed}/{ev.seatLimit}
                  </strong>
                </div>
                <div className="analytics-perf-stat">
                  <span className="analytics-perf-stat-label">Fill Rate</span>
                  <strong>{ev.fillRate}%</strong>
                </div>
                <div className="analytics-perf-stat">
                  <span className="analytics-perf-stat-label">Present</span>
                  <strong>
                    {ev.present}/{ev.approved}
                  </strong>
                </div>
                {ev.waitlistCount > 0 && (
                  <div className="analytics-perf-stat">
                    <span className="analytics-perf-stat-label">Waitlist</span>
                    <strong>{ev.waitlistCount}</strong>
                  </div>
                )}
                <StatusBadge status={ev.status} />
                <ChevronRight size={16} className="analytics-perf-chevron" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </DashboardCard>
    </div>
  );
}

export default AnalyticsDashboard;
