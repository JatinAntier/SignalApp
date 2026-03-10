// ─── FILE: src/store/auth/authSlice.js ──────────────────────────────────

/**
 * Authentication state slice: uuid, phone, registration status, loading, errors.
 * @module store/auth/authSlice
 */

import { createAction, createSlice } from '@reduxjs/toolkit';

/**
 * @typedef {Object} AuthState
 * @property {string|null} uuid - Account UUID
 * @property {string|null} phoneNumber - E.164 phone number
 * @property {boolean} isRegistered - Whether registration is complete
 * @property {string|null} provisionalToken - Token for migration flow
 * @property {boolean} isLoading - Loading state
 * @property {string|null} error - Error message
 * @property {number|null} deviceId - Device identifier
 * @property {number|null} registrationId - Signal registration ID
 */

const initialState = {
  uuid: null,
  phoneNumber: null,
  isRegistered: false,
  provisionalToken: null,
  isLoading: false,
  error: null,
  deviceId: null,
  registrationId: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /**
     * Sets the loading state.
     * @param {AuthState} state
     * @param {{payload: boolean}} action
     */
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    /**
     * Sets the error message.
     * @param {AuthState} state
     * @param {{payload: string|null}} action
     */
    setError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    /**
     * Marks registration as complete with account data.
     * @param {AuthState} state
     * @param {{payload: {uuid: string, deviceId: number, registrationId: number}}} action
     */
    setRegistered: (state, action) => {
      state.uuid = action.payload.uuid;
      state.deviceId = action.payload.deviceId;
      state.registrationId = action.payload.registrationId;
      state.isRegistered = true;
      state.isLoading = false;
      state.error = null;
      state.provisionalToken = null;
    },
    /**
     * Stores the provisional token for migration flow.
     * @param {AuthState} state
     * @param {{payload: string}} action
     */
    setProvisional: (state, action) => {
      state.provisionalToken = action.payload;
      state.isLoading = false;
    },
    /**
     * Stores the phone number.
     * @param {AuthState} state
     * @param {{payload: string}} action
     */
    setPhoneNumber: (state, action) => {
      state.phoneNumber = action.payload;
    },
    /**
     * Clears all auth state on logout.
     * @param {AuthState} state
     */
    clearAuth: (state) => {
      Object.assign(state, initialState);
    },
  },
});

/** Saga-triggering actions */
const requestOtp = createAction('auth/requestOtp');
const verifyOtp = createAction('auth/verifyOtp');
const generateAndUploadKeys = createAction('auth/generateAndUploadKeys');
const logout = createAction('auth/logout');
const completeRegistration = createAction('auth/completeRegistration');

export const {
  clearAuth,
  setError,
  setLoading,
  setPhoneNumber,
  setProvisional,
  setRegistered,
} = authSlice.actions;

export {
  completeRegistration,
  generateAndUploadKeys,
  logout,
  requestOtp,
  verifyOtp,
};

export default authSlice.reducer;
