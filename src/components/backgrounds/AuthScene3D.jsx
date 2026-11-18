import React from 'react';
import { motion } from 'framer-motion';
import { useMotionPreference } from '../../motion/presets.js';

export function AuthScene3D() {
  const { reduced } = useMotionPreference();

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 320,
        display: 'grid',
        placeItems: 'center',
      }}
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 360 320"
        fill="none"
        style={{ width: '100%', maxWidth: 340, height: 'auto' }}
        animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <radialGradient id="authSphere" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="var(--orb-specular)" stopOpacity="0.95" />
            <stop offset="42%" stopColor="var(--accent-primary)" stopOpacity="0.72" />
            <stop offset="100%" stopColor="var(--bg-secondary)" stopOpacity="0.95" />
          </radialGradient>
          <linearGradient id="authRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-secondary-text)" />
            <stop offset="100%" stopColor="var(--accent-primary)" />
          </linearGradient>
        </defs>

        <ellipse
          cx="180"
          cy="160"
          rx="132"
          ry="44"
          transform="rotate(-22 180 160)"
          stroke="url(#authRing)"
          strokeWidth="3"
          opacity="0.75"
        />
        <circle cx="180" cy="160" r="78" fill="url(#authSphere)" />
        <ellipse
          cx="180"
          cy="160"
          rx="145"
          ry="48"
          transform="rotate(24 180 160)"
          stroke="var(--accent-highlight)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.65"
        />
        <circle cx="290" cy="108" r="10" fill="var(--accent-secondary-text)" />
        <circle cx="72" cy="210" r="7" fill="var(--accent-primary)" />
      </motion.svg>
    </div>
  );
}
