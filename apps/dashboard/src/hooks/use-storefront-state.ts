"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildStorefrontUrl } from "@/lib/api";
import { isValidRecord } from "@/lib/api-guards";
import { useDashboardBootstrap } from "@/hooks/use-dashboard-bootstrap";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useProducts } from "@/hooks/use-products";
import { useStorefrontConfig } from "@/hooks/use-storefront-config";
import type { PlatformRole, VendorState } from "@/lib/types";
import {
  canUseFullWebsiteMode,
  getStorefrontPresetById,
  resolveVendorStorefrontConfig,
  STOREFRONT_PRESETS,
  type StorefrontActivePage,
  type StorefrontConfig,
  type StorefrontPresetDefinition,
  type StudioSectionId,
} from "@/lib/storefront-presets";
import {
  buildSectionTree,
  getDefaultSectionForPage,
  type MobileStudioPane,
  type StudioTab,
  type SyncState,
  type VendorCategoryOption,
  type ViewportMode,
} from "@/lib/storefront/storefront-helpers";

interface UseStorefrontStateParams {
  state: VendorState;
  activeWorkspace: PlatformRole;
  onStateChange: (nextState: VendorState) => void;
}

function sanitizeVendorCategories(raw: unknown): VendorCategoryOption[] {
  if (!isValidRecord(raw) || !Array.isArray(raw.categories)) return [];
  return raw.categories.filter(
    (item: unknown): item is VendorCategoryOption =>
      isValidRecord(item) &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.slug === "string"
  );
}

export function useStorefrontState({
  state,
  activeWorkspace,
  onStateChange,
}: UseStorefrontStateParams) {
  const isFullWebsiteEligible = canUseFullWebsiteMode(activeWorkspace);

  const [draftConfig, setDraftConfig] = useState<StorefrontConfig>(() =>
    resolveVendorStorefrontConfig(
      state.storefrontConfig ?? state.vendor.storefrontConfig,
      activeWorkspace,
      state.vendor.businessName
    )
  );

  const [studioTab, setStudioTab] = useState<StudioTab>("sections");
  const [activeSection, setActiveSection] = useState<StudioSectionId>("hero");
  const [activePreviewPage, setActivePreviewPage] = useState<StorefrontActivePage>(
    isFullWebsiteEligible ? "home" : "shop"
  );
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [mobileStudioPane, setMobileStudioPane] = useState<MobileStudioPane>("preview");
  const [previewFullWebsiteAsStarter, setPreviewFullWebsiteAsStarter] =
    useState(false);

  const isInitialMount = useRef(true);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const {
    syncState,
    saveStorefrontConfigMutation,
    scheduleAutoSave,
    cancelAutoSave,
  } = useStorefrontConfig({
    onStateChange: (next) => onStateChangeRef.current(next),
  });

  // Shared vendor categories query via useProducts
  const { categories: rawVendorCategories } = useProducts({
    fetchCategoriesOnMount: true,
    categoriesDeps: [state.vendor.id],
  });

  const vendorCategories: VendorCategoryOption[] = useMemo(
    () => sanitizeVendorCategories({ categories: rawVendorCategories }),
    [rawVendorCategories],
  );

  // Sync workspace mode eligibility when switching workspaces
  useEffect(() => {
    setDraftConfig((prev: StorefrontConfig) => {
      const nextEligible = canUseFullWebsiteMode(activeWorkspace);
      const currentPreset = getStorefrontPresetById(prev.presetId);
      if (!nextEligible && prev.mode === "FULL_WEBSITE") {
        const starterPreset =
          currentPreset.recommendedTier === "STARTER_RESELLER"
            ? currentPreset.config
            : getStorefrontPresetById("stuffsus-shop").config;
        setActivePreviewPage("shop");
        setActiveSection("shop-banner");
        return {
          ...starterPreset,
          mode: "STOREFRONT_ONLY",
        };
      }
      if (
        nextEligible &&
        prev.mode === "STOREFRONT_ONLY" &&
        currentPreset.recommendedTier === "STARTER_RESELLER"
      ) {
        const growthPreset = getStorefrontPresetById("jenahara-editorial").config;
        setActivePreviewPage("home");
        setActiveSection("hero");
        return {
          ...growthPreset,
          mode: "FULL_WEBSITE",
        };
      }
      return prev;
    });
  }, [activeWorkspace]);

  const effectivePreviewConfig = useMemo<StorefrontConfig>(
    () => ({
      ...draftConfig,
      mode: isFullWebsiteEligible
        ? draftConfig.mode
        : previewFullWebsiteAsStarter
          ? "FULL_WEBSITE"
          : "STOREFRONT_ONLY",
    }),
    [draftConfig, isFullWebsiteEligible, previewFullWebsiteAsStarter]
  );

  const clampPublishableConfig = useCallback(
    (config: StorefrontConfig): StorefrontConfig => {
      // Never persist a full-website mode for ineligible workspaces.
      if (!isFullWebsiteEligible) {
        return {
          ...config,
          mode: "STOREFRONT_ONLY",
        };
      }
      return config;
    },
    [isFullWebsiteEligible]
  );

  const { publish: publishRealtime } = useRealtimeSync();

  // Real-time BroadcastChannel + Debounced Backend Auto-Save so the Storefront App updates without reloading
  useEffect(() => {
    publishRealtime({
      type: "STOREFRONT_CONFIG_DRAFT",
      config: effectivePreviewConfig,
    });

    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Persist only the publishable (capability-clamped) config.
    scheduleAutoSave(clampPublishableConfig(draftConfig), activeWorkspace, 550);
    return () => cancelAutoSave();
  }, [
    draftConfig,
    activeWorkspace,
    effectivePreviewConfig,
    publishRealtime,
    scheduleAutoSave,
    cancelAutoSave,
    clampPublishableConfig,
  ]);

  const { refreshState } = useDashboardBootstrap({
    onStateLoaded: (latest) => {
      onStateChangeRef.current(latest);
    },
  });

  const tierParam = effectivePreviewConfig.mode === "FULL_WEBSITE" ? "GROWTH" : "STARTER";
  const standaloneStorefrontUrl = buildStorefrontUrl(
    state.vendor.slug || "store",
    `tier=${tierParam}`
  );


  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = getStorefrontPresetById(presetId);
      const isFullPreset = preset.recommendedTier === "GROWTH_PRO";

      // Resellers/dropshippers (and other ineligible workspaces) can only apply
      // storefront-only presets. Full-website presets are never written to draft.
      if (!isFullWebsiteEligible && isFullPreset) {
        setPreviewFullWebsiteAsStarter(false);
        setActivePreviewPage("shop");
        setActiveSection("shop-banner");
        return;
      }

      const nextMode = isFullWebsiteEligible ? preset.config.mode : "STOREFRONT_ONLY";
      setDraftConfig({
        ...preset.config,
        mode: nextMode,
      });
      setPreviewFullWebsiteAsStarter(false);
      setActivePreviewPage(nextMode === "FULL_WEBSITE" ? "home" : "shop");
      setActiveSection(nextMode === "FULL_WEBSITE" ? "hero" : "shop-banner");
    },
    [isFullWebsiteEligible]
  );

  const handleManualPublish = useCallback(async () => {
    await saveStorefrontConfigMutation.run(
      clampPublishableConfig(draftConfig),
      activeWorkspace
    );
  }, [saveStorefrontConfigMutation, draftConfig, activeWorkspace, clampPublishableConfig]);

  const handleOrderCompleted = useCallback(async () => {
    await refreshState();
  }, [refreshState]);

  const handleSelectPreviewPage = useCallback(
    (pg: StorefrontActivePage) => {
      setActivePreviewPage(pg);
      setStudioTab("sections");
      setActiveSection(getDefaultSectionForPage(pg, effectivePreviewConfig.mode));
    },
    [effectivePreviewConfig.mode]
  );

  const handleSelectSectionFromCanvas = useCallback((secId: StudioSectionId) => {
    setStudioTab("sections");
    setActiveSection(secId);
    setInspectorCollapsed(false);
    setMobileStudioPane("editor");
  }, []);

  const togglePreviewFullWebsiteAsStarter = useCallback(() => {
    setPreviewFullWebsiteAsStarter((prev) => {
      const next = !prev;
      setActivePreviewPage(next ? "home" : "shop");
      return next;
    });
  }, []);

  const starterPresets = useMemo(
    () =>
      STOREFRONT_PRESETS.filter(
        (p: StorefrontPresetDefinition) => p.recommendedTier === "STARTER_RESELLER"
      ),
    []
  );

  const growthProPresets = useMemo(
    () =>
      STOREFRONT_PRESETS.filter(
        (p: StorefrontPresetDefinition) => p.recommendedTier === "GROWTH_PRO"
      ),
    []
  );

  const sectionTree = useMemo(
    () =>
      buildSectionTree(draftConfig, effectivePreviewConfig.mode).filter((sec) =>
        sec.pages.includes(activePreviewPage)
      ),
    [draftConfig, effectivePreviewConfig.mode, activePreviewPage]
  );

  return {
    isFullWebsiteEligible,
    draftConfig,
    setDraftConfig,
    effectivePreviewConfig,
    studioTab,
    setStudioTab,
    activeSection,
    setActiveSection,
    activePreviewPage,
    setActivePreviewPage,
    viewport,
    setViewport,
    inspectorCollapsed,
    setInspectorCollapsed,
    mobileStudioPane,
    setMobileStudioPane,
    previewFullWebsiteAsStarter,
    togglePreviewFullWebsiteAsStarter,
    syncState,
    isPublishing: saveStorefrontConfigMutation.loading,
    vendorCategories,
    standaloneStorefrontUrl,
    starterPresets,
    growthProPresets,
    sectionTree,
    handleApplyPreset,
    handleManualPublish,
    handleOrderCompleted,
    handleSelectPreviewPage,
    handleSelectSectionFromCanvas,
  };
}
