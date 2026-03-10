// ─── FILE: src/hooks/useChat.js ──────────────────────────────────

/**
 * Custom hook for chat-related functionality: sending messages, retrieving
 * conversation history, and tracking active conversation status.
 * @module hooks/useChat
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  loadHistory,
  setActive,
  sendMessage as sendMessageAction
} from '../store/chat/chatSlice';
import {
  getActiveConversationId,
  getChatError,
  getConversationList,
  getIsLoadingHistory,
  getMessages
} from '../store/chat/chatSelectors';

/**
 * Hook providing chat state and dispatcher functions.
 * @returns {Object} Chat state and methods
 */
export const useChat = (conversationId = null) => {
  const dispatch = useDispatch();

  const conversations = useSelector(getConversationList);
  const activeConversationId = useSelector(getActiveConversationId);
  const messages = useSelector(state => getMessages(state, conversationId));
  const isLoadingHistory = useSelector(getIsLoadingHistory);
  const error = useSelector(getChatError);

  const sendMessage = useCallback((body, toUserId, attachments = []) => {
    console.log('[useChat] Sending message:', { body, toUserId, attachments });
    dispatch(sendMessageAction({ toUserId, body, attachments }));
  }, [dispatch]);

  const loadConversationHistory = useCallback((convId) => {
    dispatch(loadHistory(convId));
  }, [dispatch]);

  const setActiveConversation = useCallback((convId) => {
    dispatch(setActive(convId));
  }, [dispatch]);

  return {
    conversations,
    activeConversationId,
    messages,
    isLoadingHistory,
    error,
    sendMessage,
    loadConversationHistory,
    setActiveConversation,
  };
};

export default useChat;
