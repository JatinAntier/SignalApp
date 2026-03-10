// ─── FILE: src/store/chat/chatSelectors.js ──────────────────────────────────

/**
 * Chat state selectors.
 * @module store/chat/chatSelectors
 */

import { createSelector } from '@reduxjs/toolkit';

/**
 * Selects all conversations as an object map.
 * @param {Object} state - Redux state
 * @returns {Object} Conversations map keyed by ID
 */
const getConversations = (state) => state.chat.conversations;

/**
 * Selects conversations as a sorted array (newest first).
 * @param {Object} state - Redux state
 * @returns {Array<Object>} Sorted conversation array
 */
const getConversationList = createSelector(
  [getConversations],
  (convMap) => {
    return Object.values(convMap).sort((a, b) => {
      const aTime = a.lastMessageTimestamp || 0;
      const bTime = b.lastMessageTimestamp || 0;
      return bTime - aTime;
    });
  }
);

/**
 * Selects all messages map.
 */
const getAllMessages = (state) => state.chat.messages;
/**
 * Selects messages for a specific conversation.
 * @param {Object} state - Redux state
 * @param {string} conversationId - Conversation ID
 * @returns {Array<Object>} Messages sorted by timestamp ascending
 */
const getMessages = createSelector(
  [getAllMessages, (state, conversationId) => conversationId],
  (allMessages, conversationId) => {
    const msgs = allMessages[conversationId] || [];
    return [...msgs].sort((a, b) => a.timestamp - b.timestamp);
  }
);

console.log("getAllMessages", getMessages);
/**
 * Selects the active conversation ID.
 * @param {Object} state - Redux state
 * @returns {string|null} Active conversation ID
 */
const getActiveConversationId = (state) => state.chat.activeConversationId;

/**
 * Selects the history loading state.
 * @param {Object} state - Redux state
 * @returns {boolean} Whether history is loading
 */
const getIsLoadingHistory = (state) => state.chat.isLoadingHistory;

/**
 * Selects the chat error message.
 * @param {Object} state - Redux state
 * @returns {string|null} Error message
 */
const getChatError = (state) => state.chat.error;

/**
 * Selects a specific conversation by ID.
 * @param {Object} state - Redux state
 * @param {string} conversationId - Conversation ID
 * @returns {Object|null} Conversation object
 */
const getConversationById = (state, conversationId) => {
  return state.chat.conversations[conversationId] || null;
};

export {
  getActiveConversationId,
  getChatError,
  getConversationById,
  getConversationList,
  getConversations,
  getIsLoadingHistory,
  getMessages,
};

export default {
  getConversations,
  getConversationList,
  getMessages,
  getActiveConversationId,
  getIsLoadingHistory,
  getChatError,
  getConversationById,
};
