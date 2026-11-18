import { useReducedMotion } from 'framer-motion';

export const EASING_SMOOTH = [0.16, 1, 0.3, 1];
export const EASING_SPRING = { type: 'spring', stiffness: 360, damping: 28, mass: 0.8 };

export function useMotionPreference() {
  const prefersReduced = useReducedMotion();
  return {
    reduced: Boolean(prefersReduced),
    transitionFast: prefersReduced ? { duration: 0 } : { duration: 0.18, ease: EASING_SMOOTH },
    transitionBase: prefersReduced ? { duration: 0 } : { duration: 0.36, ease: EASING_SMOOTH },
    transitionSlow: prefersReduced ? { duration: 0 } : { duration: 0.55, ease: EASING_SMOOTH },
  };
}

export const pageVariants = {
  initial: (reduced) => (reduced ? { opacity: 1 } : { opacity: 0, y: 12 }),
  animate: (reduced) => ({
    opacity: 1,
    y: 0,
    transition: reduced ? { duration: 0 } : { duration: 0.32, ease: EASING_SMOOTH },
  }),
  exit: (reduced) => (reduced ? { opacity: 1 } : { opacity: 0, y: -8, transition: { duration: 0.18 } }),
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASING_SMOOTH },
  },
};

export const fadeUpViewport = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.48, ease: EASING_SMOOTH },
};

export const cardHover = {
  y: -4,
  transition: { duration: 0.2, ease: EASING_SMOOTH },
};

export const buttonPress = {
  whileTap: { scale: 0.97 },
  transition: { duration: 0.12 },
};

export const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const modalPanelVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.24, ease: EASING_SMOOTH },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.16 },
  },
};

export const toastVariants = {
  initial: { opacity: 0, x: 24, scale: 0.96 },
  animate: { opacity: 1, x: 0, scale: 1, transition: { duration: 0.24, ease: EASING_SMOOTH } },
  exit: { opacity: 0, x: 24, scale: 0.96, transition: { duration: 0.18 } },
};

export const errorShakeVariants = {
  idle: { x: 0 },
  shake: {
    x: [0, -6, 6, -4, 4, 0],
    transition: { duration: 0.35 },
  },
};
