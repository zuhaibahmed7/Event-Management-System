import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getInitials } from '../../utils/formatters.js';

export function Avatar({ name, size = 'md' }) {
  return (
    <span className={`avatar avatar--${size}`} aria-label={name || 'User avatar'}>
      {getInitials(name)}
    </span>
  );
}

export function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {isLast || !item.to ? (
              <span className="breadcrumb-current" aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className="breadcrumb-link">
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function ProgressBar({ value = 0, max = 100, label, showNumbers = true }) {
  const safeMax = Math.max(1, Number(max) || 1);
  const safeVal = Math.max(0, Math.min(safeMax, Number(value) || 0));
  const pct = Math.round((safeVal / safeMax) * 100);
  const remaining = Math.max(0, safeMax - safeVal);

  let fillClass = 'progress-fill';
  if (pct >= 100) fillClass += ' progress-fill--full';
  else if (pct >= 80) fillClass += ' progress-fill--warning';

  return (
    <div className="progress-wrap" style={{ borderRadius: 'var(--radius-sm)' }}>
      <div className="progress-header">
        <span>{label || (remaining === 0 ? 'Full capacity' : `${remaining} seats left`)}</span>
        {showNumbers && (
          <span className="tabular-nums">
            {safeVal}/{safeMax}
          </span>
        )}
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={safeVal}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label || 'Seat capacity'}
        style={{ borderRadius: 'var(--radius-sm)' }}
      >
        <div
          className={fillClass}
          style={{
            width: `${pct}%`,
            borderRadius: 'var(--radius-sm)',
            transition: 'width 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
    </div>
  );
}
