// ─── FILE: src/crypto/SignalStore.js ──────────────────────────────────

/**
 * Signal Protocol store interface backed by SQLCipher encrypted database.
 * Implements the full libsignal-client store contract for identity, session,
 * prekey, and signed prekey persistence.
 * @module crypto/SignalStore
 */

import IdentityRepo from '../db/IdentityRepo';
import PreKeyRepo from '../db/PreKeyRepo';
import SessionRepo from '../db/SessionRepo';

/** @type {Buffer|null} Cached identity key pair (public key portion) */
let cachedIdentityPublicKey = null;

/** @type {Buffer|null} Cached identity key pair (private key portion) */
let cachedIdentityPrivateKey = null;

/** @type {number|null} Cached local registration ID */
let cachedRegistrationId = null;

/**
 * Initialises the store with the device's identity key pair and registration ID.
 * Called once during app startup after loading keys from Keychain/Keystore.
 * @param {Buffer} publicKey - Ed25519 public identity key
 * @param {Buffer} privateKey - Ed25519 private identity key
 * @param {number} registrationId - Local registration ID
 * @returns {void}
 */
const initialize = (publicKey, privateKey, registrationId) => {
  cachedIdentityPublicKey = publicKey;
  cachedIdentityPrivateKey = privateKey;
  cachedRegistrationId = registrationId;
};

/**
 * Returns the local identity key pair.
 * @returns {{publicKey: Buffer, privateKey: Buffer}} The device identity key pair
 * @throws {Error} If store is not initialised
 */
const getIdentityKeyPair = () => {
  if (!cachedIdentityPublicKey || !cachedIdentityPrivateKey) {
    throw new Error('SignalStore not initialized. Call initialize() first.');
  }
  return {
    publicKey: cachedIdentityPublicKey,
    privateKey: cachedIdentityPrivateKey,
  };
};

/**
 * Returns the local registration ID.
 * @returns {number} The registration ID for this device
 * @throws {Error} If store is not initialised
 */
const getLocalRegistrationId = () => {
  if (cachedRegistrationId === null) {
    throw new Error('SignalStore not initialized. Call initialize() first.');
  }
  return cachedRegistrationId;
};

/**
 * Determines if an identity key is trusted for the given address.
 * Trust-on-first-use: new keys are trusted; changed keys require verification.
 * @param {string} address - Contact address (uuid or uuid.deviceId)
 * @param {string} identityKey - Base64-encoded public identity key to check
 * @returns {Promise<boolean>} True if the key is trusted
 */
const isTrustedIdentity = async (address, identityKey) => {
  return IdentityRepo.isTrustedIdentity(address, identityKey);
};

/**
 * Saves a contact's identity key to the encrypted database.
 * Detects key changes and resets verification status on change.
 * @param {string} address - Contact address
 * @param {string} identityKey - Base64-encoded public identity key
 * @returns {Promise<boolean>} True if key was new or unchanged
 */
const saveIdentity = async (address, identityKey) => {
  return IdentityRepo.saveIdentity(address, identityKey);
};

/**
 * Retrieves the stored identity key for a contact.
 * @param {string} address - Contact address
 * @returns {Promise<string|null>} Base64-encoded public key or null
 */
const getIdentity = async (address) => {
  return IdentityRepo.getIdentityKey(address);
};

/**
 * Loads a one-time prekey from encrypted storage.
 * @param {number} preKeyId - The prekey identifier
 * @returns {Promise<Object|null>} Prekey record with id, pubKey, privKey
 * @throws {Error} If prekey not found (consumed or invalid ID)
 */
const loadPreKey = async (preKeyId) => {
  const preKey = await PreKeyRepo.loadPreKey(preKeyId);
  if (!preKey) {
    throw new Error(`PreKey not found: ${preKeyId}`);
  }
  return preKey;
};

/**
 * Stores a one-time prekey in encrypted storage.
 * @param {number} preKeyId - The prekey identifier
 * @param {Object} record - Prekey record with pubKey and privKey
 * @returns {Promise<void>}
 */
const storePreKey = async (preKeyId, record) => {
  await PreKeyRepo.storePreKey(preKeyId, record.pubKey, record.privKey);
};

/**
 * Removes a one-time prekey after X3DH consumption.
 * Prekeys are single-use and must be deleted after use.
 * @param {number} preKeyId - The prekey identifier to remove
 * @returns {Promise<void>}
 */
const removePreKey = async (preKeyId) => {
  await PreKeyRepo.removePreKey(preKeyId);
};

/**
 * Loads a signed prekey from encrypted storage.
 * @param {number} signedPreKeyId - The signed prekey identifier
 * @returns {Promise<Object>} Signed prekey record
 * @throws {Error} If signed prekey not found
 */
const loadSignedPreKey = async (signedPreKeyId) => {
  const spk = await PreKeyRepo.loadSignedPreKey(signedPreKeyId);
  if (!spk) {
    throw new Error(`SignedPreKey not found: ${signedPreKeyId}`);
  }
  return spk;
};

/**
 * Stores a signed prekey in encrypted storage.
 * @param {number} signedPreKeyId - The signed prekey identifier
 * @param {Object} record - Signed prekey record with pubKey, privKey, signature
 * @returns {Promise<void>}
 */
const storeSignedPreKey = async (signedPreKeyId, record) => {
  await PreKeyRepo.storeSignedPreKey(
    signedPreKeyId,
    record.pubKey,
    record.privKey,
    record.signature
  );
};

/**
 * Removes a signed prekey from encrypted storage.
 * @param {number} signedPreKeyId - The signed prekey identifier
 * @returns {Promise<void>}
 */
const removeSignedPreKey = async (signedPreKeyId) => {
  await PreKeyRepo.removeSignedPreKey(signedPreKeyId);
};

/**
 * Loads a session record for a recipient address.
 * @param {string} address - Session address in format "uuid.deviceId"
 * @returns {Promise<string|null>} Base64-encoded session record or null
 */
const loadSession = async (address) => {
  return SessionRepo.load(address);
};

/**
 * Stores a session record for a recipient address.
 * @param {string} address - Session address in format "uuid.deviceId"
 * @param {string} record - Base64-encoded serialized session record
 * @returns {Promise<void>}
 */
const storeSession = async (address, record) => {
  await SessionRepo.store(address, record);
};

/**
 * Gets all sub-device session IDs for a user UUID.
 * @param {string} uuid - The user UUID
 * @returns {Promise<Array<number>>} Array of device IDs with active sessions
 */
const getSubDeviceSessions = async (uuid) => {
  return SessionRepo.getSubDeviceSessions(uuid);
};

/**
 * Checks if a session exists for the given address.
 * @param {string} address - Session address to check
 * @returns {Promise<boolean>} True if session exists
 */
const hasSession = async (address) => {
  return SessionRepo.exists(address);
};

/**
 * Removes a session for the given address.
 * @param {string} address - Session address to remove
 * @returns {Promise<void>}
 */
const removeSession = async (address) => {
  await SessionRepo.remove(address);
};

/**
 * Removes all sessions for a user across all their devices.
 * @param {string} uuid - The user UUID
 * @returns {Promise<void>}
 */
const removeAllSessions = async (uuid) => {
  await SessionRepo.removeAllForUser(uuid);
};

/**
 * Resets the store clearing all cached state.
 * Called during logout or account reset.
 * @returns {void}
 */
const reset = () => {
  cachedIdentityPublicKey = null;
  cachedIdentityPrivateKey = null;
  cachedRegistrationId = null;
};

/**
 * Checks whether the store has been initialized.
 * @returns {boolean} True if identity keys and registration ID are loaded
 */
const isInitialized = () => {
  return (
    cachedIdentityPublicKey !== null &&
    cachedIdentityPrivateKey !== null &&
    cachedRegistrationId !== null
  );
};

export {
  getIdentity,
  getIdentityKeyPair,
  getLocalRegistrationId,
  getSubDeviceSessions,
  hasSession,
  initialize,
  isInitialized,
  isTrustedIdentity,
  loadPreKey,
  loadSession,
  loadSignedPreKey,
  removeAllSessions,
  removePreKey,
  removeSession,
  removeSignedPreKey,
  reset,
  saveIdentity,
  storePreKey,
  storeSession,
  storeSignedPreKey,
};

export default {
  initialize,
  isInitialized,
  reset,
  getIdentityKeyPair,
  getLocalRegistrationId,
  isTrustedIdentity,
  saveIdentity,
  getIdentity,
  loadPreKey,
  storePreKey,
  removePreKey,
  loadSignedPreKey,
  storeSignedPreKey,
  removeSignedPreKey,
  loadSession,
  storeSession,
  getSubDeviceSessions,
  hasSession,
  removeSession,
  removeAllSessions,
};
