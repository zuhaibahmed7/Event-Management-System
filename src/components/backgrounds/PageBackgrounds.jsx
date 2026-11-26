import React from 'react';

export function MeshGradient({ variant = 'default' }) {
  const bg = variant === 'warm' ? 'var(--mesh-bg-warm)' : 'var(--mesh-bg-default)';
  return <div className="bg-layer" aria-hidden="true" style={{ background: bg }} />;
}

export function GlowOrbs({ intensity = 1 }) {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ opacity: intensity, background: 'var(--bg-secondary)' }}>
      <div
        className="orb"
        style={{
          width: 200,
          height: 200,
          marginTop: -100,
          marginLeft: 10,
          background: 'radial-gradient(circle at 30% 20%, var(--accent-primary) 0%, transparent 70%)',
        }}
      />
      <div
        className="orb"
        style={{
          width: 180,
          height: 180,
          marginBottom: 4,
          marginRight: 8,
          background: 'radial-gradient(circle at 70% 80%, var(--accent-secondary) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}

export function LiquidWaves() {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ background: 'var(--bg-secondary)', height: 120px }}>
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" style={{ width: '100%', height: '120px' }}>
        <path
          d="M0,160 C320,240 520,60 880,140 C1140,198 1300,120 1440,90 L1440,0 L0,0 Z"
          fill="var(--accent-primary)"
        />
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
    <div className="bg-layer" aria-hidden="true" style={{ background: 'var(--bg-secondary)', height: 200px }}>
      <svg viewBox="0 0 1200 600" fill="none" style={{ width: '100%', height: '200px' }}>
        <circle cx="600" cy="100" r="40" fill="var(--accent-primary)" />
        <rect x="200" y="80" width="40" height="40" rx="8" fill="var(--accent-secondary-text)" />
        <polygon points="300,160 340,200 260,200" fill="var(--accent-primary)" />
      </svg>
    </div>
  );
}

export function CurvedPatterns() {
  return (
    <div className="bg-layer" aria-hidden="true" style={{ background: 'var(--bg-secondary)', height: 240px }}>
      <svg viewBox="0 0 1440 480" fill="none" style={{ width: '100%', height: '240px' }}>
        <path
          d="M-60 320 C 320 140, 740 440, 1500 180"
          stroke="var(--accent-primary)"
          strokeWidth="1.5"
        />
        <path
          d="M-40 390 C 360 220, 820 490, 1480 260"
          stroke="var(--accent-secondary-text)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
