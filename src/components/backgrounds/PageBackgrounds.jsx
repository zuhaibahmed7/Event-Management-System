import React from 'react';

export function MeshGradient({ variant = 'default' }) {
  const bg = variant === 'warm' ? 'var(--mesh-bg-warm)' : 'var(--mesh-bg-default)';
  return <div className="bg-layer" aria-hidden="true" style={{ background: bg }} />;
}

export function GlowOrbs({ intensity = 1 }) {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ opacity: intensity }}>
      <div
        className="glow-orb"
        style={{
          width: 420,
          height: 420,
          top: '-120px',
          left: '10%',
          background: 'radial-gradient(circle, var(--glow-orange), transparent 70%)',
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: 360,
          height: 360,
          bottom: '-80px',
          right: '8%',
          background: 'radial-gradient(circle, var(--glow-teal), transparent 70%)',
          animationDelay: '-8s',
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: 280,
          height: 280,
          top: '38%',
          right: '24%',
          background: 'radial-gradient(circle, var(--glow-peach), transparent 70%)',
          animationDelay: '-4s',
        }}
      />
    </div>
  );
}

export function LiquidWaves() {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ opacity: 0.28 }}>
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" style={{ width: '100%', height: '320px' }}>
        <path
          d="M0,160 C320,240 520,60 880,140 C1140,198 1300,120 1440,90 L1440,0 L0,0 Z"
          fill="url(#waveGrad)"
        />
        <defs>
          <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--accent-secondary-text)" stopOpacity="0.18" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function ParticleDots() {
  const dots = [
    { top: '12%', left: '16%', size: 4 },
    { top: '26%', left: '78%', size: 3 },
    { top: '44%', left: '8%', size: 5 },
    { top: '62%', left: '88%', size: 4 },
    { top: '76%', left: '22%', size: 3 },
    { top: '84%', left: '66%', size: 5 },
  ];
  return (
    <div className="bg-layer" aria-hidden="true">
      {dots.map((d, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: d.top,
            left: d.left,
            width: d.size,
            height: d.size,
            borderRadius: '50%',
            background: i % 2 === 0 ? 'var(--particle-primary)' : 'var(--particle-secondary)',
          }}
        />
      ))}
    </div>
  );
}

export function GridGlow() {
  return (
    <div className="bg-layer" aria-hidden="true">
      <div className="grid-glow-accent" />
      <div className="grid-glow-pattern" />
    </div>
  );
}

export function FloatingShapes() {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ opacity: 0.3 }}>
      <svg viewBox="0 0 1200 600" fill="none" style={{ width: '100%', height: '100%' }}>
        <circle cx="1050" cy="120" r="76" stroke="var(--accent-primary)" strokeWidth="1.2" />
        <rect
          x="90"
          y="360"
          width="64"
          height="64"
          rx="14"
          transform="rotate(18 90 360)"
          stroke="var(--accent-secondary-text)"
          strokeWidth="1.2"
        />
        <polygon points="940,460 980,520 900,520" stroke="var(--accent-highlight)" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

export function CurvedPatterns() {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ opacity: 0.24 }}>
      <svg viewBox="0 0 1440 480" fill="none" style={{ width: '100%', height: '100%' }}>
        <path
          d="M-60 320 C 320 140, 740 440, 1500 180"
          stroke="url(#curveA)"
          strokeWidth="1.5"
        />
        <path
          d="M-40 390 C 360 220, 820 490, 1480 260"
          stroke="url(#curveB)"
          strokeWidth="1"
        />
        <defs>
          <linearGradient id="curveA" x1="0" y1="0" x2="1440" y2="0">
            <stop stopColor="var(--accent-primary)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--accent-primary)" />
            <stop offset="1" stopColor="var(--accent-secondary-text)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="curveB" x1="0" y1="0" x2="1440" y2="0">
            <stop stopColor="var(--accent-secondary-text)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--accent-secondary-text)" />
            <stop offset="1" stopColor="var(--accent-highlight)" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
