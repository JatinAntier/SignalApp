// ─── FILE: src/constants/api.js ──────────────────────────────────

/**
 * All API endpoint strings and server configuration constants.
 * Every network endpoint is defined here — no magic strings elsewhere.
 * @module constants/api
 */

/**
 * API endpoint constants for all server communication.
 * @type {Object}
 */
export const API = {
  /** @type {string} Base URL for the Signal-compatible API server */
  BASE_URL: 'https://api.yoursignalapp.com',

  /** @type {string} Request SMS OTP for registration */
  ACCOUNTS_SMS: '/v1/accounts/sms',

  /** @type {string} Verify OTP code to complete registration */
  ACCOUNTS_CODE: '/v1/accounts/code',

  /** @type {string} Update account attributes (e.g., unregister) */
  ACCOUNTS_ATTRIBUTES: '/v1/accounts/attributes',

  /** @type {string} Upload key bundle (identity, signed, one-time prekeys) */
  KEYS_UPLOAD: '/v1/keys',

  /** @type {string} Fetch key bundle for a specific device */
  KEYS_FETCH: '/v1/keys/:uuid/:deviceId',

  /** @type {string} Fetch key bundles for all devices of a user */
  KEYS_FETCH_ALL: '/v1/keys/:uuid/all',

  /** @type {string} Upload rotated signed prekey */
  KEYS_SIGNED: '/v1/keys/signed',

  /** @type {string} Get current server prekey count */
  KEYS_COUNT: '/v1/keys/count',

  /** @type {string} Send encrypted message envelopes to a recipient */
  MESSAGES_SEND: '/v1/messages/:uuid',

  /** @type {string} Fetch encrypted profile by UUID and version */
  PROFILE_GET: '/v1/profile/:uuid/:version',

  /** @type {string} Update own encrypted profile */
  PROFILE_PUT: '/v1/profile',

  /** @type {string} Get presigned form for avatar upload */
  PROFILE_AVATAR_FORM: '/v1/profile/avatar/form',

  /** @type {string} Get presigned form for attachment upload */
  ATTACHMENT_FORM: '/v2/attachments/form/upload',

  /** @type {string} Fetch sender certificate for sealed sender */
  CERT_DELIVERY: '/v1/certificate/delivery',

  /** @type {string} Create a new messaging group */
  GROUPS_CREATE: '/v1/groups',

  /** @type {string} Update group metadata */
  GROUPS_UPDATE: '/v1/groups/:groupId',

  /** @type {string} Manage group membership */
  GROUPS_MEMBERS: '/v1/groups/:groupId/members',

  /** @type {string} Send message to group */
  GROUPS_MESSAGE: '/v1/groups/:groupId/message',

  /** @type {string} WebSocket endpoint for real-time message delivery */
  WEBSOCKET: '/v1/websocket',

  /** @type {string} Linked devices management */
  DEVICES: '/v1/devices',

  /** @type {string} Specific linked device management */
  DEVICE: '/v1/devices/:deviceId',
};

/**
 * HTTP configuration constants.
 * @type {Object}
 */
export const HTTP_CONFIG = {
  /** @type {number} Default request timeout in milliseconds */
  TIMEOUT: 30000,

  /** @type {number} Maximum retry attempts for failed requests */
  MAX_RETRIES: 3,

  /** @type {number} Delay in ms before retrying a 5xx error */
  SERVER_ERROR_RETRY_DELAY: 1000,

  /** @type {number} Base delay for exponential backoff on 429 errors */
  RATE_LIMIT_BASE_DELAY: 1000,

  /** @type {string} Default content type header */
  CONTENT_TYPE: 'application/json',

  /** @type {string} Authorization scheme */
  AUTH_SCHEME: 'Basic',
};

/**
 * Builds a URL by replacing path parameters in a template.
 * @param {string} template - URL template with :param placeholders
 * @param {Object} params - Key-value pairs to substitute
 * @returns {string} The constructed URL with parameters replaced
 */
export const buildUrl = (template, params = {}) => {
  let url = template;
  Object.keys(params).forEach((key) => {
    url = url.replace(`:${key}`, encodeURIComponent(params[key]));
  });
  return url;
};

export default API;
