// ─── FILE: src/store/settings/settingsSlice.js ──────────────────────────────────

/**
 * Settings state slice: theme, notifications, privacy, disappearing messages.
 * @module store/settings/settingsSlice
 */

import { createAction, createSlice } from '@reduxjs/toolkit';

const initialState = {
  theme: 'dark',
  notificationsEnabled: true,
  readReceipts: true,
  typingIndicators: true,
  disappearingDefault: 0,
  screenLock: false,
  soundEnabled: true,
  vibrationEnabled: true,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setTheme: (state, action) => {
      state.theme = action.payload;
    },
    setNotificationsEnabled: (state, action) => {
      state.notificationsEnabled = action.payload;
    },
    setReadReceipts: (state, action) => {
      state.readReceipts = action.payload;
    },
    setTypingIndicators: (state, action) => {
      state.typingIndicators = action.payload;
    },
    setDisappearingDefault: (state, action) => {
      state.disappearingDefault = action.payload;
    },
    setScreenLock: (state, action) => {
      state.screenLock = action.payload;
    },
    setSoundEnabled: (state, action) => {
      state.soundEnabled = action.payload;
    },
    setVibrationEnabled: (state, action) => {
      state.vibrationEnabled = action.payload;
    },
    restoreSettings: (state, action) => {
      Object.assign(state, action.payload);
    },
  },
});

const saveSettings = createAction('settings/saveSettings');
const loadSettings = createAction('settings/loadSettings');

export const {
  restoreSettings,
  setDisappearingDefault,
  setNotificationsEnabled,
  setReadReceipts,
  setScreenLock,
  setSoundEnabled,
  setTheme,
  setTypingIndicators,
  setVibrationEnabled,
} = settingsSlice.actions;

export { loadSettings, saveSettings };
export default settingsSlice.reducer;
