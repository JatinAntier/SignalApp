// ─── FILE: src/api/MockInterceptor.js ──────────────────────────────────

/**
 * Axios request interceptor that returns mock responses for all API endpoints.
 * When installed, no real HTTP requests are made — all calls resolve to
 * static data matching the Signal server contract.
 *
 * KEY FEATURE: Contains a pre-generated mock receiver ("Bob") with real
 * X25519/Ed25519 key bundles, so the X3DH handshake can succeed end-to-end
 * without a live backend.
 *
 * Usage:
 *   import { installMockInterceptor } from './MockInterceptor';
 *   installMockInterceptor(axiosInstance);
 *
 * @module api/MockInterceptor
 */

import nacl from 'tweetnacl';
import { Buffer } from 'buffer';

// ─── MOCK RECEIVER IDENTITY ──────────────────────────────────────────────
// These keys are generated ONCE at module load so they stay consistent for
// the entire app session.  The mock receiver is called "Bob".

/** Bob's UUID — deterministic so every NewChatScreen contact can reference it */
const BOB_UUID = 'b0b00000-0000-4000-a000-000000000001';

/** Bob's device ID */
const BOB_DEVICE_ID = 1;

/** Bob's registration ID */
const BOB_REGISTRATION_ID = 4242;

// Generate Bob's Ed25519 identity key pair (for signing)
const bobIdentitySignKP = nacl.sign.keyPair();

// Generate Bob's X25519 key pairs for DH exchanges
const bobSignedPreKeyKP = nacl.box.keyPair();
const bobOneTimePreKeyKP = nacl.box.keyPair();

// Sign Bob's signed-prekey public key with his Ed25519 identity key
const bobSignedPreKeySignature = nacl.sign.detached(
    bobSignedPreKeyKP.publicKey,
    bobIdentitySignKP.secretKey,
);

// Build the key bundle object exactly matching the server JSON contract
// that chatSagas.js expects at lines 83-106.
const BOB_KEY_BUNDLE = {
    identityKey: Buffer.from(bobIdentitySignKP.publicKey).toString('base64'),
    devices: [
        {
            deviceId: BOB_DEVICE_ID,
            registrationId: BOB_REGISTRATION_ID,
            identityKey: Buffer.from(bobIdentitySignKP.publicKey).toString('base64'),
            signedPreKey: {
                id: 1,
                pubKey: Buffer.from(bobSignedPreKeyKP.publicKey).toString('base64'),
                signature: Buffer.from(bobSignedPreKeySignature).toString('base64'),
            },
            preKey: {
                id: 0,
                pubKey: Buffer.from(bobOneTimePreKeyKP.publicKey).toString('base64'),
            },
        },
    ],
};

// ─── Bob's private keys (kept in-memory for the mock "receive" side) ────
// Export these so a mock-receiver helper can later decrypt messages sent to Bob.
export const BOB_KEYS = {
    uuid: BOB_UUID,
    deviceId: BOB_DEVICE_ID,
    registrationId: BOB_REGISTRATION_ID,
    identity: {
        publicKey: Buffer.from(bobIdentitySignKP.publicKey).toString('base64'),
        privateKey: Buffer.from(bobIdentitySignKP.secretKey).toString('base64'),
    },
    signedPreKey: {
        id: 1,
        publicKey: Buffer.from(bobSignedPreKeyKP.publicKey).toString('base64'),
        privateKey: Buffer.from(bobSignedPreKeyKP.secretKey).toString('base64'),
        signature: Buffer.from(bobSignedPreKeySignature).toString('base64'),
    },
    oneTimePreKey: {
        id: 0,
        publicKey: Buffer.from(bobOneTimePreKeyKP.publicKey).toString('base64'),
        privateKey: Buffer.from(bobOneTimePreKeyKP.secretKey).toString('base64'),
    },
};

// Log Bob's keys at startup so the developer can inspect them
console.log('[MockInterceptor] ═══════════════════════════════════════════');
console.log('[MockInterceptor] Mock receiver "Bob" initialised');
console.log('[MockInterceptor] UUID          :', BOB_UUID);
console.log('[MockInterceptor] RegID         :', BOB_REGISTRATION_ID);
console.log('[MockInterceptor] IdentityPub   :', BOB_KEYS.identity.publicKey);
console.log('[MockInterceptor] SignedPreKeyPub:', BOB_KEYS.signedPreKey.publicKey);
console.log('[MockInterceptor] OneTimePreKey  :', BOB_KEYS.oneTimePreKey.publicKey);
console.log('[MockInterceptor] ═══════════════════════════════════════════');

// ─── ROUTE MATCHERS ──────────────────────────────────────────────────────

/**
 * Simple path-matching helpers. The base URL is stripped by Axios before the
 * interceptor sees it, so `config.url` is just the path like `/v1/keys/…`.
 */
const matchKeysAll = (url) => /^\/v1\/keys\/[^/]+\/all$/.test(url);
const matchKeysFetch = (url) => /^\/v1\/keys\/[^/]+\/\d+$/.test(url);
const matchKeysPut = (url) => url === '/v1/keys' || url === '/v1/keys/signed';
const matchKeysCount = (url) => url === '/v1/keys/count';
const matchMsgSend = (url) => /^\/v1\/messages\/[^/]+$/.test(url);
const matchProfile = (url) => /^\/v1\/profile\/[^/]+/.test(url);
const matchAcctSms = (url) => url === '/v1/accounts/sms';
const matchAcctCode = (url) => url === '/v1/accounts/code';
const matchAcctAttr = (url) => url === '/v1/accounts/attributes';
const matchGroups = (url) => /^\/v1\/groups/.test(url);
const matchCert = (url) => url === '/v1/certificate/delivery';
const matchAttach = (url) => /^\/v2\/attachments/.test(url);

// In-memory store for messages sent during this session
const sentMessages = [];

// ─── INTERCEPTOR INSTALLER ──────────────────────────────────────────────

/**
 * Installs a request interceptor on the given Axios client that short-circuits
 * every request and returns a mock response matching the Signal API contract.
 *
 * @param {import('axios').AxiosInstance} client - The Axios instance to intercept
 */
export const installMockInterceptor = (client) => {
    client.interceptors.request.use((config) => {
        const url = config.url;
        const method = (config.method || 'get').toLowerCase();

        console.log(`[MockInterceptor] Intercepted ${method.toUpperCase()} ${url}`);

        // ── Key bundle: GET /v1/keys/:uuid/all ──
        if (method === 'get' && matchKeysAll(url)) {
            // Extract uuid from URL
            const uuidMatch = url.match(/\/v1\/keys\/([^/]+)\/all/);
            const requestedUuid = uuidMatch ? decodeURIComponent(uuidMatch[1]) : null;

            console.log('[MockInterceptor] Fetching key bundles for:', requestedUuid);

            if (requestedUuid === BOB_UUID) {
                console.log('[MockInterceptor] ✅ Returning Bob\'s key bundle with', BOB_KEY_BUNDLE.devices.length, 'device(s)');
                return mockResponse(config, BOB_KEY_BUNDLE);
            }

            // Unknown user — return empty devices (will trigger the "not registered" error)
            console.log('[MockInterceptor] ⚠️ Unknown UUID, returning empty devices');
            return mockResponse(config, { identityKey: null, devices: [] });
        }

        // ── Key bundle: GET /v1/keys/:uuid/:deviceId ──
        if (method === 'get' && matchKeysFetch(url)) {
            const uuidMatch = url.match(/\/v1\/keys\/([^/]+)\/(\d+)/);
            const requestedUuid = uuidMatch ? decodeURIComponent(uuidMatch[1]) : null;

            if (requestedUuid === BOB_UUID) {
                const device = BOB_KEY_BUNDLE.devices[0];
                return mockResponse(config, device);
            }
            return mockResponse(config, null, 404);
        }

        // ── Key upload: PUT /v1/keys ──
        if ((method === 'put' || method === 'post') && matchKeysPut(url)) {
            console.log('[MockInterceptor] ✅ Key bundle upload accepted');
            return mockResponse(config, { ok: true });
        }

        // ── Prekey count: GET /v1/keys/count ──
        if (method === 'get' && matchKeysCount(url)) {
            return mockResponse(config, { count: 100 });
        }

        // ── Send message: PUT /v1/messages/:uuid ──
        if (method === 'put' && matchMsgSend(url)) {
            const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
            console.log('[MockInterceptor] ✅ Message "sent" with', payload?.messages?.length || 0, 'envelope(s)');
            sentMessages.push(payload);

            return mockResponse(config, {
                needsSync: false,
                uuids404: [],
            });
        }

        // ── Profile: GET /v1/profile/:uuid/:version ──
        if (method === 'get' && matchProfile(url)) {
            return mockResponse(config, {
                name: null,
                about: null,
                aboutEmoji: null,
                avatar: null,
                identityKey: BOB_KEY_BUNDLE.identityKey,
                unidentifiedAccess: null,
                unrestrictedUnidentifiedAccess: false,
                capabilities: { gv2: true, storage: true, gv1Migration: true },
                credential: null,
            });
        }

        // ── Account SMS: POST /v1/accounts/sms ──
        if (method === 'post' && matchAcctSms(url)) {
            return mockResponse(config, { success: true });
        }

        // ── Account verify: PUT /v1/accounts/code ──
        if (method === 'put' && matchAcctCode(url)) {
            return mockResponse(config, {
                uuid: 'alice-mock-uuid-0001',
                storageCapable: true,
            });
        }

        // ── Account attributes: PUT /v1/accounts/attributes ──
        if (method === 'put' && matchAcctAttr(url)) {
            return mockResponse(config, { ok: true });
        }

        // ── Groups ──
        if (matchGroups(url)) {
            if (method === 'post') {
                return mockResponse(config, { groupId: 'mock-group-001' });
            }
            return mockResponse(config, { members: [], title: 'Mock Group' });
        }

        // ── Sealed sender certificate ──
        if (method === 'get' && matchCert(url)) {
            return mockResponse(config, {
                certificate: Buffer.alloc(64, 0).toString('base64'),
            });
        }

        // ── Attachment upload form ──
        if (matchAttach(url)) {
            return mockResponse(config, {
                attachmentId: 'mock-attach-001',
                location: 'https://mock-cdn.example.com/attachments/mock-attach-001',
                headers: {},
            });
        }

        // ── Fallback: return generic 200 for anything unmatched ──
        console.log('[MockInterceptor] ⚠️ Unmatched route, returning generic 200');
        return mockResponse(config, { ok: true });
    });

    console.log('[MockInterceptor] ✅ Mock interceptor installed — NO real HTTP requests will be made');
};

// ─── HELPERS ─────────────────────────────────────────────────────────────

/**
 * Creates a rejected promise that Axios interprets as a fulfilled response.
 * Because we're intercepting at the REQUEST level, we need to use
 * `adapter` to short-circuit the actual HTTP call.
 */
function mockResponse(config, data, status = 200) {
    // Returning a resolved/rejected Promise from a request interceptor doesn't
    // stop Axios from making the HTTP call. Instead we override the adapter.
    config.adapter = () =>
        Promise.resolve({
            data,
            status,
            statusText: status === 200 ? 'OK' : 'MockError',
            headers: { 'content-type': 'application/json' },
            config,
        });

    return config;
}

/**
 * Returns all messages "sent" during this session (useful for debugging).
 * @returns {Array<Object>}
 */
export const getSentMessages = () => [...sentMessages];

/**
 * Returns the mock receiver's UUID.
 * @returns {string}
 */
export const getMockReceiverUUID = () => BOB_UUID;

export default {
    installMockInterceptor,
    BOB_KEYS,
    BOB_UUID,
    getSentMessages,
    getMockReceiverUUID,
};
