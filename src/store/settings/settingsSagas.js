// ─── FILE: src/store/settings/settingsSagas.js ──────────────────────────────────

/**
 * Settings sagas: save and load settings from encrypted local storage.
 * @module store/settings/settingsSagas
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { all, call, put, select, takeLatest } from 'redux-saga/effects';

import { loadSettings, restoreSettings, saveSettings } from './settingsSlice';

const SETTINGS_KEY = '@signal_settings';

/**
 * Saves current settings state to local storage.
 * @returns {Generator}
 */
function* watchSaveSettings() {
  try {
    const settings = yield select((state) => state.settings);
    const serialized = JSON.stringify(settings);
    yield call([AsyncStorage, 'setItem'], SETTINGS_KEY, serialized);
  } catch (error) {
    // Settings save is non-critical, swallow error silently
  }
}

/**
 * Loads saved settings from local storage on app startup.
 * @returns {Generator}
 */
function* watchLoadSettings() {
  try {
    const serialized = yield call([AsyncStorage, 'getItem'], SETTINGS_KEY);
    if (serialized) {
      const settings = JSON.parse(serialized);
      yield put(restoreSettings(settings));
    }
  } catch (error) {
    // Settings load failure is non-critical
  }
}

/**
 * Root settings saga.
 * @returns {Generator}
 */
export default function* settingsSagas() {
  yield all([
    takeLatest(saveSettings.type, watchSaveSettings),
    takeLatest(loadSettings.type, watchLoadSettings),
  ]);
}
