// ─── FILE: src/crypto/KeyGenerator.js ──────────────────────────────────

/**
 * Cryptographic key generation for all key types used in the Signal Protocol.
 * Generates Ed25519 identity keys, X25519 prekeys, signed prekeys, and profile keys.
 * All private keys are stored only in device Keychain/Keystore.
 * @module crypto/KeyGenerator
 */

import 'react-native-get-random-values';

import QuickCrypto from 'react-native-quick-crypto';
import nacl from 'tweetnacl';
import { Buffer } from 'buffer';

import { CRYPTO } from '../constants/crypto';

const { randomBytes, createHmac } = QuickCrypto;

/**
 * Generates an Ed25519 identity key pair for long-term identity.
 * The private key must be stored in Keychain/Keystore immediately after generation.
 * @returns {{publicKey: Buffer, privateKey: Buffer}} Ed25519 key pair
 */
const generateIdentityKeyPair = () => {
  try {
    console.log('[KeyGenerator] Generating ed25519 identity key pair via tweetnacl...');
    const keyPair = nacl.sign.keyPair();
    // nacl.sign.keyPair() returns { publicKey: Uint8Array(32), secretKey: Uint8Array(64) }
    const publicKey = Buffer.from(keyPair.publicKey);
    const privateKey = Buffer.from(keyPair.secretKey);
    console.log('[KeyGenerator] ✅ ed25519 publicKey:', publicKey.toString('base64'));
    console.log('[KeyGenerator] ✅ ed25519 privateKey:', privateKey.toString('base64'));
    console.log('[KeyGenerator] ✅ ed25519 publicKey length:', publicKey.length, 'privateKey length:', privateKey.length);
    return { publicKey, privateKey };
  } catch (error) {
    console.log('[KeyGenerator ERROR] generateIdentityKeyPair failed:', error.message);
    throw error;
  }
};

/**
 * Generates an X25519 key pair for Diffie-Hellman key exchange.
 * Used for signed prekeys, one-time prekeys, and ephemeral keys.
 * @returns {{publicKey: Buffer, privateKey: Buffer}} X25519 key pair
 */
const generateX25519KeyPair = () => {
  try {
    console.log('[KeyGenerator] Generating x25519 key pair via tweetnacl...');
    const keyPair = nacl.box.keyPair();
    // nacl.box.keyPair() returns { publicKey: Uint8Array(32), secretKey: Uint8Array(32) }
    const publicKey = Buffer.from(keyPair.publicKey);
    const privateKey = Buffer.from(keyPair.secretKey);
    console.log('[KeyGenerator] ✅ x25519 publicKey length:', publicKey.length, 'privateKey length:', privateKey.length);
    return { publicKey, privateKey };
  } catch (error) {
    console.log('[KeyGenerator ERROR] generateX25519KeyPair failed:', error.message);
    throw error;
  }
};

/**
 * Generates a signed prekey, signed with the identity private key.
 * Signed prekeys are rotated every SIGNED_PREKEY_ROTATE_MS.
 * @param {Buffer} identityPrivateKey - Ed25519 private key for signing
 * @param {number} keyId - Sequential key identifier
 * @returns {{id: number, publicKey: Buffer, privateKey: Buffer, signature: Buffer}}
 */
const generateSignedPreKey = (identityPrivateKey, keyId) => {
  const keyPair = generateX25519KeyPair();
  // Sign the public prekey with ed25519 identity key using tweetnacl
  // identityPrivateKey is the 64-byte ed25519 secretKey from nacl.sign.keyPair()
  const signature = nacl.sign.detached(
    keyPair.publicKey,
    identityPrivateKey
  );
  console.log('[KeyGenerator] ✅ Signed PreKey #' + keyId + ', signature length:', signature.length);
  return {
    id: keyId,
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
    signature: Buffer.from(signature),
  };
};

/**
 * Generates a batch of one-time prekeys starting from a given ID.
 * One-time prekeys are single-use and deleted after X3DH consumption.
 * @param {number} startId - Starting key identifier
 * @param {number} count - Number of prekeys to generate
 * @returns {Array<{id: number, publicKey: Buffer, privateKey: Buffer}>}
 */
const generatePreKeys = (startId, count) => {
  const preKeys = [];
  for (let i = 0; i < count; i++) {
    const keyPair = generateX25519KeyPair();
    preKeys.push({
      id: startId + i,
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
    });
  }
  return preKeys;
};

/**
 * Generates a random registration ID within the Signal spec range.
 * @returns {number} Registration ID in range [1, REGISTRATION_ID_MAX]
 */
const generateRegistrationId = () => {
  const bytes = randomBytes(4);
  const value = bytes.readUInt32BE(0);
  return (value % CRYPTO.REGISTRATION_ID_MAX) + 1;
};

/**
 * Generates a random 32-byte profile key for profile encryption.
 * Profile keys are shared via E2EE sessions with trusted contacts.
 * @returns {Buffer} 32 random bytes for AES-256-GCM profile encryption
 */
const generateProfileKey = () => {
  return Buffer.from(randomBytes(CRYPTO.PROFILE_KEY_BYTES));
};

/**
 * Generates a random sender key ID for group messaging.
 * @returns {number} Random integer for sender key identification
 */
const generateSenderKeyId = () => {
  const bytes = randomBytes(4);
  return bytes.readUInt32BE(0);
};

/**
 * Generates a random UUID v4 string for message identification.
 * @returns {string} UUID v4 format string
 */
const generateUuid = () => {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Buffer.from(bytes).toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
};

/**
 * Generates all keys required for a fresh Signal registration.
 * Bundles identity key, registration ID, signed prekey, one-time prekeys, and profile key.
 * @returns {{identityKeyPair: Object, registrationId: number, signedPreKey: Object, preKeys: Array, profileKey: Buffer}}
 */
const generateAll = () => {
  const identityKeyPair = generateIdentityKeyPair();
  const registrationId = generateRegistrationId();
  const signedPreKey = generateSignedPreKey(identityKeyPair.privateKey, 1);
  const preKeys = generatePreKeys(0, CRYPTO.PREKEY_BATCH_SIZE);
  const profileKey = generateProfileKey();
  return {
    identityKeyPair,
    registrationId,
    signedPreKey,
    preKeys,
    profileKey,
  };
};

/**
 * Derives an HMAC-SHA256 from a key and data.
 * @param {Buffer} key - HMAC key
 * @param {Buffer} data - Data to authenticate
 * @returns {Buffer} 32-byte HMAC
 */
const hmacSha256 = (key, data) => {
  const hmac = createHmac('sha256', key);
  hmac.update(data);
  return Buffer.from(hmac.digest());
};

/**
 * Derives key material using HKDF-SHA256.
 * @param {Buffer} inputKeyMaterial - Input keying material
 * @param {Buffer|null} salt - Optional salt (zero-filled if null)
 * @param {string} info - Context/application-specific info string
 * @param {number} outputLength - Desired output length in bytes
 * @returns {Buffer} Derived key material of specified length
 */
const hkdfSha256 = (inputKeyMaterial, salt, info, outputLength) => {
  const actualSalt = salt || Buffer.alloc(32, 0);
  const prk = hmacSha256(actualSalt, inputKeyMaterial);
  const infoBuffer = Buffer.from(info, 'utf8');
  let previousBlock = Buffer.alloc(0);
  const blocks = [];
  const numBlocks = Math.ceil(outputLength / 32);
  for (let i = 1; i <= numBlocks; i++) {
    const blockInput = Buffer.concat([
      previousBlock,
      infoBuffer,
      Buffer.from([i]),
    ]);
    previousBlock = hmacSha256(prk, blockInput);
    blocks.push(previousBlock);
  }
  return Buffer.concat(blocks).subarray(0, outputLength);
};

export {
  generateAll,
  generateIdentityKeyPair,
  generatePreKeys,
  generateProfileKey,
  generateRegistrationId,
  generateSenderKeyId,
  generateSignedPreKey,
  generateUuid,
  generateX25519KeyPair,
  hkdfSha256,
  hmacSha256,
};

export default {
  generateIdentityKeyPair,
  generateX25519KeyPair,
  generateSignedPreKey,
  generatePreKeys,
  generateRegistrationId,
  generateProfileKey,
  generateSenderKeyId,
  generateUuid,
  generateAll,
  hmacSha256,
  hkdfSha256,
};
