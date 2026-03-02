// ─── FILE: src/api/ProfileApi.js ──────────────────────────────────

/**
 * Encrypted profile GET/PUT API for managing user profiles.
 * @module api/ProfileApi
 */

import { API, buildUrl } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Fetches an encrypted profile by UUID and version.
 * @param {string} uuid - User UUID to fetch profile for
 * @param {string} version - Profile key version hash
 * @returns {Promise<Object>} Encrypted profile data
 */
const get = async (uuid, version) => {
  const url = buildUrl(API.PROFILE_GET, { uuid, version });
  return ApiClient.get(url);
};

/**
 * Updates own encrypted profile on the server.
 * @param {Object} encryptedProfile - Encrypted profile fields
 * @param {string} encryptedProfile.name - Encrypted name (base64)
 * @param {string} encryptedProfile.about - Encrypted about (base64)
 * @param {string} encryptedProfile.emoji - Encrypted emoji (base64)
 * @param {string} [encryptedProfile.avatarUrl] - Avatar CDN URL
 * @param {string} encryptedProfile.version - Profile key version
 * @returns {Promise<Object>} Server response
 */
const update = async (encryptedProfile) => {
  return ApiClient.put(API.PROFILE_PUT, encryptedProfile);
};

/**
 * Gets a presigned form for avatar upload to CDN.
 * @returns {Promise<Object>} Presigned upload form with url, key, headers
 */
const getAvatarForm = async () => {
  return ApiClient.get(API.PROFILE_AVATAR_FORM);
};

export { get, getAvatarForm, update };

export default { get, update, getAvatarForm };
