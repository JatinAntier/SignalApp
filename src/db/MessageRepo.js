// ─── FILE: src/db/MessageRepo.js ──────────────────────────────────

/**
 * Messages table CRUD operations backed by SQLCipher encrypted database.
 * Handles insert, update, delete, and query operations for messages.
 * @module db/MessageRepo
 */

import { executeSql, executeTransaction } from './Database';

const TABLE = 'messages';
const DEFAULT_LIMIT = 50;
const DEFAULT_OFFSET = 0;

/**
 * Inserts a new message record into the encrypted database.
 * @param {Object} message - The message to insert
 * @param {string} message.id - Unique message identifier
 * @param {string} message.conversationId - Conversation this message belongs to
 * @param {string} message.senderId - UUID of the message sender
 * @param {string} message.body - Encrypted/decrypted message body
 * @param {number} message.timestamp - Unix timestamp in milliseconds
 * @param {string} message.type - Message type (text, media, system)
 * @param {string} message.status - Delivery status (pending, sent, delivered, read)
 * @param {number|null} message.expireAt - Optional expiry timestamp
 * @param {string|null} message.attachments - JSON string of attachment pointers
 * @param {string|null} message.reactions - JSON string of reactions
 * @returns {Promise<void>}
 */
const insert = async (message) => {
  const sql = `INSERT OR REPLACE INTO ${TABLE}
    (id, conversation_id, sender_id, body, timestamp, type, status, expire_at, attachments, reactions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`;
  const params = [
    message.id,
    message.conversationId,
    message.senderId,
    message.body,
    message.timestamp,
    message.type,
    message.status || 'pending',
    message.expireAt || null,
    message.attachments ? JSON.stringify(message.attachments) : null,
    message.reactions ? JSON.stringify(message.reactions) : null,
  ];
  await executeSql(sql, params);
};

/**
 * Inserts multiple messages within a single database transaction.
 * @param {Array<Object>} messages - Array of message objects to insert
 * @returns {Promise<void>}
 */
const insertBatch = async (messages) => {
  const statements = messages.map((message) => ({
    sql: `INSERT OR REPLACE INTO ${TABLE}
      (id, conversation_id, sender_id, body, timestamp, type, status, expire_at, attachments, reactions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    params: [
      message.id,
      message.conversationId,
      message.senderId,
      message.body,
      message.timestamp,
      message.type,
      message.status || 'pending',
      message.expireAt || null,
      message.attachments ? JSON.stringify(message.attachments) : null,
      message.reactions ? JSON.stringify(message.reactions) : null,
    ],
  }));
  await executeTransaction(statements);
};

/**
 * Retrieves a single message by its ID.
 * @param {string} id - The message ID to look up
 * @returns {Promise<Object|null>} The message object or null if not found
 */
const getById = async (id) => {
  const sql = `SELECT * FROM ${TABLE} WHERE id = ?;`;
  const result = await executeSql(sql, [id]);
  if (result.rows.length === 0) {
    return null;
  }
  return parseMessageRow(result.rows.item(0));
};

/**
 * Retrieves messages for a conversation with pagination support.
 * @param {string} conversationId - The conversation identifier
 * @param {number} [limit=50] - Maximum number of messages to return
 * @param {number} [offset=0] - Offset for pagination
 * @returns {Promise<Array<Object>>} Array of message objects, newest first
 */
const getByConversation = async (
  conversationId,
  limit = DEFAULT_LIMIT,
  offset = DEFAULT_OFFSET
) => {
  const sql = `SELECT * FROM ${TABLE}
    WHERE conversation_id = ?
    ORDER BY timestamp DESC
    LIMIT ? OFFSET ?;`;
  const result = await executeSql(sql, [conversationId, limit, offset]);
  const messages = [];
  for (let i = 0; i < result.rows.length; i++) {
    messages.push(parseMessageRow(result.rows.item(i)));
  }
  return messages;
};

/**
 * Gets the most recent message for a conversation (for preview display).
 * @param {string} conversationId - The conversation identifier
 * @returns {Promise<Object|null>} The latest message or null
 */
const getLatestForConversation = async (conversationId) => {
  const sql = `SELECT * FROM ${TABLE}
    WHERE conversation_id = ?
    ORDER BY timestamp DESC
    LIMIT 1;`;
  const result = await executeSql(sql, [conversationId]);
  if (result.rows.length === 0) {
    return null;
  }
  return parseMessageRow(result.rows.item(0));
};

/**
 * Updates the delivery status of a message.
 * @param {string} id - The message ID to update
 * @param {string} status - New status value (sent, delivered, read, failed)
 * @returns {Promise<void>}
 */
const updateStatus = async (id, status) => {
  const sql = `UPDATE ${TABLE} SET status = ? WHERE id = ?;`;
  await executeSql(sql, [status, id]);
};

/**
 * Updates the reactions JSON for a message.
 * @param {string} id - The message ID to update
 * @param {Object} reactions - Reactions object to store as JSON
 * @returns {Promise<void>}
 */
const updateReactions = async (id, reactions) => {
  const sql = `UPDATE ${TABLE} SET reactions = ? WHERE id = ?;`;
  await executeSql(sql, [JSON.stringify(reactions), id]);
};

/**
 * Deletes a single message by ID.
 * @param {string} id - The message ID to delete
 * @returns {Promise<void>}
 */
const deleteById = async (id) => {
  const sql = `DELETE FROM ${TABLE} WHERE id = ?;`;
  await executeSql(sql, [id]);
};

/**
 * Deletes all messages in a conversation.
 * @param {string} conversationId - The conversation to clear
 * @returns {Promise<void>}
 */
const deleteByConversation = async (conversationId) => {
  const sql = `DELETE FROM ${TABLE} WHERE conversation_id = ?;`;
  await executeSql(sql, [conversationId]);
};

/**
 * Deletes all expired messages whose expire_at timestamp has passed.
 * @returns {Promise<number>} Number of deleted messages
 */
const deleteExpired = async () => {
  const now = Date.now();
  const sql = `DELETE FROM ${TABLE} WHERE expire_at IS NOT NULL AND expire_at <= ?;`;
  const result = await executeSql(sql, [now]);
  return result.rowsAffected;
};

/**
 * Counts unread messages for a conversation.
 * @param {string} conversationId - The conversation identifier
 * @param {string} ownUuid - Current user's UUID (messages not from self)
 * @returns {Promise<number>} Count of unread messages
 */
const countUnread = async (conversationId, ownUuid) => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE}
    WHERE conversation_id = ? AND sender_id != ? AND status != 'read';`;
  const result = await executeSql(sql, [conversationId, ownUuid]);
  return result.rows.item(0).count;
};

/**
 * Searches messages containing the given text across all conversations.
 * @param {string} query - Text to search for within message bodies
 * @param {number} [limit=20] - Maximum results to return
 * @returns {Promise<Array<Object>>} Matching message objects
 */
const search = async (query, limit = 20) => {
  const sql = `SELECT * FROM ${TABLE}
    WHERE body LIKE ?
    ORDER BY timestamp DESC
    LIMIT ?;`;
  const result = await executeSql(sql, [`%${query}%`, limit]);
  const messages = [];
  for (let i = 0; i < result.rows.length; i++) {
    messages.push(parseMessageRow(result.rows.item(i)));
  }
  return messages;
};

/**
 * Parses a raw database row into a structured message object.
 * @param {Object} row - Raw database row
 * @returns {Object} Parsed message object with typed fields
 */
const parseMessageRow = (row) => ({
  id: row.id,
  conversationId: row.conversation_id,
  senderId: row.sender_id,
  body: row.body,
  timestamp: row.timestamp,
  type: row.type,
  status: row.status,
  expireAt: row.expire_at,
  attachments: row.attachments ? JSON.parse(row.attachments) : null,
  reactions: row.reactions ? JSON.parse(row.reactions) : null,
});

export {
  countUnread,
  deleteByConversation,
  deleteById,
  deleteExpired,
  getByConversation,
  getById,
  getLatestForConversation,
  insert,
  insertBatch,
  search,
  updateReactions,
  updateStatus,
};

export default {
  insert,
  insertBatch,
  getById,
  getByConversation,
  getLatestForConversation,
  updateStatus,
  updateReactions,
  deleteById,
  deleteByConversation,
  deleteExpired,
  countUnread,
  search,
};
