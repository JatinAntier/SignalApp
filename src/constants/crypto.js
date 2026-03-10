// ─── FILE: src/constants/crypto.js ──────────────────────────────────

/**
 * All cryptographic sizes, iterations, TTLs, and protocol parameters.
 * These constants govern every cryptographic operation in the application.
 * @module constants/crypto
 */

/**
 * Cryptographic constants used throughout the application.
 * No magic numbers — every value is defined here.
 * @type {Object}
 */
export const CRYPTO = {
  /** @type {number} Size of Ed25519/X25519 identity key in bytes */
  IDENTITY_KEY_BYTES: 32,

  /** @type {number} Number of one-time prekeys to generate per batch */
  PREKEY_BATCH_SIZE: 100,

  /** @type {number} Threshold to trigger prekey replenishment */
  PREKEY_REPLENISH_AT: 20,

  /** @type {number} Interval to rotate signed prekey (7 days in ms) */
  SIGNED_PREKEY_ROTATE_MS: 7 * 24 * 60 * 60 * 1000,

  /** @type {number} Maximum registration ID value per Signal spec */
  REGISTRATION_ID_MAX: 16380,

  /** @type {number} Size of profile encryption key in bytes */
  PROFILE_KEY_BYTES: 32,

  /** @type {number} Padded length for encrypted profile name field */
  PROFILE_NAME_PADDED: 26,

  /** @type {number} Padded length for encrypted profile about field */
  PROFILE_ABOUT_PADDED: 140,

  /** @type {number} Size of combined attachment key (cipher + MAC) in bytes */
  ATTACHMENT_KEY_BYTES: 64,

  /** @type {number} IV size for attachment AES-256-CBC encryption */
  ATTACHMENT_IV_BYTES: 16,

  /** @type {number} HMAC-SHA256 MAC size for attachment verification */
  ATTACHMENT_MAC_BYTES: 32,

  /** @type {number} TTL for sender certificate (24 hours in ms) */
  SENDER_CERT_TTL_MS: 24 * 60 * 60 * 1000,

  /** @type {number} TCP port for device-to-device transfer */
  TRANSFER_PORT: 34782,

  /** @type {number} Chunk size in bytes for device transfer streaming */
  TRANSFER_CHUNK_BYTES: 65536,

  /** @type {number} SHA-512 iterations for safety number computation */
  SAFETY_NUMBER_ITERATIONS: 5200,

  /** @type {number} Display length for safety number digits */
  SAFETY_NUMBER_DISPLAY_LEN: 60,

  /** @type {number} PBKDF2 iterations for SQLCipher KDF */
  DB_KDF_ITERATIONS: 64000,

  /** @type {number} SQLCipher page size in bytes */
  DB_PAGE_SIZE: 4096,

  /** @type {number} Maximum skipped message keys to retain */
  MAX_SKIP_KEYS: 2000,

  /** @type {number} Message count threshold to rotate sender key */
  SENDER_KEY_ROTATE_MSGS: 2000,

  /** @type {number} Time threshold to rotate sender key (7 days in ms) */
  SENDER_KEY_ROTATE_MS: 7 * 24 * 60 * 60 * 1000,

  /** @type {number} Nonce size for AES-256-GCM operations */
  GCM_NONCE_BYTES: 12,

  /** @type {number} GCM authentication tag size in bytes */
  GCM_TAG_BYTES: 16,

  /** @type {number} AES-256 key size in bytes */
  AES_KEY_BYTES: 32,

  /** @type {number} HKDF output size for message keys (cipher + mac + iv) */
  MESSAGE_KEY_MATERIAL_BYTES: 80,

  /** @type {number} HKDF output size for root/chain key derivation */
  ROOT_KEY_MATERIAL_BYTES: 64,

  /** @type {number} Prekey replenishment polling interval (60 minutes in ms) */
  PREKEY_POLL_INTERVAL_MS: 60 * 60 * 1000,

  /** @type {number} Maximum WebSocket reconnect backoff (30 seconds in ms) */
  WS_MAX_BACKOFF_MS: 30000,

  /** @type {number} WebSocket stable connection threshold (60 seconds in ms) */
  WS_STABLE_THRESHOLD_MS: 60000,

  /** @type {string} HKDF info string for X3DH master secret derivation */
  X3DH_INFO: "WhisperText",

  /** @type {string} HKDF info string for Double Ratchet KDF_RK */
  RATCHET_INFO: "WhisperRatchet",

  /** @type {string} HKDF info string for message key derivation */
  MESSAGE_KEY_INFO: "WhisperMessageKeys",

  /** @type {string} HKDF info string for sealed sender access derivation */
  SEALED_SENDER_INFO: "Unidentified Access",

  /** @type {string} HKDF info string for profile avatar key derivation */
  AVATAR_KEY_INFO: "Avatar Encryption",

  /** @type {string} HKDF info string for profile key version derivation */
  PROFILE_VERSION_INFO: "Profile Key Version",

  /** @type {string} HKDF info string for sender key message derivation */
  SENDER_KEY_INFO: "SenderKey",

  /** @type {string} HKDF info string for device transfer key derivation */
  TRANSFER_KEY_INFO: "Signal Transfer Key v1",

  /** @type {number} Symmetric ratchet chain key derivation constant for message key */
  CHAIN_MSG_BYTE: 0x01,

  /** @type {number} Symmetric ratchet chain key derivation constant for next chain key */
  CHAIN_KEY_BYTE: 0x02,

  /** @type {number} Version prefix byte for fingerprint computation */
  FINGERPRINT_VERSION: 0x04,

  /** @type {number} Fingerprint truncation length in bytes */
  FINGERPRINT_BYTES: 30,

  /** @type {number} Sealed sender unidentified access key length */
  UNIDENTIFIED_ACCESS_KEY_BYTES: 16,

  /** @type {number} Profile key version output length */
  PROFILE_VERSION_BYTES: 16,

  /** @type {number} Avatar key derivation output length */
  AVATAR_KEY_BYTES: 32,

  /** @type {number} Maximum message length in bytes */
  MESSAGE_MAX_BYTES: 2000,
};

export default CRYPTO;
