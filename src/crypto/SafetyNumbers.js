// ─── FILE: src/crypto/SafetyNumbers.js ──────────────────────────────────

/**
 * Safety number (fingerprint) generation and verification.
 * Produces a 60-digit symmetric fingerprint for verifying identity keys between
 * two communicating parties. Uses exactly 5200 SHA-512 iterations per spec.
 * @module crypto/SafetyNumbers
 */

import QuickCrypto from 'react-native-quick-crypto';

import { CRYPTO } from '../constants/crypto';

const { createHash } = QuickCrypto;

/**
 * Generates the full 60-digit safety number string for two communicants.
 * The result is symmetric — both parties compute the same number.
 *
 * @param {Buffer} localIdentityKey - Own public identity key
 * @param {string} localUUID - Own UUID
 * @param {Buffer} remoteIdentityKey - Contact's public identity key
 * @param {string} remoteUUID - Contact's UUID
 * @returns {string} 60-digit safety number string
 */
const generate = (localIdentityKey, localUUID, remoteIdentityKey, remoteUUID) => {
  const localFingerprint = computeFingerprint(localIdentityKey, localUUID);
  const remoteFingerprint = computeFingerprint(remoteIdentityKey, remoteUUID);

  const sorted = [localFingerprint, remoteFingerprint].sort();
  return sorted.join('');
};

/**
 * Computes a 30-digit fingerprint for one party using 5200 SHA-512 iterations.
 *
 * Algorithm:
 *   1. Convert UUID to binary (remove dashes, parse hex)
 *   2. Concatenate: version byte (0x04) || identityKey || uuidBytes
 *   3. Hash 5200 times with SHA-512
 *   4. Take first 30 bytes of final hash
 *   5. Convert to decimal digits string
 *
 * @param {Buffer} identityKey - Public identity key
 * @param {string} uuid - UUID string
 * @returns {string} 30-digit fingerprint string
 */
const computeFingerprint = (identityKey, uuid) => {
  const uuidHex = uuid.replace(/-/g, '');
  const uuidBytes = Buffer.from(uuidHex, 'hex');

  const versionByte = Buffer.from([CRYPTO.FINGERPRINT_VERSION]);
  let input = Buffer.concat([versionByte, identityKey, uuidBytes]);

  for (let i = 0; i < CRYPTO.SAFETY_NUMBER_ITERATIONS; i++) {
    const hash = createHash('sha512');
    hash.update(input);
    input = hash.digest();
  }

  const truncated = input.subarray(0, CRYPTO.FINGERPRINT_BYTES);
  return fingerprintToDecimalString(truncated);
};

/**
 * Converts a buffer of bytes to a decimal digit string.
 * Each 5-byte group produces 5 decimal digits, giving 30 digits from 30 bytes.
 *
 * @param {Buffer} fingerprint - 30-byte fingerprint buffer
 * @returns {string} 30-digit decimal string
 */
const fingerprintToDecimalString = (fingerprint) => {
  let result = '';
  const bytesPerGroup = 5;
  const digitsPerGroup = 5;
  const numGroups = fingerprint.length / bytesPerGroup;

  for (let g = 0; g < numGroups; g++) {
    const offset = g * bytesPerGroup;
    let value = BigInt(0);

    for (let b = 0; b < bytesPerGroup; b++) {
      value = (value << BigInt(8)) | BigInt(fingerprint[offset + b]);
    }

    const modValue = value % BigInt(100000);
    const digits = modValue.toString().padStart(digitsPerGroup, '0');
    result += digits;
  }

  return result;
};

/**
 * Formats a raw safety number into groups of 5 digits separated by spaces.
 * Example: "12345 67890 12345 67890 12345 67890 12345 67890 12345 67890 12345 67890"
 *
 * @param {string} rawSafetyNumber - 60-digit raw safety number string
 * @returns {string} Formatted safety number with space-separated groups of 5
 */
const format = (rawSafetyNumber) => {
  const groupSize = CRYPTO.SAFETY_NUMBER_DISPLAY_LEN > 0 ? 5 : 5;
  const groups = [];

  for (let i = 0; i < rawSafetyNumber.length; i += groupSize) {
    groups.push(rawSafetyNumber.substring(i, i + groupSize));
  }

  return groups.join(' ');
};

/**
 * Verifies a safety number by recomputing it and comparing.
 *
 * @param {Buffer} localKey - Own public identity key
 * @param {string} localUUID - Own UUID
 * @param {Buffer} remoteKey - Contact's public identity key
 * @param {string} remoteUUID - Contact's UUID
 * @param {string} candidate - Safety number to verify against
 * @returns {boolean} True if the candidate matches the computed safety number
 */
const verify = (localKey, localUUID, remoteKey, remoteUUID, candidate) => {
  const expected = generate(localKey, localUUID, remoteKey, remoteUUID);
  const normalizedCandidate = candidate.replace(/\s/g, '');
  return expected === normalizedCandidate;
};

/**
 * Generates QR code payload containing the safety number and identity data.
 * The QR payload includes version, identity keys, and the safety number.
 *
 * @param {Buffer} localIdentityKey - Own public identity key
 * @param {string} localUUID - Own UUID
 * @param {Buffer} remoteIdentityKey - Contact's public identity key
 * @param {string} remoteUUID - Contact's UUID
 * @returns {string} Base64-encoded QR code payload
 */
const generateQRPayload = (localIdentityKey, localUUID, remoteIdentityKey, remoteUUID) => {
  const safetyNumber = generate(
    localIdentityKey,
    localUUID,
    remoteIdentityKey,
    remoteUUID
  );

  const payload = {
    version: 1,
    localIdentityKey: localIdentityKey.toString('base64'),
    remoteIdentityKey: remoteIdentityKey.toString('base64'),
    safetyNumber,
  };

  return Buffer.from(JSON.stringify(payload)).toString('base64');
};

/**
 * Verifies a scanned QR code payload against computed safety number.
 *
 * @param {string} qrPayload - Base64-encoded QR code payload
 * @param {Buffer} localIdentityKey - Own public identity key
 * @param {string} localUUID - Own UUID
 * @param {Buffer} remoteIdentityKey - Contact's public identity key
 * @param {string} remoteUUID - Contact's UUID
 * @returns {boolean} True if QR code matches computed safety number
 */
const verifyQR = (
  qrPayload,
  localIdentityKey,
  localUUID,
  remoteIdentityKey,
  remoteUUID
) => {
  const payload = JSON.parse(Buffer.from(qrPayload, 'base64').toString('utf8'));
  const expected = generate(
    localIdentityKey,
    localUUID,
    remoteIdentityKey,
    remoteUUID
  );
  return payload.safetyNumber === expected;
};

/**
 * Checks if two safety numbers differ, indicating a key change.
 *
 * @param {string} oldNumber - Previous safety number
 * @param {string} newNumber - Current safety number
 * @returns {Array<number>} Indices of digit positions that changed
 */
const findChangedDigits = (oldNumber, newNumber) => {
  const oldClean = oldNumber.replace(/\s/g, '');
  const newClean = newNumber.replace(/\s/g, '');
  const changedIndices = [];

  const maxLen = Math.max(oldClean.length, newClean.length);
  for (let i = 0; i < maxLen; i++) {
    if (oldClean[i] !== newClean[i]) {
      changedIndices.push(i);
    }
  }

  return changedIndices;
};

export {
  computeFingerprint,
  findChangedDigits,
  format,
  generate,
  generateQRPayload,
  verify,
  verifyQR,
};

export default {
  generate,
  computeFingerprint,
  format,
  verify,
  generateQRPayload,
  verifyQR,
  findChangedDigits,
};
