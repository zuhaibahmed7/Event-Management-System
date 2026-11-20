import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { useMotionPreference } from '../../motion/presets.js';
import { formatDate, formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { ProgressBar } from './BasicPrimitives.jsx';
import { EventCoverArt } from './EventCoverArt.jsx';
import { StatusBadge } from './StatusBadge.jsx';

function highlightText(text, query) {
  const source = String(text || '');
  const terms = String(query || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (terms.length === 0 || !source) return source;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = source.split(regex);
  if (parts.length <= 1) return source;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={`${idx}-${part}`} className="search-highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function EventCard({ event, actionSlot, tilt = false, to, searchQuery = '' }) {
  const { reduced } = useMotionPreference();
  const [tiltStyle, setTiltStyle] = useState({ rotateX: 0, rotateY: 0 });
  const detailPath = to || `/events/${event.id}`;

  const handleMove = (e) => {
    if (!tilt || reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTiltStyle({ rotateX: -y * 7, rotateY: x * 7 });
  };

  const resetTilt = () => setTiltStyle({ rotateX: 0, rotateY: 0 });

  return (
    <motion.article
      className="event-card"
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      animate={
        tilt && !reduced
          ? { rotateX: tiltStyle.rotateX, rotateY: tiltStyle.rotateY }
          : undefined
      }
      whileHover={reduced ? undefined : { y: -4 }}
      transition={{ duration: 0.2 }}
      style={{ transformStyle: 'preserve-3d' }}
    >
      <Link to={detailPath} className="event-card-media" aria-label={`View ${event.title}`}>
        <div className="event-card-media-inner">
          <EventCoverArt
            palette={event.coverPalette}
            category={event.categoryName}
            title={event.title}
          />
        </div>
      </Link>

      <div className="event-card-body">
        <div className="event-card-meta-line">
          <span>{event.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatShortDate(event.date)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatTimeRange(event.startTime, event.endTime)}</span>
        </div>

        <Link to={detailPath} className="event-card-title">
          {highlightText(event.title, searchQuery)}
        </Link>

        <p className="event-card-desc">{highlightText(event.description, searchQuery)}</p>

        <div className="event-card-info-list">
          <div className="event-card-info-item">
            <MapPin size={14} aria-hidden="true" />
            <span>{event.venueName}</span>
          </div>
          <div className="event-card-info-item">
            <Users size={14} aria-hidden="true" />
            <span>{event.organizerName}</span>
          </div>
        </div>

        <ProgressBar
          value={event.seatsUsed}
          max={event.seatLimit}
          label={
            event.isFull && event.status === 'Published'
              ? event.waitlistCount > 0
                ? `Full · ${event.waitlistCount} on waitlist`
                : 'Full · Waitlist open'
              : undefined
          }
        />

        <div className="event-card-footer">
          <StatusBadge
            status={event.isFull ? 'Warning' : event.status}
            label={
              event.isFull && event.status === 'Published'
                ? 'Full · Waitlist'
                : event.status
            }
          />
          {actionSlot || (
            <Link to={detailPath} className="btn btn-sm btn-secondary">
              <span>View details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function EventBanner({ event, actions }) {
  return (
    <div className="event-banner">
      <div className="event-banner-art">
        <EventCoverArt
          palette={event.coverPalette}
          category={event.categoryName}
          title={event.title}
        />
      </div>
      <div className="event-banner-scrim" />
      <div className="event-banner-content">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            fontSize: 'var(--text-label)',
            color: 'var(--banner-text-secondary)',
          }}
        >
          <StatusBadge status={event.status} />
          <span>{event.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span>{event.organizerName}</span>
        </div>
        <h1 style={{ fontSize: 'var(--text-h1)', fontWeight: 800, maxWidth: '28ch', color: 'var(--banner-text)' }}>
          {event.title}
        </h1>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            fontSize: 'var(--text-label)',
            color: 'var(--banner-text)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={15} aria-hidden="true" />
            <span className="tabular-nums">
              {formatDate(event.date)} · {formatTimeRange(event.startTime, event.endTime)}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={15} aria-hidden="true" />
            <span>
              {event.venueName}
              {event.venueBuilding ? ` (${event.venueBuilding})` : ''}
            </span>
          </span>
        </div>
        {actions && <div style={{ marginTop: 8 }}>{actions}</div>}
      </div>
    </div>
  );
}
