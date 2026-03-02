// ─── FILE: src/store/profile/profileSagas.js ──────────────────────────────────

/**
 * Profile sagas: update own profile, fetch and decrypt contact profiles.
 * @module store/profile/profileSagas
 */

import { all, call, put, select, takeLatest } from 'redux-saga/effects';

import AttachmentsApi from '../../api/AttachmentsApi';
import ProfileApi from '../../api/ProfileApi';
import ProfileCrypto from '../../crypto/ProfileCrypto';
import ProfileKeyRepo from '../../db/ProfileKeyRepo';
import { getUuid } from '../auth/authSelectors';
import {
  cacheContactProfile,
  fetchContactProfile,
  setOwnProfile,
  setProfileError,
  setProfileLoading,
  updateOwnProfile,
} from './profileSlice';

/**
 * Updates own encrypted profile on the server.
 * @param {{payload: {name: string, about: string, emoji: string, avatar?: Object}}} action
 * @returns {Generator}
 */
function* watchUpdateOwnProfile(action) {
  yield put(setProfileLoading(true));
  try {
    const ownUuid = yield select(getUuid);
    const profileKeyBase64 = yield call(ProfileKeyRepo.load, ownUuid);
    if (!profileKeyBase64) {
      throw new Error('No profile key found');
    }
    const profileKey = Buffer.from(profileKeyBase64, 'base64');
    const fields = action.payload;

    const encrypted = ProfileCrypto.encryptAll(profileKey, {
      name: fields.name,
      about: fields.about,
      emoji: fields.emoji,
    });

    let avatarUrl = fields.avatarUrl || null;
    if (fields.avatar) {
      const form = yield call(AttachmentsApi.getAvatarUploadForm);
      const encryptedAvatar = ProfileCrypto.encryptAvatar(profileKey, fields.avatar);
      avatarUrl = yield call(AttachmentsApi.upload, form, encryptedAvatar, 'image/jpeg');
    }

    const version = ProfileCrypto.getProfileKeyVersion(profileKey);
    yield call(ProfileApi.update, { ...encrypted, avatarUrl, version });
    yield put(setOwnProfile(fields));
    yield put(setProfileLoading(false));
  } catch (error) {
    yield put(setProfileError(error.message));
  }
}

/**
 * Fetches and decrypts a contact's profile.
 * @param {{payload: string}} action - Contact UUID
 * @returns {Generator}
 */
function* watchFetchContactProfile(action) {
  const uuid = action.payload;
  try {
    const profileKeyBase64 = yield call(ProfileKeyRepo.load, uuid);
    if (!profileKeyBase64) {
      return;
    }
    const profileKey = Buffer.from(profileKeyBase64, 'base64');
    const version = ProfileCrypto.getProfileKeyVersion(profileKey);
    const encryptedProfile = yield call(ProfileApi.get, uuid, version);
    const decrypted = ProfileCrypto.decryptAll(profileKey, encryptedProfile);
    yield put(cacheContactProfile({ uuid, profile: decrypted }));
  } catch (error) {
    yield put(setProfileError(error.message));
  }
}

/**
 * Root profile saga.
 * @returns {Generator}
 */
export default function* profileSagas() {
  yield all([
    takeLatest(updateOwnProfile.type, watchUpdateOwnProfile),
    takeLatest(fetchContactProfile.type, watchFetchContactProfile),
  ]);
}
