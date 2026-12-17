"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, buildStorefrontUrl } from "@/lib/api";
import { isValidRecord } from "@/lib/api-guards";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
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
  const [previewFullWebsiteAsStarter, setPreviewFullWebsiteAsStarter] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("synced");

  const isInitialMount = useRef(true);
  const autoSaveSeqRef = useRef(0);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  // Strict async query for vendor categories
  const categoriesQuery = useAsyncQuery<VendorCategoryOption[]>([state.vendor.id], {
    fetcher: async () => {
      const res = await api.getVendorCategories();
      return sanitizeVendorCategories(res);
    },
    initialData: [],
  });

  const vendorCategories = categoriesQuery.data ?? [];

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

  // Real-time BroadcastChannel + Debounced Backend Auto-Save so the Storefront App updates without reloading
  useEffect(() => {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const bc = new BroadcastChannel("caterlog_realtime_sync");
      bc.postMessage({
        type: "STOREFRONT_CONFIG_DRAFT",
        config: effectivePreviewConfig,
      });
      bc.close();
    }

    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    setSyncState("syncing");
    const seq = ++autoSaveSeqRef.current;
    const timer = setTimeout(async () => {
      try {
        const res = await api.saveStorefrontConfig(draftConfig, activeWorkspace);
        if (seq !== autoSaveSeqRef.current) return;
        onStateChangeRef.current(res.state);
        setSyncState("saved");
      } catch {
        if (seq !== autoSaveSeqRef.current) return;
        setSyncState("synced");
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [draftConfig, activeWorkspace, effectivePreviewConfig]);

  const manualPublishMutation = useAsyncMutation(
    async () => {
      setSyncState("syncing");
      const seq = ++autoSaveSeqRef.current;
      const res = await api.saveStorefrontConfig(draftConfig, activeWorkspace);
      if (seq === autoSaveSeqRef.current) {
        onStateChangeRef.current(res.state);
        setSyncState("saved");
      }
      return res;
    },
    {
      onError: () => {
        setSyncState("synced");
      },
    }
  );

  const refreshOrderStateMutation = useAsyncMutation(async () => {
    const latest = await api.getState();
    onStateChangeRef.current(latest);
    return latest;
  });

  const tierParam = effectivePreviewConfig.mode === "FULL_WEBSITE" ? "GROWTH" : "STARTER";
  const standaloneStorefrontUrl = buildStorefrontUrl(
    state.vendor.slug || "store",
    `tier=${tierParam}`
  );

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = getStorefrontPresetById(presetId);
      const shouldPreviewFull =
        !isFullWebsiteEligible && preset.recommendedTier === "GROWTH_PRO";
      if (shouldPreviewFull) {
        setPreviewFullWebsiteAsStarter(true);
      }
      const nextMode = isFullWebsiteEligible
        ? preset.config.mode
        : shouldPreviewFull
          ? "FULL_WEBSITE"
          : "STOREFRONT_ONLY";
      setDraftConfig({
        ...preset.config,
        mode: nextMode,
      });
      setActivePreviewPage(nextMode === "FULL_WEBSITE" ? "home" : "shop");
    },
    [isFullWebsiteEligible]
  );

  const handleManualPublish = useCallback(async () => {
    await manualPublishMutation.run();
  }, [manualPublishMutation]);

  const handleOrderCompleted = useCallback(async () => {
    try {
      await refreshOrderStateMutation.run();
    } catch {
      // ignore preview order refresh failures
    }
  }, [refreshOrderStateMutation]);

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
    isPublishing: manualPublishMutation.loading,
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
