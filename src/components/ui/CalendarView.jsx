import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  MapPin,
  RotateCcw,
  Users,
} from 'lucide-react';
import { EVENT_STATUS } from '../../config/brand.js';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { EmptyState, ErrorState, LoadingSkeleton } from './FeedbackStates.jsx';
import { CustomSelect } from './FormControls.jsx';
import { StatusBadge } from './StatusBadge.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_CHIPS_PER_DAY = 2;

const CATEGORY_CLASS_BY_ID = {
  'c-sem': 'calendar-chip--seminar',
  'c-wrk': 'calendar-chip--workshop',
  'c-cmp': 'calendar-chip--competition',
  'c-car': 'calendar-chip--career',
  'c-spt': 'calendar-chip--sports',
  'c-cul': 'calendar-chip--cultural',
  'c-soc': 'calendar-chip--society',
};

const CATEGORY_CLASS_BY_NAME = {
  seminar: 'calendar-chip--seminar',
  workshop: 'calendar-chip--workshop',
  competition: 'calendar-chip--competition',
  'career fair': 'calendar-chip--career',
  sports: 'calendar-chip--sports',
  cultural: 'calendar-chip--cultural',
  'society meeting': 'calendar-chip--society',
};

function getCategoryChipClass(event) {
  if (event?.categoryId && CATEGORY_CLASS_BY_ID[event.categoryId]) {
    return CATEGORY_CLASS_BY_ID[event.categoryId];
  }
  const key = String(event?.categoryName || '').trim().toLowerCase();
  return CATEGORY_CLASS_BY_NAME[key] || 'calendar-chip--society';
}

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMonthTitle(date) {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function buildMonthGrid(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const startOffset = firstOfMonth.getDay();
  const totalDaysInMonth = lastOfMonth.getDate();
  const totalCells = Math.ceil((startOffset + totalDaysInMonth) / 7) * 7;

  const gridStart = new Date(year, month, 1 - startOffset);
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: cellDate,
      dateStr: toDateString(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month && cellDate.getFullYear() === year,
    });
  }

  return cells;
}

export function CalendarView({ eventBasePath = '/events', initialCategoryId = '' }) {
  const categorySelectId = useId();
  const agendaRef = useRef(null);

  const todayStr = useMemo(() => toDateString(new Date()), []);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [categoryId, setCategoryId] = useState(initialCategoryId);

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setCategoryId(initialCategoryId || '');
  }, [initialCategoryId]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const [publicEvents, activeCategories] = await Promise.all([
        api.getPublicEvents(),
        api.getCategories({ activeOnly: true }),
      ]);
      const approved = publicEvents.filter((ev) => ev.status === EVENT_STATUS.PUBLISHED);
      setEvents(approved);
      setCategories(activeCategories);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Could not load approved campus events.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadData(false);
    const unsubscribe = subscribeStore(() => {
      loadData(true);
    });
    return unsubscribe;
  }, [loadData]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    events.forEach((ev) => {
      counts[ev.categoryId] = (counts[ev.categoryId] || 0) + 1;
    });
    return counts;
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (!categoryId) return events;
    return events.filter((ev) => ev.categoryId === categoryId);
  }, [events, categoryId]);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    filteredEvents.forEach((ev) => {
      if (!ev.date) return;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    });
    map.forEach((list) => {
      list.sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
    });
    return map;
  }, [filteredEvents]);

  const monthKey = useMemo(() => getMonthKey(currentMonth), [currentMonth]);

  const monthEvents = useMemo(() => {
    return filteredEvents.filter((ev) => String(ev.date || '').startsWith(monthKey));
  }, [filteredEvents, monthKey]);

  // Keep selectedDate meaningful whenever month or category changes
  useEffect(() => {
    const selectedInCurrentMonth = selectedDate.startsWith(monthKey);
    const selectedHasEvents = (eventsByDate.get(selectedDate) || []).length > 0;
    if (selectedInCurrentMonth && selectedHasEvents) return;

    if (todayStr.startsWith(monthKey) && (eventsByDate.get(todayStr) || []).length > 0) {
      setSelectedDate(todayStr);
      return;
    }

    if (monthEvents.length > 0) {
      setSelectedDate(monthEvents[0].date);
      return;
    }

    if (!selectedInCurrentMonth) {
      setSelectedDate(todayStr.startsWith(monthKey) ? todayStr : `${monthKey}-01`);
    }
  }, [monthKey, monthEvents, eventsByDate, selectedDate, todayStr]);

  const gridCells = useMemo(() => buildMonthGrid(currentMonth), [currentMonth]);
  const selectedDayEvents = useMemo(() => eventsByDate.get(selectedDate) || [], [eventsByDate, selectedDate]);

  const nextAvailableEvent = useMemo(() => {
    if (monthEvents.length > 0 || filteredEvents.length === 0) return null;
    const futureOrNext = filteredEvents.find((ev) => ev.date > `${monthKey}-31`);
    return futureOrNext || filteredEvents[0];
  }, [monthEvents.length, filteredEvents, monthKey]);

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(toDateString(now));
  };

  const handleJumpToDate = (dateStr) => {
    if (!dateStr) return;
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return;
    setCurrentMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    setSelectedDate(dateStr);
  };

  const handleSelectDay = (cell) => {
    setSelectedDate(cell.dateStr);
    if (!cell.inCurrentMonth) {
      setCurrentMonth(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
    }
  };

  const handleMoreClick = (e, cell) => {
    e.stopPropagation();
    handleSelectDay(cell);
    agendaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const activeCategoryName = useMemo(() => {
    if (!categoryId) return '';
    return categories.find((c) => c.id === categoryId)?.name || '';
  }, [categories, categoryId]);

  if (loading) {
    return <LoadingSkeleton variant="table" count={5} />;
  }

  if (error) {
    return <ErrorState description={error} onRetry={() => loadData(false)} />;
  }

  return (
    <section className="calendar-shell" aria-label="Monthly campus events calendar">
      <div className="calendar-toolbar">
        <div className="calendar-nav-group">
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            title="Previous month"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleToday}
          >
            Today
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={handleNextMonth}
            aria-label="Next month"
            title="Next month"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <h2 className="calendar-month-title" style={{ marginLeft: '6px' }}>
            {formatMonthTitle(currentMonth)}
          </h2>
        </div>

        <div className="calendar-filter-group">
          <span
            className="tabular-nums"
            aria-live="polite"
            style={{
              fontSize: 'var(--text-caption)',
              color: 'var(--text-secondary)',
              fontWeight: 600,
            }}
          >
            {monthEvents.length} approved event{monthEvents.length === 1 ? '' : 's'} this month
            {activeCategoryName ? ` in ${activeCategoryName}` : ''}
          </span>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <label
              id={`${categorySelectId}-label`}
              htmlFor={categorySelectId}
              className="form-label"
              style={{ whiteSpace: 'nowrap' }}
            >
              <Filter size={14} aria-hidden="true" />
              Category
            </label>
            <CustomSelect
              id={categorySelectId}
              aria-labelledby={`${categorySelectId}-label`}
              size="sm"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              placeholder={`All categories (${events.length})`}
              options={categories.map((cat) => ({
                value: cat.id,
                label: `${cat.name} (${categoryCounts[cat.id] || 0})`,
              }))}
              style={{ minWidth: '205px', width: 'auto' }}
              minMenuWidth={220}
            />
          </div>

          {categoryId && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setCategoryId('')}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Clear filter
            </button>
          )}
        </div>
      </div>

      <div className="calendar-grid-card" role="grid" aria-label={formatMonthTitle(currentMonth)}>
        <div className="calendar-weekdays" role="row">
          {WEEKDAYS.map((day) => (
            <div key={day} className="calendar-weekday" role="columnheader">
              {day}
            </div>
          ))}
        </div>

        <div className="calendar-days-grid">
          {gridCells.map((cell) => {
            const dayEvents = eventsByDate.get(cell.dateStr) || [];
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;
            const visibleEvents = dayEvents.slice(0, MAX_CHIPS_PER_DAY);
            const overflowCount = dayEvents.length - visibleEvents.length;

            const classNames = [
              'calendar-day',
              !cell.inCurrentMonth && 'calendar-day--outside',
              isToday && 'calendar-day--today',
              isSelected && 'calendar-day--selected',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={cell.dateStr}
                role="gridcell"
                tabIndex={0}
                aria-selected={isSelected}
                aria-label={`${formatDate(cell.dateStr)}, ${dayEvents.length} approved event${dayEvents.length === 1 ? '' : 's'}`}
                className={classNames}
                onClick={() => handleSelectDay(cell)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectDay(cell);
                  }
                }}
              >
                <div className="calendar-day-header">
                  <span className="calendar-day-num tabular-nums">{cell.dayNumber}</span>
                  {dayEvents.length > 0 && (
                    <span
                      className="calendar-day-count-mobile tabular-nums"
                      aria-label={`${dayEvents.length} events`}
                    >
                      {dayEvents.length}
                    </span>
                  )}
                </div>

                {dayEvents.length > 0 && (
                  <div className="calendar-day-events">
                    {visibleEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`${eventBasePath}/${ev.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className={`calendar-chip ${getCategoryChipClass(ev)}`}
                        title={`${ev.startTime} — ${ev.title} (${ev.categoryName})`}
                      >
                        <span className="calendar-chip-time tabular-nums">{ev.startTime}</span>
                        <span className="calendar-chip-title">{ev.title}</span>
                      </Link>
                    ))}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        className="calendar-more-btn tabular-nums"
                        onClick={(e) => handleMoreClick(e, cell)}
                      >
                        +{overflowCount} more
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div ref={agendaRef} className="calendar-agenda-card" aria-live="polite">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <CalendarIcon size={18} style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
            <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 700 }}>
              Schedule for {formatDate(selectedDate)}
            </h3>
          </div>
          <span
            className="tabular-nums"
            style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', fontWeight: 600 }}
          >
            {selectedDayEvents.length} approved event{selectedDayEvents.length === 1 ? '' : 's'}
          </span>
        </div>

        {selectedDayEvents.length > 0 ? (
          <div className="stack-v-sm">
            {selectedDayEvents.map((ev) => (
              <article key={ev.id} className="calendar-agenda-item">
                <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className={`calendar-chip ${getCategoryChipClass(ev)}`}>
                      {ev.categoryName}
                    </span>
                    <StatusBadge status={ev.status} />
                    <span style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {ev.organizerName}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {ev.title}
                  </h4>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      flexWrap: 'wrap',
                      fontSize: 'var(--text-caption)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} className="tabular-nums">
                      <Clock size={14} aria-hidden="true" />
                      {formatTimeRange(ev.startTime, ev.endTime)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <MapPin size={14} aria-hidden="true" />
                      {ev.venueName}
                      {ev.venueBuilding ? ` · ${ev.venueBuilding}` : ''}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} className="tabular-nums">
                      <Users size={14} aria-hidden="true" />
                      {ev.isFull ? 'Waitlist / Full' : `${ev.seatsRemaining} seats left`}
                    </span>
                  </div>
                </div>

                <Link
                  to={`${eventBasePath}/${ev.id}`}
                  className="btn btn-primary btn-sm"
                >
                  View details
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarIcon}
            title={
              monthEvents.length === 0
                ? `No approved events in ${formatMonthTitle(currentMonth)}${activeCategoryName ? ` for ${activeCategoryName}` : ''}.`
                : `No approved events scheduled on ${formatDate(selectedDate)}.`
            }
            description={
              monthEvents.length === 0
                ? 'Try clearing the category filter or jumping to a month with scheduled campus events.'
                : 'Select another highlighted day on the calendar grid above to inspect its schedule.'
            }
            action={
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {categoryId && (
                  <button type="button" className="btn btn-secondary" onClick={() => setCategoryId('')}>
                    Show all categories
                  </button>
                )}
                {nextAvailableEvent && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleJumpToDate(nextAvailableEvent.date)}
                  >
                    Jump to {formatDate(nextAvailableEvent.date)}
                  </button>
                )}
              </div>
            }
          />
        )}
      </div>
    </section>
  );
}
