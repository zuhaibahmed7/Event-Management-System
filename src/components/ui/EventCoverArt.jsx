import React, { useEffect, useState } from 'react';

const PALETTES = {
  indigo: { a: 'var(--cover-seminar-a)', b: 'var(--cover-seminar-b)', c: 'var(--cover-seminar-c)' },
  cyan: { a: 'var(--cover-workshop-a)', b: 'var(--cover-workshop-b)', c: 'var(--cover-workshop-c)' },
  violet: { a: 'var(--cover-competition-a)', b: 'var(--cover-competition-b)', c: 'var(--cover-competition-c)' },
  emerald: { a: 'var(--cover-career-a)', b: 'var(--cover-career-b)', c: 'var(--cover-career-c)' },
  amber: { a: 'var(--cover-amber-a)', b: 'var(--cover-amber-b)', c: 'var(--cover-amber-c)' },
  teal: { a: 'var(--cover-sports-a)', b: 'var(--cover-sports-b)', c: 'var(--cover-sports-c)' },
  rose: { a: 'var(--cover-cultural-a)', b: 'var(--cover-cultural-b)', c: 'var(--cover-cultural-c)' },
};

const CATEGORY_PALETTE_OVERRIDE = {
  Seminar: PALETTES.indigo,
  Workshop: PALETTES.cyan,
  Competition: PALETTES.violet,
  Sports: PALETTES.teal,
  Cultural: PALETTES.rose,
  'Career Fair': PALETTES.emerald,
  'Society Meeting': PALETTES.amber,
};

export function EventCoverArt({
  palette,
  category = 'Event',
  title = '',
  coverImage = '',
  showCategoryPill = true,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverImage]);

  const colors =
    (palette && PALETTES[palette]) ||
    CATEGORY_PALETTE_OVERRIDE[category] ||
    PALETTES.indigo;
  const seed = (title.length * 17 + category.length * 11) % 60;
  const gradId = `g-${palette || 'cat'}-${seed}`;
  const hasPhoto = Boolean(coverImage && !imgFailed);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: `linear-gradient(135deg, ${colors.a} 0%, var(--cover-mid) 58%, ${colors.b} 100%)`,
        overflow: 'hidden',
      }}
    >
      {hasPhoto ? (
        <>
          <img
            src={coverImage}
            alt={title ? `${title} cover` : `${category} event cover`}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              display: 'block',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(20, 8, 5, 0.08) 0%, rgba(20, 8, 5, 0.22) 55%, rgba(20, 8, 5, 0.62) 100%)',
              pointerEvents: 'none',
            }}
          />
        </>
      ) : (
        <svg
          viewBox="0 0 640 360"
          preserveAspectRatio="xMidYMid slice"
          style={{ width: '100%', height: '100%' }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={gradId} cx="30%" cy="25%" r="70%">
              <stop offset="0%" stopColor={colors.c} stopOpacity="0.58" />
              <stop offset="100%" stopColor={colors.a} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill={`url(#${gradId})`} />
          <circle
            cx={470 + (seed % 40)}
            cy={115 + (seed % 30)}
            r={105}
            stroke={colors.c}
            strokeWidth="1.5"
            strokeOpacity="0.45"
            fill="none"
          />
          <circle
            cx={470 + (seed % 40)}
            cy={115 + (seed % 30)}
            r={64}
            fill={colors.c}
            fillOpacity="0.16"
          />
          <path
            d={`M-20 ${260 + (seed % 30)} Q 210 ${150 + (seed % 40)}, 430 250 T 680 190`}
            stroke={colors.b}
            strokeWidth="2"
            strokeOpacity="0.45"
            fill="none"
          />
          <rect
            x={52 + seed}
            y={58}
            width="54"
            height="54"
            rx="14"
            transform={`rotate(${14 + (seed % 20)} ${52 + seed} 58)`}
            stroke="var(--cover-stroke-frame)"
            strokeWidth="1.5"
            fill="none"
          />
        </svg>
      )}
      {showCategoryPill && (
        <div
          style={{
            position: 'absolute',
            left: 14,
            bottom: 12,
            zIndex: 2,
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--cover-label-bg)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--cover-label-text)',
            letterSpacing: '0.02em',
          }}
        >
          {category}
        </div>
      )}
    </div>
  );
}
