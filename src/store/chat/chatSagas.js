// ─── FILE: src/store/chat/chatSagas.js ──────────────────────────────────

/**
 * Chat sagas: send message, receive envelope, load history.
 * Handles encryption, decryption, and persistence of messages.
 * @module store/chat/chatSagas
 */

import { all, call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';

import MessagesApi from '../../api/MessagesApi';
import KeysApi from '../../api/KeysApi';
import SessionManager from '../../crypto/SessionManager';
import SealedSender from '../../crypto/SealedSender';
import KeyGenerator from '../../crypto/KeyGenerator';
import MessageRepo from '../../db/MessageRepo';
import ProfileKeyRepo from '../../db/ProfileKeyRepo';
import { getUuid } from '../auth/authSelectors';
import {
  loadHistory,
  receiveEnvelope,
  sendMessage,
  setChatError,
  setLoadingHistory,
  updateMessageStatus,
  upsertConversation,
  upsertMessage,
} from './chatSlice';
import { getActiveConversationId } from './chatSelectors';

/**
 * Handles sending an encrypted message to a recipient.
 * @param {{payload: {toUserId: string, body: string, attachments?: Array}}} action
 * @returns {Generator}
 */
function* watchSendMessage(action) {
  const { toUserId, body, attachments } = action.payload;
  const ownUuid = yield select(getUuid);
  const activeConvId = yield select(getActiveConversationId);
  const conversationId = activeConvId || toUserId;

  console.log('[Saga] watchSendMessage starting:', {
    toUserId,
    body,
    ownUuid,
    activeConvId,
    conversationId
  });

  const messageId = KeyGenerator.generateUuid();
  const timestamp = Date.now();

  const pendingMsg = {
    id: messageId,
    conversationId,
    senderId: ownUuid,
    body,
    timestamp,
    type: 'text',
    status: 'pending',
    attachments: attachments || null,
  };

  yield put(upsertMessage(pendingMsg));
  yield call(MessageRepo.insert, pendingMsg);

  try {
    let envelopes = yield call(
      SessionManager.encryptForAllDevices,
      toUserId,
      body
    );

    // If no session exists with this contact, we need to fetch their
    // public key bundle from the server and establish an X3DH session first.
    // Without this block, the FIRST message to any new contact would always fail
    // because encryptForAllDevices returns [] when there's no session.
    if (envelopes.length === 0) {
      console.log('[Saga] No existing session with', toUserId, '— fetching key bundle...');
      const bundles = yield call(KeysApi.fetchAllBundles, toUserId);
      console.log('[Saga] Received key bundles:', JSON.stringify(bundles));

      if (bundles && bundles.devices && bundles.devices.length > 0) {
        for (const device of bundles.devices) {
          console.log('[Saga]  Building X3DH session for device:', device.deviceId);
          yield call(
            SessionManager.buildSession,
            toUserId,
            device.deviceId,
            {
              identityKey: Buffer.from(device.identityKey, 'base64'),
              registrationId: device.registrationId,
              signedPreKey: {
                id: device.signedPreKey.id,
                publicKey: Buffer.from(device.signedPreKey.pubKey, 'base64'),
                signature: Buffer.from(device.signedPreKey.signature, 'base64'),
              },
              preKey: device.preKey
                ? {
                  id: device.preKey.id,
                  publicKey: Buffer.from(device.preKey.pubKey, 'base64'),
                }
                : null,
            }
          );
          console.log('[Saga]  Session CREATED successfully with', toUserId, 'device:', device.deviceId);
        }
        console.log('[Saga]  All sessions established! Total devices:', bundles.devices.length);
      } else {
        throw new Error('No key bundles available for recipient. They may not be registered.');
      }

      // Now that session is built, retry encryption
      envelopes = yield call(
        SessionManager.encryptForAllDevices,
        toUserId,
        body
      );
      console.log('[Saga] Retry encryption produced', envelopes.length, 'envelopes');

      if (envelopes.length === 0) {
        throw new Error('Failed to encrypt message even after session establishment.');
      }
    }

    // Send the encrypted envelopes to the server
    const response = yield call(MessagesApi.send, toUserId, {
      messages: envelopes,
      timestamp,
      online: false,
    });
    console.log('[Saga] Message sent successfully:', response);

    yield put(updateMessageStatus({ id: messageId, status: 'sent', conversationId }));
    yield call(MessageRepo.updateStatus, messageId, 'sent');

    yield put(
      upsertConversation({
        id: conversationId,
        lastMessageId: messageId,
        type: 'private',
      })
    );
    console.log("Done>>>>>>>>>>>>>>>>>");

  } catch (error) {
    if (error.response) {
      console.log("error.response.data>>>>", error.response.data);
      console.log("error.response.status>>>>", error.response.status);
      console.log("error.response.headers>>>>", error.response.headers);
    } else if (error.request) {
      console.log("error.request>>>>", "No response received from server. This usually means a DNS or connection issue.");
    } else {
      console.log("error.message>>>>", error.message);
    }

    if (error.toJSON) {
      console.log("Full Axios Error JSON:", JSON.stringify(error.toJSON(), null, 2));
    } else {
      console.log("Error Symbol/String:", error.toString());
    }

    console.log("Attempted URL:", error.config?.url);
    console.log("Attempted Method:", error.config?.method);
    yield put(updateMessageStatus({ id: messageId, status: 'failed', conversationId }));
    yield call(MessageRepo.updateStatus, messageId, 'failed');
    yield put(setChatError(error.message));
  }
}

/**
 * Handles incoming encrypted envelope from WebSocket.
 * @param {{payload: Object}} action - Encrypted envelope
 * @returns {Generator}
 */
function* watchReceiveEnvelope(action) {
  const envelope = action.payload;

  try {
    let senderId = envelope.source;
    let innerContent = envelope.content;

    if (envelope.type === 'SEALED_SENDER') {
      const ownProfileKey = yield call(loadOwnProfileKey);
      if (ownProfileKey) {
        const unwrapped = SealedSender.unwrap(
          Buffer.from(envelope.content, 'base64'),
          ownProfileKey
        );
        senderId = unwrapped.senderUUID;
        innerContent = unwrapped.innerCiphertext;
      }
    }

    const decrypted = yield call(
      SessionManager.decrypt,
      senderId,
      envelope.sourceDevice || 1,
      { type: envelope.type === 'PREKEY_BUNDLE' ? 3 : 1, body: innerContent }
    );

    const messageId = KeyGenerator.generateUuid();
    const conversationId = senderId;
    const message = {
      id: messageId,
      conversationId,
      senderId,
      body: decrypted,
      timestamp: envelope.timestamp || Date.now(),
      type: 'text',
      status: 'received',
      attachments: null,
    };

    yield call(MessageRepo.insert, message);
    yield put(upsertMessage(message));
    yield put(
      upsertConversation({
        id: conversationId,
        lastMessageId: messageId,
        type: 'private',
      })
    );

    yield call(MessagesApi.sendDeliveryReceipt, senderId, [message.timestamp]);
  } catch (error) {
    yield put(setChatError(error.message || 'Failed to decrypt message'));
  }
}

/**
 * Loads message history for a conversation from local database.
 * @param {{payload: string}} action - Conversation ID
 * @returns {Generator}
 */
function* watchLoadHistory(action) {
  const conversationId = action.payload;
  yield put(setLoadingHistory(true));

  try {
    const messages = yield call(MessageRepo.getByConversation, conversationId, 50, 0);
    for (const msg of messages) {
      yield put(upsertMessage(msg));
    }
    yield put(setLoadingHistory(false));
  } catch (error) {
    yield put(setLoadingHistory(false));
    yield put(setChatError(error.message));
  }
}

/**
 * Loads own profile key from database.
 * @returns {Generator}
 */
function* loadOwnProfileKey() {
  const ownUuid = yield select(getUuid);
  const keyBase64 = yield call(ProfileKeyRepo.load, ownUuid);
  if (keyBase64) {
    return Buffer.from(keyBase64, 'base64');
  }
  return null;
}

/**
 * Root chat saga combining all chat watchers.
 * @returns {Generator}
 */
export default function* chatSagas() {
  yield all([
    takeEvery(sendMessage.type, watchSendMessage),
    takeEvery(receiveEnvelope.type, watchReceiveEnvelope),
    takeLatest(loadHistory.type, watchLoadHistory),
  ]);
}
