// ─── FILE: src/sagas/transferSaga.js ──────────────────────────────────

/**
 * Transfer saga: handles device migration and unregistering accounts.
 * @module sagas/transferSaga
 */

import { all, call, put, takeLatest } from 'redux-saga/effects';

import AsyncStorage from '@react-native-async-storage/async-storage';
import AccountApi from '../api/AccountApi';
import ApiClient from '../api/ApiClient';
import Database from '../db/Database';
import SignalStore from '../crypto/SignalStore';
import { clearAuth, setError, setLoading } from '../store/auth/authSlice';

/**
 * Unregisters the account and wipes all local data.
 * Used during device migration or account deletion.
 * @returns {Generator}
 */
function* watchUnregister() {
  yield put(setLoading(true));
  try {
    yield call(AccountApi.unregister);
    yield call(AsyncStorage.removeItem, 'auth_state');
    yield call(Database.clearAll);
    SignalStore.reset();
    ApiClient.clearCredentials();

    yield put(clearAuth());
    yield put(setLoading(false));
  } catch (error) {
    yield put(setError(error.message || 'Failed to unregister account'));
  }
}

/**
 * Handles device transfer flow (stubbed logic for demo purposes).
 * @param {{payload: {provisionalToken: string}}} action
 * @returns {Generator}
 */
function* watchDeviceTransfer(action) {
  yield put(setLoading(true));
  try {
    // In actual Signal Protocol, this involves a QR code handoff
    // with a provisional token and Diffie-Hellman setup.
    // For this demo, we'll simulate account wiped locally.
    yield call(Database.clearAll);
    SignalStore.reset();
    ApiClient.clearCredentials();

    yield put(clearAuth());
    yield put(setLoading(false));
  } catch (error) {
    yield put(setError(error.message || 'Transfer failed'));
  }
}

/**
 * Root transfer saga.
 * @returns {Generator}
 */
export default function* transferSaga() {
  yield all([
    takeLatest('transfer/UNREGISTER', watchUnregister),
    takeLatest('transfer/START_TRANSFER', watchDeviceTransfer),
  ]);
}
