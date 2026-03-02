// ─── FILE: src/db/PreKeyRepo.js ──────────────────────────────────

/**
 * One-time prekey and signed prekey storage backed by SQLCipher.
 * Manages the lifecycle of ephemeral and signed prekeys for X3DH.
 * @module db/PreKeyRepo
 */

import { executeSql, executeTransaction } from './Database';

const PREKEY_TABLE = 'prekeys';
const SIGNED_TABLE = 'signed_prekeys';

/**
 * Stores a single one-time prekey in the encrypted database.
 * @param {number} id - The prekey identifier
 * @param {string} pubKey - Base64-encoded public key
 * @param {string} privKey - Base64-encoded private key (stored on device only)
 * @returns {Promise<void>}
 */
const storePreKey = async (id, pubKey, privKey) => {
  const sql = `INSERT OR REPLACE INTO ${PREKEY_TABLE}
    (id, pub_key, priv_key) VALUES (?, ?, ?);`;
  await executeSql(sql, [id, pubKey, privKey]);
};

/**
 * Stores a batch of one-time prekeys within a single transaction.
 * @param {Array<{id: number, pubKey: string, privKey: string}>} preKeys - Prekeys to store
 * @returns {Promise<void>}
 */
const storePreKeyBatch = async (preKeys) => {
  const statements = preKeys.map(({ id, pubKey, privKey }) => ({
    sql: `INSERT OR REPLACE INTO ${PREKEY_TABLE}
      (id, pub_key, priv_key) VALUES (?, ?, ?);`,
    params: [id, pubKey, privKey],
  }));
  await executeTransaction(statements);
};

/**
 * Loads a one-time prekey by ID.
 * @param {number} id - The prekey identifier to load
 * @returns {Promise<Object|null>} Prekey object with id, pubKey, privKey or null
 */
const loadPreKey = async (id) => {
  const sql = `SELECT * FROM ${PREKEY_TABLE} WHERE id = ?;`;
  const result = await executeSql(sql, [id]);
  if (result.rows.length === 0) {
    return null;
  }
  const row = result.rows.item(0);
  return {
    id: row.id,
    pubKey: row.pub_key,
    privKey: row.priv_key,
  };
};

/**
 * Removes a one-time prekey after it has been consumed in X3DH.
 * Prekeys are single-use — they must be deleted after consumption.
 * @param {number} id - The prekey identifier to remove
 * @returns {Promise<void>}
 */
const removePreKey = async (id) => {
  const sql = `DELETE FROM ${PREKEY_TABLE} WHERE id = ?;`;
  await executeSql(sql, [id]);
};

/**
 * Checks if a prekey with the given ID exists.
 * @param {number} id - The prekey identifier
 * @returns {Promise<boolean>} True if the prekey exists
 */
const preKeyExists = async (id) => {
  const sql = `SELECT COUNT(*) as count FROM ${PREKEY_TABLE} WHERE id = ?;`;
  const result = await executeSql(sql, [id]);
  return result.rows.item(0).count > 0;
};

/**
 * Counts remaining one-time prekeys on device.
 * @returns {Promise<number>} Number of unused prekeys stored locally
 */
const countPreKeys = async () => {
  const sql = `SELECT COUNT(*) as count FROM ${PREKEY_TABLE};`;
  const result = await executeSql(sql);
  return result.rows.item(0).count;
};

/**
 * Gets the highest prekey ID stored, for generating new keys with higher IDs.
 * @returns {Promise<number>} Maximum prekey ID or 0 if none exist
 */
const getMaxPreKeyId = async () => {
  const sql = `SELECT MAX(id) as maxId FROM ${PREKEY_TABLE};`;
  const result = await executeSql(sql);
  const maxId = result.rows.item(0).maxId;
  return maxId !== null ? maxId : 0;
};

/**
 * Retrieves all prekeys' public data for upload to the server.
 * Private keys are excluded from the returned objects.
 * @returns {Promise<Array<{id: number, pubKey: string}>>} Public prekey data
 */
const getAllPublicPreKeys = async () => {
  const sql = `SELECT id, pub_key FROM ${PREKEY_TABLE};`;
  const result = await executeSql(sql);
  const keys = [];
  for (let i = 0; i < result.rows.length; i++) {
    const row = result.rows.item(i);
    keys.push({ id: row.id, pubKey: row.pub_key });
  }
  return keys;
};

/**
 * Stores a signed prekey in the encrypted database.
 * Signed prekeys are rotated periodically (every 7 days per spec).
 * @param {number} id - The signed prekey identifier
 * @param {string} pubKey - Base64-encoded public key
 * @param {string} privKey - Base64-encoded private key
 * @param {string} signature - Base64-encoded Ed25519 signature
 * @returns {Promise<void>}
 */
const storeSignedPreKey = async (id, pubKey, privKey, signature) => {
  const sql = `INSERT OR REPLACE INTO ${SIGNED_TABLE}
    (id, pub_key, priv_key, signature, created_at) VALUES (?, ?, ?, ?, ?);`;
  await executeSql(sql, [id, pubKey, privKey, signature, Date.now()]);
};

/**
 * Loads a signed prekey by ID.
 * @param {number} id - The signed prekey identifier
 * @returns {Promise<Object|null>} Signed prekey object or null
 */
const loadSignedPreKey = async (id) => {
  const sql = `SELECT * FROM ${SIGNED_TABLE} WHERE id = ?;`;
  const result = await executeSql(sql, [id]);
  if (result.rows.length === 0) {
    return null;
  }
  const row = result.rows.item(0);
  return {
    id: row.id,
    pubKey: row.pub_key,
    privKey: row.priv_key,
    signature: row.signature,
    createdAt: row.created_at,
  };
};

/**
 * Removes a signed prekey by ID.
 * Old signed prekeys should be removed after rotation grace period.
 * @param {number} id - The signed prekey identifier to remove
 * @returns {Promise<void>}
 */
const removeSignedPreKey = async (id) => {
  const sql = `DELETE FROM ${SIGNED_TABLE} WHERE id = ?;`;
  await executeSql(sql, [id]);
};

/**
 * Gets the most recently created signed prekey.
 * @returns {Promise<Object|null>} Latest signed prekey or null
 */
const getLatestSignedPreKey = async () => {
  const sql = `SELECT * FROM ${SIGNED_TABLE} ORDER BY created_at DESC LIMIT 1;`;
  const result = await executeSql(sql);
  if (result.rows.length === 0) {
    return null;
  }
  const row = result.rows.item(0);
  return {
    id: row.id,
    pubKey: row.pub_key,
    privKey: row.priv_key,
    signature: row.signature,
    createdAt: row.created_at,
  };
};

/**
 * Gets the highest signed prekey ID for generating next rotation.
 * @returns {Promise<number>} Maximum signed prekey ID or 0
 */
const getMaxSignedPreKeyId = async () => {
  const sql = `SELECT MAX(id) as maxId FROM ${SIGNED_TABLE};`;
  const result = await executeSql(sql);
  const maxId = result.rows.item(0).maxId;
  return maxId !== null ? maxId : 0;
};

/**
 * Removes signed prekeys older than the given age threshold.
 * @param {number} maxAgeMs - Maximum age in milliseconds
 * @returns {Promise<number>} Number of removed signed prekeys
 */
const removeOldSignedPreKeys = async (maxAgeMs) => {
  const threshold = Date.now() - maxAgeMs;
  const sql = `DELETE FROM ${SIGNED_TABLE} WHERE created_at < ?;`;
  const result = await executeSql(sql, [threshold]);
  return result.rowsAffected;
};

/**
 * Clears all one-time prekeys.
 * @returns {Promise<void>}
 */
const clearPreKeys = async () => {
  const sql = `DELETE FROM ${PREKEY_TABLE};`;
  await executeSql(sql);
};

/**
 * Clears all signed prekeys.
 * @returns {Promise<void>}
 */
const clearSignedPreKeys = async () => {
  const sql = `DELETE FROM ${SIGNED_TABLE};`;
  await executeSql(sql);
};

export {
  clearPreKeys,
  clearSignedPreKeys,
  countPreKeys,
  getAllPublicPreKeys,
  getLatestSignedPreKey,
  getMaxPreKeyId,
  getMaxSignedPreKeyId,
  loadPreKey,
  loadSignedPreKey,
  preKeyExists,
  removeOldSignedPreKeys,
  removePreKey,
  removeSignedPreKey,
  storePreKey,
  storePreKeyBatch,
  storeSignedPreKey,
};

export default {
  storePreKey,
  storePreKeyBatch,
  loadPreKey,
  removePreKey,
  preKeyExists,
  countPreKeys,
  getMaxPreKeyId,
  getAllPublicPreKeys,
  storeSignedPreKey,
  loadSignedPreKey,
  removeSignedPreKey,
  getLatestSignedPreKey,
  getMaxSignedPreKeyId,
  removeOldSignedPreKeys,
  clearPreKeys,
  clearSignedPreKeys,
};
