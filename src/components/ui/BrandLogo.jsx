import React, { useId } from 'react';
import { BRAND } from '../../config/brand.js';

export function BrandLogo({
  size = 'md',
  showTagline = false,
  tagline = 'CAMPUS EVENTS',
}) {
  const uid = useId().replace(/:/g, '');
  const warmGradId = `brand-warm-${uid}`;
  const tealGradId = `brand-teal-${uid}`;

  const iconSize = size === 'lg' ? 44 : size === 'sm' ? 32 : 38;
  const wordParts =
    BRAND.name === 'CampusHub'
      ? { primary: 'Campus', accent: 'Hub' }
      : { primary: BRAND.name, accent: '' };

  return (
    <span className={`brand-logo brand-logo--${size}`}>
      <span
        className="brand-logo-emblem"
        style={{ width: iconSize, height: iconSize }}
        aria-hidden="true"
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={warmGradId} x1="4" y1="6" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="100%" stopColor="var(--accent-highlight)" />
            </linearGradient>
            <linearGradient id={tealGradId} x1="26" y1="6" x2="40" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--accent-secondary)" />
              <stop offset="100%" stopColor="var(--accent-secondary-text)" />
            </linearGradient>
          </defs>

          {/* Outer shield / rounded ticket frame */}
          <rect
            x="2"
            y="4"
            width="40"
            height="38"
            rx="11"
            fill="var(--logo-bg)"
            stroke="var(--logo-border)"
            strokeWidth="1.5"
          />

          {/* Calendar top pins */}
          <rect x="13" y="1.5" width="3.5" height="6" rx="1.75" fill="var(--accent-highlight)" />
          <rect x="27.5" y="1.5" width="3.5" height="6" rx="1.75" fill="var(--accent-secondary-text)" />

          {/* Top calendar header ribbon */}
          <path
            d="M3 13.5C3 8.80558 6.80558 5 11.5 5H32.5C37.1944 5 41 8.80558 41 13.5V15H3V13.5Z"
            fill={`url(#${warmGradId})`}
            fillOpacity="0.22"
          />

          {/* Stylized campus arch / C-curve */}
          <path
            d="M27.5 19.5C25.9 18 23.8 17.2 21.3 17.2C16.2 17.2 12.5 20.9 12.5 26C12.5 31.1 16.2 34.8 21.3 34.8C24 34.8 26.2 33.9 27.8 32.2"
            stroke={`url(#${warmGradId})`}
            strokeWidth="3.4"
            strokeLinecap="round"
          />

          {/* Campus pillar / Hub vertical bar & spark node */}
          <path
            d="M30.5 21V34.2"
            stroke="var(--accent-secondary-text)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="30.5" cy="15.2" r="3" fill={`url(#${tealGradId})`} />

          {/* Monogram inner dot */}
          <circle cx="21.5" cy="26" r="2.1" fill="var(--accent-highlight)" />
        </svg>
      </span>

      <span className="brand-logo-text-wrap">
        <span className="brand-logo-wordmark">
          <span className="brand-logo-word-primary">{wordParts.primary}</span>
          {wordParts.accent && (
            <span className="brand-logo-word-accent">{wordParts.accent}</span>
          )}
        </span>
        {showTagline && (
          <span className="brand-logo-tagline">{tagline}</span>
        )}
      </span>
    </span>
  );
}
