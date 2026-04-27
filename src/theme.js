// VOEMA Design System — BMW-Inspired
// Precision. Performance. Zero radius. Angular geometry.

export const COLORS = {
  // Dark surfaces (BMW ink)
  ink: '#262626',
  inkLight: '#3a3a3a',
  inkHover: '#333333',

  // Light surfaces
  surface: '#ffffff',
  bg: '#f8f8f8',

  // Text
  textPrimary: '#262626',
  textSecondary: '#757575',  // BMW meta gray
  textMuted: '#bbbbbb',      // BMW silver
  textInverted: '#ffffff',

  // Accent — VOEMA orange (BMW blue's role: interactive only, never decorative)
  brand: '#FF5722',
  brandDark: '#E64A19',
  brandSubtle: 'rgba(255,87,34,0.08)',

  // Semantic
  success: '#4CAF50',
  warning: '#FF9800',
  danger: '#ef4444',
  info: '#2196F3',

  // Borders
  border: '#e5e5e5',
  borderDark: '#444444',
};

export const FONTS = {
  sans: "'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif",
  mono: "'JetBrains Mono', Consolas, 'Courier New', monospace",
};

// BMW weight extremes: 300 display, 400 body, 700 buttons, 900 nav
export const WEIGHTS = { display: 300, body: 400, medium: 500, button: 700, nav: 900 };

// BMW uses virtually no shadows — depth from dark/light section contrast
export const SHADOWS = { none: 'none', float: '0 8px 32px rgba(0,0,0,0.18)' };

export const SPACING = {
  xs: '4px', sm: '8px', md: '16px', lg: '24px',
  xl: '32px', '2xl': '48px', '3xl': '64px',
};

// BMW: tight line-heights throughout, 1.15–1.30 range
export const LINE_HEIGHTS = { tight: 1.15, display: 1.30 };

export const LETTER_SPACING = {
  display: '0.12em',
  section: '0.10em',
  nav: '0.05em',
  button: '0.06em',
};

export const stageColors = {
  stage1: '#4CAF50',
  stage2: '#FF9800',
  stage3: '#ef4444',
};
