// ─── FILE: src/api/AccountApi.js ──────────────────────────────────

/**
 * Account registration API: OTP request, OTP verification, and account attributes.
 * @module api/AccountApi
 */

import { API, buildUrl } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Requests an SMS OTP for phone number verification.
 * @param {string} phoneNumber - E.164 formatted phone number
 * @returns {Promise<Object>} Server response
 */
const requestOtp = async (phoneNumber) => {
  return ApiClient.post(API.ACCOUNTS_SMS, { number: phoneNumber });
};

/**
 * Verifies an OTP code to complete account registration.
 * @param {string} phoneNumber - E.164 formatted phone number
 * @param {string} code - 6-digit OTP code
 * @param {number} registrationId - Device registration ID
 * @returns {Promise<Object>} Response with uuid, provisionalToken, etc.
 */
const verifyOtp = async (phoneNumber, code, registrationId) => {
  return ApiClient.put(API.ACCOUNTS_CODE, {
    number: phoneNumber,
    code,
    registrationId,
  });
};

/**
 * Updates account attributes on the server.
 * @param {Object} attributes - Account attributes to update
 * @returns {Promise<Object>} Server response
 */
const updateAttributes = async (attributes) => {
  return ApiClient.put(API.ACCOUNTS_ATTRIBUTES, attributes);
};

/**
 * Unregisters the account (used during device transfer).
 * @returns {Promise<Object>} Server response
 */
const unregister = async () => {
  return ApiClient.put(API.ACCOUNTS_ATTRIBUTES, { unregistered: true });
};

export { requestOtp, unregister, updateAttributes, verifyOtp };

export default { requestOtp, verifyOtp, updateAttributes, unregister };
