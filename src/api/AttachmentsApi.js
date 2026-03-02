// ─── FILE: src/api/AttachmentsApi.js ──────────────────────────────────

/**
 * Attachment CDN API: presigned upload forms and download URLs.
 * @module api/AttachmentsApi
 */

import axios from 'axios';

import { API } from '../constants/api';
import ApiClient from './ApiClient';

/**
 * Gets a presigned upload form for attachment CDN upload.
 * @returns {Promise<{url: string, key: string, acl: string, algorithm: string, credential: string, date: string, policy: string, signature: string}>}
 */
const getUploadForm = async () => {
  return ApiClient.get(API.ATTACHMENT_FORM);
};

/**
 * Uploads encrypted attachment data to the CDN using the presigned form.
 * Uses a direct axios call (not ApiClient) since it's a different host.
 * @param {Object} form - Presigned form fields from getUploadForm
 * @param {Buffer} encryptedData - Encrypted attachment data
 * @param {string} contentType - MIME type for the upload
 * @returns {Promise<string>} CDN URL of the uploaded attachment
 */
const upload = async (form, encryptedData, contentType) => {
  const formData = new FormData();
  formData.append('key', form.key);
  formData.append('acl', form.acl);
  formData.append('x-amz-algorithm', form.algorithm);
  formData.append('x-amz-credential', form.credential);
  formData.append('x-amz-date', form.date);
  formData.append('policy', form.policy);
  formData.append('x-amz-signature', form.signature);
  formData.append('Content-Type', contentType);

  const blob = new Blob([encryptedData], { type: 'application/octet-stream' });
  formData.append('file', blob);

  await axios.post(form.url, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });

  return `${form.url}/${form.key}`;
};

/**
 * Downloads encrypted attachment data from CDN URL.
 * @param {string} cdnUrl - CDN URL of the encrypted attachment
 * @returns {Promise<Buffer>} Encrypted attachment data
 */
const download = async (cdnUrl) => {
  const response = await axios.get(cdnUrl, {
    responseType: 'arraybuffer',
    timeout: 120000,
  });
  return Buffer.from(response.data);
};

/**
 * Gets a presigned form specifically for avatar upload.
 * @returns {Promise<Object>} Presigned avatar upload form
 */
const getAvatarUploadForm = async () => {
  return ApiClient.get(API.PROFILE_AVATAR_FORM);
};

export { download, getAvatarUploadForm, getUploadForm, upload };

export default { getUploadForm, upload, download, getAvatarUploadForm };
