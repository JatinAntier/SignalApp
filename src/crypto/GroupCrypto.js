// ─── FILE: src/crypto/GroupCrypto.js ──────────────────────────────────

/**
 * Group messaging cryptography using Sender Keys.
 * Handles sender key generation, Sender Key Distribution Messages (SKDM),
 * group message encryption/decryption, and key rotation on membership changes.
 * @module crypto/GroupCrypto
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';
import { generateSenderKeyId, generateX25519KeyPair, hkdfSha256, hmacSha256 } from './KeyGenerator';

const { randomBytes, createCipheriv, createDecipheriv } = QuickCrypto;

/**
 * Generates a fresh sender key for group messaging.
 * Each member generates their own sender key and distributes it via E2EE.
 *
 * @param {string} groupId - Group identifier
 * @param {string} senderId - UUID of the sender generating the key
 * @returns {{id: number, chainKey: Buffer, signingKey: Object, iteration: number, groupId: string, senderId: string}}
 */
const generateSenderKey = (groupId, senderId) => {
  const id = generateSenderKeyId();
  const chainKey = Buffer.from(randomBytes(32));
  const signingKeyPair = generateX25519KeyPair();

  return {
    id,
    chainKey,
    signingKey: {
      publicKey: signingKeyPair.publicKey,
      privateKey: signingKeyPair.privateKey,
    },
    iteration: 0,
    groupId,
    senderId,
  };
};

/**
 * Builds a Sender Key Distribution Message (SKDM) for distributing
 * the sender key to group members via their individual E2EE sessions.
 *
 * @param {Object} senderKeyRecord - The sender key record to distribute
 * @returns {Object} SKDM object containing public key material
 */
const buildSKDM = (senderKeyRecord) => {
  return {
    type: 'SenderKeyDistributionMessage',
    id: senderKeyRecord.id,
    iteration: senderKeyRecord.iteration,
    chainKey: senderKeyRecord.chainKey.toString('base64'),
    signingKey: senderKeyRecord.signingKey.publicKey.toString('base64'),
    groupId: senderKeyRecord.groupId,
    senderId: senderKeyRecord.senderId,
  };
};

/**
 * Processes a received SKDM and returns a sender key record for the sender.
 *
 * @param {Object} skdm - Received Sender Key Distribution Message
 * @returns {Object} Sender key record for the remote sender
 */
const processSKDM = (skdm) => {
  return {
    id: skdm.id,
    chainKey: Buffer.from(skdm.chainKey, 'base64'),
    signingKey: {
      publicKey: Buffer.from(skdm.signingKey, 'base64'),
      privateKey: null,
    },
    iteration: skdm.iteration,
    groupId: skdm.groupId,
    senderId: skdm.senderId,
  };
};

/**
 * Encrypts a group message using the sender's sender key.
 * Uses HMAC chain ratchet for forward secrecy within the group.
 *
 * Algorithm:
 *   1. Derive message key from chain key using HMAC ratchet
 *   2. Derive AES key and IV from message key using HKDF
 *   3. Encrypt with AES-256-CBC
 *   4. Sign ciphertext with sender's signing key
 *
 * @param {Object} senderKeyRecord - Sender's own sender key record (with private signing key)
 * @param {string} plaintext - Message body to encrypt
 * @returns {{ciphertext: string, signature: string, iteration: number, keyId: number, updatedRecord: Object}}
 */
const encryptGroupMessage = (senderKeyRecord, plaintext) => {
  const msgKeyInput = Buffer.from([CRYPTO.CHAIN_MSG_BYTE]);
  const chainKeyInput = Buffer.from([CRYPTO.CHAIN_KEY_BYTE]);

  const msgKey = hmacSha256(senderKeyRecord.chainKey, msgKeyInput);
  const nextChainKey = hmacSha256(senderKeyRecord.chainKey, chainKeyInput);

  const keyMaterial = hkdfSha256(msgKey, null, CRYPTO.SENDER_KEY_INFO, 48);
  const encKey = keyMaterial.subarray(0, 32);
  const iv = keyMaterial.subarray(32, 48);

  const plaintextBuffer = Buffer.from(plaintext, 'utf8');
  const cipher = createCipheriv('aes-256-cbc', encKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintextBuffer), cipher.final()]);

  const signingKeyObj = QuickCrypto.createPrivateKey({
    key: senderKeyRecord.signingKey.privateKey,
    format: 'der',
    type: 'pkcs8',
  });
  const signature = QuickCrypto.sign(null, ciphertext, signingKeyObj);

  msgKey.fill(0);

  const updatedRecord = {
    ...senderKeyRecord,
    chainKey: nextChainKey,
    iteration: senderKeyRecord.iteration + 1,
  };

  return {
    ciphertext: ciphertext.toString('base64'),
    signature: Buffer.from(signature).toString('base64'),
    iteration: senderKeyRecord.iteration,
    keyId: senderKeyRecord.id,
    updatedRecord,
  };
};

/**
 * Decrypts a group message using the sender's distributed sender key.
 * Verifies the Ed25519 signature before decryption.
 *
 * @param {Object} senderKeyRecord - Remote sender's sender key record
 * @param {Object} encryptedMsg - Encrypted message {ciphertext, signature, iteration}
 * @returns {{plaintext: string, updatedRecord: Object}}
 * @throws {Error} If signature verification fails
 */
const decryptGroupMessage = (senderKeyRecord, encryptedMsg) => {
  const ciphertextBuffer = Buffer.from(encryptedMsg.ciphertext, 'base64');
  const signatureBuffer = Buffer.from(encryptedMsg.signature, 'base64');

  const verifyKeyObj = QuickCrypto.createPublicKey({
    key: senderKeyRecord.signingKey.publicKey,
    format: 'der',
    type: 'spki',
  });

  const isValid = QuickCrypto.verify(
    null,
    ciphertextBuffer,
    verifyKeyObj,
    signatureBuffer
  );

  if (!isValid) {
    throw new Error('Group message signature verification failed');
  }

  let currentChainKey = senderKeyRecord.chainKey;
  let currentIteration = senderKeyRecord.iteration;

  while (currentIteration < encryptedMsg.iteration) {
    const chainKeyInput = Buffer.from([CRYPTO.CHAIN_KEY_BYTE]);
    currentChainKey = hmacSha256(currentChainKey, chainKeyInput);
    currentIteration++;
  }

  const msgKeyInput = Buffer.from([CRYPTO.CHAIN_MSG_BYTE]);
  const chainKeyInput = Buffer.from([CRYPTO.CHAIN_KEY_BYTE]);
  const msgKey = hmacSha256(currentChainKey, msgKeyInput);
  const nextChainKey = hmacSha256(currentChainKey, chainKeyInput);

  const keyMaterial = hkdfSha256(msgKey, null, CRYPTO.SENDER_KEY_INFO, 48);
  const encKey = keyMaterial.subarray(0, 32);
  const iv = keyMaterial.subarray(32, 48);

  const decipher = createDecipheriv('aes-256-cbc', encKey, iv);
  const decrypted = Buffer.concat([
    decipher.update(ciphertextBuffer),
    decipher.final(),
  ]);

  msgKey.fill(0);

  const updatedRecord = {
    ...senderKeyRecord,
    chainKey: nextChainKey,
    iteration: encryptedMsg.iteration + 1,
  };

  return {
    plaintext: decrypted.toString('utf8'),
    updatedRecord,
  };
};

/**
 * Rotates sender keys for a group after membership changes.
 * Generates a fresh sender key and returns SKDMs for all remaining members.
 *
 * @param {string} groupId - Group identifier
 * @param {string} ownSenderId - Own UUID
 * @param {Array<string>} remainingMemberIds - UUIDs of remaining members
 * @returns {{newSenderKey: Object, skdms: Array<Object>}}
 */
const rotateSenderKeys = (groupId, ownSenderId, remainingMemberIds) => {
  const newSenderKey = generateSenderKey(groupId, ownSenderId);
  const skdm = buildSKDM(newSenderKey);

  const skdms = remainingMemberIds
    .filter((memberId) => memberId !== ownSenderId)
    .map((memberId) => ({
      recipientId: memberId,
      skdm,
    }));

  return { newSenderKey, skdms };
};

/**
 * Checks if a sender key needs rotation based on message count or time.
 *
 * @param {Object} senderKeyRecord - Current sender key record
 * @param {number} createdAt - Timestamp when the sender key was created
 * @returns {boolean} True if rotation is needed
 */
const needsRotation = (senderKeyRecord, createdAt) => {
  const messageLimitReached =
    senderKeyRecord.iteration >= CRYPTO.SENDER_KEY_ROTATE_MSGS;
  const timeLimitReached =
    Date.now() - createdAt >= CRYPTO.SENDER_KEY_ROTATE_MS;

  return messageLimitReached || timeLimitReached;
};

/**
 * Serializes a sender key record for database storage.
 * @param {Object} record - Sender key record
 * @returns {string} JSON string for storage
 */
const serializeSenderKey = (record) => {
  return JSON.stringify({
    id: record.id,
    chainKey: record.chainKey.toString('base64'),
    signingKeyPublic: record.signingKey.publicKey.toString('base64'),
    signingKeyPrivate: record.signingKey.privateKey
      ? record.signingKey.privateKey.toString('base64')
      : null,
    iteration: record.iteration,
    groupId: record.groupId,
    senderId: record.senderId,
  });
};

/**
 * Deserializes a sender key record from database storage.
 * @param {string} serialized - JSON string from storage
 * @returns {Object} Sender key record
 */
const deserializeSenderKey = (serialized) => {
  const data = JSON.parse(serialized);
  return {
    id: data.id,
    chainKey: Buffer.from(data.chainKey, 'base64'),
    signingKey: {
      publicKey: Buffer.from(data.signingKeyPublic, 'base64'),
      privateKey: data.signingKeyPrivate
        ? Buffer.from(data.signingKeyPrivate, 'base64')
        : null,
    },
    iteration: data.iteration,
    groupId: data.groupId,
    senderId: data.senderId,
  };
};

export {
  buildSKDM,
  decryptGroupMessage,
  deserializeSenderKey,
  encryptGroupMessage,
  generateSenderKey,
  needsRotation,
  processSKDM,
  rotateSenderKeys,
  serializeSenderKey,
};

export default {
  generateSenderKey,
  buildSKDM,
  processSKDM,
  encryptGroupMessage,
  decryptGroupMessage,
  rotateSenderKeys,
  needsRotation,
  serializeSenderKey,
  deserializeSenderKey,
};
