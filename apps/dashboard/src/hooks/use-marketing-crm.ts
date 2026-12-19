"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import {
  sanitizeMarketingOverview,
  type LeadSubmissionStatus,
  type MarketingOverviewData,
  type MarketingToggleKind,
} from "@/lib/marketing/marketing-helpers";
import type { VendorState } from "@/lib/types";

export interface UseMarketingCrmOptions {
  /** Enable automatic fetching of the marketing overview query. Defaults to false. */
  enableOverview?: boolean;
  /** Dependency key for the marketing overview query (e.g. `[vendor.id]`). */
  overviewKey?: unknown[];
  /** Called when the marketing overview query fails. */
  onOverviewError?: (error: Error) => void;
  /** Called whenever a CRM / WhatsApp mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** When true, mutations suppress default error toasts so callers can handle errors inline. */
  silentError?: boolean;
}

/**
 * Shared hook centralizing all Marketing, CRM, Voice Note, and WhatsApp
 * simulator API operations across `useMarketingState`, `useCustomersState`,
 * `ChatDrawer`, and `Dashboard`.
 */
export function useMarketingCrm(options: UseMarketingCrmOptions = {}) {
  const {
    enableOverview = false,
    overviewKey = ["marketing-overview"],
    onOverviewError,
    onStateChange,
    silentError = false,
  } = options;

  const notifyOnError = !silentError;
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  // ── Marketing Overview Query ───────────────────────────────────────────────

  const overviewQuery = useAsyncQuery<MarketingOverviewData>(overviewKey, {
    enabled: enableOverview,
    fetcher: async (signal) => {
      const res = await api.getMarketingOverview(signal);
      return sanitizeMarketingOverview(res);
    },
    onError: onOverviewError,
  });

  // ── Funnel Mutations ───────────────────────────────────────────────────────

  const saveUpsellMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingUpsell>[0]) =>
      api.saveMarketingUpsell(input),
    { fallbackErrorMessage: "Could not save upsell.", notifyOnError },
  );

  const deleteUpsellMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingUpsell(id),
    { fallbackErrorMessage: "Could not delete upsell.", notifyOnError },
  );

  const saveComboMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingCombo>[0]) =>
      api.saveMarketingCombo(input),
    { fallbackErrorMessage: "Could not save combo.", notifyOnError },
  );

  const deleteComboMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingCombo(id),
    { fallbackErrorMessage: "Could not delete combo.", notifyOnError },
  );

  const saveQuantityDiscountMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingQuantityDiscount>[0]) =>
      api.saveMarketingQuantityDiscount(input),
    { fallbackErrorMessage: "Could not save discount rule.", notifyOnError },
  );

  const deleteQuantityDiscountMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingQuantityDiscount(id),
    { fallbackErrorMessage: "Could not delete discount rule.", notifyOnError },
  );

  // ── Lead Form & Submission Mutations ───────────────────────────────────────

  const saveLeadFormMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingLeadForm>[0]) =>
      api.saveMarketingLeadForm(input),
    { fallbackErrorMessage: "Could not save form.", notifyOnError },
  );

  const deleteLeadFormMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingLeadForm(id),
    { fallbackErrorMessage: "Could not delete form.", notifyOnError },
  );

  const updateSubmissionStatusMutation = useAsyncMutation(
    async (id: string, status: LeadSubmissionStatus) =>
      api.updateMarketingSubmissionStatus(id, status),
    { fallbackErrorMessage: "Could not update submission status.", notifyOnError },
  );

  // ── Banner & Popup Mutations ───────────────────────────────────────────────

  const saveBannerMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingBanner>[0]) =>
      api.saveMarketingBanner(input),
    { fallbackErrorMessage: "Could not save banner.", notifyOnError },
  );

  const deleteBannerMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingBanner(id),
    { fallbackErrorMessage: "Could not delete banner.", notifyOnError },
  );

  const savePopupMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingPopup>[0]) =>
      api.saveMarketingPopup(input),
    { fallbackErrorMessage: "Could not save popup.", notifyOnError },
  );

  const deletePopupMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingPopup(id),
    { fallbackErrorMessage: "Could not delete popup.", notifyOnError },
  );

  const saveBarAndPopupMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingBarAndPopup>[0]) =>
      api.saveMarketingBarAndPopup(input),
    { fallbackErrorMessage: "Could not save bar & popup settings.", notifyOnError },
  );

  // ── Newsletter & Broadcast Mutations ───────────────────────────────────────

  const addSubscriberMutation = useAsyncMutation(
    async (input: Parameters<typeof api.addMarketingSubscriber>[0]) =>
      api.addMarketingSubscriber(input),
    { fallbackErrorMessage: "Could not add subscriber.", notifyOnError },
  );

  const removeSubscriberMutation = useAsyncMutation(
    async (id: string) => api.removeMarketingSubscriber(id),
    { fallbackErrorMessage: "Could not remove subscriber.", notifyOnError },
  );

  const sendMarketingBroadcastMutation = useAsyncMutation(
    async (input: Parameters<typeof api.sendMarketingBroadcast>[0]) =>
      api.sendMarketingBroadcast(input),
    { fallbackErrorMessage: "Broadcast failed.", notifyOnError },
  );

  // ── Campaign UTM & Toggle Mutations ────────────────────────────────────────

  const createCampaignMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createMarketingCampaign>[0]) =>
      api.createMarketingCampaign(input),
    { fallbackErrorMessage: "Could not create campaign link.", notifyOnError },
  );

  const deleteCampaignMutation = useAsyncMutation(
    async (id: string) => api.deleteMarketingCampaign(id),
    { fallbackErrorMessage: "Could not delete campaign.", notifyOnError },
  );

  const toggleItemMutation = useAsyncMutation(
    async (kind: MarketingToggleKind, id: string, active: boolean) =>
      api.toggleMarketingItem(kind, id, active),
    { fallbackErrorMessage: "Could not update item status.", notifyOnError },
  );

  // ── Customers CRM Mutations ────────────────────────────────────────────────

  const upsertCustomerMutation = useAsyncMutation(
    async (input: Parameters<typeof api.upsertCustomer>[0]) => {
      const res = await api.upsertCustomer(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save customer. Please try again.",
      notifyOnError,
    },
  );

  const sendCustomerBroadcastMutation = useAsyncMutation(
    async (input: Parameters<typeof api.sendCustomerBroadcast>[0]) => {
      const res = await api.sendCustomerBroadcast(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not dispatch broadcast. Please try again.",
      notifyOnError,
    },
  );

  // ── Voice Note & WhatsApp Simulator Mutations ──────────────────────────────

  const sendVoiceNoteMutation = useAsyncMutation(
    async (input: Parameters<typeof api.sendVoiceNote>[0]) =>
      api.sendVoiceNote(input),
    {
      fallbackErrorMessage: "Failed to process voice note.",
      notifyOnError,
    },
  );

  const simulateWhatsAppMutation = useAsyncMutation(
    async (input: Parameters<typeof api.simulateWhatsApp>[0]) => {
      const res = await api.simulateWhatsApp(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not simulate WhatsApp message.",
      notifyOnError,
    },
  );

  const marketingBusy =
    saveUpsellMutation.loading ||
    deleteUpsellMutation.loading ||
    saveComboMutation.loading ||
    deleteComboMutation.loading ||
    saveQuantityDiscountMutation.loading ||
    deleteQuantityDiscountMutation.loading ||
    saveLeadFormMutation.loading ||
    deleteLeadFormMutation.loading ||
    updateSubmissionStatusMutation.loading ||
    saveBannerMutation.loading ||
    deleteBannerMutation.loading ||
    savePopupMutation.loading ||
    deletePopupMutation.loading ||
    saveBarAndPopupMutation.loading ||
    addSubscriberMutation.loading ||
    removeSubscriberMutation.loading ||
    sendMarketingBroadcastMutation.loading ||
    createCampaignMutation.loading ||
    deleteCampaignMutation.loading ||
    toggleItemMutation.loading;

  return {
    // Overview query
    overview: overviewQuery.data ?? null,
    loadingOverview: overviewQuery.loading,
    overviewError: overviewQuery.error,
    refetchOverview: overviewQuery.refetch,

    // Marketing actions
    saveMarketingUpsell: saveUpsellMutation.run,
    deleteMarketingUpsell: deleteUpsellMutation.run,
    saveMarketingCombo: saveComboMutation.run,
    deleteMarketingCombo: deleteComboMutation.run,
    saveMarketingQuantityDiscount: saveQuantityDiscountMutation.run,
    deleteMarketingQuantityDiscount: deleteQuantityDiscountMutation.run,
    saveMarketingLeadForm: saveLeadFormMutation.run,
    deleteMarketingLeadForm: deleteLeadFormMutation.run,
    updateMarketingSubmissionStatus: updateSubmissionStatusMutation.run,
    saveMarketingBanner: saveBannerMutation.run,
    deleteMarketingBanner: deleteBannerMutation.run,
    saveMarketingPopup: savePopupMutation.run,
    deleteMarketingPopup: deletePopupMutation.run,
    saveMarketingBarAndPopup: saveBarAndPopupMutation.run,
    addMarketingSubscriber: addSubscriberMutation.run,
    removeMarketingSubscriber: removeSubscriberMutation.run,
    sendMarketingBroadcast: sendMarketingBroadcastMutation.run,
    createMarketingCampaign: createCampaignMutation.run,
    deleteMarketingCampaign: deleteCampaignMutation.run,
    toggleMarketingItem: toggleItemMutation.run,
    marketingBusy,

    // CRM & Messaging actions
    upsertCustomer: upsertCustomerMutation.run,
    upsertingCustomer: upsertCustomerMutation.loading,
    sendCustomerBroadcast: sendCustomerBroadcastMutation.run,
    sendingCustomerBroadcast: sendCustomerBroadcastMutation.loading,
    sendVoiceNote: sendVoiceNoteMutation.run,
    sendingVoiceNote: sendVoiceNoteMutation.loading,
    simulateWhatsApp: simulateWhatsAppMutation.run,
    simulatingWhatsApp: simulateWhatsAppMutation.loading,
  };
}
