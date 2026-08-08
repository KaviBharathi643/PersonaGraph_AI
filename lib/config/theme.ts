/**
 * Centralized Design System Token Constants.
 */
export const THEME_TOKENS = {
  colors: {
    bg: '#0B0F19',
    surface: '#111827',
    surfaceBorder: '#1F2937',
    textPrimary: '#F3F4F6',
    textSecondary: '#9CA3AF',
    brand: '#6366F1',
    brandGlow: 'rgba(99, 102, 241, 0.35)',
    cyanGlow: 'rgba(6, 182, 212, 0.35)',
  },
  animation: {
    durationFast: 0.15,
    durationNormal: 0.25,
    durationSlow: 0.4,
    easeStandard: [0.4, 0.0, 0.2, 1],
  },
  zIndex: {
    dropdown: 1000,
    header: 1020,
    sidebar: 1030,
    modal: 1040,
    toast: 1050,
  },
} as const;
