// ─── FILE: src/api/KeysApi.js ──────────────────────────────────

/**
 * Key bundle upload and fetch API for Signal Protocol key distribution.
 * @module api/KeysApi
 */

import { API, buildUrl } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Uploads the full key bundle (identity, signed prekey, one-time prekeys).
 * Only public keys are sent — private keys never leave the device.
 * @param {Object} bundle - Public key bundle
 * @param {string} bundle.identityKey - Base64 public identity key
 * @param {number} bundle.registrationId - Registration ID
 * @param {Object} bundle.signedPreKey - {id, pubKey, signature}
 * @param {Array<{id: number, pubKey: string}>} bundle.preKeys - One-time prekeys
 * @returns {Promise<Object>} Server response
 */
const uploadBundle = async (bundle) => {
  return ApiClient.put(API.KEYS_UPLOAD, bundle);
};

/**
 * Fetches a key bundle for a specific device of a user.
 * @param {string} uuid - Recipient UUID
 * @param {number} deviceId - Recipient device ID
 * @returns {Promise<Object>} Prekey bundle for session establishment
 */
const fetchBundle = async (uuid, deviceId) => {
  const url = buildUrl(API.KEYS_FETCH, { uuid, deviceId });
  return ApiClient.get(url);
};

/**
 * Fetches key bundles for all devices of a user.
 * @param {string} uuid - Recipient UUID
 * @returns {Promise<Object>} Key bundles for all devices
 */
const fetchAllBundles = async (uuid) => {
  const url = buildUrl(API.KEYS_FETCH_ALL, { uuid });
  console.log("url>>>>>>>>>",url)
  return ApiClient.get(url);
};

/**
 * Uploads a rotated signed prekey.
 * @param {Object} signedPreKey - {id, pubKey, signature}
 * @returns {Promise<Object>} Server response
 */
const uploadSignedPreKey = async (signedPreKey) => {
  return ApiClient.put(API.KEYS_SIGNED, signedPreKey);
};

/**
 * Uploads additional one-time prekeys for replenishment.
 * @param {Array<{id: number, pubKey: string}>} preKeys - New one-time prekeys
 * @returns {Promise<Object>} Server response
 */
const uploadPreKeys = async (preKeys) => {
  return ApiClient.put(API.KEYS_UPLOAD, { preKeys });
};

/**
 * Gets the server-side count of remaining one-time prekeys.
 * @returns {Promise<{count: number}>} Prekey count response
 */
const getPreKeyCount = async () => {
  return ApiClient.get(API.KEYS_COUNT);
};

export {
  fetchAllBundles,
  fetchBundle,
  getPreKeyCount,
  uploadBundle,
  uploadPreKeys,
  uploadSignedPreKey,
};

export default {
  uploadBundle,
  fetchBundle,
  fetchAllBundles,
  uploadSignedPreKey,
  uploadPreKeys,
  getPreKeyCount,
};
