"use client";

import { useCallback, useMemo } from "react";
import { buildStorefrontUrl } from "@/lib/api";
import { notify } from "@/components/utility/feedback-provider";
import { useAsyncMutation } from "@/hooks/use-async";
import { useMediaUpload } from "@/hooks/use-media-upload";
import { useMarketingCrm } from "@/hooks/use-marketing-crm";
import type {
  LeadSubmissionStatus,
  MarketingToggleKind,
  MarketingViewProps,
} from "@/lib/marketing/marketing-helpers";

export function useMarketingState({
  vendor,
  products,
  activeWorkspace = "growth",
}: Pick<MarketingViewProps, "vendor" | "products" | "activeWorkspace">) {
  const {
    overview,
    loadingOverview,
    overviewError,
    refetchOverview: refetch,
    marketingBusy: busy,
    saveMarketingUpsell,
    deleteMarketingUpsell,
    saveMarketingCombo,
    deleteMarketingCombo,
    saveMarketingQuantityDiscount,
    deleteMarketingQuantityDiscount,
    saveMarketingLeadForm,
    deleteMarketingLeadForm,
    updateMarketingSubmissionStatus,
    saveMarketingBanner,
    deleteMarketingBanner,
    saveMarketingPopup,
    deleteMarketingPopup,
    addMarketingSubscriber,
    removeMarketingSubscriber,
    sendMarketingBroadcast,
    createMarketingCampaign,
    deleteMarketingCampaign,
    toggleMarketingItem,
  } = useMarketingCrm({
    enableOverview: true,
    overviewKey: [vendor.id],
    onOverviewError: (err) => {
      notify.error(err.message || "Could not load Marketing & Funnels.");
    },
  });

  // Funnel actions
  const saveUpsell = useCallback(
    async (input: Parameters<typeof saveMarketingUpsell>[0]) => {
      const res = await saveMarketingUpsell(input);
      if (res === undefined) return undefined;
      notify.success("Upsell / Order Bump published to your storefront!");
      await refetch();
      return true;
    },
    [saveMarketingUpsell, refetch],
  );

  const deleteUpsell = useCallback(
    async (id: string) => {
      const res = await deleteMarketingUpsell(id);
      if (res === undefined) return undefined;
      notify.success("Upsell deleted.");
      await refetch();
      return true;
    },
    [deleteMarketingUpsell, refetch],
  );

  const saveCombo = useCallback(
    async (input: Parameters<typeof saveMarketingCombo>[0]) => {
      const res = await saveMarketingCombo(input);
      if (res === undefined) return undefined;
      notify.success("Product Combo / Bundle published!");
      await refetch();
      return true;
    },
    [saveMarketingCombo, refetch],
  );

  const deleteCombo = useCallback(
    async (id: string) => {
      const res = await deleteMarketingCombo(id);
      if (res === undefined) return undefined;
      notify.success("Combo deleted.");
      await refetch();
      return true;
    },
    [deleteMarketingCombo, refetch],
  );

  const saveQtyDiscount = useCallback(
    async (input: Parameters<typeof saveMarketingQuantityDiscount>[0]) => {
      const res = await saveMarketingQuantityDiscount(input);
      if (res === undefined) return undefined;
      notify.success("Automatic Quantity Discount activated!");
      await refetch();
      return true;
    },
    [saveMarketingQuantityDiscount, refetch],
  );

  const deleteQtyDiscount = useCallback(
    async (id: string) => {
      const res = await deleteMarketingQuantityDiscount(id);
      if (res === undefined) return undefined;
      notify.success("Discount rule removed.");
      await refetch();
      return true;
    },
    [deleteMarketingQuantityDiscount, refetch],
  );

  // Lead form & submission actions
  const saveLeadForm = useCallback(
    async (
      input: Parameters<typeof saveMarketingLeadForm>[0],
      isEditing: boolean,
    ) => {
      const res = await saveMarketingLeadForm(input);
      if (res === undefined) return undefined;
      notify.success(
        isEditing ? "Lead form updated!" : "Lead capture form published!",
      );
      await refetch();
      return true;
    },
    [saveMarketingLeadForm, refetch],
  );

  const deleteLeadForm = useCallback(
    async (id: string) => {
      const res = await deleteMarketingLeadForm(id);
      if (res === undefined) return undefined;
      notify.success("Form deleted.");
      await refetch();
      return true;
    },
    [deleteMarketingLeadForm, refetch],
  );

  const updateSubmissionStatus = useCallback(
    async (id: string, status: LeadSubmissionStatus) => {
      const res = await updateMarketingSubmissionStatus(id, status);
      if (res === undefined) return undefined;
      notify.success("Lead status updated.");
      await refetch();
      return true;
    },
    [updateMarketingSubmissionStatus, refetch],
  );

  // Banner & Popup actions
  const saveBanner = useCallback(
    async (
      input: Parameters<typeof saveMarketingBanner>[0],
      isEditing: boolean,
    ) => {
      const res = await saveMarketingBanner(input);
      if (res === undefined) return undefined;
      notify.success(isEditing ? "Banner updated!" : "New banner created!");
      await refetch();
      return true;
    },
    [saveMarketingBanner, refetch],
  );

  const deleteBanner = useCallback(
    async (id: string) => {
      const res = await deleteMarketingBanner(id);
      if (res === undefined) return undefined;
      notify.success("Banner deleted.");
      await refetch();
      return true;
    },
    [deleteMarketingBanner, refetch],
  );

  const savePopup = useCallback(
    async (
      input: Parameters<typeof saveMarketingPopup>[0],
      isEditing: boolean,
    ) => {
      const res = await saveMarketingPopup(input);
      if (res === undefined) return undefined;
      notify.success(
        isEditing ? "Popup updated!" : "New popup campaign created!",
      );
      await refetch();
      return true;
    },
    [saveMarketingPopup, refetch],
  );

  const deletePopup = useCallback(
    async (id: string) => {
      const res = await deleteMarketingPopup(id);
      if (res === undefined) return undefined;
      notify.success("Popup deleted.");
      await refetch();
      return true;
    },
    [deleteMarketingPopup, refetch],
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

  // Newsletter & Broadcast actions
  const addSubscriber = useCallback(
    async (input: Parameters<typeof addMarketingSubscriber>[0]) => {
      const res = await addMarketingSubscriber(input);
      if (res === undefined) return undefined;
      notify.success("Subscriber added!");
      await refetch();
      return true;
    },
    [addMarketingSubscriber, refetch],
  );

  const removeSubscriber = useCallback(
    async (id: string) => {
      const res = await removeMarketingSubscriber(id);
      if (res === undefined) return undefined;
      await refetch();
      return true;
    },
    [removeMarketingSubscriber, refetch],
  );

  const sendBroadcast = useCallback(
    async (input: Parameters<typeof sendMarketingBroadcast>[0]) => {
      const out = await sendMarketingBroadcast(input);
      if (!out) return undefined;
      notify.success(
        `Broadcast sent to ${out.sentCount} subscribers (${out.deliveryMode === "RESEND_LIVE" ? "Live Email" : "Logged"}).`,
      );
      await refetch();
      return out;
    },
    [sendMarketingBroadcast, refetch],
  );

  // Campaign UTM actions
  const createCampaign = useCallback(
    async (input: Parameters<typeof createMarketingCampaign>[0]) => {
      const res = await createMarketingCampaign(input);
      if (res === undefined) return undefined;
      notify.success("Campaign UTM tracking link created!");
      await refetch();
      return true;
    },
    [createMarketingCampaign, refetch],
  );

  const deleteCampaign = useCallback(
    async (id: string) => {
      const res = await deleteMarketingCampaign(id);
      if (res === undefined) return undefined;
      await refetch();
      return true;
    },
    [deleteMarketingCampaign, refetch],
  );

  // Shared active/pause toggle
  const toggleItem = useCallback(
    async (
      kind: MarketingToggleKind,
      id: string,
      nextActive: boolean,
      label: string,
    ) => {
      const res = await toggleMarketingItem(kind, id, nextActive);
      if (res === undefined) return undefined;
      notify.success(`${label} ${nextActive ? "activated" : "paused"}!`);
      await refetch();
      return true;
    },
    [toggleMarketingItem, refetch],
  );

  const isResellerTier = activeWorkspace === "reseller";
  const storefrontBaseUrl = useMemo(
    () => buildStorefrontUrl(vendor.slug).replace(/\/+$/, ""),
    [vendor.slug],
  );
  const categories = useMemo(
    () => Array.from(new Set(products?.map((p) => p.category).filter(Boolean))),
    [products],
  );

  const marketing = overview?.marketing;
  const subscribers = marketing?.subscribers ?? [];
  const allTags = useMemo(
    () => Array.from(new Set(subscribers.flatMap((s) => s.tags))),
    [subscribers],
  );

  return {
    data: overview,
    loading: loadingOverview && !overview,
    error: overviewError,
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
    abandonedOrders: overview?.abandonedOrders ?? [],
    segments: overview?.segments,
    categories,
    storefrontBaseUrl,
    isResellerTier,

    // Actions
    saveUpsell,
    deleteUpsell,
    saveCombo,
    deleteCombo,
    saveQtyDiscount,
    deleteQtyDiscount,
    saveLeadForm,
    deleteLeadForm,
    updateSubmissionStatus,
    saveBanner,
    deleteBanner,
    savePopup,
    deletePopup,
    uploadPopupImage: uploadPopupImageMutation.run,
    addSubscriber,
    removeSubscriber,
    sendBroadcast,
    createCampaign,
    deleteCampaign,
    toggleItem,
  };
}

export type MarketingState = ReturnType<typeof useMarketingState>;
