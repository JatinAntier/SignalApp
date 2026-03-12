// ─── FILE: src/utils/PermissionManager.js ──────────────────────────────────

/**
 * Platform-specific permission constants and utility functions.
 * Maps friendly permission names to react-native-permissions constants.
 * @module utils/PermissionManager
 */

import { Platform } from 'react-native';
import { PERMISSIONS } from 'react-native-permissions';

/**
 * Platform-specific permission mappings.
 * Maps app-level permission names to the correct platform constant.
 * @type {Object}
 */
export const APP_PERMISSIONS = Platform.select({
    android: {
        camera: PERMISSIONS.ANDROID.CAMERA,
        microphone: PERMISSIONS.ANDROID.RECORD_AUDIO,
        contacts: PERMISSIONS.ANDROID.READ_CONTACTS,
        notifications: PERMISSIONS.ANDROID.POST_NOTIFICATIONS,
    },
    ios: {
        camera: PERMISSIONS.IOS.CAMERA,
        microphone: PERMISSIONS.IOS.MICROPHONE,
        contacts: PERMISSIONS.IOS.CONTACTS,
        notifications: null, // iOS notifications are handled differently
    },
});

/**
 * Permission configuration for the Signal app.
 * Defines which permissions to request, with user-facing text.
 * @type {Array<{key: string, title: string, desc: string, icon: string}>}
 */
export const SIGNAL_PERMISSIONS_CONFIG = [
    {
        key: 'camera',
        title: 'Camera',
        desc: 'Required for photo messages and video calls',
        icon: 'camera',
    },
    {
        key: 'microphone',
        title: 'Microphone',
        desc: 'Required for voice messages and calls',
        icon: 'microphone',
    },
    {
        key: 'contacts',
        title: 'Contacts',
        desc: 'Find friends who use Signal',
        icon: 'contacts',
    },
    {
        key: 'notifications',
        title: 'Notifications',
        desc: 'Get notified when you receive messages',
        icon: 'bell-ring',
    },
];

export default {
    APP_PERMISSIONS,
    SIGNAL_PERMISSIONS_CONFIG,
};
