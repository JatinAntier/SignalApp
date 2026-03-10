// ─── FILE: src/constants/ui.js ──────────────────────────────────

/**
 * UI design tokens: colors, fonts, spacing, sizing, and animation constants.
 * All visual constants are centralized here — no inline magic values.
 * @module constants/ui
 */

/**
 * Color palette for the application.
 * Supports both dark and light themes.
 * @type {Object}
 */
export const COLORS = {
  dark: {
    primary: '#3A76F0',
    primaryLight: '#5B93F5',
    primaryDark: '#2958B8',
    background: '#0B0B0B',
    surface: '#1B1B1B',
    surfaceElevated: '#252525',
    card: '#1F1F1F',
    text: '#EAEAEA',
    textSecondary: '#8A8A8A',
    textTertiary: '#5A5A5A',
    border: '#333333',
    borderLight: '#2A2A2A',
    sent: '#3A76F0',
    received: '#2C2C2E',
    error: '#E94B4B',
    errorLight: '#FF6B6B',
    success: '#4CAF50',
    successLight: '#66CF6A',
    warning: '#FFA726',
    unread: '#3A76F0',
    online: '#4CAF50',
    overlay: 'rgba(0, 0, 0, 0.6)',
    modalBackground: 'rgba(0, 0, 0, 0.75)',
    skeleton: '#2A2A2A',
    skeletonHighlight: '#3A3A3A',
    inputBackground: '#252525',
    inputBorder: '#3A3A3A',
    divider: '#2A2A2A',
    badge: '#E94B4B',
    badgeText: '#FFFFFF',
    headerBackground: '#1B1B1B',
    tabBarBackground: '#1B1B1B',
    encryptionBanner: '#1A2E1A',
    encryptionText: '#66CF6A',
    statusBar: 'light-content',
  },
  light: {
    primary: '#3A76F0',
    primaryLight: '#6B9CF5',
    primaryDark: '#2958B8',
    background: '#FFFFFF',
    surface: '#F6F6F6',
    surfaceElevated: '#FFFFFF',
    card: '#FFFFFF',
    text: '#1A1A1A',
    textSecondary: '#6B6B6B',
    textTertiary: '#9A9A9A',
    border: '#E0E0E0',
    borderLight: '#EBEBEB',
    sent: '#3A76F0',
    received: '#E8E8EC',
    error: '#D32F2F',
    errorLight: '#E57373',
    success: '#388E3C',
    successLight: '#66BB6A',
    warning: '#F57C00',
    unread: '#3A76F0',
    online: '#388E3C',
    overlay: 'rgba(0, 0, 0, 0.4)',
    modalBackground: 'rgba(0, 0, 0, 0.5)',
    skeleton: '#E0E0E0',
    skeletonHighlight: '#F0F0F0',
    inputBackground: '#F6F6F6',
    inputBorder: '#E0E0E0',
    divider: '#EBEBEB',
    badge: '#D32F2F',
    badgeText: '#FFFFFF',
    headerBackground: '#FFFFFF',
    tabBarBackground: '#FFFFFF',
    encryptionBanner: '#E8F5E9',
    encryptionText: '#2E7D32',
    statusBar: 'dark-content',
  },
};

/**
 * Font family definitions.
 * @type {Object}
 */
export const FONTS = {
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
  mono: 'Courier',
};

/**
 * Font size scale in density-independent pixels.
 * @type {Object}
 */
export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  body: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  title: 28,
  hero: 34,
};

/**
 * Line height multipliers for typography.
 * @type {Object}
 */
export const LINE_HEIGHTS = {
  tight: 1.2,
  normal: 1.4,
  relaxed: 1.6,
  loose: 1.8,
};

/**
 * Spacing scale in density-independent pixels.
 * @type {Object}
 */
export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  massive: 64,
};

/**
 * Border radius constants.
 * @type {Object}
 */
export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  round: 999,
};

/**
 * Standard component sizing.
 * @type {Object}
 */
export const SIZING = {
  avatarXs: 24,
  avatarSm: 32,
  avatarMd: 40,
  avatarLg: 56,
  avatarXl: 80,
  avatarXxl: 120,
  headerHeight: 56,
  tabBarHeight: 50,
  inputHeight: 44,
  buttonHeight: 48,
  fabSize: 56,
  badgeSize: 20,
  iconSm: 16,
  iconMd: 20,
  iconLg: 24,
  iconXl: 32,
  maxBubbleWidth: 280,
  minBubbleWidth: 60,
  maxInputLines: 4,
  otpBoxSize: 48,
  otpBoxCount: 6,
  qrCodeSize: 250,
  safetyNumberGroupSize: 5,
};

/**
 * Animation duration constants in milliseconds.
 * @type {Object}
 */
export const ANIMATION = {
  fast: 150,
  normal: 300,
  slow: 500,
  splash: 1200,
  spring: {
    damping: 8,
    stiffness: 120,
    mass: 1,
  },
  shake: {
    duration: 400,
    count: 3,
    distance: 10,
  },
  fadeIn: 200,
  fadeOut: 150,
  slideUp: 300,
  cooldownSeconds: 60,
};

/**
 * Shadow styles for elevation.
 * @type {Object}
 */
export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
};

/**
 * Z-index layering constants.
 * @type {Object}
 */
export const Z_INDEX = {
  base: 0,
  card: 1,
  header: 10,
  overlay: 20,
  modal: 30,
  toast: 40,
  tooltip: 50,
};

/**
 * Returns the color palette for the specified theme.
 * @param {string} theme - 'dark' or 'light'
 * @returns {Object} Color palette for the theme
 */
export const getThemeColors = (theme) => {
  return theme === 'light' ? COLORS.light : COLORS.dark;
};

/**
 * Compatibility aliases for components that use uppercase or
 * legacy naming conventions (e.g. UI.HEADER_HEIGHT, SPACING.XL).
 */

/** @type {Object} Legacy UI sizing constants */
export const UI = {
  HEADER_HEIGHT: SIZING.headerHeight,
  TAB_BAR_HEIGHT: SIZING.tabBarHeight,
  INPUT_HEIGHT: SIZING.inputHeight,
  BUTTON_HEIGHT: SIZING.buttonHeight,
  FAB_SIZE: SIZING.fabSize,
  BADGE_SIZE: SIZING.badgeSize,
  MAX_BUBBLE_WIDTH: SIZING.maxBubbleWidth,
  MIN_BUBBLE_WIDTH: SIZING.minBubbleWidth,
  QR_CODE_SIZE: SIZING.qrCodeSize,
  OTP_BOX_SIZE: SIZING.otpBoxSize,
  OTP_BOX_COUNT: SIZING.otpBoxCount,
};

/** @type {Object} Theme color shortcuts and theme-specific palettes */
export const THEME = {
  PRIMARY: COLORS.dark.primary,
  PRIMARY_LIGHT: COLORS.dark.primaryLight,
  PRIMARY_DARK: COLORS.dark.primaryDark,
  DANGER: COLORS.dark.error,
  SUCCESS: COLORS.dark.success,
  WARNING: COLORS.dark.warning,
  DARK: {
    bgPrimary: COLORS.dark.background,
    bgSecondary: COLORS.dark.surface,
    textPrimary: COLORS.dark.text,
    textSecondary: COLORS.dark.textSecondary,
    border: COLORS.dark.border,
    header: COLORS.dark.headerBackground,
  },
  LIGHT: {
    bgPrimary: COLORS.light.background,
    bgSecondary: COLORS.light.surface,
    textPrimary: COLORS.light.text,
    textSecondary: COLORS.light.textSecondary,
    border: COLORS.light.border,
    header: COLORS.light.headerBackground,
  },
};

// Re-export SPACING with uppercase keys for compatibility
Object.assign(SPACING, {
  XXS: SPACING.xxs,
  XS: SPACING.xs,
  S: SPACING.sm,
  M: SPACING.md,
  L: SPACING.lg,
  XL: SPACING.xl,
  XXL: SPACING.xxl,
  XXXL: SPACING.xxxl,
});

// Re-export SIZING with uppercase/FONT keys for compatibility
Object.assign(SIZING, {
  FONT_XS: FONT_SIZES.xs,
  FONT_S: FONT_SIZES.sm,
  FONT_M: FONT_SIZES.md,
  FONT_L: FONT_SIZES.lg,
  FONT_XL: FONT_SIZES.xl,
  FONT_XXL: FONT_SIZES.xxl,
  AVATAR_SM: SIZING.avatarSm,
  AVATAR_MD: SIZING.avatarMd,
  AVATAR_LG: SIZING.avatarLg,
  AVATAR_XL: SIZING.avatarXl,
  AVATAR_XXL: SIZING.avatarXxl,
  ICON_SM: SIZING.iconSm,
  ICON_MD: SIZING.iconMd,
  ICON_LG: SIZING.iconLg,
  ICON_XL: SIZING.iconXl,
});

export default {
  COLORS,
  FONTS,
  FONT_SIZES,
  LINE_HEIGHTS,
  SPACING,
  RADIUS,
  SIZING,
  ANIMATION,
  SHADOWS,
  Z_INDEX,
  UI,
  THEME,
  getThemeColors,
};
