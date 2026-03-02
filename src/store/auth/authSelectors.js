// ─── FILE: src/store/auth/authSelectors.js ──────────────────────────────────

/**
 * Auth state selectors for accessing authentication state from components.
 * @module store/auth/authSelectors
 */

/**
 * Selects the account UUID.
 * @param {Object} state - Redux state
 * @returns {string|null} Account UUID
 */
const getUuid = (state) => state.auth.uuid;

/**
 * Selects the phone number.
 * @param {Object} state - Redux state
 * @returns {string|null} E.164 phone number
 */
const getPhoneNumber = (state) => state.auth.phoneNumber;

/**
 * Selects the registration status.
 * @param {Object} state - Redux state
 * @returns {boolean} Whether registration is complete
 */
const getIsRegistered = (state) => state.auth.isRegistered;

/**
 * Selects the loading state.
 * @param {Object} state - Redux state
 * @returns {boolean} Loading status
 */
const getIsLoading = (state) => state.auth.isLoading;

/**
 * Selects the error message.
 * @param {Object} state - Redux state
 * @returns {string|null} Error message
 */
const getError = (state) => state.auth.error;

/**
 * Selects the provisional token.
 * @param {Object} state - Redux state
 * @returns {string|null} Provisional token for migration
 */
const getProvisionalToken = (state) => state.auth.provisionalToken;

/**
 * Selects the device ID.
 * @param {Object} state - Redux state
 * @returns {number|null} Device ID
 */
const getDeviceId = (state) => state.auth.deviceId;

/**
 * Selects the registration ID.
 * @param {Object} state - Redux state
 * @returns {number|null} Registration ID
 */
const getRegistrationId = (state) => state.auth.registrationId;

export {
  getDeviceId,
  getError,
  getIsLoading,
  getIsRegistered,
  getPhoneNumber,
  getProvisionalToken,
  getRegistrationId,
  getUuid,
};

export default {
  getUuid,
  getPhoneNumber,
  getIsRegistered,
  getIsLoading,
  getError,
  getProvisionalToken,
  getDeviceId,
  getRegistrationId,
};
