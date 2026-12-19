"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export type TeamAndSecurityAction =
  | "saveTeamMember"
  | "deleteTeamMember"
  | "updateProfile"
  | "updateSettings"
  | "addShippingZone"
  | "deleteShippingZone"
  | "validateShipbubblePickupAddress"
  | "updateShipbubbleConfig"
  | "getShipbubbleCouriers"
  | "updateFeatureFlags"
  | "updateSocialChannels"
  | "updateSecureSettings"
  | "syncSocialAccount"
  | "setupTransactionPin"
  | "verifyOtp"
  | "setupGoogleAuthenticator"
  | "verifyGoogleAuthenticator"
  | "getSecurityPinStatus"
  | "createSecurityPin"
  | "activateSecurityPin"
  | "deactivateSecurityPin"
  | "changeSecurityPin"
  | "requestSecurityPinResetOtp"
  | "verifySecurityPinResetChannel"
  | "confirmSecurityPinReset";

export interface UseTeamAndSecurityOptions {
  /** Called whenever a mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Optional error callback receiving the thrown Error and action name. */
  onError?: (error: Error, action: TeamAndSecurityAction) => void;
}

/**
 * Shared hook centralizing team management, vendor profile/settings,
 * shipping zones & Shipbubble configuration, feature flags, social channel
 * sync, 2FA/OTP, Google Authenticator, and 6-digit Security PIN APIs.
 */
export function useTeamAndSecurity(options: UseTeamAndSecurityOptions = {}) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  // ── Team ───────────────────────────────────────────────────────────────────

  const saveTeamMemberMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveTeamMember>[0]) => {
      const res = await api.saveTeamMember(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save team member.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "saveTeamMember"),
    },
  );

  const deleteTeamMemberMutation = useAsyncMutation(
    async (idOrEmail: string) => {
      const next = await api.deleteTeamMember(idOrEmail);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not delete team member.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "deleteTeamMember"),
    },
  );

  // ── Profile & Store Settings ───────────────────────────────────────────────

  const updateProfileMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateProfile>[0]) => {
      const next = await api.updateProfile(input);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not update profile.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateProfile"),
    },
  );

  const updateSettingsMutation = useAsyncMutation(
    async (settings: Parameters<typeof api.updateSettings>[0]) => {
      const next = await api.updateSettings(settings);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not update store settings.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateSettings"),
    },
  );

  const updateSecureSettingsMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateSecureSettings>[0]) => {
      const res = await api.updateSecureSettings(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not update secure settings.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateSecureSettings"),
    },
  );

  // ── Shipping Zones & Shipbubble ────────────────────────────────────────────

  const addShippingZoneMutation = useAsyncMutation(
    async (name: string, feeNaira: number) => {
      const next = await api.addShippingZone(name, feeNaira);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not add shipping zone.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "addShippingZone"),
    },
  );

  const deleteShippingZoneMutation = useAsyncMutation(
    async (code: number) => {
      const next = await api.deleteShippingZone(code);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not delete shipping zone.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "deleteShippingZone"),
    },
  );

  const validateShipbubblePickupAddressMutation = useAsyncMutation(
    async (address: string) => api.validateShipbubblePickupAddress(address),
    {
      fallbackErrorMessage: "Could not validate pickup address.",
      notifyOnError,
      onError: (err) =>
        onErrorRef.current?.(err, "validateShipbubblePickupAddress"),
    },
  );

  const updateShipbubbleConfigMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateShipbubbleConfig>[0]) => {
      const res = await api.updateShipbubbleConfig(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save Shipbubble configuration.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateShipbubbleConfig"),
    },
  );

  const getShipbubbleCouriersMutation = useAsyncMutation(
    async () => api.getShipbubbleCouriers(),
    {
      fallbackErrorMessage: "Could not load Shipbubble couriers.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "getShipbubbleCouriers"),
    },
  );

  // ── Feature Flags & Social Channels ────────────────────────────────────────

  const updateFeatureFlagsMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateFeatureFlags>[0]) => {
      const res = await api.updateFeatureFlags(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not update feature flags.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateFeatureFlags"),
    },
  );

  const updateSocialChannelsMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateSocialChannels>[0]) => {
      const next = await api.updateSocialChannels(input);
      if (next) onStateChangeRef.current?.(next);
      return next;
    },
    {
      fallbackErrorMessage: "Could not update social channels.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "updateSocialChannels"),
    },
  );

  const syncSocialAccountMutation = useAsyncMutation(
    async (input: Parameters<typeof api.syncSocialAccount>[0]) =>
      api.syncSocialAccount(input),
    {
      fallbackErrorMessage: "Could not sync social account.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "syncSocialAccount"),
    },
  );

  // ── 2FA, OTP & Google Authenticator ────────────────────────────────────────

  const setupTransactionPinMutation = useAsyncMutation(
    async (input: Parameters<typeof api.setupTransactionPin>[0]) =>
      api.setupTransactionPin(input),
    {
      fallbackErrorMessage: "Could not save your 6-digit PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "setupTransactionPin"),
    },
  );

  const verifyOtpMutation = useAsyncMutation(
    async (input: Parameters<typeof api.verifyOtp>[0]) => api.verifyOtp(input),
    {
      fallbackErrorMessage: "Verification failed. Please check the code.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "verifyOtp"),
    },
  );

  const setupGoogleAuthenticatorMutation = useAsyncMutation(
    async (input: Parameters<typeof api.setupGoogleAuthenticator>[0]) =>
      api.setupGoogleAuthenticator(input),
    {
      fallbackErrorMessage: "Could not initialize Google Authenticator.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "setupGoogleAuthenticator"),
    },
  );

  const verifyGoogleAuthenticatorMutation = useAsyncMutation(
    async (input: Parameters<typeof api.verifyGoogleAuthenticator>[0]) =>
      api.verifyGoogleAuthenticator(input),
    {
      fallbackErrorMessage: "Invalid 6-digit authenticator code.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "verifyGoogleAuthenticator"),
    },
  );

  // ── 6-Digit Security PIN Lifecycle ─────────────────────────────────────────

  const getSecurityPinStatusMutation = useAsyncMutation(
    async () => api.getSecurityPinStatus(),
    {
      preventConcurrent: false,
      fallbackErrorMessage: "Could not load Security PIN status.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "getSecurityPinStatus"),
    },
  );

  const createSecurityPinMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createSecurityPin>[0]) =>
      api.createSecurityPin(input),
    {
      fallbackErrorMessage: "Could not create Security PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "createSecurityPin"),
    },
  );

  const activateSecurityPinMutation = useAsyncMutation(
    async (input: Parameters<typeof api.activateSecurityPin>[0]) =>
      api.activateSecurityPin(input),
    {
      fallbackErrorMessage: "Could not activate Security PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "activateSecurityPin"),
    },
  );

  const deactivateSecurityPinMutation = useAsyncMutation(
    async (input: Parameters<typeof api.deactivateSecurityPin>[0]) =>
      api.deactivateSecurityPin(input),
    {
      fallbackErrorMessage: "Could not deactivate Security PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "deactivateSecurityPin"),
    },
  );

  const changeSecurityPinMutation = useAsyncMutation(
    async (input: Parameters<typeof api.changeSecurityPin>[0]) =>
      api.changeSecurityPin(input),
    {
      fallbackErrorMessage: "Could not change Security PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "changeSecurityPin"),
    },
  );

  const requestSecurityPinResetOtpMutation = useAsyncMutation(
    async () => api.requestSecurityPinResetOtp(),
    {
      fallbackErrorMessage: "Could not send PIN reset verification codes.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "requestSecurityPinResetOtp"),
    },
  );

  const verifySecurityPinResetChannelMutation = useAsyncMutation(
    async (input: Parameters<typeof api.verifySecurityPinResetChannel>[0]) =>
      api.verifySecurityPinResetChannel(input),
    {
      fallbackErrorMessage: "Could not verify reset code.",
      notifyOnError,
      onError: (err) =>
        onErrorRef.current?.(err, "verifySecurityPinResetChannel"),
    },
  );

  const confirmSecurityPinResetMutation = useAsyncMutation(
    async (input: Parameters<typeof api.confirmSecurityPinReset>[0]) =>
      api.confirmSecurityPinReset(input),
    {
      fallbackErrorMessage: "Could not reset Security PIN.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err, "confirmSecurityPinReset"),
    },
  );

  return {
    // Team
    saveTeamMember: saveTeamMemberMutation.run,
    savingTeamMember: saveTeamMemberMutation.loading,
    deleteTeamMember: deleteTeamMemberMutation.run,
    deletingTeamMember: deleteTeamMemberMutation.loading,

    // Profile & Settings
    updateProfile: updateProfileMutation.run,
    updatingProfile: updateProfileMutation.loading,
    updateSettings: updateSettingsMutation.run,
    updatingSettings: updateSettingsMutation.loading,
    updateSecureSettings: updateSecureSettingsMutation.run,
    updatingSecureSettings: updateSecureSettingsMutation.loading,

    // Shipping & Shipbubble
    addShippingZone: addShippingZoneMutation.run,
    addingShippingZone: addShippingZoneMutation.loading,
    deleteShippingZone: deleteShippingZoneMutation.run,
    deletingShippingZone: deleteShippingZoneMutation.loading,
    validateShipbubblePickupAddress:
      validateShipbubblePickupAddressMutation.run,
    validatingShipbubblePickup: validateShipbubblePickupAddressMutation.loading,
    updateShipbubbleConfig: updateShipbubbleConfigMutation.run,
    updatingShipbubbleConfig: updateShipbubbleConfigMutation.loading,
    getShipbubbleCouriers: getShipbubbleCouriersMutation.run,
    loadingShipbubbleCouriers: getShipbubbleCouriersMutation.loading,

    // Feature Flags & Social
    updateFeatureFlags: updateFeatureFlagsMutation.run,
    updatingFeatureFlags: updateFeatureFlagsMutation.loading,
    updateSocialChannels: updateSocialChannelsMutation.run,
    updatingSocialChannels: updateSocialChannelsMutation.loading,
    syncSocialAccount: syncSocialAccountMutation.run,
    syncingSocialAccount: syncSocialAccountMutation.loading,

    // 2FA & Google Authenticator
    setupTransactionPin: setupTransactionPinMutation.run,
    settingUpTransactionPin: setupTransactionPinMutation.loading,
    verifyOtp: verifyOtpMutation.run,
    verifyingOtp: verifyOtpMutation.loading,
    setupGoogleAuthenticator: setupGoogleAuthenticatorMutation.run,
    settingUpGoogleAuthenticator: setupGoogleAuthenticatorMutation.loading,
    verifyGoogleAuthenticator: verifyGoogleAuthenticatorMutation.run,
    verifyingGoogleAuthenticator: verifyGoogleAuthenticatorMutation.loading,

    // Security PIN Lifecycle
    getSecurityPinStatus: getSecurityPinStatusMutation.run,
    loadingSecurityPinStatus: getSecurityPinStatusMutation.loading,
    createSecurityPin: createSecurityPinMutation.run,
    creatingSecurityPin: createSecurityPinMutation.loading,
    activateSecurityPin: activateSecurityPinMutation.run,
    activatingSecurityPin: activateSecurityPinMutation.loading,
    deactivateSecurityPin: deactivateSecurityPinMutation.run,
    deactivatingSecurityPin: deactivateSecurityPinMutation.loading,
    changeSecurityPin: changeSecurityPinMutation.run,
    changingSecurityPin: changeSecurityPinMutation.loading,
    requestSecurityPinResetOtp: requestSecurityPinResetOtpMutation.run,
    requestingSecurityPinResetOtp: requestSecurityPinResetOtpMutation.loading,
    verifySecurityPinResetChannel: verifySecurityPinResetChannelMutation.run,
    verifyingSecurityPinResetChannel:
      verifySecurityPinResetChannelMutation.loading,
    confirmSecurityPinReset: confirmSecurityPinResetMutation.run,
    confirmingSecurityPinReset: confirmSecurityPinResetMutation.loading,
  };
}
