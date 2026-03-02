// ─── FILE: src/store/group/groupSelectors.js ──────────────────────────────────

/**
 * Group state selectors.
 * @module store/group/groupSelectors
 */

const getGroups = (state) => state.group.groups;
const getGroupList = (state) => Object.values(state.group.groups);
const getGroupById = (state, groupId) => state.group.groups[groupId] || null;
const getSenderKey = (state, groupId, userId) =>
  state.group.senderKeys[`${groupId}:${userId}`] || null;
const getGroupError = (state) => state.group.error;

export { getGroupById, getGroupError, getGroupList, getGroups, getSenderKey };
export default { getGroups, getGroupList, getGroupById, getSenderKey, getGroupError };
