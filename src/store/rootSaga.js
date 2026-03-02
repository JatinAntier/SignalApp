// ─── FILE: src/store/rootSaga.js ──────────────────────────────────

/**
 * Root saga combining all saga watchers.
 * @module store/rootSaga
 */

import { all } from 'redux-saga/effects';

import authSagas from './auth/authSagas';
import chatSagas from './chat/chatSagas';
import groupSagas from './group/groupSagas';
import profileSagas from './profile/profileSagas';
import settingsSagas from './settings/settingsSagas';
import preKeySaga from '../sagas/preKeySaga';
import transferSaga from '../sagas/transferSaga';
import websocketSaga from '../sagas/websocketSaga';

/**
 * Root saga generator that forks all domain saga watchers.
 * @returns {Generator}
 */
export default function* rootSaga() {
  yield all([
    authSagas(),
    chatSagas(),
    groupSagas(),
    preKeySaga(),
    profileSagas(),
    settingsSagas(),
    transferSaga(),
    websocketSaga(),
  ]);
}
