// ─── FILE: src/db/SessionRepo.js ──────────────────────────────────

/**
 * Ratchet session record storage backed by SQLCipher encrypted database.
 * Stores and retrieves Double Ratchet session records keyed by address.
 * @module db/SessionRepo
 */

import { executeSql, executeTransaction } from './Database';

const TABLE = 'sessions';

/**
 * Stores a session record for a given address (uuid.deviceId format).
 * Uses INSERT OR REPLACE to handle both new sessions and updates.
 * @param {string} address - The session address in format "uuid.deviceId"
 * @param {string} record - Base64-encoded serialized session record
 * @returns {Promise<void>}
 */
const store = async (address, record) => {
  const sql = `INSERT OR REPLACE INTO ${TABLE} (address, record) VALUES (?, ?);`;
  await executeSql(sql, [address, record]);
};

/**
 * Loads a session record by address.
 * @param {string} address - The session address to look up
 * @returns {Promise<string|null>} Base64-encoded session record or null
 */
const load = async (address) => {
  const sql = `SELECT record FROM ${TABLE} WHERE address = ?;`;
  const result = await executeSql(sql, [address]);
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0).record;
};

/**
 * Checks whether a session record exists for the given address.
 * @param {string} address - The session address to check
 * @returns {Promise<boolean>} True if a session exists
 */
const exists = async (address) => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE} WHERE address = ?;`;
  const result = await executeSql(sql, [address]);
  return result.rows.item(0).count > 0;
};

/**
 * Removes a session record for the given address.
 * @param {string} address - The session address to remove
 * @returns {Promise<void>}
 */
const remove = async (address) => {
  const sql = `DELETE FROM ${TABLE} WHERE address = ?;`;
  await executeSql(sql, [address]);
};

/**
 * Gets all sub-device session IDs for a given user UUID.
 * Extracts device IDs from stored address strings matching the UUID prefix.
 * @param {string} uuid - The user UUID to find sub-device sessions for
 * @returns {Promise<Array<number>>} Array of device IDs with active sessions
 */
const getSubDeviceSessions = async (uuid) => {
  const sql = `SELECT address FROM ${TABLE} WHERE address LIKE ?;`;
  const result = await executeSql(sql, [`${uuid}.%`]);
  const deviceIds = [];
  for (let i = 0; i < result.rows.length; i++) {
    const address = result.rows.item(i).address;
    const parts = address.split('.');
    if (parts.length >= 2) {
      const deviceId = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(deviceId) && deviceId !== 1) {
        deviceIds.push(deviceId);
      }
    }
  }
  return deviceIds;
};

/**
 * Retrieves all session addresses stored in the database.
 * @returns {Promise<Array<string>>} Array of all session addresses
 */
const getAllAddresses = async () => {
  const sql = `SELECT address FROM ${TABLE};`;
  const result = await executeSql(sql);
  const addresses = [];
  for (let i = 0; i < result.rows.length; i++) {
    addresses.push(result.rows.item(i).address);
  }
  return addresses;
};

/**
 * Removes all sessions for a given user UUID across all their devices.
 * @param {string} uuid - The user UUID whose sessions should be removed
 * @returns {Promise<void>}
 */
const removeAllForUser = async (uuid) => {
  const sql = `DELETE FROM ${TABLE} WHERE address LIKE ?;`;
  await executeSql(sql, [`${uuid}.%`]);
};

/**
 * Stores multiple session records within a single transaction.
 * @param {Array<{address: string, record: string}>} sessions - Sessions to store
 * @returns {Promise<void>}
 */
const storeBatch = async (sessions) => {
  const statements = sessions.map(({ address, record }) => ({
    sql: `INSERT OR REPLACE INTO ${TABLE} (address, record) VALUES (?, ?);`,
    params: [address, record],
  }));
  await executeTransaction(statements);
};

/**
 * Counts total number of stored session records.
 * @returns {Promise<number>} Total session count
 */
const count = async () => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE};`;
  const result = await executeSql(sql);
  return result.rows.item(0).count;
};

/**
 * Removes all session records from the database.
 * Used during account reset or device transfer.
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
  getAllAddresses,
  getSubDeviceSessions,
  load,
  remove,
  removeAllForUser,
  store,
  storeBatch,
};

export default {
  store,
  load,
  exists,
  remove,
  getSubDeviceSessions,
  getAllAddresses,
  removeAllForUser,
  storeBatch,
  count,
  clear,
};
