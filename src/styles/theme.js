/**
 * Shared Earthy Warm + Teal Theme Constants
 * Used by Three.js 3D scenes, Recharts analytics, and theme synchronization.
 */

export const PALETTE = {
  espresso: '#3B2621',
  espressoDeep: '#241512',
  espressoMid: '#2E1C18',
  espressoRaised: '#46302A',
  burntOrange: '#DC7032',
  orangeDeep: '#A04010',
  cream: '#EEE2C8',
  creamBaseLight: '#F8F1E2',
  cardLight: '#FFFDF7',
  peach: '#ECB99E',
  mauve: '#B0A4A6',
  mauveLightMuted: '#6B5E60',
  mauveLightSecondary: '#5C5052',
  deepTeal: '#03646B',
  tealLight: '#3FB5BF',
  warmKeyLight: '#FFD9B8',
  success: '#2FB5A0',
  warning: '#E8A33D',
  error: '#E5685D',
  info: '#3FB5BF',
};

export const THEME_MODES = {
  DARK: 'dark',
  LIGHT: 'light',
};

export const THEME_TOKENS = {
  dark: {
    bgBase: PALETTE.espressoDeep,
    bgSecondary: PALETTE.espressoMid,
    bgCard: PALETTE.espresso,
    textMain: PALETTE.cream,
    textMuted: PALETTE.mauve,
    axisTick: PALETTE.mauve,
    gridStroke: 'rgba(176, 164, 166, 0.12)',
    tooltipBg: PALETTE.espresso,
    tooltipBorder: 'rgba(220, 112, 50, 0.42)',
    tooltipText: PALETTE.cream,
    chartSeries: [
      PALETTE.burntOrange,
      PALETTE.tealLight,
      PALETTE.peach,
      PALETTE.mauve,
      PALETTE.cream,
      PALETTE.deepTeal,
    ],
    statusSeries: [
      PALETTE.warning,
      PALETTE.success,
      PALETTE.error,
      PALETTE.mauve,
    ],
  },
  light: {
    bgBase: PALETTE.creamBaseLight,
    bgSecondary: PALETTE.cream,
    bgCard: PALETTE.cardLight,
    textMain: PALETTE.espresso,
    textMuted: PALETTE.mauveLightMuted,
    axisTick: PALETTE.mauveLightSecondary,
    gridStroke: 'rgba(107, 94, 96, 0.14)',
    tooltipBg: PALETTE.espresso,
    tooltipBorder: 'rgba(220, 112, 50, 0.42)',
    tooltipText: PALETTE.cream,
    chartSeries: [
      PALETTE.burntOrange,
      PALETTE.deepTeal,
      PALETTE.orangeDeep,
      PALETTE.mauveLightMuted,
      PALETTE.tealLight,
      PALETTE.peach,
    ],
    statusSeries: [
      PALETTE.warning,
      PALETTE.success,
      PALETTE.error,
      PALETTE.mauveLightMuted,
    ],
  },
};

export const THREE_SCENE_COLORS = {
  glassPeach: PALETTE.peach,
  glassTeal: PALETTE.tealLight,
  glassRim: PALETTE.cream,
  copperMetal: PALETTE.burntOrange,
  copperHighlight: PALETTE.peach,
  tealCube: PALETTE.deepTeal,
  espressoPoly: PALETTE.espresso,
  orangeEdgeGlow: PALETTE.burntOrange,
  orbOrange: PALETTE.burntOrange,
  orbTeal: PALETTE.tealLight,
  particleCream: PALETTE.cream,
  particlePeach: PALETTE.peach,
  keyLight: PALETTE.warmKeyLight,
  rimLight: PALETTE.tealLight,
  pointLight: PALETTE.burntOrange,
  hemiSky: PALETTE.warmKeyLight,
  hemiGround: PALETTE.espressoDeep,
};

export const CHART_SERIES_ORDER = THEME_TOKENS.dark.chartSeries;
