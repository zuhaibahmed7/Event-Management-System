import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { formatDate, formatShortDate, formatTimeRange } from '../../utils/formatters.js';
import { ProgressBar } from './BasicPrimitives.jsx';
import { EventCoverArt } from './EventCoverArt.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function EventCard({ event, actionSlot, to }) {
  const detailPath = to || `/events/${event.id}`;

  return (
    <article
      className="event-card"
      style={{ padding: var(--space_6), borderRadius: 'var(--radius-md)' }}
    >
      <Link to={detailPath} className="event-card-media" aria-label={`View ${event.title}`}>
        <div className="event-card-media-inner">
          <EventCoverArt
            palette={event.coverPalette}
            category={event.categoryName}
            title={event.title}
            coverImage={event.coverImage}
          />
        </div>
      </Link>

      <div className="event-card-body" style={{ padding: var(--space_5) }}>
        <div className="event-card-meta-line" style={{ fontSize: var(--text-label), lineHeight: 1.5 }}>
          <span>{event.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatShortDate(event.date)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatTimeRange(event.startTime, event.endTime)}</span>
        </div>

        <Link to={detailPath} className="event-card-title" style={{ fontSize: var(--text-h1), fontWeight: 500, lineHeight: 1.3 }}>
          {event.title}
        </Link>

        <p className="event-card-desc" style={{ fontSize: var(--text-body), color: var(--text-muted) }}>
          {event.description}
        </p>

        <div className="event-card-info-list" style={{ fontSize: var(--text-label), gap: var(--space_2) }}>
          <div className="event-card-info-item" style={{ display: 'flex', alignItems: 'center', gap: var(--space_2) }}>
            <MapPin size={14} aria-hidden="true" />
            <span>{event.venueName}</span>
          </div>
          <div className="event-card-info-item" style={{ display: 'flex', alignItems: 'center', gap: var(--space_2) }}>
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
          style={{ marginTop: var(--space_3) }}
        />

        <div className="event-card-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: var(--space_5) }}>
          <StatusBadge
            status={event.isFull ? 'Warning' : event.status}
            label={
              event.isFull && event.status === 'Published'
                ? 'Full · Waitlist'
                : event.status
            }
          />
          {actionSlot || (
            <Link to={detailPath} className="btn btn-sm btn-secondary" style={{ fontSize: var(--text-caption) }}>
              <span>View details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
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
          coverImage={event.coverImage}
          showCategoryPill={false}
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
        <h1 style={{ fontSize: 'var(--text-h1)', fontWeight: 600, maxWidth: '28ch', color: 'var(--banner-text)' }}>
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
