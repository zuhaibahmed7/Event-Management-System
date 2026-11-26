import React from 'react';

export function HeroFallbackBackground() {
  return (
    <div className="bg-layer" aria-hidden="true">
      <div
        className="glow-orb"
        style={{
          width: 460,
          height: 460,
          top: '-10%',
          right: '6%',
          background: 'radial-gradient(circle, var(--glow-orange-strong), transparent 70%)',
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: 400,
          height: 400,
          bottom: '5%',
          left: '-4%',
          background: 'radial-gradient(circle, var(--glow-teal), transparent 70%)',
          animationDelay: '-6s',
        }}
      />
      <svg
        viewBox="0 0 1200 700"
        fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.35 }}
      >
        <circle cx="910" cy="280" r="170" stroke="url(#heroRing)" strokeWidth="1.5" />
        <circle cx="910" cy="280" r="118" fill="url(#heroSphere)" opacity="0.55" />
        <circle cx="240" cy="490" r="90" stroke="var(--accent-secondary-text)" strokeWidth="1" opacity="0.45" />
        <defs>
          <linearGradient id="heroRing" x1="740" y1="110" x2="1080" y2="450">
            <stop stopColor="var(--accent-primary)" />
            <stop offset="1" stopColor="var(--accent-highlight)" />
          </linearGradient>
          <radialGradient
            id="heroSphere"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(880 240) rotate(50) scale(160)"
          >
            <stop stopColor="var(--accent-highlight)" stopOpacity="0.65" />
            <stop offset="1" stopColor="var(--bg-base)" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}
