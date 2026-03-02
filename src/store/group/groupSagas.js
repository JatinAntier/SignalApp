// ─── FILE: src/store/group/groupSagas.js ──────────────────────────────────

/**
 * Group sagas: create group, send group message, add/remove members with key rotation.
 * @module store/group/groupSagas
 */

import { all, call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';

import GroupsApi from '../../api/GroupsApi';
import MessagesApi from '../../api/MessagesApi';
import GroupCrypto from '../../crypto/GroupCrypto';
import SessionManager from '../../crypto/SessionManager';
import KeyGenerator from '../../crypto/KeyGenerator';
import { getUuid } from '../auth/authSelectors';
import { upsertMessage } from '../chat/chatSlice';
import {
  addGroupMember,
  createGroup,
  removeGroupMember,
  sendGroupMessage,
  setGroupError,
  storeSenderKey,
  upsertGroup,
} from './groupSlice';
import { getSenderKey } from './groupSelectors';

/**
 * Creates a new group: generates sender key, distributes SKDM to each member.
 * @param {{payload: {name: string, memberIds: Array<string>}}} action
 * @returns {Generator}
 */
function* watchCreateGroup(action) {
  const { name, memberIds } = action.payload;
  const ownUuid = yield select(getUuid);
  try {
    const groupId = KeyGenerator.generateUuid();
    const senderKey = GroupCrypto.generateSenderKey(groupId, ownUuid);
    const skdm = GroupCrypto.buildSKDM(senderKey);
    const response = yield call(GroupsApi.create, { name, members: memberIds });
    const actualGroupId = response.id || groupId;

    for (const memberId of memberIds) {
      if (memberId !== ownUuid) {
        const skdmBody = JSON.stringify(skdm);
        const envelopes = yield call(
          SessionManager.encryptForAllDevices,
          memberId,
          skdmBody
        );
        yield call(MessagesApi.send, memberId, {
          messages: envelopes,
          timestamp: Date.now(),
        });
      }
    }

    yield put(storeSenderKey({
      groupId: actualGroupId,
      userId: ownUuid,
      record: GroupCrypto.serializeSenderKey(senderKey),
    }));

    yield put(upsertGroup({
      id: actualGroupId,
      name,
      members: memberIds,
      avatar: null,
    }));
  } catch (error) {
    yield put(setGroupError(error.message));
  }
}

/**
 * Sends a group message encrypted with the sender key.
 * @param {{payload: {groupId: string, body: string}}} action
 * @returns {Generator}
 */
function* watchSendGroupMessage(action) {
  const { groupId, body } = action.payload;
  const ownUuid = yield select(getUuid);
  try {
    const senderKeyStr = yield select((state) => getSenderKey(state, groupId, ownUuid));
    if (!senderKeyStr) {
      throw new Error('No sender key for group');
    }
    const senderKey = GroupCrypto.deserializeSenderKey(senderKeyStr);
    const result = GroupCrypto.encryptGroupMessage(senderKey, body);

    yield call(GroupsApi.sendMessage, groupId, {
      ciphertext: result.ciphertext,
      signature: result.signature,
      iteration: result.iteration,
      keyId: result.keyId,
    });

    yield put(storeSenderKey({
      groupId,
      userId: ownUuid,
      record: GroupCrypto.serializeSenderKey(result.updatedRecord),
    }));

    const messageId = KeyGenerator.generateUuid();
    yield put(upsertMessage({
      id: messageId,
      conversationId: groupId,
      senderId: ownUuid,
      body,
      timestamp: Date.now(),
      type: 'text',
      status: 'sent',
    }));
  } catch (error) {
    yield put(setGroupError(error.message));
  }
}

/**
 * Adds a member to a group and rotates sender keys for all members.
 * @param {{payload: {groupId: string, userId: string}}} action
 * @returns {Generator}
 */
function* watchAddGroupMember(action) {
  const { groupId, userId } = action.payload;
  const ownUuid = yield select(getUuid);
  try {
    yield call(GroupsApi.updateMembers, groupId, { add: [userId] });
    const group = yield select((state) => state.group.groups[groupId]);
    const allMembers = [...(group.members || []), userId];
    const { newSenderKey, skdms } = GroupCrypto.rotateSenderKeys(
      groupId, ownUuid, allMembers
    );

    for (const { recipientId, skdm } of skdms) {
      const skdmBody = JSON.stringify(skdm);
      const envelopes = yield call(
        SessionManager.encryptForAllDevices, recipientId, skdmBody
      );
      yield call(MessagesApi.send, recipientId, {
        messages: envelopes, timestamp: Date.now(),
      });
    }

    yield put(storeSenderKey({
      groupId, userId: ownUuid,
      record: GroupCrypto.serializeSenderKey(newSenderKey),
    }));
    yield put(upsertGroup({ id: groupId, members: allMembers }));
  } catch (error) {
    yield put(setGroupError(error.message));
  }
}

/**
 * Removes a member and rotates sender keys for remaining members.
 * @param {{payload: {groupId: string, userId: string}}} action
 * @returns {Generator}
 */
function* watchRemoveGroupMember(action) {
  const { groupId, userId } = action.payload;
  const ownUuid = yield select(getUuid);
  try {
    yield call(GroupsApi.updateMembers, groupId, { remove: [userId] });
    const group = yield select((state) => state.group.groups[groupId]);
    const remaining = (group.members || []).filter((m) => m !== userId);
    const { newSenderKey, skdms } = GroupCrypto.rotateSenderKeys(
      groupId, ownUuid, remaining
    );

    for (const { recipientId, skdm } of skdms) {
      const skdmBody = JSON.stringify(skdm);
      const envelopes = yield call(
        SessionManager.encryptForAllDevices, recipientId, skdmBody
      );
      yield call(MessagesApi.send, recipientId, {
        messages: envelopes, timestamp: Date.now(),
      });
    }

    yield put(storeSenderKey({
      groupId, userId: ownUuid,
      record: GroupCrypto.serializeSenderKey(newSenderKey),
    }));
    yield put(upsertGroup({ id: groupId, members: remaining }));
  } catch (error) {
    yield put(setGroupError(error.message));
  }
}

/**
 * Root group saga.
 * @returns {Generator}
 */
export default function* groupSagas() {
  yield all([
    takeLatest(createGroup.type, watchCreateGroup),
    takeEvery(sendGroupMessage.type, watchSendGroupMessage),
    takeLatest(addGroupMember.type, watchAddGroupMember),
    takeLatest(removeGroupMember.type, watchRemoveGroupMember),
  ]);
}
