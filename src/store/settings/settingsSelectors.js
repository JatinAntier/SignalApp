// ─── FILE: src/store/settings/settingsSelectors.js ──────────────────────────────────

/**
 * Settings state selectors.
 * @module store/settings/settingsSelectors
 */

const getTheme = (state) => state.settings.theme;
const getNotificationsEnabled = (state) => state.settings.notificationsEnabled;
const getReadReceipts = (state) => state.settings.readReceipts;
const getTypingIndicators = (state) => state.settings.typingIndicators;
const getDisappearingDefault = (state) => state.settings.disappearingDefault;
const getScreenLock = (state) => state.settings.screenLock;
const getSoundEnabled = (state) => state.settings.soundEnabled;
const getVibrationEnabled = (state) => state.settings.vibrationEnabled;
const getAllSettings = (state) => state.settings;

export {
  getAllSettings,
  getDisappearingDefault,
  getNotificationsEnabled,
  getReadReceipts,
  getScreenLock,
  getSoundEnabled,
  getTheme,
  getTypingIndicators,
  getVibrationEnabled,
};

export default {
  getTheme,
  getNotificationsEnabled,
  getReadReceipts,
  getTypingIndicators,
  getDisappearingDefault,
  getScreenLock,
  getSoundEnabled,
  getVibrationEnabled,
  getAllSettings,
};
