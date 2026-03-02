// ─── FILE: src/db/IdentityRepo.js ──────────────────────────────────

/**
 * Contact identity key storage backed by SQLCipher encrypted database.
 * Stores and verifies public identity keys for known contacts.
 * @module db/IdentityRepo
 */

import { executeSql, executeTransaction } from './Database';

const TABLE = 'identities';

/**
 * Verification status constants for identity keys.
 * @type {Object}
 */
const VERIFIED = {
  DEFAULT: 0,
  VERIFIED: 1,
  UNVERIFIED: 2,
};

/**
 * Saves or updates an identity key for a given address.
 * Records first-use timestamp for new identities.
 * @param {string} address - The contact address (uuid or uuid.deviceId)
 * @param {string} identityKey - Base64-encoded public identity key
 * @returns {Promise<boolean>} True if the key was new or unchanged, false if changed
 */
const saveIdentity = async (address, identityKey) => {
  const existing = await getIdentity(address);
  const now = Date.now();

  if (existing === null) {
    const sql = `INSERT INTO ${TABLE}
      (address, key, verified, first_use, timestamp)
      VALUES (?, ?, ?, ?, ?);`;
    await executeSql(sql, [address, identityKey, VERIFIED.DEFAULT, now, now]);
    return true;
  }

  if (existing.key === identityKey) {
    const sql = `UPDATE ${TABLE} SET timestamp = ? WHERE address = ?;`;
    await executeSql(sql, [now, address]);
    return true;
  }

  const sql = `UPDATE ${TABLE}
    SET key = ?, verified = ?, timestamp = ?
    WHERE address = ?;`;
  await executeSql(sql, [identityKey, VERIFIED.DEFAULT, now, address]);
  return false;
};

/**
 * Retrieves the stored identity record for an address.
 * @param {string} address - The contact address to look up
 * @returns {Promise<Object|null>} Identity record or null if not found
 */
const getIdentity = async (address) => {
  const sql = `SELECT * FROM ${TABLE} WHERE address = ?;`;
  const result = await executeSql(sql, [address]);
  if (result.rows.length === 0) {
    return null;
  }
  return parseIdentityRow(result.rows.item(0));
};

/**
 * Gets the public identity key for an address.
 * @param {string} address - The contact address
 * @returns {Promise<string|null>} Base64-encoded public key or null
 */
const getIdentityKey = async (address) => {
  const identity = await getIdentity(address);
  if (identity === null) {
    return null;
  }
  return identity.key;
};

/**
 * Checks if an identity key is trusted for a given address.
 * A key is trusted if no previous key exists or the key matches.
 * @param {string} address - The contact address
 * @param {string} identityKey - Base64-encoded public key to check
 * @returns {Promise<boolean>} True if the key is trusted
 */
const isTrustedIdentity = async (address, identityKey) => {
  const existing = await getIdentity(address);
  if (existing === null) {
    return true;
  }
  return existing.key === identityKey;
};

/**
 * Sets the verification status for an identity.
 * @param {string} address - The contact address
 * @param {number} verifiedStatus - One of VERIFIED constants
 * @returns {Promise<void>}
 */
const setVerified = async (address, verifiedStatus) => {
  const sql = `UPDATE ${TABLE} SET verified = ? WHERE address = ?;`;
  await executeSql(sql, [verifiedStatus, address]);
};

/**
 * Checks if an identity has been explicitly verified.
 * @param {string} address - The contact address
 * @returns {Promise<boolean>} True if identity is verified
 */
const isVerified = async (address) => {
  const identity = await getIdentity(address);
  if (identity === null) {
    return false;
  }
  return identity.verified === VERIFIED.VERIFIED;
};

/**
 * Removes an identity record by address.
 * @param {string} address - The contact address to remove
 * @returns {Promise<void>}
 */
const remove = async (address) => {
  const sql = `DELETE FROM ${TABLE} WHERE address = ?;`;
  await executeSql(sql, [address]);
};

/**
 * Retrieves all stored identity records.
 * @returns {Promise<Array<Object>>} Array of identity records
 */
const getAll = async () => {
  const sql = `SELECT * FROM ${TABLE} ORDER BY timestamp DESC;`;
  const result = await executeSql(sql);
  const identities = [];
  for (let i = 0; i < result.rows.length; i++) {
    identities.push(parseIdentityRow(result.rows.item(i)));
  }
  return identities;
};

/**
 * Stores multiple identities in a single transaction.
 * @param {Array<{address: string, key: string}>} identities - Identities to store
 * @returns {Promise<void>}
 */
const storeBatch = async (identities) => {
  const now = Date.now();
  const statements = identities.map(({ address, key }) => ({
    sql: `INSERT OR REPLACE INTO ${TABLE}
      (address, key, verified, first_use, timestamp)
      VALUES (?, ?, ?, ?, ?);`,
    params: [address, key, VERIFIED.DEFAULT, now, now],
  }));
  await executeTransaction(statements);
};

/**
 * Counts total stored identity records.
 * @returns {Promise<number>} Total count of stored identities
 */
const count = async () => {
  const sql = `SELECT COUNT(*) as count FROM ${TABLE};`;
  const result = await executeSql(sql);
  return result.rows.item(0).count;
};

/**
 * Clears all identity records from the database.
 * @returns {Promise<void>}
 */
const clear = async () => {
  const sql = `DELETE FROM ${TABLE};`;
  await executeSql(sql);
};

/**
 * Parses a raw database row into a structured identity object.
 * @param {Object} row - Raw database row
 * @returns {Object} Parsed identity object
 */
const parseIdentityRow = (row) => ({
  address: row.address,
  key: row.key,
  verified: row.verified,
  firstUse: row.first_use,
  timestamp: row.timestamp,
});

export {
  clear,
  count,
  getAll,
  getIdentity,
  getIdentityKey,
  isTrustedIdentity,
  isVerified,
  remove,
  saveIdentity,
  setVerified,
  storeBatch,
  VERIFIED,
};

export default {
  saveIdentity,
  getIdentity,
  getIdentityKey,
  isTrustedIdentity,
  setVerified,
  isVerified,
  remove,
  getAll,
  storeBatch,
  count,
  clear,
  VERIFIED,
};
