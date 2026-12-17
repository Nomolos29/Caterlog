"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export type PayoutsAndBankAction =
  | "linkBankAccount"
  | "withdrawFunds"
  | "requestOtp"
  | "requestBankChange"
  | "applyPendingBankUpdate"
  | "emergencyFreezeStore"
  | "saveSplitRule"
  | "createPaymentLink"
  | "deletePaymentLink"
  | "simulateTransfer";

export interface UsePayoutsAndBankOptions {
  /** Called whenever a mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Optional error callback receiving the thrown Error and action name. */
  onError?: (error: Error, action: PayoutsAndBankAction) => void;
}

/**
 * Shared hook centralizing payouts, settlement bank linking/changes,
 * emergency freeze, split rules, payment links, and transfer simulation APIs.
 */
export function usePayoutsAndBank(options: UsePayoutsAndBankOptions = {}) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const linkBankAccountMutation = useAsyncMutation(
    async (input: Parameters<typeof api.linkBankAccount>[0]) =>
      api.linkBankAccount(input),
    {
      fallbackErrorMessage: "Failed to link settlement account.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "linkBankAccount"),
    },
  );

  const withdrawFundsMutation = useAsyncMutation(
    async (input: Parameters<typeof api.withdrawFunds>[0]) =>
      api.withdrawFunds(input),
    {
      fallbackErrorMessage: "Withdrawal failed.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "withdrawFunds"),
    },
  );

  const requestOtpMutation = useAsyncMutation(
    async (
      phone: Parameters<typeof api.requestOtp>[0],
      purpose?: Parameters<typeof api.requestOtp>[1],
    ) => api.requestOtp(phone, purpose),
    {
      fallbackErrorMessage: "Failed to send verification code.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "requestOtp"),
    },
  );

  const requestBankChangeMutation = useAsyncMutation(
    async (input: Parameters<typeof api.requestBankChange>[0]) =>
      api.requestBankChange(input),
    {
      fallbackErrorMessage: "Failed to submit bank account change.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "requestBankChange"),
    },
  );

  const applyPendingBankUpdateMutation = useAsyncMutation(
    async () => api.applyPendingBankUpdate(),
    {
      fallbackErrorMessage: "Could not apply pending bank update.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "applyPendingBankUpdate"),
    },
  );

  const emergencyFreezeStoreMutation = useAsyncMutation(
    async () => api.emergencyFreezeStore(),
    {
      fallbackErrorMessage:
        "Could not freeze store. Please sign in and try again.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "emergencyFreezeStore"),
    },
  );

  const saveSplitRuleMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveSplitRule>[0]) => {
      const res = await api.saveSplitRule(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save split rule.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "saveSplitRule"),
    },
  );

  const createPaymentLinkMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createPaymentLink>[0]) => {
      const res = await api.createPaymentLink(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not create payment link.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "createPaymentLink"),
    },
  );

  const deletePaymentLinkMutation = useAsyncMutation(
    async (slug: string) => {
      const next = await api.deletePaymentLink(slug);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not delete payment link.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "deletePaymentLink"),
    },
  );

  const simulateTransferMutation = useAsyncMutation(
    async (orderCode: string, amountNaira: number) => {
      const res = await api.simulateTransfer(orderCode, amountNaira);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not simulate bank transfer.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "simulateTransfer"),
    },
  );

  return {
    linkBankAccount: linkBankAccountMutation.run,
    linkingBankAccount: linkBankAccountMutation.loading,
    withdrawFunds: withdrawFundsMutation.run,
    withdrawingFunds: withdrawFundsMutation.loading,
    requestOtp: requestOtpMutation.run,
    requestingOtp: requestOtpMutation.loading,
    requestBankChange: requestBankChangeMutation.run,
    requestingBankChange: requestBankChangeMutation.loading,
    applyPendingBankUpdate: applyPendingBankUpdateMutation.run,
    applyingPendingBankUpdate: applyPendingBankUpdateMutation.loading,
    emergencyFreezeStore: emergencyFreezeStoreMutation.run,
    freezingStore: emergencyFreezeStoreMutation.loading,
    saveSplitRule: saveSplitRuleMutation.run,
    savingSplitRule: saveSplitRuleMutation.loading,
    createPaymentLink: createPaymentLinkMutation.run,
    creatingPaymentLink: createPaymentLinkMutation.loading,
    deletePaymentLink: deletePaymentLinkMutation.run,
    deletingPaymentLink: deletePaymentLinkMutation.loading,
    simulateTransfer: simulateTransferMutation.run,
    simulatingTransfer: simulateTransferMutation.loading,
  };
}
