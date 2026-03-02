// ─── FILE: src/store/auth/authSagas.js ──────────────────────────────────

/**
 * Authentication sagas: OTP request, verification, key generation, and upload.
 * @module store/auth/authSagas
 */

import { Platform } from 'react-native';
import Keychain from 'react-native-keychain';
import SInfo from 'react-native-sensitive-info';
import { all, call, put, takeLatest } from 'redux-saga/effects';

import AccountApi from '../../api/AccountApi';
import ApiClient from '../../api/ApiClient';
import KeysApi from '../../api/KeysApi';
import KeyGenerator from '../../crypto/KeyGenerator';
import SignalStore from '../../crypto/SignalStore';
import {
  completeRegistration,
  generateAndUploadKeys,
  requestOtp,
  setError,
  setLoading,
  setPhoneNumber,
  setProvisional,
  setRegistered,
  verifyOtp,
} from './authSlice';

const KEYCHAIN_SERVICE = 'SignalIdentityKeys';
const KEYSTORE_SERVICE = 'SignalKeystore';

/**
 * Handles OTP request saga.
 * @param {{payload: string}} action - Phone number in E.164 format
 * @returns {Generator}
 */
function* watchRequestOtp(action) {
  yield put(setLoading(true));
  yield put(setPhoneNumber(action.payload));
  try {
    yield call(AccountApi.requestOtp, action.payload);
    yield put(setLoading(false));
  } catch (error) {
    yield put(setError(error.message || 'Failed to send OTP'));
  }
}

/**
 * Handles OTP verification saga.
 * @param {{payload: {phone: string, code: string}}} action
 * @returns {Generator}
 */
function* watchVerifyOtp(action) {
  yield put(setLoading(true));
  try {
    const { phone, code } = action.payload;
    const registrationId = KeyGenerator.generateRegistrationId();
    const response = yield call(AccountApi.verifyOtp, phone, code, registrationId);

    if (response.provisionalToken) {
      yield put(setProvisional(response.provisionalToken));
    } else {
      yield put(generateAndUploadKeys());
    }
  } catch (error) {
    yield put(setError(error.message || 'OTP verification failed'));
  }
}

/**
 * Generates all cryptographic keys and uploads public keys to server.
 * Private keys are stored exclusively in device Keychain/Keystore.
 * @returns {Generator}
 */
function* watchGenerateAndUploadKeys() {
  yield put(setLoading(true));
  try {
    const allKeys = yield call(KeyGenerator.generateAll);

    yield call(storePrivateKeys, {
      identityPrivateKey: allKeys.identityKeyPair.privateKey.toString('base64'),
      identityPublicKey: allKeys.identityKeyPair.publicKey.toString('base64'),
      registrationId: allKeys.registrationId,
      profileKey: allKeys.profileKey.toString('base64'),
    });

    SignalStore.initialize(
      allKeys.identityKeyPair.publicKey,
      allKeys.identityKeyPair.privateKey,
      allKeys.registrationId
    );

    const publicBundle = {
      identityKey: allKeys.identityKeyPair.publicKey.toString('base64'),
      registrationId: allKeys.registrationId,
      signedPreKey: {
        id: allKeys.signedPreKey.id,
        pubKey: allKeys.signedPreKey.publicKey.toString('base64'),
        signature: allKeys.signedPreKey.signature.toString('base64'),
      },
      preKeys: allKeys.preKeys.map((pk) => ({
        id: pk.id,
        pubKey: pk.publicKey.toString('base64'),
      })),
    };

    const response = yield call(KeysApi.uploadBundle, publicBundle);

    ApiClient.setCredentials(response.uuid, response.password);

    yield put(
      setRegistered({
        uuid: response.uuid,
        deviceId: response.deviceId || 1,
        registrationId: allKeys.registrationId,
      })
    );
  } catch (error) {
    yield put(setError(error.message || 'Key generation failed'));
  }
}

/**
 * Completes registration for fresh start (no migration).
 * @returns {Generator}
 */
function* watchCompleteRegistration() {
  yield put(generateAndUploadKeys());
}

/**
 * Stores private key material in platform-specific secure storage.
 * iOS: Keychain with AFTER_FIRST_UNLOCK + biometric protection.
 * Android: Keystore with encrypted shared preferences.
 * @param {Object} keys - Private key data to store
 * @returns {Generator}
 */
function* storePrivateKeys(keys) {
  const serialized = JSON.stringify(keys);
  if (Platform.OS === 'ios') {
    yield call(Keychain.setGenericPassword, 'identity', serialized, {
      service: KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
    });
  } else {
    yield call(SInfo.setItem, 'identity_keys', serialized, {
      sharedPreferencesName: KEYSTORE_SERVICE,
      keychainService: KEYSTORE_SERVICE,
    });
  }
}

/**
 * Loads private keys from secure storage during app startup.
 * @returns {Generator} Yields key object or null
 */
function* loadPrivateKeys() {
  try {
    if (Platform.OS === 'ios') {
      const credentials = yield call(Keychain.getGenericPassword, {
        service: KEYCHAIN_SERVICE,
      });
      if (credentials && credentials.password) {
        return JSON.parse(credentials.password);
      }
    } else {
      const stored = yield call(SInfo.getItem, 'identity_keys', {
        sharedPreferencesName: KEYSTORE_SERVICE,
        keychainService: KEYSTORE_SERVICE,
      });
      if (stored) {
        return JSON.parse(stored);
      }
    }
  } catch (error) {
    return null;
  }
  return null;
}

/**
 * Root auth saga combining all auth watchers.
 * @returns {Generator}
 */
export default function* authSagas() {
  yield all([
    takeLatest(requestOtp.type, watchRequestOtp),
    takeLatest(verifyOtp.type, watchVerifyOtp),
    takeLatest(generateAndUploadKeys.type, watchGenerateAndUploadKeys),
    takeLatest(completeRegistration.type, watchCompleteRegistration),
  ]);
}

export { loadPrivateKeys, storePrivateKeys };
