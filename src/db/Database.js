// ─── FILE: src/db/Database.js ──────────────────────────────────

/**
 * SQLCipher database singleton with pragma hardening and schema management.
 * Opens an encrypted SQLite database using keys from device Keychain/Keystore.
 * @module db/Database
 */

import Keychain from 'react-native-keychain';
import { Platform } from 'react-native';
import SInfo from 'react-native-sensitive-info';
import SQLite from 'react-native-sqlite-storage';

import { CRYPTO } from '../constants/crypto';

SQLite.enablePromise(true);

const DB_NAME = 'signal_app.db';
const KEYCHAIN_SERVICE = 'SignalDBKeychain';
const KEYSTORE_SERVICE = 'SignalKeystore';
const DB_KEY_ALIAS = 'db_encryption_key';

/** @type {Object|null} Singleton database instance */
let dbInstance = null;

/**
 * Generates a cryptographically random hex string for database encryption.
 * @returns {string} 64-character hex string (32 bytes)
 */
const generateDbKey = () => {
  const randomValues = new Uint8Array(CRYPTO.IDENTITY_KEY_BYTES);
  if (global.crypto && global.crypto.getRandomValues) {
    global.crypto.getRandomValues(randomValues);
  } else {
    // Fallback if global.crypto isn't available yet
    const bytes = require('react-native-quick-crypto').randomBytes(CRYPTO.IDENTITY_KEY_BYTES);
    return bytes.toString('hex');
  }
  return Array.from(randomValues)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * Retrieves or creates the database encryption key from secure storage.
 * iOS uses Keychain with biometric protection, Android uses Keystore.
 * @returns {Promise<string>} The database encryption key
 */
const getOrCreateDbKey = async () => {
  if (Platform.OS === 'ios') {
    const credentials = await Keychain.getGenericPassword({
      service: KEYCHAIN_SERVICE,
    });
    if (credentials && credentials.password) {
      return credentials.password;
    }
    const newKey = generateDbKey();
    await Keychain.setGenericPassword(DB_KEY_ALIAS, newKey, {
      service: KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
    });
    return newKey;
  }
  const existingKey = await SInfo.getItem(DB_KEY_ALIAS, {
    sharedPreferencesName: KEYSTORE_SERVICE,
    keychainService: KEYSTORE_SERVICE,
  });
  if (existingKey) {
    return existingKey;
  }
  const newKey = generateDbKey();
  await SInfo.setItem(DB_KEY_ALIAS, newKey, {
    sharedPreferencesName: KEYSTORE_SERVICE,
    keychainService: KEYSTORE_SERVICE,
  });
  return newKey;
};

/**
 * Applies SQLCipher PRAGMA hardening settings immediately after database open.
 * @param {Object} db - SQLite database instance
 * @returns {Promise<void>}
 */
const applyPragmas = async (db) => {
  await db.executeSql(
    `PRAGMA cipher_page_size = ${CRYPTO.DB_PAGE_SIZE};`
  );
  await db.executeSql(
    `PRAGMA kdf_iter = ${CRYPTO.DB_KDF_ITERATIONS};`
  );
  await db.executeSql(
    'PRAGMA cipher_hmac_algorithm = HMAC_SHA512;'
  );
  await db.executeSql(
    'PRAGMA cipher_kdf_algorithm = PBKDF2_HMAC_SHA512;'
  );
  await db.executeSql('PRAGMA journal_mode = WAL;');
  await db.executeSql('PRAGMA foreign_keys = ON;');
  await db.executeSql('PRAGMA secure_delete = ON;');
};

/**
 * Creates all application tables if they do not already exist.
 * @param {Object} db - SQLite database instance
 * @returns {Promise<void>}
 */
const createTables = async (db) => {
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender_id TEXT,
      body TEXT,
      timestamp INTEGER NOT NULL,
      type TEXT NOT NULL,
      status TEXT,
      expire_at INTEGER,
      attachments TEXT,
      reactions TEXT
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS sessions (
      address TEXT PRIMARY KEY,
      record TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS identities (
      address TEXT PRIMARY KEY,
      key TEXT NOT NULL,
      verified INTEGER DEFAULT 0,
      first_use INTEGER,
      timestamp INTEGER
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS contact_profile_keys (
      uuid TEXT PRIMARY KEY,
      profile_key TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS prekeys (
      id INTEGER PRIMARY KEY,
      pub_key TEXT NOT NULL,
      priv_key TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS signed_prekeys (
      id INTEGER PRIMARY KEY,
      pub_key TEXT NOT NULL,
      priv_key TEXT NOT NULL,
      signature TEXT NOT NULL,
      created_at INTEGER
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      type TEXT,
      members TEXT,
      last_message_id TEXT,
      unread_count INTEGER DEFAULT 0,
      mute_until INTEGER
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS sender_keys (
      group_id TEXT,
      sender_id TEXT,
      key_id INTEGER,
      chain_key TEXT,
      signing_key TEXT,
      iteration INTEGER,
      PRIMARY KEY(group_id, sender_id)
    );
  `);

  await db.executeSql(
    'CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);'
  );
  await db.executeSql(
    'CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);'
  );
  await db.executeSql(
    'CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status);'
  );
};

/**
 * Runs incremental schema migrations for database version upgrades.
 * @param {Object} db - SQLite database instance
 * @returns {Promise<void>}
 */
const runMigrations = async (db) => {
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS schema_version (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL
    );
  `);

  const [versionResult] = await db.executeSql(
    'SELECT version FROM schema_version WHERE id = 1;'
  );

  let currentVersion = 0;
  if (versionResult.rows.length > 0) {
    currentVersion = versionResult.rows.item(0).version;
  } else {
    await db.executeSql(
      'INSERT INTO schema_version (id, version) VALUES (1, 0);'
    );
  }

  if (currentVersion < 1) {
    await createTables(db);
    await db.executeSql(
      'UPDATE schema_version SET version = 1 WHERE id = 1;'
    );
  }
};

/**
 * Opens the SQLCipher database with encryption and applies hardening.
 * Returns singleton instance on subsequent calls.
 * @returns {Promise<Object>} The database instance
 */
const openDatabase = async () => {
  if (dbInstance) {
    return dbInstance;
  }

  const dbKey = await getOrCreateDbKey();

  const db = await SQLite.openDatabase({
    name: DB_NAME,
    key: dbKey,
    location: 'default',
  });

  await applyPragmas(db);
  await runMigrations(db);

  dbInstance = db;
  return db;
};

/**
 * Returns the current database instance, opening if necessary.
 * @returns {Promise<Object>} The database instance
 */
const getDatabase = async () => {
  if (!dbInstance) {
    return openDatabase();
  }
  return dbInstance;
};

/**
 * Closes the database connection and clears the singleton.
 * @returns {Promise<void>}
 */
const closeDatabase = async () => {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
  }
};

/**
 * Executes a parameterized SQL query against the encrypted database.
 * @param {string} sql - SQL query string with ? placeholders
 * @param {Array} params - Parameter values for the query
 * @returns {Promise<Array>} Query result rows
 */
const executeSql = async (sql, params = []) => {
  const db = await getDatabase();
  const [result] = await db.executeSql(sql, params);
  return result;
};

/**
 * Executes a batch of SQL statements within a single transaction.
 * @param {Array<{sql: string, params: Array}>} statements - Array of SQL statements
 * @returns {Promise<void>}
 */
const executeTransaction = async (statements) => {
  const db = await getDatabase();
  await db.transaction((tx) => {
    statements.forEach(({ sql, params }) => {
      tx.executeSql(sql, params || []);
    });
  });
};

export {
  closeDatabase,
  executeSql,
  executeTransaction,
  getDatabase,
  openDatabase,
  runMigrations,
};

export default {
  openDatabase,
  getDatabase,
  closeDatabase,
  executeSql,
  executeTransaction,
  runMigrations,
};
