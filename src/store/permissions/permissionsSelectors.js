// ─── FILE: src/store/permissions/permissionsSelectors.js ──────────────────────────────────

/**
 * Selectors for permissions state.
 * @module store/permissions/permissionsSelectors
 */

/**
 * Gets the full permissions state object.
 * @param {Object} state - Redux state
 * @returns {Object} Permissions state
 */
export const getPermissions = (state) => state.permissions;

/**
 * Checks if all required permissions are granted.
 * @param {Object} state - Redux state
 * @returns {boolean}
 */
export const getAllPermissionsGranted = (state) => state.permissions.allGranted;

/**
 * Checks if permissions screen has been checked.
 * @param {Object} state - Redux state
 * @returns {boolean}
 */
export const getHasCheckedPermissions = (state) => state.permissions.hasChecked;

/**
 * Gets a specific permission status.
 * @param {Object} state - Redux state
 * @param {string} name - Permission name
 * @returns {string} 'undetermined' | 'granted' | 'blocked'
 */
export const getPermissionStatus = (state, name) => state.permissions[name];
