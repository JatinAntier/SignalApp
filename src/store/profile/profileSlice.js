// ─── FILE: src/store/profile/profileSlice.js ──────────────────────────────────

/**
 * Profile state slice: own profile and contact profiles cache.
 * @module store/profile/profileSlice
 */

import { createAction, createSlice } from '@reduxjs/toolkit';

const initialState = {
  ownProfile: { name: '', about: '', emoji: '', avatarUrl: null },
  contactProfiles: {},
  isLoading: false,
  error: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setOwnProfile: (state, action) => {
      state.ownProfile = { ...state.ownProfile, ...action.payload };
    },
    cacheContactProfile: (state, action) => {
      const { uuid, profile } = action.payload;
      state.contactProfiles[uuid] = profile;
    },
    setProfileLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setProfileError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    clearProfileError: (state) => {
      state.error = null;
    },
  },
});

const updateOwnProfile = createAction('profile/updateOwnProfile');
const fetchContactProfile = createAction('profile/fetchContactProfile');

export const {
  cacheContactProfile,
  clearProfileError,
  setOwnProfile,
  setProfileError,
  setProfileLoading,
} = profileSlice.actions;

export { fetchContactProfile, updateOwnProfile };
export default profileSlice.reducer;
