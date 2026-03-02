// ─── FILE: src/api/MessagesApi.js ──────────────────────────────────

/**
 * Message sending API: ciphertext envelope delivery and read/delivery receipts.
 * @module api/MessagesApi
 */

import { API, buildUrl } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Sends encrypted message envelopes to a recipient.
 * Uses PUT with sealed sender (no auth header) when possible.
 * @param {string} recipientUUID - Target user UUID
 * @param {Object} payload - Message payload
 * @param {Array<Object>} payload.messages - Encrypted envelopes per device
 * @param {number} payload.timestamp - Client timestamp
 * @param {boolean} [payload.online] - Whether recipient is known online
 * @returns {Promise<{needsSync: boolean, uuids: Array}>} Server acknowledgment
 */
const send = async (recipientUUID, payload) => {
  const url = buildUrl(API.MESSAGES_SEND, { uuid: recipientUUID });
  return ApiClient.put(url, payload);
};

/**
 * Sends encrypted message envelopes using sealed sender (no Authorization header).
 * @param {string} recipientUUID - Target user UUID
 * @param {Object} payload - Message payload with sealed sender envelopes
 * @returns {Promise<Object>} Server acknowledgment
 */
const sendUnidentified = async (recipientUUID, payload) => {
  const url = buildUrl(API.MESSAGES_SEND, { uuid: recipientUUID });
  return ApiClient.putUnauth(url, payload);
};

/**
 * Sends a delivery receipt to the message sender.
 * @param {string} senderUUID - Original sender's UUID
 * @param {Array<number>} timestamps - Timestamps of delivered messages
 * @returns {Promise<Object>} Server response
 */
const sendDeliveryReceipt = async (senderUUID, timestamps) => {
  const url = buildUrl(API.MESSAGES_SEND, { uuid: senderUUID });
  return ApiClient.put(url, {
    messages: [
      {
        type: 'DELIVERY_RECEIPT',
        timestamps,
      },
    ],
    timestamp: Date.now(),
  });
};

/**
 * Sends a read receipt to the message sender.
 * @param {string} senderUUID - Original sender's UUID
 * @param {Array<number>} timestamps - Timestamps of read messages
 * @returns {Promise<Object>} Server response
 */
const sendReadReceipt = async (senderUUID, timestamps) => {
  const url = buildUrl(API.MESSAGES_SEND, { uuid: senderUUID });
  return ApiClient.put(url, {
    messages: [
      {
        type: 'READ_RECEIPT',
        timestamps,
      },
    ],
    timestamp: Date.now(),
  });
};

/**
 * Sends a typing indicator to the recipient.
 * @param {string} recipientUUID - Target user UUID
 * @param {boolean} isTyping - Whether user is currently typing
 * @returns {Promise<Object>} Server response
 */
const sendTypingIndicator = async (recipientUUID, isTyping) => {
  const url = buildUrl(API.MESSAGES_SEND, { uuid: recipientUUID });
  return ApiClient.put(url, {
    messages: [
      {
        type: 'TYPING_INDICATOR',
        started: isTyping,
      },
    ],
    timestamp: Date.now(),
  });
};

export {
  send,
  sendDeliveryReceipt,
  sendReadReceipt,
  sendTypingIndicator,
  sendUnidentified,
};

export default {
  send,
  sendUnidentified,
  sendDeliveryReceipt,
  sendReadReceipt,
  sendTypingIndicator,
};
