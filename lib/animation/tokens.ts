/**
 * Centralized Animation Tokens & Framer Motion Preset Configuration.
 * Standardizing durations, easings, spring configurations, and page transitions across PersonaGraph AI.
 */

export const ANIMATION_DURATIONS = {
  FAST: 0.15,
  NORMAL: 0.25,
  SLOW: 0.4,
  SPRING: 0.5,
} as const;

export const ANIMATION_EASINGS = {
  DEFAULT: [0.4, 0, 0.2, 1],
  EASE_IN_OUT: [0.4, 0, 0.2, 1],
  EASE_OUT: [0, 0, 0.2, 1],
  EASE_IN: [0.4, 0, 1, 1],
  BOUNCE: [0.68, -0.55, 0.265, 1.55],
} as const;

export const ANIMATION_SPRINGS = {
  STIFF: { type: 'spring', stiffness: 300, damping: 30 },
  GENTLE: { type: 'spring', stiffness: 120, damping: 14 },
  BOUNCY: { type: 'spring', stiffness: 400, damping: 20 },
} as const;

export const STAGGER_TIMINGS = {
  FAST: 0.04,
  NORMAL: 0.08,
  SLOW: 0.12,
} as const;

export const PAGE_TRANSITION_VARIANTS = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: ANIMATION_DURATIONS.NORMAL, ease: ANIMATION_EASINGS.EASE_OUT } },
  exit: { opacity: 0, y: -8, transition: { duration: ANIMATION_DURATIONS.FAST, ease: ANIMATION_EASINGS.EASE_IN } },
};

export const CARD_HOVER_VARIANTS = {
  initial: { scale: 1, y: 0 },
  hover: { scale: 1.015, y: -2, transition: { duration: ANIMATION_DURATIONS.FAST } },
};
