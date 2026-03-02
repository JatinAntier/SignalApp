// ─── FILE: src/api/GroupsApi.js ──────────────────────────────────

/**
 * Group management API: create, update, member operations, and group messaging.
 * @module api/GroupsApi
 */

import { API, buildUrl } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Creates a new messaging group on the server.
 * @param {Object} group - Group creation parameters
 * @param {string} group.name - Encrypted group name
 * @param {Array<string>} group.members - Array of member UUIDs
 * @returns {Promise<Object>} Created group with server-assigned ID
 */
const create = async (group) => {
  return ApiClient.post(API.GROUPS_CREATE, group);
};

/**
 * Updates group metadata (name, avatar, settings).
 * @param {string} groupId - Group identifier
 * @param {Object} updates - Updated group fields
 * @returns {Promise<Object>} Updated group data
 */
const update = async (groupId, updates) => {
  const url = buildUrl(API.GROUPS_UPDATE, { groupId });
  return ApiClient.put(url, updates);
};

/**
 * Updates group membership (add or remove members).
 * @param {string} groupId - Group identifier
 * @param {Object} memberChange - Membership change
 * @param {Array<string>} [memberChange.add] - UUIDs to add
 * @param {Array<string>} [memberChange.remove] - UUIDs to remove
 * @returns {Promise<Object>} Updated member list
 */
const updateMembers = async (groupId, memberChange) => {
  const url = buildUrl(API.GROUPS_MEMBERS, { groupId });
  return ApiClient.put(url, memberChange);
};

/**
 * Sends an encrypted group message.
 * @param {string} groupId - Group identifier
 * @param {Object} payload - Encrypted message payload
 * @returns {Promise<Object>} Server response
 */
const sendMessage = async (groupId, payload) => {
  const url = buildUrl(API.GROUPS_MESSAGE, { groupId });
  return ApiClient.put(url, payload);
};

/**
 * Fetches group details by ID.
 * @param {string} groupId - Group identifier
 * @returns {Promise<Object>} Group data including members
 */
const getGroup = async (groupId) => {
  const url = buildUrl(API.GROUPS_UPDATE, { groupId });
  return ApiClient.get(url);
};

/**
 * Lists all groups the user is a member of.
 * @returns {Promise<Array<Object>>} Array of group objects
 */
const listGroups = async () => {
  return ApiClient.get(API.GROUPS_CREATE);
};

export { create, getGroup, listGroups, sendMessage, update, updateMembers };

export default {
  create,
  update,
  updateMembers,
  sendMessage,
  getGroup,
  listGroups,
};
