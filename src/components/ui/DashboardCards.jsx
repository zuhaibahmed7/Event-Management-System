import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '../../motion/presets.js';

export function CountUpNumber({ value = 0, duration = 850, suffix = '' }) {
  const { reduced } = useMotionPreference();
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(reduced ? target : 0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (reduced) {
      setDisplay(target);
      return;
    }
    const start = performance.now();
    const from = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, reduced]);

  return (
    <span className="tabular-nums">
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function StatCard({ label, value, meta, icon: Icon, suffix = '' }) {
  return (
    <div className="stat-card" style={{ borderRadius: 'var(--radius-md)' }}>
      <div className="stat-card-top">
        <span className="stat-card-label">{label}</span>
        {Icon && (
          <span className="stat-card-icon" aria-hidden="true">
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-card-value">
        <CountUpNumber value={value} suffix={suffix} />
      </div>
      {meta && <div className="stat-card-meta">{meta}</div>}
    </div>
  );
}

export function DashboardCard({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`dashboard-card ${className}`.trim()}>
      {(title || action) && (
        <div className="dashboard-card-header">
          <div>
            {title && <h2 className="dashboard-card-title">{title}</h2>}
            {subtitle && <p className="dashboard-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function ChartCard({ title, subtitle, action, children }) {
  return (
    <DashboardCard title={title} subtitle={subtitle} action={action}>
      <div style={{ width: '100%', height: 270, minWidth: 0 }}>{children}</div>
    </DashboardCard>
  );
}
