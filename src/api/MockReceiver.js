// ─── FILE: src/api/MockReceiver.js ──────────────────────────────────

/**
 * Mock receiver implementing Bob's side of the Signal Protocol.
 * Handles X3DH key agreement (receiver), symmetric ratchet decrypt,
 * DH ratchet on direction change, and encrypts reply envelopes.
 *
 * Runs entirely in-process — no network needed.
 *
 * @module api/MockReceiver
 */

import nacl from 'tweetnacl';
import ed2curve from 'ed2curve';
import QuickCrypto from 'react-native-quick-crypto';
import { Buffer } from 'buffer';

import { CRYPTO } from '../constants/crypto';
import { hkdfSha256, hmacSha256, generateX25519KeyPair } from '../crypto/KeyGenerator';
import { BOB_KEYS } from './MockInterceptor';

// ─── BOB'S SESSION STATE ────────────────────────────────────────────────
let bobSessionState = null;

/**
 * Resets Bob's session state (for testing fresh starts).
 */
const resetSession = () => {
    bobSessionState = null;
    console.log('[MockReceiver] Session reset');
};

// ─── ED25519 → X25519 CONVERSION ───────────────────────────────────────

const convertEd25519PrivateToX25519 = (ed25519PrivKeyBase64) => {
    const ed25519Priv = Buffer.from(ed25519PrivKeyBase64, 'base64');
    const x25519Priv = ed2curve.convertSecretKey(new Uint8Array(ed25519Priv));
    return Buffer.from(x25519Priv);
};

const convertEd25519PublicToX25519 = (ed25519PubKeyBase64) => {
    const ed25519Pub = Buffer.from(ed25519PubKeyBase64, 'base64');
    const x25519Pub = ed2curve.convertPublicKey(new Uint8Array(ed25519Pub));
    return Buffer.from(x25519Pub);
};

// ─── X25519 DH ──────────────────────────────────────────────────────────

const performDH = (privKey, pubKey) => {
    return Buffer.from(nacl.scalarMult(new Uint8Array(privKey), new Uint8Array(pubKey)));
};

// ─── SYMMETRIC RATCHET ──────────────────────────────────────────────────

const advanceSymmetricRatchet = (chainKey) => {
    const msgKey = hmacSha256(chainKey, Buffer.from([CRYPTO.CHAIN_MSG_BYTE]));
    const nextChainKey = hmacSha256(chainKey, Buffer.from([CRYPTO.CHAIN_KEY_BYTE]));
    return { msgKey, nextChainKey };
};

const deriveMessageKeys = (msgKey) => {
    const material = hkdfSha256(msgKey, null, CRYPTO.MESSAGE_KEY_INFO, CRYPTO.MESSAGE_KEY_MATERIAL_BYTES);
    return {
        cipherKey: Buffer.from(material.subarray(0, 32)),
        macKey: Buffer.from(material.subarray(32, 64)),
        iv: Buffer.from(material.subarray(64, 80)),
    };
};

// ─── HANDLE ALICE'S FIRST MESSAGE (PreKeyMessage type=3) ────────────────

/**
 * Performs X3DH from Bob's perspective.
 * @param {Buffer} contentBuffer - The full PreKeyMessage body
 * @returns {{ sessionState: Object, plaintext: string }}
 */
const handlePreKeyMessage = (contentBuffer) => {
    console.log('[MockReceiver] Handling PreKeyMessage (X3DH receiver side)...');

    // Parse the PreKey header
    const headerLength = contentBuffer.readUInt32BE(0);
    let headerRaw = contentBuffer.subarray(4, 4 + headerLength).toString('utf8');

    // Support robust parsing by ensuring we only parse the JSON object part
    const lastBrace = headerRaw.lastIndexOf('}');
    if (lastBrace !== -1) {
        headerRaw = headerRaw.substring(0, lastBrace + 1);
    }

    let header;
    try {
        header = JSON.parse(headerRaw);
        console.log('[MockReceiver] PreKey header successfully parsed');
    } catch (e) {
        console.error('[MockReceiver] JSON Parse Error:', e.message);
        console.error('[MockReceiver] Raw content tried:', headerRaw);
        throw e;
    }

    console.log('[MockReceiver] SignedPreKey ID:', header.signedPreKeyId, 'PreKey ID:', header.preKeyId);

    const senderIdentityKey = Buffer.from(header.senderIdentityKey, 'base64');
    const senderEphemeralKey = Buffer.from(header.senderEphemeralKey, 'base64');

    // Bob's keys
    const bobIdentityPriv = convertEd25519PrivateToX25519(BOB_KEYS.identity.privateKey);
    const bobSignedPreKeyPriv = Buffer.from(BOB_KEYS.signedPreKey.privateKey, 'base64');
    const bobOneTimePreKeyPriv = Buffer.from(BOB_KEYS.oneTimePreKey.privateKey, 'base64');

    // Convert Alice's Ed25519 identity public key to X25519
    const senderIdentityX25519 = convertEd25519PublicToX25519(header.senderIdentityKey);

    // X3DH DH exchanges (Bob's perspective — mirror of Alice's):
    // DH1 = X25519(BobSPKPriv, AliceIdentPub_x25519)
    // DH2 = X25519(BobIdentPriv_x25519, AliceEphPub)
    // DH3 = X25519(BobSPKPriv, AliceEphPub)
    // DH4 = X25519(BobOTPKPriv, AliceEphPub)
    const dh1 = performDH(bobSignedPreKeyPriv, senderIdentityX25519);
    const dh2 = performDH(bobIdentityPriv, senderEphemeralKey);
    const dh3 = performDH(bobSignedPreKeyPriv, senderEphemeralKey);
    const dh4 = performDH(bobOneTimePreKeyPriv, senderEphemeralKey);

    const masterInput = Buffer.concat([dh1, dh2, dh3, dh4]);

    const masterSecret = hkdfSha256(masterInput, null, CRYPTO.X3DH_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);
    const rootKey = Buffer.from(masterSecret.subarray(0, 32));
    const chainKey = Buffer.from(masterSecret.subarray(32, 64));

    console.log('[MockReceiver] ✅ X3DH master secret derived');

    // Build Bob's session state
    const newDHKeyPair = generateX25519KeyPair();

    bobSessionState = {
        rootKey,
        sendingChainKey: null,    // Bob hasn't sent yet
        receivingChainKey: chainKey, // For decrypting Alice's messages
        sendingDHKeyPair: newDHKeyPair,
        receivingDHPublicKey: senderEphemeralKey,
        previousCounter: 0,
        sendCounter: 0,
        receiveCounter: 0,
        remoteIdentityKey: senderIdentityKey,
        localIdentityKey: Buffer.from(BOB_KEYS.identity.publicKey, 'base64'),
    };

    // Decrypt the message body (after the header)
    const ciphertextAndMac = contentBuffer.subarray(4 + headerLength);
    const plaintext = decryptBody(ciphertextAndMac, bobSessionState, 'receiving');

    console.log('[MockReceiver] ✅ Decrypted first message:', plaintext);
    return { sessionState: bobSessionState, plaintext };
};

// ─── DECRYPT MESSAGE BODY ───────────────────────────────────────────────

/**
 * Decrypts [ciphertext + 8-byte MAC] using the specified chain.
 */
const decryptBody = (ciphertextAndMac, state, chainType) => {
    const macReceived = Buffer.from(ciphertextAndMac.subarray(ciphertextAndMac.length - 8));
    const ciphertext = Buffer.from(ciphertextAndMac.subarray(0, ciphertextAndMac.length - 8));

    const chain = chainType === 'receiving' ? state.receivingChainKey : state.sendingChainKey;
    const { msgKey, nextChainKey } = advanceSymmetricRatchet(chain);
    const { cipherKey, macKey, iv } = deriveMessageKeys(msgKey);

    // Verify MAC
    const macData = Buffer.concat([state.remoteIdentityKey, state.localIdentityKey, ciphertext]);
    const macComputed = Buffer.from(
        QuickCrypto.createHmac('sha256', macKey).update(macData).digest().subarray(0, 8)
    );

    if (!macComputed.equals(macReceived)) {
        console.error('[MockReceiver] MAC verification failed!');
        throw new Error('MAC verification failed');
    }

    // Decrypt
    const decipher = QuickCrypto.createDecipheriv('aes-256-cbc', cipherKey, iv);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

    msgKey.fill(0);

    // Update chain
    if (chainType === 'receiving') {
        state.receivingChainKey = nextChainKey;
    } else {
        state.sendingChainKey = nextChainKey;
    }
    state.receiveCounter += 1;

    return decrypted.toString('utf8');
};

// ─── ENCRYPT REPLY (BOB → ALICE) ────────────────────────────────────────

/**
 * Encrypts a reply message from Bob to Alice.
 * This performs a DH ratchet step from Bob's side: Bob uses Alice's last
 * DH public key and his own new key pair to derive fresh sending chain keys.
 * @param {string} plaintext - Reply message
 * @returns {{ type: number, body: string, senderRatchetKey: string }}
 */
const encryptReply = (plaintext) => {
    if (!bobSessionState) {
        throw new Error('[MockReceiver] No session — cannot encrypt reply');
    }

    const state = bobSessionState;

    // If Bob hasn't sent before, we need to do a DH ratchet step to create a sending chain.
    // DH with Bob's current private key and Alice's last public key → Bob's sending chain
    if (!state.sendingChainKey) {
        console.log('[MockReceiver] First reply — performing DH ratchet step for sending chain');

        const dhOutput = performDH(state.sendingDHKeyPair.privateKey, state.receivingDHPublicKey);
        const material = hkdfSha256(dhOutput, state.rootKey, CRYPTO.RATCHET_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);
        state.rootKey = Buffer.from(material.subarray(0, 32));
        state.sendingChainKey = Buffer.from(material.subarray(32, 64));
        state.sendCounter = 0;
    }

    // Symmetric ratchet for message key
    const { msgKey, nextChainKey } = advanceSymmetricRatchet(state.sendingChainKey);
    const { cipherKey, macKey, iv } = deriveMessageKeys(msgKey);

    // Encrypt
    const plaintextBuffer = Buffer.from(plaintext, 'utf8');
    const cipher = QuickCrypto.createCipheriv('aes-256-cbc', cipherKey, iv);
    const encrypted = Buffer.concat([cipher.update(plaintextBuffer), cipher.final()]);

    // MAC (Bob's identity || Alice's identity || ciphertext)
    const macData = Buffer.concat([state.localIdentityKey, state.remoteIdentityKey, encrypted]);
    const mac = QuickCrypto.createHmac('sha256', macKey).update(macData).digest();
    const macTruncated = Buffer.from(mac.subarray(0, 8));

    msgKey.fill(0);

    state.sendingChainKey = nextChainKey;
    state.sendCounter += 1;

    const body = Buffer.concat([encrypted, macTruncated]).toString('base64');

    console.log('[MockReceiver] ✅ Reply encrypted, ratchetKey:', state.sendingDHKeyPair.publicKey.toString('base64').substring(0, 20) + '...');

    return {
        type: 1, // WhisperMessage (not PreKey, Bob already has the session)
        body,
        senderRatchetKey: state.sendingDHKeyPair.publicKey.toString('base64'),
    };
};

// ─── PROCESS INCOMING MESSAGE ───────────────────────────────────────────

/**
 * Processes an incoming encrypted envelope from Alice.
 * Handles both first message (PreKeyMessage) and subsequent messages.
 *
 * @param {Object} envelope - { type, content, senderRatchetKey }
 * @returns {{ plaintext: string, reply: Object }} Decrypted text + encrypted reply envelope
 */
const processMessage = (envelope) => {
    console.log('[MockReceiver] ═══════════════════════════════════════════');
    console.log('[MockReceiver] Processing message from Alice...');

    const contentBuffer = Buffer.from(envelope.content, 'base64');
    let plaintext;

    if (envelope.type === 3 && !bobSessionState) {
        // First message — PreKeyMessage, need X3DH
        const result = handlePreKeyMessage(contentBuffer);
        plaintext = result.plaintext;
    } else {
        // Subsequent message — check for DH ratchet
        if (envelope.senderRatchetKey && bobSessionState) {
            const senderDHPub = Buffer.from(envelope.senderRatchetKey, 'base64');

            if (!senderDHPub.equals(bobSessionState.receivingDHPublicKey)) {
                console.log('[MockReceiver] 🔄 DH ratchet! Alice changed her ratchet key');

                // Step 1: DH with Bob's private key and Alice's new public key → new receiving chain
                const dhOutput1 = performDH(bobSessionState.sendingDHKeyPair.privateKey, senderDHPub);
                const recvMaterial = hkdfSha256(dhOutput1, bobSessionState.rootKey, CRYPTO.RATCHET_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);
                const intermediateRootKey = Buffer.from(recvMaterial.subarray(0, 32));
                bobSessionState.receivingChainKey = Buffer.from(recvMaterial.subarray(32, 64));

                // Step 2: New DH key pair for Bob's next send
                const newDHKeyPair = generateX25519KeyPair();
                const dhOutput2 = performDH(newDHKeyPair.privateKey, senderDHPub);
                const sendMaterial = hkdfSha256(dhOutput2, intermediateRootKey, CRYPTO.RATCHET_INFO, CRYPTO.ROOT_KEY_MATERIAL_BYTES);

                bobSessionState.rootKey = Buffer.from(sendMaterial.subarray(0, 32));
                bobSessionState.sendingChainKey = Buffer.from(sendMaterial.subarray(32, 64));
                bobSessionState.sendingDHKeyPair = newDHKeyPair;
                bobSessionState.receivingDHPublicKey = senderDHPub;
                bobSessionState.previousCounter = bobSessionState.sendCounter;
                bobSessionState.sendCounter = 0;
                bobSessionState.receiveCounter = 0;

                console.log('[MockReceiver] ✅ DH ratchet complete, new keys derived');
            }
        }

        plaintext = decryptBody(contentBuffer, bobSessionState, 'receiving');
        console.log('[MockReceiver] ✅ Decrypted message:', plaintext);
    }

    // Auto-generate a reply
    const replyText = `Echo: ${plaintext}`;
    const reply = encryptReply(replyText);

    console.log('[MockReceiver] 📤 Reply ready:', replyText);
    console.log('[MockReceiver] ═══════════════════════════════════════════');

    return { plaintext, reply };
};

export {
    processMessage,
    encryptReply,
    resetSession,
};

export default {
    processMessage,
    encryptReply,
    resetSession,
};
