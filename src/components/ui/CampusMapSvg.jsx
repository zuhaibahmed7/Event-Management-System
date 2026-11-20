import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  Compass,
  Filter,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { api, subscribeStore } from '../../services/api.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import { ErrorState, LoadingSkeleton } from './FeedbackStates.jsx';
import { CustomSelect } from './FormControls.jsx';
import { StatusBadge } from './StatusBadge.jsx';

const VENUE_MAP_LAYOUT = {
  'v-aud': {
    x: 185,
    y: 128,
    shortLabel: 'Siddiqui Auditorium',
    zoneLabel: 'Academic Block I',
    footprint: { type: 'auditorium', x: 78, y: 58, w: 214, h: 128 },
  },
  'v-sem1': {
    x: 472,
    y: 124,
    shortLabel: 'Block II Seminar Hall',
    zoneLabel: 'Academic Block II',
    footprint: { type: 'hall', x: 378, y: 60, w: 188, h: 118 },
  },
  'v-lab': {
    x: 735,
    y: 146,
    shortLabel: 'CS Computing Lab 04',
    zoneLabel: 'IT & Computing Tower',
    footprint: { type: 'lab', x: 640, y: 66, w: 190, h: 140 },
  },
  'v-court': {
    x: 405,
    y: 286,
    shortLabel: 'Central Quadrangle',
    zoneLabel: 'Student Activity Center',
    footprint: { type: 'plaza', cx: 405, cy: 286, r: 74 },
  },
  'v-sports': {
    x: 175,
    y: 392,
    shortLabel: 'SIBAU Sports Complex',
    zoneLabel: 'Athletics & Hostel Wing',
    footprint: { type: 'stadium', cx: 175, cy: 392, rx: 116, ry: 68 },
  },
  'v-studio': {
    x: 705,
    y: 372,
    shortLabel: 'IBA ORIC Studio',
    zoneLabel: 'Knowledge & ORIC',
    footprint: { type: 'studio', x: 606, y: 306, w: 198, h: 124 },
  },
};

function getFallbackCoords(index) {
  const slots = [
    { x: 540, y: 420 },
    { x: 295, y: 225 },
    { x: 585, y: 220 },
    { x: 320, y: 430 },
  ];
  return slots[index % slots.length];
}

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CampusMapSvg({
  eventBasePath = '/events',
  initialVenueId = '',
  initialCategoryId = '',
  compact = false,
}) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryId);
  const [selectedVenueId, setSelectedVenueId] = useState(initialVenueId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMapData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const [venList, evList, catList] = await Promise.all([
        api.getVenues({ activeOnly: true }),
        api.getPublicEvents(),
        api.getCategories({ activeOnly: true }),
      ]);
      setVenues(venList);
      setEvents(evList);
      setCategories(catList);
    } catch (err) {
      if (!silent) setError(err.message || 'Could not load campus map data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMapData(false);
    return subscribeStore(() => {
      loadMapData(true);
    });
  }, [loadMapData]);

  useEffect(() => {
    if (initialCategoryId !== undefined) {
      setCategoryFilter(initialCategoryId);
    }
  }, [initialCategoryId]);

  useEffect(() => {
    if (initialVenueId) {
      setSelectedVenueId(initialVenueId);
    }
  }, [initialVenueId]);

  const filteredEvents = useMemo(() => {
    if (!categoryFilter) return events;
    return events.filter((ev) => ev.categoryId === categoryFilter);
  }, [events, categoryFilter]);

  const eventsByVenue = useMemo(() => {
    const map = {};
    filteredEvents.forEach((ev) => {
      if (!map[ev.venueId]) map[ev.venueId] = [];
      map[ev.venueId].push(ev);
    });
    return map;
  }, [filteredEvents]);

  // Select default venue once data loads (prefer requested venue, else first venue with events)
  useEffect(() => {
    if (venues.length === 0) return;
    if (selectedVenueId && venues.some((v) => v.id === selectedVenueId)) return;
    const withEvents = venues.find((v) => (eventsByVenue[v.id] || []).length > 0);
    setSelectedVenueId((withEvents || venues[0]).id);
  }, [venues, eventsByVenue, selectedVenueId]);

  const mappedVenues = useMemo(() => {
    let customIdx = 0;
    return venues.map((v) => {
      const preset = VENUE_MAP_LAYOUT[v.id];
      const coords = preset || getFallbackCoords(customIdx++);
      const venueEvents = eventsByVenue[v.id] || [];
      return {
        ...v,
        x: coords.x,
        y: coords.y,
        shortLabel: preset?.shortLabel || v.name,
        zoneLabel: preset?.zoneLabel || v.building || 'Campus',
        footprint: preset?.footprint || null,
        events: venueEvents,
        hasLiveEvent: venueEvents.some((e) => e.hasStarted),
      };
    });
  }, [venues, eventsByVenue]);

  const selectedVenue =
    mappedVenues.find((v) => v.id === selectedVenueId) || mappedVenues[0] || null;

  const todayStr = useMemo(() => getTodayStr(), []);

  if (loading) {
    return <LoadingSkeleton count={compact ? 2 : 3} />;
  }

  if (error) {
    return <ErrorState description={error} onRetry={() => loadMapData(false)} />;
  }

  return (
    <div className="campus-map-shell">
      <div className="campus-map-toolbar">
        <div className="campus-map-legend" aria-label="Map legend">
          <span className="campus-map-legend-item">
            <span className="campus-map-dot campus-map-dot--selected" aria-hidden="true" />
            <span>Selected Venue</span>
          </span>
          <span className="campus-map-legend-item">
            <span className="campus-map-dot campus-map-dot--active" aria-hidden="true" />
            <span>Hosting Events ({filteredEvents.length})</span>
          </span>
          <span className="campus-map-legend-item">
            <span className="campus-map-dot campus-map-dot--idle" aria-hidden="true" />
            <span>No Matching Events</span>
          </span>
        </div>

        <div className="campus-map-filter">
          <label htmlFor="campus-map-category" className="sr-only">
            Filter map by event category
          </label>
          <CustomSelect
            id="campus-map-category"
            aria-label="Filter map by event category"
            size="sm"
            leadingIcon={Filter}
            placeholder="All event categories"
            style={{ minWidth: 210 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>
      </div>

      <div className="campus-map-grid">
        {/* Left: Interactive SVG Blueprint Map */}
        <div className="campus-map-canvas-card">
          <svg
            viewBox="0 0 880 520"
            className="campus-map-svg"
            role="img"
            aria-label="Interactive campus map showing venue buildings and active events"
          >
            <defs>
              <pattern
                id="campus-map-grid-pattern"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="var(--grid-line)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="campus-plaza-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Campus Grounds Base & Blueprint Grid */}
            <rect x="0" y="0" width="880" height="520" rx="20" fill="var(--bg-secondary)" />
            <rect x="0" y="0" width="880" height="520" rx="20" fill="url(#campus-map-grid-pattern)" />

            {/* Subtle Landscape Zones / Campus Lawns */}
            <ellipse
              cx="260"
              cy="255"
              rx="145"
              ry="95"
              fill="var(--status-success-bg)"
              opacity="0.45"
            />
            <ellipse
              cx="560"
              cy="235"
              rx="130"
              ry="82"
              fill="var(--status-info-bg)"
              opacity="0.4"
            />
            <circle cx="405" cy="286" r="125" fill="url(#campus-plaza-glow)" />

            {/* Campus Walkways & Promenade Roads */}
            <g
              fill="none"
              stroke="var(--border-subtle)"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 185 170 L 185 260 Q 185 286 215 286 L 595 286 Q 630 286 650 265 L 735 190" strokeWidth="14" />
              <path d="M 472 165 L 472 245 Q 472 286 435 286" strokeWidth="12" />
              <path d="M 175 330 L 175 286 L 230 286" strokeWidth="12" />
              <path d="M 405 286 L 405 372 Q 405 395 435 395 L 610 395" strokeWidth="12" />
            </g>
            <g
              fill="none"
              stroke="var(--border-ghost)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              opacity="0.7"
            >
              <path d="M 185 170 L 185 260 Q 185 286 215 286 L 595 286 Q 630 286 650 265 L 735 190" />
              <path d="M 472 165 L 472 286" />
              <path d="M 405 286 L 405 395 L 610 395" />
            </g>

            {/* Building Footprints */}
            {/* Academic Block A - Auditorium */}
            <g>
              <rect
                x="78"
                y="58"
                width="214"
                height="128"
                rx="16"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-aud' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-aud' ? '2' : '1.25'}
              />
              <path
                d="M 122 152 A 63 54 0 0 1 248 152"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text x="92" y="78" className="campus-map-zone-text">
                ACADEMIC BLOCK I
              </text>
            </g>

            {/* Academic Block II - Seminar Hall */}
            <g>
              <rect
                x="378"
                y="60"
                width="188"
                height="118"
                rx="16"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-sem1' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-sem1' ? '2' : '1.25'}
              />
              <line x1="406" y1="146" x2="538" y2="146" stroke="var(--border-subtle)" strokeWidth="1.5" />
              <line x1="420" y1="158" x2="524" y2="158" stroke="var(--border-subtle)" strokeWidth="1.5" />
              <text x="392" y="80" className="campus-map-zone-text">
                ACADEMIC BLOCK II
              </text>
            </g>

            {/* IT & Computing Tower - CS Computing Lab 04 */}
            <g>
              <rect
                x="640"
                y="66"
                width="190"
                height="140"
                rx="16"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-lab' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-lab' ? '2' : '1.25'}
              />
              <rect x="664" y="106" width="38" height="22" rx="4" fill="var(--bg-secondary)" stroke="var(--border-subtle)" />
              <rect x="714" y="106" width="38" height="22" rx="4" fill="var(--bg-secondary)" stroke="var(--border-subtle)" />
              <rect x="764" y="106" width="38" height="22" rx="4" fill="var(--bg-secondary)" stroke="var(--border-subtle)" />
              <text x="654" y="86" className="campus-map-zone-text">
                IT & COMPUTING TOWER
              </text>
            </g>

            {/* Student Activity Center - Central Quadrangle */}
            <g>
              <circle
                cx="405"
                cy="286"
                r="74"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-court' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-court' ? '2' : '1.25'}
              />
              <circle
                cx="405"
                cy="286"
                r="50"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text x="405" y="232" textAnchor="middle" className="campus-map-zone-text">
                STUDENT ACTIVITY CENTER
              </text>
            </g>

            {/* Athletics & Hostel Wing - SIBAU Sports Complex */}
            <g>
              <ellipse
                cx="175"
                cy="392"
                rx="116"
                ry="68"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-sports' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-sports' ? '2' : '1.25'}
              />
              <ellipse
                cx="175"
                cy="392"
                rx="90"
                ry="44"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <text x="175" y="346" textAnchor="middle" className="campus-map-zone-text">
                ATHLETICS & HOSTEL WING
              </text>
            </g>

            {/* Knowledge Center & ORIC - Innovation Studio */}
            <g>
              <rect
                x="606"
                y="306"
                width="198"
                height="124"
                rx="22"
                fill="var(--bg-card)"
                stroke={selectedVenue?.id === 'v-studio' ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                strokeWidth={selectedVenue?.id === 'v-studio' ? '2' : '1.25'}
              />
              <rect
                x="626"
                y="338"
                width="158"
                height="70"
                rx="12"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <text x="622" y="326" className="campus-map-zone-text">
                KNOWLEDGE & ORIC
              </text>
            </g>

            {/* Compass & Scale Label */}
            <g transform="translate(822, 476)">
              <circle r="18" fill="var(--bg-card)" stroke="var(--border-subtle)" />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                className="campus-map-zone-text"
                style={{ fontSize: '10px', fill: 'var(--accent-highlight)' }}
              >
                N ↑
              </text>
            </g>
            <text x="28" y="492" className="campus-map-zone-text" style={{ opacity: 0.75 }}>
              SUKKUR IBA UNIVERSITY CAMPUS SCHEMATIC · CLICK ANY VENUE PIN TO INSPECT EVENTS
            </text>

            {/* Interactive Venue Pins */}
            {mappedVenues.map((venue) => {
              const isSelected = selectedVenue?.id === venue.id;
              const eventCount = venue.events.length;
              const hasEvents = eventCount > 0;
              const pinFill = isSelected
                ? 'var(--accent-primary)'
                : hasEvents
                  ? 'var(--accent-secondary)'
                  : 'var(--bg-elevated)';
              const pinStroke = isSelected
                ? 'var(--accent-highlight)'
                : hasEvents
                  ? 'var(--accent-secondary-text)'
                  : 'var(--border-ghost)';
              const labelWidth = Math.max(108, venue.shortLabel.length * 7.2 + 24);

              return (
                <g
                  key={venue.id}
                  transform={`translate(${venue.x}, ${venue.y})`}
                  className="campus-map-pin"
                  data-selected={isSelected}
                  data-active={hasEvents}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${venue.name}, ${venue.building}, ${eventCount} ${
                    eventCount === 1 ? 'event' : 'events'
                  }`}
                  onClick={() => setSelectedVenueId(venue.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedVenueId(venue.id);
                    }
                  }}
                >
                  {/* Animated radar pulse for venues with active events */}
                  {(isSelected || hasEvents) && (
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 22 : 18}
                      className="campus-map-pin-pulse"
                      fill="none"
                      stroke={isSelected ? 'var(--accent-primary)' : 'var(--accent-secondary-text)'}
                      strokeWidth="2"
                    />
                  )}

                  {/* Pin circle */}
                  <circle
                    cx="0"
                    cy="0"
                    r={isSelected ? 17 : 14}
                    fill={pinFill}
                    stroke={pinStroke}
                    strokeWidth="2.5"
                  />

                  {/* Event count or dot inside pin */}
                  {hasEvents ? (
                    <text
                      x="0"
                      y="4.5"
                      textAnchor="middle"
                      fill={isSelected ? 'var(--text-on-primary)' : 'var(--text-on-secondary)'}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: isSelected ? '12px' : '11px',
                        fontWeight: 700,
                      }}
                    >
                      {eventCount}
                    </text>
                  ) : (
                    <circle cx="0" cy="0" r="3.5" fill="var(--text-muted)" />
                  )}

                  {/* Venue Label Tag */}
                  <g transform={`translate(0, ${isSelected ? 28 : 25})`}>
                    <rect
                      x={-labelWidth / 2}
                      y="0"
                      width={labelWidth}
                      height="22"
                      rx="11"
                      fill="var(--bg-base)"
                      stroke={isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                      strokeWidth={isSelected ? '1.5' : '1'}
                    />
                    <text
                      x="0"
                      y="14.5"
                      textAnchor="middle"
                      fill={isSelected ? 'var(--accent-highlight)' : 'var(--text-main)'}
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '10.5px',
                        fontWeight: isSelected ? 700 : 600,
                      }}
                    >
                      {venue.shortLabel}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Accessible Quick Venue Selector Strip */}
          <div className="campus-map-venue-strip" role="tablist" aria-label="Select campus venue">
            {mappedVenues.map((v) => {
              const active = selectedVenue?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className="campus-map-chip"
                  data-active={active}
                  onClick={() => setSelectedVenueId(v.id)}
                >
                  <MapPin size={13} aria-hidden="true" />
                  <span>{v.name}</span>
                  <span className="campus-map-chip-count mono">{v.events.length}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Venue Details & Highlighted Events */}
        <aside className="campus-map-inspector" aria-live="polite">
          {selectedVenue ? (
            <>
              <div className="campus-map-inspector-head">
                <div className="campus-map-eyebrow">
                  <Compass size={14} aria-hidden="true" />
                  <span>{selectedVenue.building}</span>
                </div>
                <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 800, marginTop: 4 }}>
                  {selectedVenue.name}
                </h3>
                <div className="campus-map-meta-pills">
                  <span className="campus-map-meta-tag">
                    <Users size={13} aria-hidden="true" />
                    <span className="tabular-nums">Capacity: {selectedVenue.capacity}</span>
                  </span>
                  <span className="campus-map-meta-tag">
                    <Building2 size={13} aria-hidden="true" />
                    <span>{selectedVenue.events.length} scheduled</span>
                  </span>
                </div>
                {selectedVenue.facilities && (
                  <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 8 }}>
                    {selectedVenue.facilities}
                  </p>
                )}
              </div>

              <div className="campus-map-events-list">
                {selectedVenue.events.length === 0 ? (
                  <div className="campus-map-empty">
                    <Calendar size={20} aria-hidden="true" />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 'var(--text-label)' }}>
                        No matching events scheduled here
                      </div>
                      <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {categoryFilter
                          ? 'Clear the category filter or choose a highlighted venue pin on the map.'
                          : 'Click another glowing venue pin to inspect active campus events.'}
                      </p>
                      {categoryFilter && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ marginTop: 10 }}
                          onClick={() => setCategoryFilter('')}
                        >
                          Show all categories
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  selectedVenue.events.map((ev) => {
                    const isToday = ev.date === todayStr;
                    return (
                      <div key={ev.id} className="campus-map-event-card">
                        <div className="campus-map-event-top">
                          <span
                            style={{
                              fontSize: 'var(--text-caption)',
                              fontWeight: 700,
                              color: 'var(--accent-highlight)',
                            }}
                          >
                            {ev.categoryName}
                          </span>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {(ev.hasStarted || isToday) && (
                              <span className="campus-map-live-pill">
                                <Sparkles size={11} aria-hidden="true" />
                                <span>{ev.hasStarted ? 'Live / Active' : 'Today'}</span>
                              </span>
                            )}
                            <StatusBadge
                              status={ev.isFull ? 'Warning' : ev.status}
                              label={ev.isFull ? 'Full · Waitlist' : ev.status}
                            />
                          </div>
                        </div>

                        <Link
                          to={`${eventBasePath}/${ev.id}`}
                          className="campus-map-event-title"
                        >
                          {ev.title}
                        </Link>

                        <div className="campus-map-event-meta tabular-nums">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <Clock size={12} aria-hidden="true" />
                            <span>
                              {formatDate(ev.date)} · {formatTimeRange(ev.startTime, ev.endTime)}
                            </span>
                          </span>
                        </div>

                        <div className="campus-map-event-foot">
                          <span
                            className="tabular-nums"
                            style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}
                          >
                            {ev.isFull
                              ? `${ev.waitlistCount || 0} on waitlist`
                              : `${ev.seatsRemaining} / ${ev.seatLimit} seats left`}
                          </span>
                          <Link
                            to={`${eventBasePath}/${ev.id}`}
                            className="btn btn-sm btn-secondary"
                          >
                            <span>Details</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
