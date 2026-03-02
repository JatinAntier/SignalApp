// ─── FILE: src/hooks/useProfile.js ──────────────────────────────────

/**
 * Custom hook for profile-related logic: fetching/updating user profile
 * and tracking profile cache.
 * @module hooks/useProfile
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  fetchContactProfile as fetchContactAction,
  updateOwnProfile as updateOwnAction
} from '../store/profile/profileSlice';
import {
  getContactProfile,
  getContactProfiles,
  getOwnProfile,
  getProfileError,
  getProfileLoading
} from '../store/profile/profileSelectors';

/**
 * Hook providing profile state and methods.
 * @returns {Object} Profile state and dispatch functions
 */
export const useProfile = (uuid = null) => {
  const dispatch = useDispatch();

  const ownProfile = useSelector(getOwnProfile);
  const contactProfiles = useSelector(getContactProfiles);
  const contactProfile = useSelector(state => getContactProfile(state, uuid));
  const isLoading = useSelector(getProfileLoading);
  const error = useSelector(getProfileError);

  const updateOwnProfile = useCallback((name, about, emoji, avatar = null) => {
    dispatch(updateOwnAction({ name, about, emoji, avatar }));
  }, [dispatch]);

  const fetchContactProfile = useCallback((contactUuid) => {
    dispatch(fetchContactAction(contactUuid));
  }, [dispatch]);

  const getProfileName = useCallback((contactUuid) => {
    const profile = contactProfiles[contactUuid];
    return profile ? profile.name : contactUuid;
  }, [contactProfiles]);

  return {
    ownProfile,
    contactProfiles,
    contactProfile,
    isLoading,
    error,
    updateOwnProfile,
    fetchContactProfile,
    getProfileName,
  };
};

export default useProfile;
