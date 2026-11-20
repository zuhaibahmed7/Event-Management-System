import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Flame, TrendingUp } from 'lucide-react';
import { REG_STATUS } from '../../config/brand.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from './FeedbackStates.jsx';
import { CustomSelect } from './FormControls.jsx';
import { Tabs } from './SearchFilterPagination.jsx';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: REG_STATUS.APPROVED, label: 'Approved' },
  { key: REG_STATUS.PENDING, label: 'Pending' },
];

function toLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatHourShort(hour24) {
  const h = ((Number(hour24) % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

function formatHourWindow(hour24) {
  const start = formatHourShort(hour24);
  const end = formatHourShort((Number(hour24) + 1) % 24);
  return `${start} – ${end}`;
}

function formatDayTick(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatShortDay(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function TrendTooltip({ active, payload, tokens }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div
      className="reg-trend-tooltip"
      style={{
        backgroundColor: tokens.tooltipBg,
        border: `1px solid ${tokens.tooltipBorder}`,
        color: tokens.tooltipText,
      }}
    >
      <div className="reg-trend-tooltip-date">
        <span>{row.fullLabel}</span>
        {row.isPeakDay && <span className="reg-trend-tooltip-peak">Peak Day</span>}
      </div>
      <div className="reg-trend-tooltip-rows">
        <div className="reg-trend-tooltip-row">
          <span>Total registrations</span>
          <strong className="tabular-nums">{row.total}</strong>
        </div>
        <div className="reg-trend-tooltip-row">
          <span>During peak hours</span>
          <strong className="tabular-nums">{row.peakWindowCount}</strong>
        </div>
        <div className="reg-trend-tooltip-row">
          <span>Busiest hour</span>
          <strong className="tabular-nums">
            {row.topHour !== null
              ? `${formatHourWindow(row.topHour)} (${row.topHourCount})`
              : 'No activity'}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function DashboardWidget({
  registrations = [],
  events = [],
  loading = false,
  error = '',
  onRetry,
  title = '7-Day Registration Trend',
  subtitle,
}) {
  const { tokens } = useTheme();
  const [eventFilter, setEventFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const eventOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    events.forEach((ev) => {
      if (ev && !seen.has(ev.id)) {
        seen.add(ev.id);
        list.push({ value: ev.id, label: ev.title });
      }
    });
    return list;
  }, [events]);

  const analytics = useMemo(() => {
    const filtered = registrations.filter((reg) => {
      if (!reg || !reg.createdAt) return false;
      if (eventFilter && reg.eventId !== eventFilter) return false;
      if (statusFilter !== 'all' && reg.status !== statusFilter) return false;
      return true;
    });

    const today = new Date();
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const parseCreated = (iso) => {
      const dt = new Date(iso);
      return Number.isNaN(dt.getTime()) ? null : dt;
    };

    // Anchor 7-day window to today unless filtered set has activity only in an earlier window
    let anchorEnd = todayEnd;
    let usingHistoricalWindow = false;
    const sevenDaysAgoStart = new Date(
      todayEnd.getFullYear(),
      todayEnd.getMonth(),
      todayEnd.getDate() - 6
    );

    const parsedRegs = filtered
      .map((r) => ({ reg: r, dt: parseCreated(r.createdAt) }))
      .filter((item) => item.dt !== null);

    const hasRecentRegs = parsedRegs.some((item) => item.dt >= sevenDaysAgoStart);
    if (!hasRecentRegs && parsedRegs.length > 0) {
      const latestDt = parsedRegs.reduce(
        (max, item) => (item.dt > max ? item.dt : max),
        parsedRegs[0].dt
      );
      anchorEnd = new Date(latestDt.getFullYear(), latestDt.getMonth(), latestDt.getDate());
      usingHistoricalWindow = true;
    }

    const days = [];
    const dayMap = new Map();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(anchorEnd.getFullYear(), anchorEnd.getMonth(), anchorEnd.getDate() - offset);
      const key = toLocalDateKey(d);
      const bucket = {
        dateKey: key,
        shortLabel: formatShortDay(d),
        fullLabel: formatDayTick(d),
        total: 0,
        peakWindowCount: 0,
        hourCounts: new Map(),
        topHour: null,
        topHourCount: 0,
        isPeakDay: false,
      };
      days.push(bucket);
      dayMap.set(key, bucket);
    }

    const windowHourCounts = new Array(24).fill(0);
    let totalInWindow = 0;

    parsedRegs.forEach(({ dt }) => {
      const key = toLocalDateKey(dt);
      const dayBucket = dayMap.get(key);
      if (!dayBucket) return;
      const hr = dt.getHours();
      dayBucket.total += 1;
      dayBucket.hourCounts.set(hr, (dayBucket.hourCounts.get(hr) || 0) + 1);
      windowHourCounts[hr] += 1;
      totalInWindow += 1;
    });

    const maxHourCount = Math.max(...windowHourCounts, 0);
    const peakHourThreshold = maxHourCount > 0 ? Math.max(1, Math.ceil(maxHourCount * 0.7)) : 0;
    const peakHourSet = new Set();
    if (maxHourCount > 0) {
      windowHourCounts.forEach((cnt, hr) => {
        if (cnt >= peakHourThreshold) {
          peakHourSet.add(hr);
        }
      });
    }

    let peakDay = null;
    days.forEach((dayBucket) => {
      let topHr = null;
      let topCnt = 0;
      dayBucket.hourCounts.forEach((cnt, hr) => {
        if (peakHourSet.has(hr)) {
          dayBucket.peakWindowCount += cnt;
        }
        if (cnt > topCnt || (cnt === topCnt && topHr !== null && hr < topHr)) {
          topCnt = cnt;
          topHr = hr;
        }
      });
      dayBucket.topHour = topHr;
      dayBucket.topHourCount = topCnt;
      if (!peakDay || dayBucket.total > peakDay.total) {
        peakDay = dayBucket;
      }
    });

    if (peakDay && peakDay.total > 0) {
      peakDay.isPeakDay = true;
    } else {
      peakDay = null;
    }

    const topHours = windowHourCounts
      .map((count, hour) => ({
        hour,
        label: formatHourWindow(hour),
        shortLabel: formatHourShort(hour),
        count,
        sharePct: totalInWindow > 0 ? Math.round((count / totalInWindow) * 100) : 0,
        isPrimaryPeak: maxHourCount > 0 && count === maxHourCount,
        isPeakTier: maxHourCount > 0 && count >= peakHourThreshold,
      }))
      .filter((slot) => slot.count > 0)
      .sort((a, b) => b.count - a.count || a.hour - b.hour)
      .slice(0, 4);

    const primaryPeakSlot = topHours[0] || null;
    const peakHoursTotal = windowHourCounts.reduce(
      (sum, cnt, hr) => (peakHourSet.has(hr) ? sum + cnt : sum),
      0
    );
    const peakHoursShare =
      totalInWindow > 0 ? Math.round((peakHoursTotal / totalInWindow) * 100) : 0;
    const dailyAvg = totalInWindow > 0 ? Number((totalInWindow / 7).toFixed(1)) : 0;

    return {
      series: days,
      totalInWindow,
      dailyAvg,
      peakDay,
      topHours,
      primaryPeakSlot,
      peakHoursShare,
      maxHourCount,
      windowLabel:
        days.length === 7 ? `${days[0].shortLabel} – ${days[6].shortLabel}` : 'Last 7 days',
      usingHistoricalWindow,
      totalFilteredRegs: parsedRegs.length,
    };
  }, [registrations, eventFilter, statusFilter]);

  const seriesColors = tokens.chartSeries;
  const primaryStroke = seriesColors[0];
  const peakWindowStroke = seriesColors[1];

  const resolvedSubtitle =
    subtitle ||
    (analytics.usingHistoricalWindow
      ? `Most recent 7-day registration window (${analytics.windowLabel}) · Peak hours highlighted`
      : `Daily registration volume and peak activity hours · ${analytics.windowLabel}`);

  const renderPrimaryDot = (props) => {
    const { cx, cy, payload, index } = props;
    if (cx === undefined || cy === undefined || !payload) return null;
    if (payload.isPeakDay) {
      return (
        <g key={`peak-dot-${index}`}>
          <circle
            cx={cx}
            cy={cy}
            r={9}
            fill={primaryStroke}
            fillOpacity={0.22}
          />
          <circle
            cx={cx}
            cy={cy}
            r={5}
            fill={primaryStroke}
            stroke={tokens.bgCard}
            strokeWidth={2}
          />
        </g>
      );
    }
    return (
      <circle
        key={`dot-${index}`}
        cx={cx}
        cy={cy}
        r={3.5}
        fill={primaryStroke}
        stroke={tokens.bgCard}
        strokeWidth={1.5}
      />
    );
  };

  return (
    <section className="dashboard-card reg-trend-widget" aria-label="7-day registration trend widget">
      <div className="dashboard-card-header">
        <div>
          <h2 className="dashboard-card-title">{title}</h2>
          <p className="dashboard-card-subtitle">{resolvedSubtitle}</p>
        </div>

        <div className="reg-trend-controls">
          {eventOptions.length > 0 && (
            <div className="reg-trend-event-select">
              <CustomSelect
                size="sm"
                aria-label="Filter trend by event"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                placeholder="All Events"
                options={eventOptions}
                minMenuWidth={240}
              />
            </div>
          )}
          <Tabs
            tabs={STATUS_TABS}
            activeKey={statusFilter}
            onChange={setStatusFilter}
            layoutId="organizer-reg-trend-status"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={onRetry} />
      ) : analytics.totalInWindow === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No registrations in this 7-day filter"
          description="Try switching the status tab or selecting All Events to inspect campus sign-up velocity."
          action={
            (eventFilter || statusFilter !== 'all') && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  setEventFilter('');
                  setStatusFilter('all');
                }}
              >
                Reset widget filters
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="reg-trend-summary">
            <div className="reg-trend-metric">
              <span className="reg-trend-metric-label">7-Day Volume</span>
              <div className="reg-trend-metric-val tabular-nums">
                {analytics.totalInWindow}
                <span className="reg-trend-metric-unit">registrations</span>
              </div>
              <span className="reg-trend-metric-meta tabular-nums">
                Avg {analytics.dailyAvg} / day across window
              </span>
            </div>

            <div className="reg-trend-metric">
              <span className="reg-trend-metric-label">Highest Volume Day</span>
              <div className="reg-trend-metric-val tabular-nums">
                {analytics.peakDay ? analytics.peakDay.shortLabel : '—'}
                {analytics.peakDay && (
                  <span className="reg-trend-metric-unit">({analytics.peakDay.total} regs)</span>
                )}
              </div>
              <span className="reg-trend-metric-meta">
                {analytics.peakDay?.topHour !== null && analytics.peakDay?.topHour !== undefined
                  ? `Day peak: ${formatHourWindow(analytics.peakDay.topHour)}`
                  : 'No daily spike recorded'}
              </span>
            </div>

            <div className="reg-trend-metric reg-trend-metric--highlight">
              <span className="reg-trend-metric-label">
                <Flame size={13} aria-hidden="true" />
                <span>Peak Registration Hour</span>
              </span>
              <div className="reg-trend-metric-val reg-trend-metric-val--accent tabular-nums">
                {analytics.primaryPeakSlot ? analytics.primaryPeakSlot.label : '—'}
              </div>
              <span className="reg-trend-metric-meta tabular-nums">
                {analytics.primaryPeakSlot
                  ? `${analytics.primaryPeakSlot.count} sign-ups (${analytics.primaryPeakSlot.sharePct}% of 7-day total)`
                  : 'Waiting for sign-ups'}
              </span>
            </div>
          </div>

          <div className="reg-trend-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analytics.series}
                margin={{ top: 16, right: 18, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={tokens.gridStroke} />
                <XAxis
                  dataKey="shortLabel"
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
                <Tooltip
                  content={<TrendTooltip tokens={tokens} />}
                  cursor={{ stroke: tokens.gridStroke, strokeWidth: 1.5 }}
                />
                <Legend
                  verticalAlign="top"
                  height={32}
                  wrapperStyle={{ fontSize: 12, color: tokens.axisTick }}
                />
                {analytics.dailyAvg > 0 && (
                  <ReferenceLine
                    y={analytics.dailyAvg}
                    stroke={tokens.axisTick}
                    strokeDasharray="4 4"
                    strokeOpacity={0.6}
                    label={{
                      value: `Avg ${analytics.dailyAvg}`,
                      position: 'insideTopRight',
                      fill: tokens.axisTick,
                      fontSize: 11,
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Registrations"
                  stroke={primaryStroke}
                  strokeWidth={2.75}
                  dot={renderPrimaryDot}
                  activeDot={{
                    r: 6,
                    fill: primaryStroke,
                    stroke: tokens.bgCard,
                    strokeWidth: 2,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="peakWindowCount"
                  name="Peak-Hour Registrations"
                  stroke={peakWindowStroke}
                  strokeWidth={2.1}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: peakWindowStroke, strokeWidth: 0 }}
                  activeDot={{
                    r: 5,
                    fill: peakWindowStroke,
                    stroke: tokens.bgCard,
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="reg-peak-hours">
            <div className="reg-peak-hours-head">
              <div className="reg-peak-hours-title">
                <Clock size={14} aria-hidden="true" />
                <span>Peak Registration Hours Breakdown</span>
              </div>
              <span className="reg-peak-hours-caption tabular-nums">
                {analytics.peakHoursShare}% of weekly sign-ups occurred in highlighted peak windows
              </span>
            </div>

            <div className="reg-peak-hours-grid">
              {analytics.topHours.map((slot) => {
                const barWidth =
                  analytics.maxHourCount > 0
                    ? Math.max(10, Math.round((slot.count / analytics.maxHourCount) * 100))
                    : 0;
                return (
                  <div
                    key={slot.hour}
                    className="reg-peak-hour-row"
                    data-peak={slot.isPrimaryPeak || undefined}
                  >
                    <div className="reg-peak-hour-label">
                      <span className="tabular-nums">{slot.label}</span>
                      {slot.isPrimaryPeak ? (
                        <span className="reg-peak-tag">Peak Hour</span>
                      ) : slot.isPeakTier ? (
                        <span className="reg-peak-tag reg-peak-tag--secondary">High Activity</span>
                      ) : null}
                    </div>
                    <div className="reg-peak-bar-track" aria-hidden="true">
                      <div
                        className="reg-peak-bar-fill"
                        data-peak={slot.isPeakTier || undefined}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <div className="reg-peak-hour-count tabular-nums">
                      <strong>{slot.count}</strong>
                      <span>({slot.sharePct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default DashboardWidget;
