// ─── FILE: src/crypto/ProfileCrypto.js ──────────────────────────────────

/**
 * Profile field encryption and decryption using AES-256-GCM with profile keys.
 * Handles name, about, emoji, and avatar encryption with proper padding.
 * @module crypto/ProfileCrypto
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';
import { hkdfSha256 } from './KeyGenerator';

const { randomBytes } = QuickCrypto;

/**
 * Encrypts a single profile field with AES-256-GCM.
 * Value is padded to paddedLength with null bytes before encryption.
 * A fresh random nonce is generated for each encryption — never reused.
 *
 * @param {Buffer} profileKey - 32-byte profile encryption key
 * @param {string} value - Plaintext value to encrypt
 * @param {number} paddedLength - Target padded length in bytes
 * @returns {Buffer} nonce || ciphertext || authTag
 */
const encryptField = (profileKey, value, paddedLength) => {
  const nonce = Buffer.from(randomBytes(CRYPTO.GCM_NONCE_BYTES));
  const valueBytes = Buffer.from(value, 'utf8');
  const padded = Buffer.alloc(paddedLength, 0);
  valueBytes.copy(padded, 0, 0, Math.min(valueBytes.length, paddedLength));

  const cipher = QuickCrypto.createCipheriv('aes-256-gcm', profileKey, nonce);
  const encrypted = Buffer.concat([cipher.update(padded), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([nonce, encrypted, authTag]);
};

/**
 * Decrypts a single profile field from AES-256-GCM ciphertext.
 * Strips null-byte padding from decrypted plaintext.
 *
 * @param {Buffer} profileKey - 32-byte profile encryption key
 * @param {Buffer} encrypted - nonce || ciphertext || authTag
 * @returns {string} Decrypted and unpadded plaintext
 * @throws {Error} If GCM authentication fails
 */
const decryptField = (profileKey, encrypted) => {
  const nonce = encrypted.subarray(0, CRYPTO.GCM_NONCE_BYTES);
  const authTag = encrypted.subarray(encrypted.length - CRYPTO.GCM_TAG_BYTES);
  const ciphertext = encrypted.subarray(
    CRYPTO.GCM_NONCE_BYTES,
    encrypted.length - CRYPTO.GCM_TAG_BYTES
  );

  const decipher = QuickCrypto.createDecipheriv('aes-256-gcm', profileKey, nonce);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  let endIndex = decrypted.length;
  while (endIndex > 0 && decrypted[endIndex - 1] === 0) {
    endIndex--;
  }
  return decrypted.subarray(0, endIndex).toString('utf8');
};

/**
 * Encrypts a profile avatar image using a key derived from the profile key.
 * The avatar key is derived via HKDF to separate it from field encryption.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @param {Buffer} imageBuffer - Raw image data to encrypt
 * @returns {Buffer} nonce || ciphertext || authTag
 */
const encryptAvatar = (profileKey, imageBuffer) => {
  const avatarKey = hkdfSha256(
    profileKey,
    null,
    CRYPTO.AVATAR_KEY_INFO,
    CRYPTO.AVATAR_KEY_BYTES
  );
  const nonce = Buffer.from(randomBytes(CRYPTO.GCM_NONCE_BYTES));

  const cipher = QuickCrypto.createCipheriv('aes-256-gcm', avatarKey, nonce);
  const encrypted = Buffer.concat([cipher.update(imageBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([nonce, encrypted, authTag]);
};

/**
 * Decrypts a profile avatar image using a key derived from the profile key.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @param {Buffer} encryptedBuffer - nonce || ciphertext || authTag
 * @returns {Buffer} Decrypted image data
 * @throws {Error} If GCM authentication fails
 */
const decryptAvatar = (profileKey, encryptedBuffer) => {
  const avatarKey = hkdfSha256(
    profileKey,
    null,
    CRYPTO.AVATAR_KEY_INFO,
    CRYPTO.AVATAR_KEY_BYTES
  );

  const nonce = encryptedBuffer.subarray(0, CRYPTO.GCM_NONCE_BYTES);
  const authTag = encryptedBuffer.subarray(
    encryptedBuffer.length - CRYPTO.GCM_TAG_BYTES
  );
  const ciphertext = encryptedBuffer.subarray(
    CRYPTO.GCM_NONCE_BYTES,
    encryptedBuffer.length - CRYPTO.GCM_TAG_BYTES
  );

  const decipher = QuickCrypto.createDecipheriv('aes-256-gcm', avatarKey, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
};

/**
 * Computes the profile key version hash for server-side profile routing.
 * The version allows the server to serve cached profiles without seeing content.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @returns {string} Hex-encoded profile key version (16 bytes)
 */
const getProfileKeyVersion = (profileKey) => {
  const version = hkdfSha256(
    profileKey,
    null,
    CRYPTO.PROFILE_VERSION_INFO,
    CRYPTO.PROFILE_VERSION_BYTES
  );
  return version.toString('hex');
};

/**
 * Encrypts all profile fields (name, about, emoji) in one call.
 * Each field uses a fresh nonce. Returns base64-encoded encrypted buffers.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @param {Object} fields - Profile fields to encrypt
 * @param {string} fields.name - Display name (padded to PROFILE_NAME_PADDED)
 * @param {string} fields.about - About text (padded to PROFILE_ABOUT_PADDED)
 * @param {string} fields.emoji - About emoji
 * @returns {{name: string, about: string, emoji: string}} Base64-encoded encrypted fields
 */
const encryptAll = (profileKey, fields) => {
  const encryptedName = encryptField(
    profileKey,
    fields.name || '',
    CRYPTO.PROFILE_NAME_PADDED
  );
  const encryptedAbout = encryptField(
    profileKey,
    fields.about || '',
    CRYPTO.PROFILE_ABOUT_PADDED
  );
  const encryptedEmoji = encryptField(
    profileKey,
    fields.emoji || '',
    CRYPTO.PROFILE_NAME_PADDED
  );

  return {
    name: encryptedName.toString('base64'),
    about: encryptedAbout.toString('base64'),
    emoji: encryptedEmoji.toString('base64'),
  };
};

/**
 * Decrypts all profile fields from base64-encoded encrypted buffers.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @param {Object} encrypted - Base64-encoded encrypted fields
 * @param {string} encrypted.name - Encrypted name
 * @param {string} encrypted.about - Encrypted about
 * @param {string} encrypted.emoji - Encrypted emoji
 * @returns {{name: string, about: string, emoji: string}} Decrypted profile fields
 */
const decryptAll = (profileKey, encrypted) => {
  const name = encrypted.name
    ? decryptField(profileKey, Buffer.from(encrypted.name, 'base64'))
    : '';
  const about = encrypted.about
    ? decryptField(profileKey, Buffer.from(encrypted.about, 'base64'))
    : '';
  const emoji = encrypted.emoji
    ? decryptField(profileKey, Buffer.from(encrypted.emoji, 'base64'))
    : '';

  return { name, about, emoji };
};

export {
  decryptAll,
  decryptAvatar,
  decryptField,
  encryptAll,
  encryptAvatar,
  encryptField,
  getProfileKeyVersion,
};

export default {
  encryptField,
  decryptField,
  encryptAvatar,
  decryptAvatar,
  getProfileKeyVersion,
  encryptAll,
  decryptAll,
};
