"use client";

import dynamic from "next/dynamic";
import { Button, CopyButton } from "@/components/utility";
import { useStorefrontState } from "@/hooks/use-storefront-state";
import {
  FULL_WEBSITE_PAGES,
  STOREFRONT_ONLY_PAGES,
  STUDIO_TABS,
  VIEWPORT_OPTIONS,
  type StorefrontViewProps,
} from "@/lib/storefront/storefront-helpers";

const TabSkeleton = () => (
  <div className="space-y-3 animate-pulse py-2">
    <div className="h-12 rounded-xl bg-gray-100" />
    <div className="h-24 rounded-xl bg-gray-100" />
    <div className="h-24 rounded-xl bg-gray-100" />
  </div>
);

const StorefrontSectionsEditor = dynamic(
  () =>
    import("@/components/ui/storefront/storefront-sections-editor").then(
      (m) => m.StorefrontSectionsEditor
    ),
  { ssr: false, loading: TabSkeleton }
);

const StorefrontPresetsGallery = dynamic(
  () =>
    import("@/components/ui/storefront/storefront-presets-gallery").then(
      (m) => m.StorefrontPresetsGallery
    ),
  { ssr: false, loading: TabSkeleton }
);

const StorefrontThemeEditor = dynamic(
  () =>
    import("@/components/ui/storefront/storefront-theme-editor").then(
      (m) => m.StorefrontThemeEditor
    ),
  { ssr: false, loading: TabSkeleton }
);

const StorefrontDomainPoliciesForm = dynamic(
  () =>
    import("@/components/ui/storefront/storefront-domain-policies-form").then(
      (m) => m.StorefrontDomainPoliciesForm
    ),
  { ssr: false, loading: TabSkeleton }
);

const StorefrontLivePreviewPane = dynamic(
  () =>
    import("@/components/ui/storefront/storefront-live-preview-pane").then(
      (m) => m.StorefrontLivePreviewPane
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full flex-1 min-w-0 h-[540px] rounded-2xl border border-gray-200 bg-white animate-pulse" />
    ),
  }
);

export function StorefrontView({
  state,
  activeWorkspace,
  onStateChange,
  onNavigateToPlans,
}: StorefrontViewProps) {
  const studio = useStorefrontState({
    state,
    activeWorkspace,
    onStateChange,
  });

  const basePreviewPages =
    studio.effectivePreviewConfig.mode === "FULL_WEBSITE"
      ? FULL_WEBSITE_PAGES
      : STOREFRONT_ONLY_PAGES;
  const previewPages =
    activeWorkspace === "reseller"
      ? basePreviewPages.filter((p) => p.id !== "book")
      : basePreviewPages;

  const visibleStudioTabs = studio.isFullWebsiteEligible
    ? STUDIO_TABS
    : STUDIO_TABS.filter((tab) => tab.id !== "domain-policies");

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* 1. STUDIO TOP COMMAND BAR */}
      <div className="bg-white border border-gray-200 rounded-2xl p-3 sm:px-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="default"
              size="xs"
              onClick={() => studio.setInspectorCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex shrink-0"
              title="Toggle Left Inspector"
            >
              {studio.inspectorCollapsed ? "▸ Show Studio Panel" : "◂ Full Canvas"}
            </Button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-gray-900 truncate">
                  Website &amp; Storefront Studio
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    studio.syncState === "syncing"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      studio.syncState === "syncing"
                        ? "bg-amber-500 animate-ping"
                        : "bg-emerald-500"
                    }`}
                  />
                  {studio.syncState === "syncing" ? "Syncing..." : "Live Sync"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Actions: Device Viewport + Copy Link + Open Standalone Storefront App */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="hidden sm:inline-flex items-center bg-gray-100 p-1 rounded-xl text-xs font-semibold">
              {VIEWPORT_OPTIONS.map((vp) => (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => studio.setViewport(vp.id)}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    studio.viewport === vp.id
                      ? "bg-white text-gray-900 shadow-2xs font-bold"
                      : "text-gray-600 opacity-75 hover:opacity-100"
                  }`}
                  title={`${vp.label} view`}
                >
                  <span>{vp.icon}</span>
                  <span className="hidden md:inline text-[11px]">{vp.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end">
              <CopyButton
                value={studio.standaloneStorefrontUrl}
                label="🔗 Copy Link"
                copiedLabel="✓ Copied"
                variant="default"
                size="sm"
                copiedDurationMs={2500}
                className="whitespace-nowrap"
              />

              <a
                href={studio.standaloneStorefrontUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-[#0d5c3a] hover:bg-emerald-100 text-xs font-bold transition-colors whitespace-nowrap"
              >
                ↗ Live Store
              </a>

              <Button
                variant="solid"
                size="sm"
                loading={studio.isPublishing}
                onClick={studio.handleManualPublish}
                className="whitespace-nowrap"
              >
                Publish
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom row of Command Bar: Page Switcher + Mobile Mode Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-100">
          {/* Mobile Editor vs Live Preview Toggle */}
          <div className="grid grid-cols-2 lg:hidden bg-emerald-950/5 p-1 rounded-xl border border-emerald-900/10">
            <button
              type="button"
              onClick={() => studio.setMobileStudioPane("editor")}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                studio.mobileStudioPane === "editor"
                  ? "bg-[#0d5c3a] text-white shadow-xs"
                  : "text-gray-700 hover:text-gray-900"
              }`}
            >
              <span>🎨</span>
              <span>Customize Studio</span>
            </button>
            <button
              type="button"
              onClick={() => studio.setMobileStudioPane("preview")}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                studio.mobileStudioPane === "preview"
                  ? "bg-[#0d5c3a] text-white shadow-xs"
                  : "text-gray-700 hover:text-gray-900"
              }`}
            >
              <span>👁️</span>
              <span>Live Store Preview</span>
            </button>
          </div>

          {/* Center Page Preview Switcher */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {previewPages.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => studio.handleSelectPreviewPage(pg.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  studio.activePreviewPage === pg.id
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {pg.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ROLE BANNER: RESELLER / DROPSHIPPER STOREFRONT-ONLY */}
      {!studio.isFullWebsiteEligible && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs">
            <span className="inline-block px-2 py-0.5 rounded-xs bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase mr-2">
              {activeWorkspace === "reseller" ? "Dropshipper / Reseller" : "Storefront Plan"}
            </span>
            <span className="font-semibold">
              Your storefront is in Catalog Storefront mode. You can customize your catalog look, theme, and share link here. Full multi-page brand websites and domain/pixel controls are available to vendor accounts.
            </span>
          </div>
          {onNavigateToPlans && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNavigateToPlans}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
              >
                View Plans →
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. STUDIO WORKSPACE: Left Visual Inspector + Right Interactive Canvas */}
      <div className="flex flex-col lg:flex-row gap-4 items-start w-full min-w-0">
        {/* LEFT VISUAL INSPECTOR */}
        {!studio.inspectorCollapsed && (
          <div
            className={`w-full lg:w-[320px] xl:w-[340px] shrink-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs ${
              studio.mobileStudioPane === "preview" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Studio Tabs (role-aware) */}
            <div className={`grid ${visibleStudioTabs.length === 3 ? "grid-cols-3" : "grid-cols-4"} border-b border-gray-200 bg-gray-50/80 text-[11px] font-extrabold`}>
              {visibleStudioTabs.map((t) => {
                const activeTab = (!studio.isFullWebsiteEligible && studio.studioTab === "domain-policies")
                  ? "sections"
                  : studio.studioTab;
                return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => studio.setStudioTab(t.id)}
                  className={`py-3 text-center border-b-2 transition-all cursor-pointer whitespace-nowrap px-1 ${
                    activeTab === t.id
                      ? "bg-white text-[#0d5c3a] border-[#0d5c3a]"
                      : "text-gray-500 border-transparent hover:text-gray-800"
                  }`}
                >
                  {t.label}
                </button>
              );})}
            </div>

            <div className="p-3.5 sm:p-4 max-h-[75dvh] lg:max-h-[820px] overflow-y-auto space-y-3">
              {studio.studioTab === "sections" && (
                <StorefrontSectionsEditor
                  draftConfig={studio.draftConfig}
                  setDraftConfig={studio.setDraftConfig}
                  activePreviewPage={studio.activePreviewPage}
                  activeSection={studio.activeSection}
                  setActiveSection={studio.setActiveSection}
                  sectionTree={studio.sectionTree}
                />
              )}

              {studio.studioTab === "presets" && (
                <StorefrontPresetsGallery
                  isFullWebsiteEligible={studio.isFullWebsiteEligible}
                  draftConfig={studio.draftConfig}
                  setDraftConfig={studio.setDraftConfig}
                  setActivePreviewPage={studio.setActivePreviewPage}
                  growthProPresets={studio.growthProPresets}
                  starterPresets={studio.starterPresets}
                  onApplyPreset={studio.handleApplyPreset}
                />
              )}

              {studio.studioTab === "theme" && (
                <StorefrontThemeEditor
                  draftConfig={studio.draftConfig}
                  setDraftConfig={studio.setDraftConfig}
                />
              )}

              {studio.studioTab === "domain-policies" && studio.isFullWebsiteEligible && (
                <StorefrontDomainPoliciesForm
                  vendorSlug={state.vendor.slug}
                  draftConfig={studio.draftConfig}
                  setDraftConfig={studio.setDraftConfig}
                />
              )}
            </div>
          </div>
        )}

        {/* RIGHT INTERACTIVE LIVE PREVIEW CANVAS */}
        <StorefrontLivePreviewPane
          state={state}
          vendorCategories={studio.vendorCategories}
          effectivePreviewConfig={studio.effectivePreviewConfig}
          activePreviewPage={studio.activePreviewPage}
          activeSection={studio.activeSection}
          viewport={studio.viewport}
          inspectorCollapsed={studio.inspectorCollapsed}
          setInspectorCollapsed={studio.setInspectorCollapsed}
          mobileStudioPane={studio.mobileStudioPane}
          setMobileStudioPane={studio.setMobileStudioPane}
          standaloneStorefrontUrl={studio.standaloneStorefrontUrl}
          onSelectPreviewPage={studio.handleSelectPreviewPage}
          onSelectSectionFromCanvas={studio.handleSelectSectionFromCanvas}
          onOrderCompleted={studio.handleOrderCompleted}
        />
      </div>
    </div>
  );
}
