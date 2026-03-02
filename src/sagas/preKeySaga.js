// ─── FILE: src/sagas/preKeySaga.js ──────────────────────────────────

/**
 * Prekey replenishment saga: monitors server-side prekey count and uploads
 * fresh one-time prekeys when depleted.
 * @module sagas/preKeySaga
 */

import { all, call, put, select, takeLatest } from 'redux-saga/effects';

import KeysApi from '../api/KeysApi';
import { CRYPTO } from '../constants/crypto';
import KeyGenerator from '../crypto/KeyGenerator';
import SignalStore from '../crypto/SignalStore';
import PreKeyRepo from '../db/PreKeyRepo';
import { getIsRegistered } from '../store/auth/authSelectors';

/**
 * Checks server-side prekey count and replenishes if below threshold.
 * Threshold is defined in CRYPTO.PREKEY_MIN_THRESHOLD.
 * @returns {Generator}
 */
function* checkAndReplenishPreKeys() {
  const isRegistered = yield select(getIsRegistered);
  if (!isRegistered) return;

  try {
    const { count } = yield call(KeysApi.getPreKeyCount);

    if (count < CRYPTO.PREKEY_MIN_THRESHOLD) {
      const startId = (yield call(PreKeyRepo.getMaxPreKeyId)) + 1;
      const newPreKeys = yield call(
        KeyGenerator.generatePreKeys,
        startId,
        CRYPTO.PREKEY_REPLENISH_BATCH_SIZE
      );

      // Store locally first
      yield call(PreKeyRepo.storePreKeyBatch, newPreKeys.map(pk => ({
        id: pk.id,
        pubKey: pk.publicKey.toString('base64'),
        privKey: pk.privateKey.toString('base64'),
      })));

      // Upload public keys to server
      const publicPreKeys = newPreKeys.map(pk => ({
        id: pk.id,
        pubKey: pk.publicKey.toString('base64'),
      }));
      yield call(KeysApi.uploadPreKeys, publicPreKeys);
    }
  } catch (error) {
    // Replenishment failure is non-critical, will retry on next check
  }
}

/**
 * Rotates the signed prekey according to rotation internal.
 * Signed prekeys are rotated every 7 days per spec.
 * @returns {Generator}
 */
function* rotateSignedPreKey() {
  const isRegistered = yield select(getIsRegistered);
  if (!isRegistered) return;

  try {
    const latest = yield call(PreKeyRepo.getLatestSignedPreKey);
    const now = Date.now();

    if (!latest || (now - latest.createdAt > CRYPTO.SIGNED_PREKEY_ROTATE_MS)) {
      const identityKeyPair = yield call(SignalStore.getIdentityKeyPair);
      const nextId = (yield call(PreKeyRepo.getMaxSignedPreKeyId)) + 1;

      const newSignedPreKey = yield call(
        KeyGenerator.generateSignedPreKey,
        identityKeyPair.privateKey,
        nextId
      );

      yield call(PreKeyRepo.storeSignedPreKey,
        newSignedPreKey.id,
        newSignedPreKey.publicKey.toString('base64'),
        newSignedPreKey.privateKey.toString('base64'),
        newSignedPreKey.signature.toString('base64')
      );

      yield call(KeysApi.uploadSignedPreKey, {
        id: newSignedPreKey.id,
        pubKey: newSignedPreKey.publicKey.toString('base64'),
        signature: newSignedPreKey.signature.toString('base64')
      });

      // Cleanup old signed prekeys after rotation
      yield call(PreKeyRepo.removeOldSignedPreKeys, CRYPTO.SIGNED_PREKEY_ROTATE_MS * 4);
    }
  } catch (error) {
    // Rotation failure is non-critical
  }
}

/**
 * Monitor registration and app startup to trigger prekey maintenance.
 * @returns {Generator}
 */
export default function* preKeySaga() {
  yield all([
    takeLatest('auth/setRegistered', checkAndReplenishPreKeys),
    takeLatest('auth/setRegistered', rotateSignedPreKey),
    takeLatest('app/STARTUP', checkAndReplenishPreKeys),
    takeLatest('app/STARTUP', rotateSignedPreKey),
  ]);
}
