"use client";

import { useCallback } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";

export interface UseAuthSessionOptions {
  /** Automatically fetch the legacy staff session (`api.getCurrentSession`) on mount. */
  fetchStaffSessionOnMount?: boolean;
  /** Default error toast behavior for auth mutations (default: false — callers render inline errors or custom toasts). */
  notifyOnError?: boolean;
  /** Optional error callback invoked whenever any auth mutation fails. */
  onError?: (error: Error) => void;
}

/**
 * Centralized authentication, standby lock, magic-link, and staff session hook.
 * Wraps all 15 auth/session API operations with concurrency locks (`useAsyncMutation`)
 * and abort-safe queries (`useAsyncQuery`).
 */
export function useAuthSession(options: UseAuthSessionOptions = {}) {
  const {
    fetchStaffSessionOnMount = false,
    notifyOnError = false,
    onError,
  } = options;

  // 1. Query: Current staff session (optional auto-fetch for Team view)
  const staffSessionQuery = useAsyncQuery([], {
    fetcher: async () => api.getCurrentSession(),
    enabled: fetchStaffSessionOnMount,
  });

  // 2. Imperative fetchers (session bootstrap & magic-link)
  const fetchSessionMe = useCallback(async () => {
    return api.getCurrentSessionMe();
  }, []);

  const fetchCurrentSession = useCallback(async () => {
    return api.getCurrentSession();
  }, []);

  const verifyMagicLinkMutation = useAsyncMutation(
    async (token: string) => api.verifyMagicLinkToken(token),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Magic link verification failed.",
    },
  );

  // 3. Credentials Login & Registration
  const loginMutation = useAsyncMutation(
    async (input: Parameters<typeof api.loginWithCredentials>[0]) =>
      api.loginWithCredentials(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Invalid email or password.",
    },
  );

  const registerMutation = useAsyncMutation(
    async (input: Parameters<typeof api.registerAccount>[0]) =>
      api.registerAccount(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not create your account. Please try again.",
    },
  );

  // 4. Signup Email Verification
  const requestSignupEmailCodeMutation = useAsyncMutation(
    async (email: string, fullName?: string) =>
      api.requestSignupEmailCode(email, fullName),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not send verification code.",
    },
  );

  const confirmSignupEmailCodeMutation = useAsyncMutation(
    async (input: Parameters<typeof api.confirmSignupEmailCode>[0]) =>
      api.confirmSignupEmailCode(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Invalid or expired verification code.",
    },
  );

  // 5. Password Reset Flow
  const requestPasswordResetMutation = useAsyncMutation(
    async (email: string) => api.requestPasswordReset(email),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not send password reset code.",
    },
  );

  const confirmPasswordResetMutation = useAsyncMutation(
    async (input: Parameters<typeof api.confirmPasswordReset>[0]) =>
      api.confirmPasswordReset(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not reset password.",
    },
  );

  // 6. Staff Session Switch
  const staffLoginMutation = useAsyncMutation(
    async (email: string) => api.staffLogin(email),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not switch staff session.",
    },
  );

  // 7. Logout & Standby Security Lock
  const logoutMutation = useAsyncMutation(
    async () => {
      await api.logoutAccount();
    },
    {
      preventConcurrent: false,
      notifyOnError: false,
    },
  );

  const lockStandbyMutation = useAsyncMutation(
    async () => api.lockStandbySession(),
    { preventConcurrent: false, notifyOnError: false },
  );

  const unlockStandbyMutation = useAsyncMutation(
    async (input: Parameters<typeof api.unlockStandbySession>[0]) =>
      api.unlockStandbySession(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not unlock standby session.",
    },
  );

  // 8. Demo Session & WhatsApp OTP
  const requestDemoSessionMutation = useAsyncMutation(
    async () => api.requestDemoSession(),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not start demo session.",
    },
  );

  const requestWhatsAppOtpMutation = useAsyncMutation(
    async (...args: Parameters<typeof api.requestWhatsAppOtp>) =>
      api.requestWhatsAppOtp(...args),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not send WhatsApp OTP.",
    },
  );

  const isAuthSubmitting =
    loginMutation.loading ||
    registerMutation.loading ||
    requestSignupEmailCodeMutation.loading ||
    confirmSignupEmailCodeMutation.loading ||
    requestPasswordResetMutation.loading ||
    confirmPasswordResetMutation.loading ||
    verifyMagicLinkMutation.loading ||
    unlockStandbyMutation.loading;

  return {
    // Queries & imperative reads
    staffSession: staffSessionQuery.data,
    staffSessionLoading: staffSessionQuery.loading,
    refetchStaffSession: staffSessionQuery.refetch,
    fetchSessionMe,
    fetchCurrentSession,

    // Mutations (full objects with .run, .loading, .error, .reset)
    verifyMagicLinkMutation,
    loginMutation,
    registerMutation,
    requestSignupEmailCodeMutation,
    confirmSignupEmailCodeMutation,
    requestPasswordResetMutation,
    confirmPasswordResetMutation,
    staffLoginMutation,
    logoutMutation,
    lockStandbyMutation,
    unlockStandbyMutation,
    requestDemoSessionMutation,
    requestWhatsAppOtpMutation,

    // Convenience aggregate loading state
    isAuthSubmitting,
  };
}
