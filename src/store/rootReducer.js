// ─── FILE: src/store/rootReducer.js ──────────────────────────────────

/**
 * Root reducer combining all domain slice reducers.
 * @module store/rootReducer
 */

import { combineReducers } from '@reduxjs/toolkit';

import authReducer from './auth/authSlice';
import chatReducer from './chat/chatSlice';
import groupReducer from './group/groupSlice';
import profileReducer from './profile/profileSlice';
import settingsReducer from './settings/settingsSlice';

/**
 * Combined root reducer for the entire application state tree.
 * @type {Function}
 */
const rootReducer = combineReducers({
  auth: authReducer,
  chat: chatReducer,
  group: groupReducer,
  profile: profileReducer,
  settings: settingsReducer,
});

export default rootReducer;
