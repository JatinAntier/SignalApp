// ─── FILE: src/crypto/AttachmentCrypto.js ──────────────────────────────────

/**
 * Attachment encryption using AES-256-CBC + HMAC-SHA256 (Encrypt-then-MAC).
 * Produces a digest for integrity verification. HMAC is always verified before
 * decryption. IVs are never reused.
 * @module crypto/AttachmentCrypto
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';

const { randomBytes, createCipheriv, createDecipheriv, createHmac, createHash } =
  QuickCrypto;

/**
 * Encrypts a file buffer for secure CDN upload.
 *
 * Algorithm:
 *   1. Generate 64-byte attachment key (32 cipher + 32 MAC)
 *   2. Generate 16-byte random IV (never reused)
 *   3. Encrypt with AES-256-CBC
 *   4. Compute HMAC-SHA256 over (IV || ciphertext)
 *   5. Compute SHA-256 digest over entire encrypted output
 *
 * @param {Buffer} fileBuffer - Raw file data to encrypt
 * @returns {{encData: Buffer, attachmentKey: Buffer, digest: Buffer, size: number}}
 */
const encrypt = (fileBuffer) => {
  const attachmentKey = Buffer.from(randomBytes(CRYPTO.ATTACHMENT_KEY_BYTES));
  const cipherKey = attachmentKey.subarray(0, 32);
  const macKey = attachmentKey.subarray(32, 64);

  const iv = Buffer.from(randomBytes(CRYPTO.ATTACHMENT_IV_BYTES));

  const cipher = createCipheriv('aes-256-cbc', cipherKey, iv);
  const ciphertext = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);

  const body = Buffer.concat([iv, ciphertext]);

  const mac = createHmac('sha256', macKey).update(body).digest();

  const encData = Buffer.concat([body, mac]);

  const digest = createHash('sha256').update(encData).digest();

  return {
    encData,
    attachmentKey,
    digest,
    size: encData.length,
  };
};

/**
 * Decrypts an encrypted attachment with full integrity verification.
 *
 * Verification order (Encrypt-then-MAC):
 *   1. Verify SHA-256 digest matches
 *   2. Verify HMAC-SHA256 matches
 *   3. Decrypt AES-256-CBC
 *
 * @param {Buffer} encData - Encrypted data (IV || ciphertext || MAC)
 * @param {Buffer} attachmentKey - 64-byte key (32 cipher + 32 MAC)
 * @param {Buffer} expectedDigest - Expected SHA-256 digest for integrity
 * @returns {Buffer} Decrypted file data
 * @throws {Error} If digest verification, HMAC verification, or decryption fails
 */
const decrypt = (encData, attachmentKey, expectedDigest) => {
  const computedDigest = createHash('sha256').update(encData).digest();

  if (!computedDigest.equals(expectedDigest)) {
    throw new Error(
      'Attachment digest verification failed — data corrupted or tampered'
    );
  }

  const cipherKey = attachmentKey.subarray(0, 32);
  const macKey = attachmentKey.subarray(32, 64);

  const mac = encData.subarray(encData.length - CRYPTO.ATTACHMENT_MAC_BYTES);
  const body = encData.subarray(0, encData.length - CRYPTO.ATTACHMENT_MAC_BYTES);

  const computedMac = createHmac('sha256', macKey).update(body).digest();

  if (!computedMac.equals(mac)) {
    throw new Error(
      'Attachment HMAC verification failed — data tampered'
    );
  }

  const iv = body.subarray(0, CRYPTO.ATTACHMENT_IV_BYTES);
  const ciphertext = body.subarray(CRYPTO.ATTACHMENT_IV_BYTES);

  const decipher = createDecipheriv('aes-256-cbc', cipherKey, iv);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  return decrypted;
};

/**
 * Computes the SHA-256 digest of data for verification purposes.
 * @param {Buffer} data - Data to hash
 * @returns {Buffer} 32-byte SHA-256 digest
 */
const computeDigest = (data) => {
  return createHash('sha256').update(data).digest();
};

/**
 * Validates attachment key length.
 * @param {Buffer} key - Attachment key to validate
 * @returns {boolean} True if key is valid (64 bytes)
 */
const isValidKey = (key) => {
  return Buffer.isBuffer(key) && key.length === CRYPTO.ATTACHMENT_KEY_BYTES;
};

/**
 * Generates a fresh attachment key.
 * @returns {Buffer} 64-byte random attachment key
 */
const generateKey = () => {
  return Buffer.from(randomBytes(CRYPTO.ATTACHMENT_KEY_BYTES));
};

/**
 * Creates an attachment pointer object for inclusion in message metadata.
 * The pointer contains everything needed to download and decrypt the attachment,
 * but the attachment key and digest are only shared via the E2EE session.
 *
 * @param {string} cdnUrl - CDN URL where encrypted attachment is hosted
 * @param {Buffer} attachmentKey - 64-byte encryption key
 * @param {Buffer} digest - SHA-256 digest of encrypted data
 * @param {number} size - Size of encrypted data in bytes
 * @param {string} contentType - MIME type of the original file
 * @param {string} fileName - Original file name
 * @returns {Object} Attachment pointer for message payload
 */
const createPointer = (cdnUrl, attachmentKey, digest, size, contentType, fileName) => {
  return {
    cdnUrl,
    key: attachmentKey.toString('base64'),
    digest: digest.toString('base64'),
    size,
    contentType,
    fileName,
  };
};

/**
 * Parses an attachment pointer from a message payload.
 * @param {Object} pointer - Attachment pointer object
 * @returns {{cdnUrl: string, key: Buffer, digest: Buffer, size: number, contentType: string, fileName: string}}
 */
const parsePointer = (pointer) => {
  return {
    cdnUrl: pointer.cdnUrl,
    key: Buffer.from(pointer.key, 'base64'),
    digest: Buffer.from(pointer.digest, 'base64'),
    size: pointer.size,
    contentType: pointer.contentType,
    fileName: pointer.fileName,
  };
};

export {
  computeDigest,
  createPointer,
  decrypt,
  encrypt,
  generateKey,
  isValidKey,
  parsePointer,
};

export default {
  encrypt,
  decrypt,
  computeDigest,
  isValidKey,
  generateKey,
  createPointer,
  parsePointer,
};
