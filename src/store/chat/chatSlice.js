// ─── FILE: src/store/chat/chatSlice.js ──────────────────────────────────

/**
 * Chat state slice: conversations, messages, active conversation, and loading.
 * @module store/chat/chatSlice
 */

import { createAction, createSlice } from '@reduxjs/toolkit';

const initialState = {
  conversations: {},
  messages: {},
  activeConversationId: null,
  isLoadingHistory: false,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    /**
     * Upserts a conversation (creates or updates).
     * @param {Object} state
     * @param {{payload: Object}} action - Conversation object with id
     */
    upsertConversation: (state, action) => {
      const conv = action.payload;
      state.conversations[conv.id] = {
        ...state.conversations[conv.id],
        ...conv,
      };
    },
    /**
     * Upserts a message into the conversation's message array.
     * @param {Object} state
     * @param {{payload: Object}} action - Message object with conversationId
     */
    upsertMessage: (state, action) => {
      console.log(state,'upsertMessage', action.payload);
      const msg = action.payload;
      const convId = msg.conversationId;
      if (!state.messages[convId]) {
        state.messages[convId] = [];
      }
      const existing = state.messages[convId].findIndex((m) => m.id === msg.id);
      if (existing >= 0) {
        state.messages[convId][existing] = { ...state.messages[convId][existing], ...msg };
      } else {
        state.messages[convId].push(msg);
      }
    },
    /**
     * Updates the delivery status of a message.
     * @param {Object} state
     * @param {{payload: {id: string, status: string, conversationId: string}}} action
     */
    updateMessageStatus: (state, action) => {
      const { id, status, conversationId } = action.payload;
      const msgs = state.messages[conversationId];
      if (msgs) {
        const msg = msgs.find((m) => m.id === id);
        if (msg) {
          msg.status = status;
        }
      }
    },
    /**
     * Sets the active conversation ID.
     * @param {Object} state
     * @param {{payload: string|null}} action
     */
    setActive: (state, action) => {
      state.activeConversationId = action.payload;
    },
    /**
     * Deletes a message from a conversation.
     * @param {Object} state
     * @param {{payload: {id: string, conversationId: string}}} action
     */
    deleteMessage: (state, action) => {
      const { id, conversationId } = action.payload;
      const msgs = state.messages[conversationId];
      if (msgs) {
        state.messages[conversationId] = msgs.filter((m) => m.id !== id);
      }
    },
    /**
     * Clears chat error state.
     * @param {Object} state
     */
    clearChatError: (state) => {
      state.error = null;
    },
    /**
     * Sets the history loading state.
     * @param {Object} state
     * @param {{payload: boolean}} action
     */
    setLoadingHistory: (state, action) => {
      state.isLoadingHistory = action.payload;
    },
    /**
     * Sets a chat error.
     * @param {Object} state
     * @param {{payload: string}} action
     */
    setChatError: (state, action) => {
      state.error = action.payload;
    },
  },
});

/** Saga-triggering actions */
const sendMessage = createAction('chat/sendMessage');
const receiveEnvelope = createAction('chat/receiveEnvelope');
const loadHistory = createAction('chat/loadHistory');

export const {
  clearChatError,
  deleteMessage,
  setActive,
  setChatError,
  setLoadingHistory,
  updateMessageStatus,
  upsertConversation,
  upsertMessage,
} = chatSlice.actions;

export { loadHistory, receiveEnvelope, sendMessage };

export default chatSlice.reducer;
