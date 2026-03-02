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
  const conversationId = yield select(getActiveConversationId) || toUserId;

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
    const envelopes = yield call(
      SessionManager.encryptForAllDevices,
      toUserId,
      body
    );

    if (envelopes.length === 0) {
      const bundles = yield call(KeysApi.fetchAllBundles, toUserId);
      if (bundles && bundles.devices) {
        for (const device of bundles.devices) {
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
        }
      }
      const retryEnvelopes = yield call(
        SessionManager.encryptForAllDevices,
        toUserId,
        body
      );
      yield call(MessagesApi.send, toUserId, {
        messages: retryEnvelopes,
        timestamp,
        online: false,
      });
    } else {
      yield call(MessagesApi.send, toUserId, {
        messages: envelopes,
        timestamp,
        online: false,
      });
    }

    yield put(updateMessageStatus({ id: messageId, status: 'sent', conversationId }));
    yield call(MessageRepo.updateStatus, messageId, 'sent');

    yield put(
      upsertConversation({
        id: conversationId,
        lastMessageId: messageId,
        type: 'private',
      })
    );
  } catch (error) {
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
