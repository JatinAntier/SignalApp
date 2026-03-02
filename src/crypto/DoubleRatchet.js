// ─── FILE: src/crypto/DoubleRatchet.js ──────────────────────────────────

/**
 * Double Ratchet algorithm helper functions.
 * Implements KDF chain advancement, message key derivation, and DH ratchet steps
 * as specified by the Signal Protocol.
 * @module crypto/DoubleRatchet
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';
import { generateX25519KeyPair, hkdfSha256, hmacSha256 } from './KeyGenerator';

/**
 * Advances the symmetric ratchet by one step to produce a message key
 * and the next chain key. The chain key is never used directly for encryption.
 *
 * msgKey      = HMAC-SHA256(chainKey, 0x01)
 * nextChainKey = HMAC-SHA256(chainKey, 0x02)
 *
 * @param {Buffer} chainKey - Current chain key (32 bytes)
 * @returns {{msgKey: Buffer, nextChainKey: Buffer}} Derived message key and next chain key
 */
const advanceSymmetricRatchet = (chainKey) => {
  const msgKeyInput = Buffer.from([CRYPTO.CHAIN_MSG_BYTE]);
  const chainKeyInput = Buffer.from([CRYPTO.CHAIN_KEY_BYTE]);

  const msgKey = hmacSha256(chainKey, msgKeyInput);
  const nextChainKey = hmacSha256(chainKey, chainKeyInput);

  return { msgKey, nextChainKey };
};

/**
 * Derives the encryption keys from a message key using HKDF.
 * Produces cipher key, MAC key, and IV for AES-256-CBC + HMAC-SHA256.
 *
 * material = HKDF-SHA256(msgKey, zero-salt, 'WhisperMessageKeys', 80)
 * cipherKey = material[0:32]
 * macKey    = material[32:64]
 * iv        = material[64:80]
 *
 * @param {Buffer} msgKey - Message key from symmetric ratchet (32 bytes)
 * @returns {{cipherKey: Buffer, macKey: Buffer, iv: Buffer}} Derived encryption material
 */
const deriveMessageKeys = (msgKey) => {
  const material = hkdfSha256(
    msgKey,
    null,
    CRYPTO.MESSAGE_KEY_INFO,
    CRYPTO.MESSAGE_KEY_MATERIAL_BYTES
  );

  const cipherKey = material.subarray(0, 32);
  const macKey = material.subarray(32, 64);
  const iv = material.subarray(64, 80);

  return { cipherKey, macKey, iv };
};

/**
 * Performs a DH ratchet step when receiving a new ratchet public key from the peer.
 * Generates a new DH key pair for the sender and derives new root, send, and receive chains.
 *
 * Steps:
 *   1. Compute DH with current private key and their new public key → recvChain
 *   2. Generate fresh DH key pair
 *   3. Compute DH with new private key and their public key → sendChain
 *   4. Return updated state
 *
 * @param {Object} state - Current ratchet state
 * @param {Buffer} state.rootKey - Current root key (32 bytes)
 * @param {Object} state.dhKeypair - Current DH key pair {publicKey, privateKey}
 * @param {Buffer} theirDHPublicKey - Remote party's new DH public key
 * @returns {{rootKey: Buffer, sendChain: Buffer, recvChain: Buffer, dhKeypair: Object}} Updated state
 */
const dhRatchetStep = (state, theirDHPublicKey) => {
  const dhOut1 = performDiffieHellman(state.dhKeypair.privateKey, theirDHPublicKey);
  const [rootKey1, recvChain] = kdfRootKey(state.rootKey, dhOut1);

  const newKeyPair = generateX25519KeyPair();
  const dhOut2 = performDiffieHellman(newKeyPair.privateKey, theirDHPublicKey);
  const [rootKey2, sendChain] = kdfRootKey(rootKey1, dhOut2);

  return {
    rootKey: rootKey2,
    sendChain,
    recvChain,
    dhKeypair: newKeyPair,
  };
};

/**
 * Root key derivation function (KDF_RK) using HKDF.
 * Derives new root key and chain key from the current root key and DH output.
 *
 * material = HKDF-SHA256(dhOutput, rootKey, 'WhisperRatchet', 64)
 * newRootKey = material[0:32]
 * newChainKey = material[32:64]
 *
 * @param {Buffer} rootKey - Current root key (32 bytes)
 * @param {Buffer} dhOutput - DH shared secret output
 * @returns {Array<Buffer>} Tuple of [newRootKey, newChainKey]
 */
const kdfRootKey = (rootKey, dhOutput) => {
  const material = hkdfSha256(
    dhOutput,
    rootKey,
    CRYPTO.RATCHET_INFO,
    CRYPTO.ROOT_KEY_MATERIAL_BYTES
  );

  const newRootKey = material.subarray(0, 32);
  const newChainKey = material.subarray(32, 64);

  return [newRootKey, newChainKey];
};

/**
 * Performs X25519 Diffie-Hellman key exchange.
 * @param {Buffer} privateKey - DER-encoded private key
 * @param {Buffer} publicKey - DER-encoded public key
 * @returns {Buffer} Shared secret
 */
const performDiffieHellman = (privateKey, publicKey) => {
  const privKeyObj = QuickCrypto.createPrivateKey({
    key: privateKey,
    format: 'der',
    type: 'pkcs8',
  });
  const pubKeyObj = QuickCrypto.createPublicKey({
    key: publicKey,
    format: 'der',
    type: 'spki',
  });
  return Buffer.from(
    QuickCrypto.diffieHellman({
      privateKey: privKeyObj,
      publicKey: pubKeyObj,
    })
  );
};

/**
 * Skips message keys when the counter is ahead of the expected value.
 * Stores skipped keys for later out-of-order message decryption.
 * Enforces MAX_SKIP_KEYS to prevent denial-of-service attacks.
 *
 * @param {Object} state - Current ratchet state
 * @param {Buffer} state.receivingChainKey - Current receiving chain key
 * @param {number} state.receiveCounter - Current receive message counter
 * @param {Map} state.skippedKeys - Map of skipped message keys
 * @param {number} targetCounter - The counter value of the received message
 * @returns {{state: Object, skippedEntries: Array}} Updated state and skipped key entries
 * @throws {Error} If skip count exceeds MAX_SKIP_KEYS
 */
const skipMessageKeys = (state, targetCounter) => {
  const skipCount = targetCounter - state.receiveCounter;

  if (skipCount > CRYPTO.MAX_SKIP_KEYS) {
    throw new Error(
      `Cannot skip ${skipCount} message keys — exceeds MAX_SKIP_KEYS (${CRYPTO.MAX_SKIP_KEYS})`
    );
  }

  const skippedEntries = [];
  let currentChainKey = state.receivingChainKey;

  for (let i = state.receiveCounter; i < targetCounter; i++) {
    const { msgKey, nextChainKey } = advanceSymmetricRatchet(currentChainKey);
    skippedEntries.push({ counter: i, msgKey });
    state.skippedKeys.set(i, msgKey);
    currentChainKey = nextChainKey;
  }

  state.receivingChainKey = currentChainKey;
  state.receiveCounter = targetCounter;

  return { state, skippedEntries };
};

/**
 * Attempts to decrypt a message using a previously skipped message key.
 * Removes the key from storage after use (single-use guarantee).
 *
 * @param {Map} skippedKeys - Map of counter → msgKey
 * @param {number} counter - The message counter to look for
 * @returns {Buffer|null} The message key if found, null otherwise
 */
const consumeSkippedKey = (skippedKeys, counter) => {
  if (!skippedKeys.has(counter)) {
    return null;
  }
  const msgKey = skippedKeys.get(counter);
  skippedKeys.delete(counter);
  return msgKey;
};

/**
 * Creates a fresh initial ratchet state from X3DH derived keys.
 * @param {Buffer} rootKey - X3DH-derived root key (32 bytes)
 * @param {Buffer} chainKey - X3DH-derived chain key (32 bytes)
 * @param {Object} dhKeyPair - Initial DH key pair
 * @param {Buffer} remotePublicKey - Remote party's DH public key
 * @returns {Object} Initial ratchet state
 */
const createInitialState = (rootKey, chainKey, dhKeyPair, remotePublicKey) => {
  return {
    rootKey,
    sendChain: chainKey,
    recvChain: null,
    dhKeypair: dhKeyPair,
    remoteDHPublicKey: remotePublicKey,
    sendCounter: 0,
    receiveCounter: 0,
    previousSendCounter: 0,
    skippedKeys: new Map(),
  };
};

/**
 * Checks if the ratchet state needs a DH ratchet step.
 * @param {Object} state - Current ratchet state
 * @param {Buffer} theirDHPublicKey - Incoming message's DH public key
 * @returns {boolean} True if DH ratchet step is needed
 */
const needsDHRatchet = (state, theirDHPublicKey) => {
  if (!state.remoteDHPublicKey) {
    return true;
  }
  return !state.remoteDHPublicKey.equals(theirDHPublicKey);
};

export {
  advanceSymmetricRatchet,
  consumeSkippedKey,
  createInitialState,
  deriveMessageKeys,
  dhRatchetStep,
  kdfRootKey,
  needsDHRatchet,
  skipMessageKeys,
};

export default {
  advanceSymmetricRatchet,
  deriveMessageKeys,
  dhRatchetStep,
  kdfRootKey,
  skipMessageKeys,
  consumeSkippedKey,
  createInitialState,
  needsDHRatchet,
};
