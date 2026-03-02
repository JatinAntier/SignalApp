// ─── FILE: src/hooks/useAuth.js ──────────────────────────────────

/**
 * Custom hook for authentication-related logic: OTP registration, verification,
 * and registration status tracking.
 * @module hooks/useAuth
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  completeRegistration,
  generateAndUploadKeys,
  requestOtp as requestOtpAction,
  verifyOtp as verifyOtpAction
} from '../store/auth/authSlice';
import {
  getError,
  getIsLoading,
  getIsRegistered,
  getPhoneNumber,
  getProvisionalToken,
  getUuid
} from '../store/auth/authSelectors';

/**
 * Hook providing auth state and methods for registration/verification.
 * @returns {Object} Auth state and dispatch functions
 */
export const useAuth = () => {
  const dispatch = useDispatch();

  const uuid = useSelector(getUuid);
  const phoneNumber = useSelector(getPhoneNumber);
  const isRegistered = useSelector(getIsRegistered);
  const isLoading = useSelector(getIsLoading);
  const error = useSelector(getError);
  const provisionalToken = useSelector(getProvisionalToken);

  const requestOtp = useCallback((phone) => {
    dispatch(requestOtpAction(phone));
  }, [dispatch]);

  const verifyOtp = useCallback((phone, code) => {
    dispatch(verifyOtpAction({ phone, code }));
  }, [dispatch]);

  const finishRegistration = useCallback(() => {
    dispatch(completeRegistration());
  }, [dispatch]);

  const reKey = useCallback(() => {
    dispatch(generateAndUploadKeys());
  }, [dispatch]);

  return {
    uuid,
    phoneNumber,
    isRegistered,
    isLoading,
    error,
    provisionalToken,
    requestOtp,
    verifyOtp,
    finishRegistration,
    reKey,
  };
};

export default useAuth;
