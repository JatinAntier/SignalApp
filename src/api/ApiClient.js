// ─── FILE: src/api/ApiClient.js ──────────────────────────────────

/**
 * Axios HTTP client instance with authentication and retry interceptors.
 * Handles Basic auth, 401 logout, 429 rate limiting, and 5xx server errors.
 * @module api/ApiClient
 */

import axios from 'axios';

import { API, HTTP_CONFIG } from '../constants/api';
// import { installMockInterceptor } from './MockInterceptor';

/** @type {Function|null} Logout dispatch callback set during initialization */
let logoutCallback = null;

/**
 * Configures the logout callback for 401 response handling.
 * @param {Function} callback - Function to call on authentication failure
 * @returns {void}
 */
const setLogoutCallback = (callback) => {
  logoutCallback = callback;
};

/** @type {string|null} Cached auth credentials */
let authUuid = null;
let authPassword = null;

/**
 * Sets authentication credentials for API requests.
 * @param {string} uuid - Account UUID
 * @param {string} password - Account password/token
 * @returns {void}
 */
const setCredentials = (uuid, password) => {
  authUuid = uuid;
  authPassword = password;
};

/**
 * Clears stored authentication credentials.
 * @returns {void}
 */
const clearCredentials = () => {
  authUuid = null;
  authPassword = null;
};

const client = axios.create({
  baseURL: API.BASE_URL,
  timeout: HTTP_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
  },
});

// Install mock interceptor BEFORE auth interceptors
// When MOCK_MODE is true, API calls return static data (no real backend needed)
// installMockInterceptor(client);

client.interceptors.request.use(
  (config) => {
    console.log(`[ApiClient] Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, config.data || '');
    if (authUuid && authPassword) {
      const encoded = Buffer.from(`${authUuid}:${authPassword}`).toString('base64');
      config.headers.Authorization = `${HTTP_CONFIG.AUTH_SCHEME} ${encoded}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    // console.error(`[ApiClient] Error:`, error.message);
    // if (error.response) {
    //   console.error(`[ApiClient] Status: ${error.response.status}`);
    //   console.error(`[ApiClient] Data:`, error.response.data);
    // } else if (error.request) {
    //   console.error(`[ApiClient] No response received. Request info:`, error.request);
    // } else {
    //   console.error(`[ApiClient] Request Setup Error:`, error.message);
    // }

    if (!config) {
      return Promise.reject(error);
    }

    const status = error.response ? error.response.status : null;

    if (status === 401) {
      if (logoutCallback) {
        logoutCallback();
      }
      return Promise.reject(error);
    }

    if (status === 429) {
      const retryCount = config.__retryCount || 0;
      if (retryCount < HTTP_CONFIG.MAX_RETRIES) {
        config.__retryCount = retryCount + 1;
        const delay =
          HTTP_CONFIG.RATE_LIMIT_BASE_DELAY * Math.pow(2, retryCount);
        await sleep(delay);
        return client(config);
      }
      return Promise.reject(error);
    }

    if (status >= 500 && status < 600) {
      const retryCount = config.__serverRetryCount || 0;
      if (retryCount < 1) {
        config.__serverRetryCount = retryCount + 1;
        await sleep(HTTP_CONFIG.SERVER_ERROR_RETRY_DELAY);
        return client(config);
      }
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

/**
 * Sleeps for the specified number of milliseconds.
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Performs a GET request.
 * @param {string} url - Endpoint URL
 * @param {Object} [params] - Query parameters
 * @returns {Promise<Object>} Response data
 */
const get = async (url, params = {}) => {
  const response = await client.get(url, { params });
  return response.data;
};

/**
 * Performs a POST request.
 * @param {string} url - Endpoint URL
 * @param {Object} [data] - Request body
 * @returns {Promise<Object>} Response data
 */
const post = async (url, data = {}) => {
  const response = await client.post(url, data);
  return response.data;
};

/**
 * Performs a PUT request.
 * @param {string} url - Endpoint URL
 * @param {Object} [data] - Request body
 * @returns {Promise<Object>} Response data
 */
const put = async (url, data = {}) => {
  const response = await client.put(url, data);
  return response.data;
};

/**
 * Performs a PATCH request.
 * @param {string} url - Endpoint URL
 * @param {Object} [data] - Request body
 * @returns {Promise<Object>} Response data
 */
const patch = async (url, data = {}) => {
  const response = await client.patch(url, data);
  return response.data;
};

/**
 * Performs a DELETE request.
 * @param {string} url - Endpoint URL
 * @returns {Promise<Object>} Response data
 */
const del = async (url) => {
  const response = await client.delete(url);
  return response.data;
};

/**
 * Performs a PUT request without Authorization header (for sealed sender).
 * @param {string} url - Endpoint URL
 * @param {Object} [data] - Request body
 * @returns {Promise<Object>} Response data
 */
const putUnauth = async (url, data = {}) => {
  const response = await client.put(url, data, {
    headers: { Authorization: undefined },
  });
  return response.data;
};

export {
  clearCredentials,
  del,
  get,
  patch,
  post,
  put,
  putUnauth,
  setCredentials,
  setLogoutCallback,
};

export default {
  get,
  post,
  put,
  patch,
  del,
  putUnauth,
  setCredentials,
  clearCredentials,
  setLogoutCallback,
};
