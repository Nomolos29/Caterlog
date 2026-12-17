"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export interface UseKycVerificationOptions {
  /** Called whenever KYC submission returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Shared hook centralizing merchant KYC verification submission.
 */
export function useKycVerification(options: UseKycVerificationOptions = {}) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const submitKycMutation = useAsyncMutation(
    async (input: Parameters<typeof api.submitKyc>[0]) => {
      const res = await api.submitKyc(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not submit KYC verification.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err),
    },
  );

  return {
    submitKyc: submitKycMutation.run,
    submittingKyc: submitKycMutation.loading,
    submitKycError: submitKycMutation.error,
  };
}
