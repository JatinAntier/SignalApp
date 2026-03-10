// ─── FILE: src/crypto/SessionManager.js ──────────────────────────────────

/**
 * X3DH session establishment and Double Ratchet encrypt/decrypt manager.
 * Handles building sessions from prekey bundles and encrypting/decrypting messages
 * for all devices of a recipient.
 * @module crypto/SessionManager
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';
import { hkdfSha256, generateX25519KeyPair } from './KeyGenerator';
import DoubleRatchet from './DoubleRatchet';
import SignalStore from './SignalStore';

const { randomBytes } = QuickCrypto;

/** @type {Map<string, Object>} In-memory session state cache */
const sessionStates = new Map();

/**
 * Performs X3DH key agreement and establishes a new session with a recipient device.
 * DH1 = X25519(senderIdentityPriv, recipientSignedPreKeyPub)
 * DH2 = X25519(senderEphemeralPriv, recipientIdentityPub)
 * DH3 = X25519(senderEphemeralPriv, recipientSignedPreKeyPub)
 * DH4 = X25519(senderEphemeralPriv, recipientOneTimePreKeyPub) [optional]
 * @param {string} recipientId - UUID of the recipient
 * @param {number} deviceId - Device identifier of the recipient
 * @param {Object} preKeyBundle - The recipient's prekey bundle
 * @param {Buffer} preKeyBundle.identityKey - Recipient's public identity key
 * @param {number} preKeyBundle.registrationId - Recipient's registration ID
 * @param {Object} preKeyBundle.signedPreKey - Signed prekey {id, publicKey, signature}
 * @param {Object|null} preKeyBundle.preKey - One-time prekey {id, publicKey} or null
 * @returns {Promise<void>}
 */
const buildSession = async (recipientId, deviceId, preKeyBundle) => {
  const address = `${recipientId}.${deviceId}`;
  const identityKeyPair = SignalStore.getIdentityKeyPair();

  const verifyResult = QuickCrypto.verify(
    null,
    preKeyBundle.signedPreKey.publicKey,
    QuickCrypto.createPublicKey({
      key: preKeyBundle.identityKey,
      format: 'der',
      type: 'spki',
    }),
    preKeyBundle.signedPreKey.signature
  );

  if (!verifyResult) {
    throw new Error('Signed prekey signature verification failed');
  }

  const ephemeralKeyPair = generateX25519KeyPair();
  const dh1 = performDH(identityKeyPair.privateKey, preKeyBundle.signedPreKey.publicKey);
  const dh2 = performDH(ephemeralKeyPair.privateKey, preKeyBundle.identityKey);
  const dh3 = performDH(ephemeralKeyPair.privateKey, preKeyBundle.signedPreKey.publicKey);

  let masterInput = Buffer.concat([dh1, dh2, dh3]);

  if (preKeyBundle.preKey) {
    const dh4 = performDH(ephemeralKeyPair.privateKey, preKeyBundle.preKey.publicKey);
    masterInput = Buffer.concat([masterInput, dh4]);
  }

  const masterSecret = hkdfSha256(
    masterInput,
    null,
    CRYPTO.X3DH_INFO,
    CRYPTO.ROOT_KEY_MATERIAL_BYTES
  );

  const rootKey = masterSecret.subarray(0, 32);
  const chainKey = masterSecret.subarray(32, 64);

  const sessionState = {
    rootKey,
    sendingChainKey: chainKey,
    receivingChainKey: null,
    sendingDHKeyPair: ephemeralKeyPair,
    receivingDHPublicKey: preKeyBundle.signedPreKey.publicKey,
    previousCounter: 0,
    sendCounter: 0,
    receiveCounter: 0,
    skippedKeys: new Map(),
    remoteIdentityKey: preKeyBundle.identityKey,
    localIdentityKey: identityKeyPair.publicKey,
    remoteRegistrationId: preKeyBundle.registrationId,
    preKeyId: preKeyBundle.preKey ? preKeyBundle.preKey.id : null,
    signedPreKeyId: preKeyBundle.signedPreKey.id,
  };

  sessionStates.set(address, sessionState);

  const serialized = serializeSessionState(sessionState);
  await SignalStore.storeSession(address, serialized);
  await SignalStore.saveIdentity(
    recipientId,
    preKeyBundle.identityKey.toString('base64')
  );
};

/**
 * Performs X25519 Diffie-Hellman key exchange.
 * @param {Buffer} privateKey - Own private key
 * @param {Buffer} publicKey - Their public key
 * @returns {Buffer} Shared secret
 */
const performDH = (privateKey, publicKey) => {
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
  return Buffer.from(QuickCrypto.diffieHellman({
    privateKey: privKeyObj,
    publicKey: pubKeyObj,
  }));
};

/**
 * Encrypts a plaintext message for a specific device of the recipient.
 * @param {string} recipientId - UUID of the recipient
 * @param {number} deviceId - Device identifier
 * @param {string} plaintext - Message body to encrypt
 * @returns {Promise<{type: number, body: string}>} Encrypted envelope
 */
const encrypt = async (recipientId, deviceId, plaintext) => {
  const address = `${recipientId}.${deviceId}`;
  let state = await loadSessionState(address);

  if (!state) {
    throw new Error(`No session for address: ${address}`);
  }

  const { msgKey, nextChainKey } = DoubleRatchet.advanceSymmetricRatchet(
    state.sendingChainKey
  );

  const { cipherKey, macKey, iv } = DoubleRatchet.deriveMessageKeys(msgKey);

  const plaintextBuffer = Buffer.from(plaintext, 'utf8');
  const cipher = QuickCrypto.createCipheriv('aes-256-cbc', cipherKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintextBuffer), cipher.final()]);

  const macData = Buffer.concat([
    state.localIdentityKey,
    state.remoteIdentityKey,
    encrypted,
  ]);
  const mac = QuickCrypto.createHmac('sha256', macKey).update(macData).digest();
  const macTruncated = mac.subarray(0, 8);

  msgKey.fill(0);

  state.sendingChainKey = nextChainKey;
  state.sendCounter += 1;

  const serialized = serializeSessionState(state);
  await SignalStore.storeSession(address, serialized);
  sessionStates.set(address, state);

  const messageType = state.preKeyId !== null ? 3 : 1;
  const body = Buffer.concat([encrypted, macTruncated]).toString('base64');

  return { type: messageType, body };
};

/**
 * Decrypts an incoming envelope from a specific sender device.
 * Integrates the DH ratchet: when the sender's ratchet key changes
 * (indicating a direction change), performs a full DH ratchet step
 * for post-compromise security.
 * @param {string} senderId - UUID of the sender
 * @param {number} deviceId - Device identifier of the sender
 * @param {Object} envelope - Encrypted envelope {type, body}
 * @returns {Promise<string>} Decrypted plaintext
 */
const decrypt = async (senderId, deviceId, envelope) => {
  const address = `${senderId}.${deviceId}`;
  let state = await loadSessionState(address);

  if (envelope.type === 3 && !state) {
    state = await handlePreKeyMessage(senderId, deviceId, envelope);
  }

  if (!state) {
    throw new Error(`No session for address: ${address}`);
  }

  // Check if we need a DH ratchet step.
  // If the sender's DH public key has changed (or we don't have a receiving chain yet),
  // it means the message direction has changed and we need fresh key material.
  const senderDHPublicKey = envelope.senderRatchetKey
    ? Buffer.from(envelope.senderRatchetKey, 'base64')
    : null;

  if (senderDHPublicKey && state.receivingDHPublicKey &&
    !senderDHPublicKey.equals(state.receivingDHPublicKey)) {
    console.log('[SessionManager] DH ratchet key changed — performing DH ratchet step');

    // Step 1: DH with our current private key and their new public key → new receiving chain
    const dhOutput1 = performDH(state.sendingDHKeyPair.privateKey, senderDHPublicKey);
    const recvMaterial = hkdfSha256(dhOutput1, state.rootKey, CRYPTO.RATCHET_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);
    const intermediateRootKey = recvMaterial.subarray(0, 32);
    state.receivingChainKey = recvMaterial.subarray(32, 64);

    // Step 2: Generate fresh DH key pair for our next send
    const newDHKeyPair = generateX25519KeyPair();
    const dhOutput2 = performDH(newDHKeyPair.privateKey, senderDHPublicKey);
    const sendMaterial = hkdfSha256(dhOutput2, intermediateRootKey, CRYPTO.RATCHET_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);

    state.rootKey = sendMaterial.subarray(0, 32);
    state.sendingChainKey = sendMaterial.subarray(32, 64);
    state.sendingDHKeyPair = newDHKeyPair;
    state.receivingDHPublicKey = senderDHPublicKey;
    state.previousCounter = state.sendCounter;
    state.sendCounter = 0;
    state.receiveCounter = 0;
  }

  const bodyBuffer = Buffer.from(envelope.body, 'base64');
  const macReceived = bodyBuffer.subarray(bodyBuffer.length - 8);
  const ciphertext = bodyBuffer.subarray(0, bodyBuffer.length - 8);

  const { msgKey, nextChainKey } = DoubleRatchet.advanceSymmetricRatchet(
    state.receivingChainKey || state.sendingChainKey
  );

  const { cipherKey, macKey, iv } = DoubleRatchet.deriveMessageKeys(msgKey);

  const macData = Buffer.concat([
    state.remoteIdentityKey,
    state.localIdentityKey,
    ciphertext,
  ]);
  const macComputed = QuickCrypto.createHmac('sha256', macKey)
    .update(macData)
    .digest()
    .subarray(0, 8);

  if (!macComputed.equals(macReceived)) {
    msgKey.fill(0);
    throw new Error('MAC verification failed — message tampered');
  }

  const decipher = QuickCrypto.createDecipheriv('aes-256-cbc', cipherKey, iv);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  msgKey.fill(0);

  if (state.receivingChainKey) {
    state.receivingChainKey = nextChainKey;
  } else {
    state.sendingChainKey = nextChainKey;
  }
  state.receiveCounter += 1;

  const serialized = serializeSessionState(state);
  await SignalStore.storeSession(address, serialized);
  sessionStates.set(address, state);

  return decrypted.toString('utf8');
};

/**
 * Handles the receiver side of a PreKeyWhisperMessage (X3DH initiation).
 * This is Bob's side: when Alice sends her FIRST message, the envelope contains
 * Alice's identity key, ephemeral key, and which of Bob's prekeys she used.
 * Bob performs the reverse DH exchanges to derive the same shared secret.
 *
 * @param {string} senderId - UUID of the sender (Alice)
 * @param {number} deviceId - Sender's device ID
 * @param {Object} envelope - PreKey envelope containing header + ciphertext
 * @returns {Promise<Object>} New session state with shared keys
 */
const handlePreKeyMessage = async (senderId, deviceId, envelope) => {
  const identityKeyPair = SignalStore.getIdentityKeyPair();
  const address = `${senderId}.${deviceId}`;

  // Parse the PreKey header from the envelope.
  // In a real Signal implementation, this would be parsed from protobuf.
  // Here we expect the envelope body to contain a JSON header prepended to the ciphertext.
  let preKeyHeader;
  try {
    const bodyBuffer = Buffer.from(envelope.body, 'base64');
    // The PreKey message format: [4-byte header length][JSON header][ciphertext+mac]
    const headerLength = bodyBuffer.readUInt32BE(0);
    const headerJson = bodyBuffer.subarray(4, 4 + headerLength).toString('utf8');
    preKeyHeader = JSON.parse(headerJson);
  } catch (parseError) {
    console.warn('[SessionManager] Could not parse PreKey header, using envelope metadata');
    // Fallback: use data from the envelope itself if header parsing fails
    preKeyHeader = {
      senderIdentityKey: envelope.senderIdentityKey,
      senderEphemeralKey: envelope.senderEphemeralKey,
      signedPreKeyId: envelope.signedPreKeyId,
      preKeyId: envelope.preKeyId,
      registrationId: envelope.registrationId,
    };
  }

  console.log('[SessionManager] Handling PreKeyMessage from:', senderId);
  console.log('[SessionManager] PreKey header:', JSON.stringify({
    signedPreKeyId: preKeyHeader.signedPreKeyId,
    preKeyId: preKeyHeader.preKeyId,
  }));

  // Load Bob's private keys that Alice used
  const senderIdentityKey = Buffer.from(preKeyHeader.senderIdentityKey, 'base64');
  const senderEphemeralKey = Buffer.from(preKeyHeader.senderEphemeralKey, 'base64');

  // Load Bob's signed prekey private key
  const signedPreKey = await SignalStore.loadSignedPreKey(preKeyHeader.signedPreKeyId);
  const signedPreKeyPrivate = Buffer.from(signedPreKey.privKey, 'base64');
  const signedPreKeyPublic = Buffer.from(signedPreKey.pubKey, 'base64');

  // Perform the REVERSE DH exchanges (Bob's perspective):
  // Alice did:                              Bob does (mirror):
  // DH1 = X25519(AliceIdentPriv, BobSPKPub) → DH1 = X25519(BobSPKPriv, AliceIdentPub)
  // DH2 = X25519(AliceEphPriv, BobIdentPub) → DH2 = X25519(BobIdentPriv, AliceEphPub)
  // DH3 = X25519(AliceEphPriv, BobSPKPub)   → DH3 = X25519(BobSPKPriv, AliceEphPub)
  const dh1 = performDH(signedPreKeyPrivate, senderIdentityKey);
  const dh2 = performDH(identityKeyPair.privateKey, senderEphemeralKey);
  const dh3 = performDH(signedPreKeyPrivate, senderEphemeralKey);

  let masterInput = Buffer.concat([dh1, dh2, dh3]);

  // DH4 (optional): If Alice used a one-time prekey
  let usedPreKeyId = null;
  if (preKeyHeader.preKeyId != null) {
    try {
      const oneTimePreKey = await SignalStore.loadPreKey(preKeyHeader.preKeyId);
      const oneTimePreKeyPrivate = Buffer.from(oneTimePreKey.privKey, 'base64');
      // DH4 = X25519(BobOTPKPriv, AliceEphPub)
      const dh4 = performDH(oneTimePreKeyPrivate, senderEphemeralKey);
      masterInput = Buffer.concat([masterInput, dh4]);
      usedPreKeyId = preKeyHeader.preKeyId;

      // One-time prekeys are SINGLE USE — delete after consumption
      await SignalStore.removePreKey(preKeyHeader.preKeyId);
      console.log('[SessionManager] Consumed and deleted one-time PreKey #', preKeyHeader.preKeyId);
    } catch (preKeyError) {
      console.warn('[SessionManager] One-time PreKey not found (may already be consumed):', preKeyError.message);
    }
  }

  // Derive the same master secret Alice computed
  const masterSecret = hkdfSha256(
    masterInput,
    null,
    CRYPTO.X3DH_INFO,
    CRYPTO.ROOT_KEY_MATERIAL_BYTES
  );

  const rootKey = masterSecret.subarray(0, 32);
  const chainKey = masterSecret.subarray(32, 64);

  // Build session state (Bob's perspective — receiving chain is active)
  const sessionState = {
    rootKey,
    sendingChainKey: null,
    receivingChainKey: chainKey,
    sendingDHKeyPair: generateX25519KeyPair(),
    receivingDHPublicKey: senderEphemeralKey,
    previousCounter: 0,
    sendCounter: 0,
    receiveCounter: 0,
    skippedKeys: new Map(),
    remoteIdentityKey: senderIdentityKey,
    localIdentityKey: identityKeyPair.publicKey,
    remoteRegistrationId: preKeyHeader.registrationId || 0,
    preKeyId: usedPreKeyId,
    signedPreKeyId: preKeyHeader.signedPreKeyId,
  };

  sessionStates.set(address, sessionState);

  // Persist session and sender's identity
  const serialized = serializeSessionState(sessionState);
  await SignalStore.storeSession(address, serialized);
  await SignalStore.saveIdentity(senderId, senderIdentityKey.toString('base64'));

  console.log('[SessionManager] ✅ X3DH session established with', senderId, '(receiver side)');
  return sessionState;
};

/**
 * Encrypts a message for all known devices of a recipient.
 * @param {string} recipientId - UUID of the recipient
 * @param {string} body - Message body to encrypt
 * @returns {Promise<Array<{deviceId: number, registrationId: number, type: number, content: string}>>}
 */
const encryptForAllDevices = async (recipientId, body) => {
  const deviceIds = await SignalStore.getSubDeviceSessions(recipientId);
  const allDevices = [1, ...deviceIds];
  const envelopes = [];

  for (const deviceId of allDevices) {
    const address = `${recipientId}.${deviceId}`;
    const hasSession = await SignalStore.hasSession(address);

    if (hasSession) {
      const encrypted = await encrypt(recipientId, deviceId, body);
      const state = sessionStates.get(address);
      envelopes.push({
        deviceId,
        registrationId: state ? state.remoteRegistrationId : 0,
        type: encrypted.type,
        content: encrypted.body,
      });
    }
  }

  return envelopes;
};

/**
 * Serializes session state for database storage.
 * @param {Object} state - Session state object
 * @returns {string} Base64-encoded serialized state
 */
const serializeSessionState = (state) => {
  const serializable = {
    rootKey: state.rootKey.toString('base64'),
    sendingChainKey: state.sendingChainKey.toString('base64'),
    receivingChainKey: state.receivingChainKey
      ? state.receivingChainKey.toString('base64')
      : null,
    sendingDHPublicKey: state.sendingDHKeyPair.publicKey.toString('base64'),
    sendingDHPrivateKey: state.sendingDHKeyPair.privateKey.toString('base64'),
    receivingDHPublicKey: state.receivingDHPublicKey
      ? state.receivingDHPublicKey.toString('base64')
      : null,
    previousCounter: state.previousCounter,
    sendCounter: state.sendCounter,
    receiveCounter: state.receiveCounter,
    remoteIdentityKey: state.remoteIdentityKey.toString('base64'),
    localIdentityKey: state.localIdentityKey.toString('base64'),
    remoteRegistrationId: state.remoteRegistrationId,
    preKeyId: state.preKeyId,
    signedPreKeyId: state.signedPreKeyId,
  };
  return Buffer.from(JSON.stringify(serializable)).toString('base64');
};

/**
 * Deserializes session state from database storage.
 * @param {string} serialized - Base64-encoded serialized state
 * @returns {Object} Restored session state
 */
const deserializeSessionState = (serialized) => {
  const data = JSON.parse(Buffer.from(serialized, 'base64').toString('utf8'));
  return {
    rootKey: Buffer.from(data.rootKey, 'base64'),
    sendingChainKey: Buffer.from(data.sendingChainKey, 'base64'),
    receivingChainKey: data.receivingChainKey
      ? Buffer.from(data.receivingChainKey, 'base64')
      : null,
    sendingDHKeyPair: {
      publicKey: Buffer.from(data.sendingDHPublicKey, 'base64'),
      privateKey: Buffer.from(data.sendingDHPrivateKey, 'base64'),
    },
    receivingDHPublicKey: data.receivingDHPublicKey
      ? Buffer.from(data.receivingDHPublicKey, 'base64')
      : null,
    previousCounter: data.previousCounter,
    sendCounter: data.sendCounter,
    receiveCounter: data.receiveCounter,
    skippedKeys: new Map(),
    remoteIdentityKey: Buffer.from(data.remoteIdentityKey, 'base64'),
    localIdentityKey: Buffer.from(data.localIdentityKey, 'base64'),
    remoteRegistrationId: data.remoteRegistrationId,
    preKeyId: data.preKeyId,
    signedPreKeyId: data.signedPreKeyId,
  };
};

/**
 * Loads and caches session state for an address.
 * @param {string} address - Session address
 * @returns {Promise<Object|null>} Session state or null
 */
const loadSessionState = async (address) => {
  if (sessionStates.has(address)) {
    return sessionStates.get(address);
  }
  const serialized = await SignalStore.loadSession(address);
  if (!serialized) {
    return null;
  }
  const state = deserializeSessionState(serialized);
  sessionStates.set(address, state);
  return state;
};

/**
 * Clears the in-memory session state cache.
 * @returns {void}
 */
const clearCache = () => {
  sessionStates.clear();
};

export {
  buildSession,
  clearCache,
  decrypt,
  encrypt,
  encryptForAllDevices,
};

export default {
  buildSession,
  encrypt,
  decrypt,
  encryptForAllDevices,
  clearCache,
};
