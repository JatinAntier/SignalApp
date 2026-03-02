// ─── FILE: src/store/group/groupSlice.js ──────────────────────────────────

/**
 * Group state slice: groups, sender keys, and errors.
 * @module store/group/groupSlice
 */

import { createAction, createSlice } from '@reduxjs/toolkit';

const initialState = {
  groups: {},
  senderKeys: {},
  error: null,
};

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    upsertGroup: (state, action) => {
      const group = action.payload;
      state.groups[group.id] = { ...state.groups[group.id], ...group };
    },
    storeSenderKey: (state, action) => {
      const { groupId, userId, record } = action.payload;
      state.senderKeys[`${groupId}:${userId}`] = record;
    },
    removeMember: (state, action) => {
      const { groupId, userId } = action.payload;
      const group = state.groups[groupId];
      if (group && group.members) {
        group.members = group.members.filter((m) => m !== userId);
      }
    },
    clearGroupError: (state) => {
      state.error = null;
    },
    setGroupError: (state, action) => {
      state.error = action.payload;
    },
    removeGroup: (state, action) => {
      delete state.groups[action.payload];
    },
  },
});

const createGroup = createAction('group/createGroup');
const sendGroupMessage = createAction('group/sendGroupMessage');
const addGroupMember = createAction('group/addGroupMember');
const removeGroupMember = createAction('group/removeGroupMember');

export const {
  clearGroupError,
  removeMember,
  removeGroup,
  setGroupError,
  storeSenderKey,
  upsertGroup,
} = groupSlice.actions;

export { addGroupMember, createGroup, removeGroupMember, sendGroupMessage };

export default groupSlice.reducer;
