import React from 'react';

export function HeroFallbackBackground() {
  return (
    <div className="bg-layer" aria-hidden="true">
      <div
        className="orb"
        style={{
          width: 380,
          height: 380,
          marginTop: -190,
          marginRight: 'var(--space-2)',
          background: 'radial-gradient(circle at 30% 20%, var(--accent-primary) 0%, transparent 70%)',
        }}
      />
      <div
        className="orb"
        style={{
          width: 340,
          height: 340,
          marginBottom: 'var(--space-1)',
          marginLeft: 'calc(var(--space-1) * -1)',
          background: 'radial-gradient(circle at 70% 80%, var(--accent-primary) 0%, transparent 70%)',
          animationDelay: '-6s',
        }}
      />
      <svg
        viewBox="0 0 1200 700"
        fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.25 }}
      >
        <circle cx="910" cy="280" r="170" stroke="var(--border-subtle)" strokeWidth="1" />
        <circle cx="910" cy="280" r="118" fill="transparent" opacity="0.3" />
        <circle cx="240" cy="490" r="90" stroke="var(--text-muted)" strokeWidth="1" opacity="0.35" />
        <defs>
          <linearGradient id="heroRing" x1="740" y1="110" x2="1080" y2="450">
            <stop stopColor="var(--accent-primary)" />
            <stop offset="1" stopColor="var(--accent-primary-muted)" />
          </linearGradient>
          <radialGradient
            id="heroSphere"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(880 240) rotate(50) scale(140)"
          >
            <stop stopColor="var(--accent-primary)" stopOpacity="0.4" />
            <stop offset="1" stopColor="var(--bg-base)" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}
