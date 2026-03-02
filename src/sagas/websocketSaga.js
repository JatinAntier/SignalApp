// ─── FILE: src/sagas/websocketSaga.js ──────────────────────────────────

/**
 * WebSocket saga: connects to Signal server, routes incoming envelopes,
 * handles reconnection with exponential backoff.
 * @module sagas/websocketSaga
 */

import { eventChannel } from 'redux-saga';
import { call, delay, fork, put, race, select, take } from 'redux-saga/effects';

import { API } from '../constants/api';
import { CRYPTO } from '../constants/crypto';
import { getUuid } from '../store/auth/authSelectors';
import { receiveEnvelope } from '../store/chat/chatSlice';

const CONNECT_WS = 'ws/CONNECT';
const DISCONNECT_WS = 'ws/DISCONNECT';
const WS_STATUS = 'ws/STATUS';

const BACKOFF_DELAYS = [1000, 2000, 4000, 8000, 16000, CRYPTO.WS_MAX_BACKOFF_MS];

/**
 * Creates a redux-saga eventChannel wrapping a native WebSocket connection.
 * @param {string} url - WebSocket URL
 * @returns {Object} Event channel
 */
const createWebSocketChannel = (url) => {
  return eventChannel((emit) => {
    const ws = new WebSocket(url);

    ws.onopen = () => {
      emit({ type: 'OPEN' });
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        emit({ type: 'MESSAGE', data });
      } catch (parseError) {
        emit({ type: 'MESSAGE', data: event.data });
      }
    };

    ws.onerror = (error) => {
      emit({ type: 'ERROR', error: error.message || 'WebSocket error' });
    };

    ws.onclose = (event) => {
      emit({ type: 'CLOSE', code: event.code, reason: event.reason });
    };

    return () => {
      ws.close();
    };
  });
};

/**
 * Listens for messages from the WebSocket channel and dispatches envelopes.
 * @param {Object} channel - Event channel
 * @returns {Generator}
 */
function* listenForMessages(channel) {
  while (true) {
    const event = yield take(channel);

    if (event.type === 'MESSAGE') {
      yield put(receiveEnvelope(event.data));
    }

    if (event.type === 'CLOSE' || event.type === 'ERROR') {
      channel.close();
      return;
    }
  }
}

/**
 * Main WebSocket connection saga with reconnect logic.
 * Uses race pattern to allow clean disconnection.
 * @returns {Generator}
 */
function* connectWebSocket() {
  let backoffIndex = 0;

  while (true) {
    const uuid = yield select(getUuid);
    if (!uuid) {
      yield delay(5000);
      continue;
    }

    const wsUrl = `${API.BASE_URL.replace('https', 'wss')}${API.WEBSOCKET}?login=${uuid}&password=`;

    try {
      yield put({ type: WS_STATUS, payload: 'connecting' });
      const channel = yield call(createWebSocketChannel, wsUrl);
      yield put({ type: WS_STATUS, payload: 'connected' });
      backoffIndex = 0;

      const { disconnected } = yield race({
        task: call(listenForMessages, channel),
        disconnected: take(DISCONNECT_WS),
      });

      if (disconnected) {
        channel.close();
        yield put({ type: WS_STATUS, payload: 'disconnected' });
        return;
      }
    } catch (error) {
      yield put({ type: WS_STATUS, payload: 'error' });
    }

    const backoffDelay = BACKOFF_DELAYS[
      Math.min(backoffIndex, BACKOFF_DELAYS.length - 1)
    ];
    backoffIndex += 1;
    yield put({ type: WS_STATUS, payload: 'reconnecting' });
    yield delay(backoffDelay);
  }
}

/**
 * Root WebSocket saga: waits for CONNECT action, then manages connection lifecycle.
 * @returns {Generator}
 */
export default function* websocketSaga() {
  while (true) {
    yield take(CONNECT_WS);
    yield fork(connectWebSocket);
  }
}

export { CONNECT_WS, DISCONNECT_WS, WS_STATUS };
