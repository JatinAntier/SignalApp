// ─── FILE: src/store/permissions/permissionsSlice.js ──────────────────────────────────

/**
 * Redux slice for managing runtime permission states.
 * Tracks camera, microphone, contacts, and notifications permissions.
 * @module store/permissions/permissionsSlice
 */

import { createSlice } from '@reduxjs/toolkit';

/**
 * Initial permission state — all undetermined until checked.
 * @type {Object}
 */
const initialState = {
    camera: 'undetermined',
    microphone: 'undetermined',
    contacts: 'undetermined',
    notifications: 'undetermined',
    allGranted: false,
    hasChecked: false,
};

const permissionsSlice = createSlice({
    name: 'permissions',
    initialState,
    reducers: {
        /**
         * Updates a single permission status.
         * @param {Object} state
         * @param {{payload: {name: string, status: string}}} action
         */
        updatePermission: (state, action) => {
            const { name, status } = action.payload;
            state[name] = status;
            // Check if all core permissions are granted
            state.allGranted =
                state.camera === 'granted' &&
                state.microphone === 'granted' &&
                state.contacts === 'granted' &&
                state.notifications === 'granted';
        },

        /**
         * Marks that the permissions screen has been viewed/checked.
         * @param {Object} state
         */
        setHasChecked: (state) => {
            state.hasChecked = true;
        },

        /**
         * Bulk update all permission statuses at once.
         * @param {Object} state
         * @param {{payload: Object}} action - Object with permission names as keys
         */
        updateAllPermissions: (state, action) => {
            const perms = action.payload;
            Object.keys(perms).forEach((key) => {
                if (state[key] !== undefined) {
                    state[key] = perms[key];
                }
            });
            state.allGranted =
                state.camera === 'granted' &&
                state.microphone === 'granted' &&
                state.contacts === 'granted' &&
                state.notifications === 'granted';
        },
    },
});

export const { updatePermission, setHasChecked, updateAllPermissions } =
    permissionsSlice.actions;

export default permissionsSlice.reducer;
