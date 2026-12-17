"use client";

import { useMemo } from "react";
import { api, buildStorefrontUrl } from "@/lib/api";
import { notify } from "@/components/utility/feedback-provider";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import { useMediaUpload } from "@/hooks/use-media-upload";
import {
  fileToDataUrl,
  sanitizeMarketingOverview,
  type LeadSubmissionStatus,
  type MarketingOverviewData,
  type MarketingToggleKind,
  type MarketingViewProps,
} from "@/lib/marketing/marketing-helpers";

export function useMarketingState({
  vendor,
  products,
  activeWorkspace = "growth",
}: Pick<MarketingViewProps, "vendor" | "products" | "activeWorkspace">) {
  const overviewQuery = useAsyncQuery<MarketingOverviewData>([vendor.id], {
    fetcher: async (signal) => {
      const res = await api.getMarketingOverview(signal);
      return sanitizeMarketingOverview(res);
    },
    onError: (err) => {
      notify.error(err.message || "Could not load Marketing & Funnels.");
    },
  });

  const refetch = overviewQuery.refetch;

  // Funnel mutations
  const saveUpsellMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingUpsell>[0]) => {
      await api.saveMarketingUpsell(input);
      notify.success("Upsell / Order Bump published to your storefront!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save upsell." },
  );

  const deleteUpsellMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingUpsell(id);
      notify.success("Upsell deleted.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete upsell." },
  );

  const saveComboMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingCombo>[0]) => {
      await api.saveMarketingCombo(input);
      notify.success("Product Combo / Bundle published!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save combo." },
  );

  const deleteComboMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingCombo(id);
      notify.success("Combo deleted.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete combo." },
  );

  const saveQtyDiscountMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketingQuantityDiscount>[0]) => {
      await api.saveMarketingQuantityDiscount(input);
      notify.success("Automatic Quantity Discount activated!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save discount rule." },
  );

  const deleteQtyDiscountMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingQuantityDiscount(id);
      notify.success("Discount rule removed.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete discount rule." },
  );

  // Lead form & submission mutations
  const saveLeadFormMutation = useAsyncMutation(
    async (
      input: Parameters<typeof api.saveMarketingLeadForm>[0],
      isEditing: boolean,
    ) => {
      await api.saveMarketingLeadForm(input);
      notify.success(
        isEditing ? "Lead form updated!" : "Lead capture form published!",
      );
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save form." },
  );

  const deleteLeadFormMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingLeadForm(id);
      notify.success("Form deleted.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete form." },
  );

  const updateSubmissionStatusMutation = useAsyncMutation(
    async (id: string, status: LeadSubmissionStatus) => {
      await api.updateMarketingSubmissionStatus(id, status);
      notify.success("Lead status updated.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not update submission status." },
  );

  // Banner & Popup mutations
  const saveBannerMutation = useAsyncMutation(
    async (
      input: Parameters<typeof api.saveMarketingBanner>[0],
      isEditing: boolean,
    ) => {
      await api.saveMarketingBanner(input);
      notify.success(isEditing ? "Banner updated!" : "New banner created!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save banner." },
  );

  const deleteBannerMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingBanner(id);
      notify.success("Banner deleted.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete banner." },
  );

  const savePopupMutation = useAsyncMutation(
    async (
      input: Parameters<typeof api.saveMarketingPopup>[0],
      isEditing: boolean,
    ) => {
      await api.saveMarketingPopup(input);
      notify.success(
        isEditing ? "Popup updated!" : "New popup campaign created!",
      );
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save popup." },
  );

  const deletePopupMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingPopup(id);
      notify.success("Popup deleted.");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete popup." },
  );

  const { processFile: processMediaFile } = useMediaUpload();

  const uploadPopupImageMutation = useAsyncMutation(
    async (file: File): Promise<string> => {
      if (!file.type.startsWith("image/")) {
        throw new Error("Please select an image file (JPG, PNG, or WebP).");
      }
      const result = await processMediaFile(file, { uploadToServer: true });
      if (!result?.uploadedUrl) {
        throw new Error("Image upload failed.");
      }
      notify.success("Popup image uploaded!");
      return result.uploadedUrl;
    },
    { fallbackErrorMessage: "Image upload failed." },
  );

  // Newsletter & Broadcast mutations
  const addSubscriberMutation = useAsyncMutation(
    async (input: Parameters<typeof api.addMarketingSubscriber>[0]) => {
      await api.addMarketingSubscriber(input);
      notify.success("Subscriber added!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not add subscriber." },
  );

  const removeSubscriberMutation = useAsyncMutation(
    async (id: string) => {
      await api.removeMarketingSubscriber(id);
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not remove subscriber." },
  );

  const sendBroadcastMutation = useAsyncMutation(
    async (input: Parameters<typeof api.sendMarketingBroadcast>[0]) => {
      const out = await api.sendMarketingBroadcast(input);
      notify.success(
        `Broadcast sent to ${out.sentCount} subscribers (${out.deliveryMode === "RESEND_LIVE" ? "Live Email" : "Logged"}).`,
      );
      await refetch();
      return out;
    },
    { fallbackErrorMessage: "Broadcast failed." },
  );

  // Campaign UTM mutations
  const createCampaignMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createMarketingCampaign>[0]) => {
      await api.createMarketingCampaign(input);
      notify.success("Campaign UTM tracking link created!");
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not create campaign link." },
  );

  const deleteCampaignMutation = useAsyncMutation(
    async (id: string) => {
      await api.deleteMarketingCampaign(id);
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete campaign." },
  );

  // Shared active/pause toggle
  const toggleItemMutation = useAsyncMutation(
    async (
      kind: MarketingToggleKind,
      id: string,
      nextActive: boolean,
      label: string,
    ) => {
      await api.toggleMarketingItem(kind, id, nextActive);
      notify.success(`${label} ${nextActive ? "activated" : "paused"}!`);
      await refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not update item status." },
  );

  const busy =
    saveUpsellMutation.loading ||
    deleteUpsellMutation.loading ||
    saveComboMutation.loading ||
    deleteComboMutation.loading ||
    saveQtyDiscountMutation.loading ||
    deleteQtyDiscountMutation.loading ||
    saveLeadFormMutation.loading ||
    deleteLeadFormMutation.loading ||
    updateSubmissionStatusMutation.loading ||
    saveBannerMutation.loading ||
    deleteBannerMutation.loading ||
    savePopupMutation.loading ||
    deletePopupMutation.loading ||
    addSubscriberMutation.loading ||
    removeSubscriberMutation.loading ||
    sendBroadcastMutation.loading ||
    createCampaignMutation.loading ||
    deleteCampaignMutation.loading ||
    toggleItemMutation.loading;

  const isResellerTier = activeWorkspace === "reseller";
  const storefrontBaseUrl = useMemo(
    () => buildStorefrontUrl(vendor.slug).replace(/\/+$/, ""),
    [vendor.slug],
  );
  const categories = useMemo(
    () => Array.from(new Set(products?.map((p) => p.category).filter(Boolean))),
    [products],
  );

  const marketing = overviewQuery.data?.marketing;
  const subscribers = marketing?.subscribers ?? [];
  const allTags = useMemo(
    () => Array.from(new Set(subscribers.flatMap((s) => s.tags))),
    [subscribers],
  );

  return {
    data: overviewQuery.data ?? null,
    loading: overviewQuery.loading && !overviewQuery.data,
    error: overviewQuery.error,
    busy,
    uploadingPopupImg: uploadPopupImageMutation.loading,
    refetch,

    // Derived collections
    subscribers,
    allTags,
    forms: marketing?.forms ?? [],
    submissions: marketing?.submissions ?? [],
    campaigns: marketing?.campaigns ?? [],
    upsells: marketing?.upsells ?? [],
    combos: marketing?.combos ?? [],
    quantityDiscounts: marketing?.quantityDiscounts ?? [],
    banners: marketing?.banners ?? [],
    popups: marketing?.popups ?? [],
    broadcasts: marketing?.broadcasts ?? [],
    announcementBar: marketing?.announcementBar,
    welcomePopup: marketing?.welcomePopup,
    abandonedOrders: overviewQuery.data?.abandonedOrders ?? [],
    segments: overviewQuery.data?.segments,
    categories,
    storefrontBaseUrl,
    isResellerTier,

    // Actions
    saveUpsell: saveUpsellMutation.run,
    deleteUpsell: deleteUpsellMutation.run,
    saveCombo: saveComboMutation.run,
    deleteCombo: deleteComboMutation.run,
    saveQtyDiscount: saveQtyDiscountMutation.run,
    deleteQtyDiscount: deleteQtyDiscountMutation.run,
    saveLeadForm: saveLeadFormMutation.run,
    deleteLeadForm: deleteLeadFormMutation.run,
    updateSubmissionStatus: updateSubmissionStatusMutation.run,
    saveBanner: saveBannerMutation.run,
    deleteBanner: deleteBannerMutation.run,
    savePopup: savePopupMutation.run,
    deletePopup: deletePopupMutation.run,
    uploadPopupImage: uploadPopupImageMutation.run,
    addSubscriber: addSubscriberMutation.run,
    removeSubscriber: removeSubscriberMutation.run,
    sendBroadcast: sendBroadcastMutation.run,
    createCampaign: createCampaignMutation.run,
    deleteCampaign: deleteCampaignMutation.run,
    toggleItem: toggleItemMutation.run,
  };
}

export type MarketingState = ReturnType<typeof useMarketingState>;
