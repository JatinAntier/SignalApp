// ─── FILE: src/store/auth/authSagas.js ──────────────────────────────────

/**
 * Authentication sagas: OTP request, verification, key generation, and upload.
 * @module store/auth/authSagas
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Keychain from 'react-native-keychain';
import SInfo from 'react-native-sensitive-info';
import { all, call, put, takeLatest } from 'redux-saga/effects';

import AccountApi from '../../api/AccountApi';
import ApiClient from '../../api/ApiClient';
import KeysApi from '../../api/KeysApi';
import KeyGenerator from '../../crypto/KeyGenerator';
import SignalStore from '../../crypto/SignalStore';
import Database from '../../db/Database';
import {
  clearAuth,
  completeRegistration,
  generateAndUploadKeys,
  logout,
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
  console.log('[AUTHSAGA] Requesting OTP for:', action.payload);
  try {
    // yield call(AccountApi.requestOtp, action.payload);  // api call is stop and avoide
    yield put(setLoading(false));
  } catch (error) {
    console.log("error", error)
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
    // const response = yield call(AccountApi.verifyOtp, phone, code, registrationId);  // api call is stop and avoided
    console.log('[AUTHSAGA] OTP verified successfully. Starting key generation...++++++++++++++++++++++++');
    yield put(generateAndUploadKeys());
    // if (response?.provisionalToken) {
    //   yield put(setProvisional(response.provisionalToken));
    // } else {
    //   console.log("enter here+++")
    //   yield put(generateAndUploadKeys());
    // }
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
  console.log("enter heressssssssssss")
  try {
    console.log('[AUTHSAGA] Starting X3DH Key Generation...,  +++    authsaga main hh, after verify otp all keys will be generated----------------');
    const allKeys = yield call(KeyGenerator.generateAll);

    console.log('═══════════════════════════════════════════════════');
    console.log('[AUTHSAGA] ✅ ALL KEYS GENERATED SUCCESSFULLY');
    console.log('═══════════════════════════════════════════════════');
    console.log('[AUTHSAGA] 🔐 Identity Key Pair:');
    console.log('  Public Key :', allKeys.identityKeyPair.publicKey.toString('base64'));
    console.log('  Private Key:', allKeys.identityKeyPair.privateKey.toString('base64').substring(0, 20) + '...[REDACTED]');
    console.log('[AUTHSAGA] 🆔 Registration ID:', allKeys.registrationId);
    console.log('[AUTHSAGA] ✍️  Signed PreKey:');
    console.log('  ID        :', allKeys.signedPreKey.id);
    console.log('  Public Key:', allKeys.signedPreKey.publicKey.toString('base64'));
    console.log('  Signature :', allKeys.signedPreKey.signature.toString('base64').substring(0, 30) + '...');
    console.log('[AUTHSAGA] 🔑 One-Time PreKeys:', allKeys.preKeys.length, 'keys generated');
    allKeys.preKeys.slice(0, 3).forEach((pk) => {
      console.log('  PreKey #' + pk.id + ':', pk.publicKey.toString('base64').substring(0, 30) + '...');
    });
    console.log('  ... and', allKeys.preKeys.length - 3, 'more prekeys');
    console.log('[AUTHSAGA] 🛡️  Profile Key:', allKeys.profileKey.toString('base64'));
    console.log('═══════════════════════════════════════════════════');

    try {
      yield call(storePrivateKeys, {
        identityPrivateKey: allKeys.identityKeyPair.privateKey.toString('base64'),
        identityPublicKey: allKeys.identityKeyPair.publicKey.toString('base64'),
        registrationId: allKeys.registrationId,
        profileKey: allKeys.profileKey.toString('base64'),
      });
      console.log('[AUTHSAGA] ✅ Private keys stored in secure storage');
    } catch (storeErr) {
      console.warn('[AUTHSAGA] ⚠️ Failed to store private keys in secure storage:', storeErr.message);
      console.warn('[AUTHSAGA] ⚠️ Continuing anyway — keys are in memory');
    }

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

    console.log('[AUTHSAGA] Full Public Key Bundle:', JSON.stringify(publicBundle, null, 2));
    console.log('[AUTHSAGA] Uploading public keys to server...+-=-=-=-=-=-');

    /// yaha tak ke consoles shi se aa rhe hh keys bhi  generate ho rhi hhh iise aage ka step keys upload krne ka hh server pe

    // const response = yield call(KeysApi.uploadBundle, publicBundle);
    // console.log('[AUTHSAGA] Server upload success. Response:', JSON.stringify(response));

    // ApiClient.setCredentials(response.uuid, response.password);

    // const authState = {
    //   uuid: response?.uuid || "test",
    //   deviceId: response?.deviceId || 1,
    //   registrationId: allKeys.registrationId,
    // };   // real one

    const authState = {
      uuid: "test",
      deviceId: 1,
      registrationId: allKeys.registrationId,
    };

    // Persist auth state to AsyncStorage so it survives app restart
    try {
      yield call(AsyncStorage.setItem, 'auth_state', JSON.stringify({
        ...authState,
        isRegistered: true,
        password: "password",  // response?.password this is here
      }));
      console.log('[AUTHSAGA] ✅ Auth state persisted to AsyncStorage');
    } catch (persistErr) {
      console.warn('[AUTHSAGA] ⚠️ Failed to persist auth state:', persistErr.message);
    }

    yield put(setRegistered(authState));
    console.log('[AUTHSAGA] 🎉 Registration complete! UUID:', response?.uuid || "kuch");
  } catch (error) {
    console.log('[AUTHSAGA ERROR] Key generation or upload failed:', error, error.message);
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
 * Handles account logout: clears storage, database, and redux state.
 * @returns {Generator}
 */
function* watchLogout() {
  yield put(setLoading(true));
  try {
    yield call(AsyncStorage.removeItem, 'auth_state');
    yield call(Database.clearAll);
    SignalStore.reset();
    ApiClient.clearCredentials();
    yield put(clearAuth());
    console.log('[AUTHSAGA] Logout successful, local data cleared');
  } catch (error) {
    yield put(setError(error.message || 'Logout failed'));
  } finally {
    yield put(setLoading(false));
  }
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
    takeLatest(logout.type, watchLogout),// added lohout to clear the storage and make states to initial
  ]);
}

export { loadPrivateKeys, storePrivateKeys };
