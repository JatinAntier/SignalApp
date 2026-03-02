// ─── FILE: src/db/ProfileKeyRepo.js ──────────────────────────────────

/**
 * Contact profile key cache backed by SQLCipher encrypted database.
 * Profile keys are received via E2EE sessions and used to decrypt contact profiles.
 * @module db/ProfileKeyRepo
 */

import { executeSql, executeTransaction } from './Database';

const TABLE = 'contact_profile_keys';

/**
 * Stores or updates a profile key for a contact UUID.
 * Profile keys are transmitted via encrypted sessions, never via plaintext.
 * @param {string} uuid - The contact's UUID
 * @param {string} profileKey - Base64-encoded 32-byte profile key
 * @returns {Promise<void>}
 */
const store = async (uuid, profileKey) => {
  const sql = `INSERT OR REPLACE INTO ${TABLE}
    (uuid, profile_key) VALUES (?, ?);`;
  await executeSql(sql, [uuid, profileKey]);
};

/**
 * Retrieves the profile key for a contact UUID.
 * @param {string} uuid - The contact's UUID to look up
 * @returns {Promise<string|null>} Base64-encoded profile key or null
 */
const load = async (uuid) => {
  const sql = `SELECT profile_key FROM ${TABLE} WHERE uuid = ?;`;
  const result = await executeSql(sql, [uuid]);
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0).profile_key;
};

/**
 * Checks if a profile key exists for a given contact.
 * @param {string} uuid - The contact's UUID
 * @returns {Promise<boolean>} True if a profile key is cached
 */
const exists = async (uuid) => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE} WHERE uuid = ?;`;
  const result = await executeSql(sql, [uuid]);
  return result.rows.item(0).count > 0;
};

/**
 * Removes the cached profile key for a contact.
 * @param {string} uuid - The contact's UUID
 * @returns {Promise<void>}
 */
const remove = async (uuid) => {
  const sql = `DELETE FROM ${TABLE} WHERE uuid = ?;`;
  await executeSql(sql, [uuid]);
};

/**
 * Retrieves all stored profile key records.
 * @returns {Promise<Array<{uuid: string, profileKey: string}>>} All cached profile keys
 */
const getAll = async () => {
  const sql = `SELECT * FROM ${TABLE};`;
  const result = await executeSql(sql);
  const keys = [];
  for (let i = 0; i < result.rows.length; i++) {
    const row = result.rows.item(i);
    keys.push({
      uuid: row.uuid,
      profileKey: row.profile_key,
    });
  }
  return keys;
};

/**
 * Stores multiple profile keys in a single transaction.
 * @param {Array<{uuid: string, profileKey: string}>} entries - Profile key entries to store
 * @returns {Promise<void>}
 */
const storeBatch = async (entries) => {
  const statements = entries.map(({ uuid, profileKey }) => ({
    sql: `INSERT OR REPLACE INTO ${TABLE}
      (uuid, profile_key) VALUES (?, ?);`,
    params: [uuid, profileKey],
  }));
  await executeTransaction(statements);
};

/**
 * Counts total number of cached profile keys.
 * @returns {Promise<number>} Total count
 */
const count = async () => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE};`;
  const result = await executeSql(sql);
  return result.rows.item(0).count;
};

/**
 * Clears all cached profile keys.
 * Used during account reset or fresh start.
 * @returns {Promise<void>}
 */
const clear = async () => {
  const sql = `DELETE FROM ${TABLE};`;
  await executeSql(sql);
};

export {
  clear,
  count,
  exists,
  getAll,
  load,
  remove,
  store,
  storeBatch,
};

export default {
  store,
  load,
  exists,
  remove,
  getAll,
  storeBatch,
  count,
  clear,
};
