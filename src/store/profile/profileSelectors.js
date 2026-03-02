// ─── FILE: src/store/profile/profileSelectors.js ──────────────────────────────────

/**
 * Profile state selectors.
 * @module store/profile/profileSelectors
 */

const getOwnProfile = (state) => state.profile.ownProfile;
const getContactProfile = (state, uuid) => state.profile.contactProfiles[uuid] || null;
const getContactProfiles = (state) => state.profile.contactProfiles;
const getProfileLoading = (state) => state.profile.isLoading;
const getProfileError = (state) => state.profile.error;

export { getContactProfile, getContactProfiles, getOwnProfile, getProfileError, getProfileLoading };
export default { getOwnProfile, getContactProfile, getContactProfiles, getProfileLoading, getProfileError };
