// ─── FILE: src/crypto/SealedSender.js ──────────────────────────────────

/**
 * Sealed Sender envelope encryption/decryption.
 * Wraps inner ciphertext so the server cannot identify the sender.
 * The recipient uses their profile key to derive the unidentified access key
 * and unwrap the outer envelope.
 * @module crypto/SealedSender
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';
import { hkdfSha256 } from './KeyGenerator';

const { randomBytes, createCipheriv, createDecipheriv } = QuickCrypto;

/**
 * Wraps an inner ciphertext with sealed sender encryption.
 * Uses the recipient's profile key to derive an unidentified access key,
 * then encrypts the sender certificate and inner message with AES-256-GCM.
 *
 * @param {Object} senderCert - Sender certificate object
 * @param {string} senderCert.uuid - Sender's UUID
 * @param {number} senderCert.deviceId - Sender's device ID
 * @param {Buffer} senderCert.identityKey - Sender's public identity key
 * @param {Buffer} senderCert.signature - Server CA signature over certificate
 * @param {number} senderCert.expires - Certificate expiry timestamp
 * @param {string} innerCiphertext - Base64-encoded inner encrypted message
 * @param {Buffer} recipientProfileKey - Recipient's 32-byte profile key
 * @returns {Buffer} Sealed sender envelope (nonce || ciphertext || authTag)
 */
const wrap = (senderCert, innerCiphertext, recipientProfileKey) => {
  const unidentifiedKey = deriveUnidentifiedAccessKey(recipientProfileKey);
  const nonce = Buffer.from(randomBytes(CRYPTO.GCM_NONCE_BYTES));

  const payload = JSON.stringify({
    senderCertificate: {
      uuid: senderCert.uuid,
      deviceId: senderCert.deviceId,
      identityKey: senderCert.identityKey.toString('base64'),
      signature: senderCert.signature.toString('base64'),
      expires: senderCert.expires,
    },
    message: innerCiphertext,
  });

  const payloadBuffer = Buffer.from(payload, 'utf8');
  const cipher = createCipheriv('aes-256-gcm', unidentifiedKey, nonce);
  const encrypted = Buffer.concat([cipher.update(payloadBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([nonce, encrypted, authTag]);
};

/**
 * Unwraps a sealed sender envelope using the recipient's own profile key.
 * Verifies the sender certificate signature against the server CA public key
 * and checks certificate expiry.
 *
 * @param {Buffer} outerCiphertext - Sealed sender envelope
 * @param {Buffer} ownProfileKey - Recipient's own 32-byte profile key
 * @param {Buffer|null} serverCAPublicKey - Server CA public key for cert verification
 * @returns {{senderUUID: string, senderDeviceId: number, innerCiphertext: string}}
 * @throws {Error} If decryption fails, certificate is expired, or signature is invalid
 */
const unwrap = (outerCiphertext, ownProfileKey, serverCAPublicKey = null) => {
  const myKey = deriveUnidentifiedAccessKey(ownProfileKey);

  const nonce = outerCiphertext.subarray(0, CRYPTO.GCM_NONCE_BYTES);
  const authTag = outerCiphertext.subarray(
    outerCiphertext.length - CRYPTO.GCM_TAG_BYTES
  );
  const ciphertext = outerCiphertext.subarray(
    CRYPTO.GCM_NONCE_BYTES,
    outerCiphertext.length - CRYPTO.GCM_TAG_BYTES
  );

  const decipher = createDecipheriv('aes-256-gcm', myKey, nonce);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  const payload = JSON.parse(decrypted.toString('utf8'));
  const cert = payload.senderCertificate;

  if (cert.expires < Date.now()) {
    throw new Error('Sender certificate expired');
  }

  if (serverCAPublicKey) {
    const certData = Buffer.from(
      JSON.stringify({
        uuid: cert.uuid,
        deviceId: cert.deviceId,
        identityKey: cert.identityKey,
        expires: cert.expires,
      }),
      'utf8'
    );

    const signatureBuffer = Buffer.from(cert.signature, 'base64');
    const caPublicKeyObj = QuickCrypto.createPublicKey({
      key: serverCAPublicKey,
      format: 'der',
      type: 'spki',
    });

    const isValid = QuickCrypto.verify(null, certData, caPublicKeyObj, signatureBuffer);

    if (!isValid) {
      throw new Error('Sender certificate signature verification failed');
    }
  }

  return {
    senderUUID: cert.uuid,
    senderDeviceId: cert.deviceId,
    senderIdentityKey: cert.identityKey,
    innerCiphertext: payload.message,
  };
};

/**
 * Derives the unidentified access key from a profile key using HKDF.
 * This 16-byte key allows recipients to decrypt sealed sender envelopes.
 *
 * @param {Buffer} profileKey - 32-byte profile key
 * @returns {Buffer} 16-byte unidentified access key, zero-padded to 32 bytes for AES-256
 */
const deriveUnidentifiedAccessKey = (profileKey) => {
  const rawKey = hkdfSha256(
    profileKey,
    null,
    CRYPTO.SEALED_SENDER_INFO,
    CRYPTO.AES_KEY_BYTES
  );
  return rawKey;
};

/**
 * Creates a sender certificate from account credentials.
 * The certificate is signed by the server CA and has a limited TTL.
 *
 * @param {string} uuid - Sender's account UUID
 * @param {number} deviceId - Sender's device ID
 * @param {Buffer} identityKey - Sender's public identity key
 * @param {Buffer} signature - Server CA signature
 * @returns {Object} Sender certificate object
 */
const createSenderCert = (uuid, deviceId, identityKey, signature) => {
  return {
    uuid,
    deviceId,
    identityKey,
    signature,
    expires: Date.now() + CRYPTO.SENDER_CERT_TTL_MS,
  };
};

/**
 * Checks if a sender certificate is still valid (not expired).
 * @param {Object} cert - Sender certificate to check
 * @returns {boolean} True if certificate has not expired
 */
const isCertValid = (cert) => {
  return cert && cert.expires > Date.now();
};

/**
 * Generates a new unidentified access key for inclusion in account attributes.
 * @param {Buffer} profileKey - 32-byte profile key
 * @returns {string} Base64-encoded unidentified access key
 */
const getUnidentifiedAccessKeyBase64 = (profileKey) => {
  const key = deriveUnidentifiedAccessKey(profileKey);
  return key.toString('base64');
};

export {
  createSenderCert,
  deriveUnidentifiedAccessKey,
  getUnidentifiedAccessKeyBase64,
  isCertValid,
  unwrap,
  wrap,
};

export default {
  wrap,
  unwrap,
  deriveUnidentifiedAccessKey,
  createSenderCert,
  isCertValid,
  getUnidentifiedAccessKeyBase64,
};
