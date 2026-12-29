"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import {
  resolvePresetThemeCategory,
  STOREFRONT_THEME_CATEGORIES,
  type StorefrontActivePage,
  type StorefrontConfig,
  type StorefrontPresetDefinition,
  type StorefrontThemeCategoryId,
} from "@/lib/storefront-presets";
import { Button, ModalShell, StatusBadge } from "@/components/utility";

export interface StorefrontPresetsGalleryProps {
  isFullWebsiteEligible: boolean;
  draftConfig: StorefrontConfig;
  setDraftConfig: Dispatch<SetStateAction<StorefrontConfig>>;
  setActivePreviewPage: Dispatch<SetStateAction<StorefrontActivePage>>;
  growthProPresets: StorefrontPresetDefinition[];
  starterPresets: StorefrontPresetDefinition[];
  onApplyPreset: (presetId: string) => void;
}

function ThemePreviewThumbnail({
  preset,
  compact = false,
}: {
  preset: StorefrontPresetDefinition;
  compact?: boolean;
}) {
  const accent = preset.config.theme.accentColor || preset.previewBadgeColor;
  const isDark = preset.config.theme.surfaceMode === "dark-luxury";
  const heroImg =
    preset.config.copy.heroImageUrl ||
    preset.config.copy.shopBannerImageUrl ||
    "";

  return (
    <div
      className={`relative w-full overflow-hidden border-b border-gray-100 select-none ${
        compact ? "h-24" : "h-40"
      }`}
      style={{ backgroundColor: isDark ? "#141518" : "#F8F9FA" }}
    >
      {/* Mini browser bar + announcement strip */}
      <div
        className="h-2.5 w-full flex items-center px-2 gap-1"
        style={{ backgroundColor: accent }}
      >
        <span className="w-1 h-1 rounded-full bg-white/60" />
        <span className="w-1 h-1 rounded-full bg-white/60" />
        <span className="w-1 h-1 rounded-full bg-white/60" />
      </div>

      {/* Hero visual + miniature editorial layout */}
      <div className="relative h-[calc(100%-10px)] w-full flex">
        <div
          className="w-1/2 p-2.5 flex flex-col justify-center gap-1"
          style={{
            backgroundColor: isDark ? "#181A20" : "#FFFFFF",
            color: isDark ? "#F9FAFB" : "#111827",
          }}
        >
          <div
            className="h-1.5 w-10 rounded-full opacity-75"
            style={{ backgroundColor: accent }}
          />
          <div className="text-[9px] font-black leading-tight line-clamp-2">
            {preset.config.copy.heroTitle || preset.name}
          </div>
          <div
            className="mt-0.5 h-3 w-12 rounded-full"
            style={{ backgroundColor: accent }}
          />
        </div>
        <div className="w-1/2 relative overflow-hidden bg-gray-200">
          {heroImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroImg}
              alt={preset.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: `linear-gradient(135deg, ${accent}30 0%, ${accent}75 100%)`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function StorefrontPresetsGallery({
  isFullWebsiteEligible,
  draftConfig,
  setDraftConfig,
  setActivePreviewPage,
  growthProPresets,
  starterPresets,
  onApplyPreset,
}: StorefrontPresetsGalleryProps) {
  const [activeCategory, setActiveCategory] = useState<
    StorefrontThemeCategoryId | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [browserModalOpen, setBrowserModalOpen] = useState(false);

  const availablePresets = useMemo(
    () =>
      isFullWebsiteEligible
        ? [...growthProPresets, ...starterPresets]
        : starterPresets,
    [growthProPresets, isFullWebsiteEligible, starterPresets],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: availablePresets.length };
    for (const preset of availablePresets) {
      const cat = resolvePresetThemeCategory(preset);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [availablePresets]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availablePresets.filter((preset) => {
      const cat = resolvePresetThemeCategory(preset);
      if (activeCategory !== "ALL" && cat !== activeCategory) return false;
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.tagline.toLowerCase().includes(q) ||
        preset.categoryFocus.toLowerCase().includes(q) ||
        preset.mockupReference.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, availablePresets, searchQuery]);

  // Grouped by category for the WordPress-style directory grid when activeCategory === "ALL"
  const groupedByCategory = useMemo(() => {
    const categoriesToShow =
      activeCategory === "ALL"
        ? STOREFRONT_THEME_CATEGORIES.filter((c) => c.id !== "ALL")
        : STOREFRONT_THEME_CATEGORIES.filter((c) => c.id === activeCategory);

    return categoriesToShow
      .map((cat) => ({
        id: cat.id,
        label: cat.label,
        items: filteredPresets.filter(
          (p) => resolvePresetThemeCategory(p) === cat.id,
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeCategory, filteredPresets]);

  const handleSelectAndClose = (presetId: string) => {
    onApplyPreset(presetId);
    setBrowserModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Experience Mode Switcher */}
      {isFullWebsiteEligible ? (
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-2">
            Active Experience Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftConfig((p: StorefrontConfig) => ({
                  ...p,
                  mode: "FULL_WEBSITE",
                }));
                setActivePreviewPage("home");
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                draftConfig.mode === "FULL_WEBSITE"
                  ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              🌐 Full Website
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftConfig((p: StorefrontConfig) => ({
                  ...p,
                  mode: "STOREFRONT_ONLY",
                }));
                setActivePreviewPage("shop");
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                draftConfig.mode === "STOREFRONT_ONLY"
                  ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              🛍️ Storefront Only
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
          <p className="font-bold">Storefront-only account</p>
          <p className="mt-1 text-amber-800">
            Dropshippers and resellers can customize a catalog storefront. Full
            multi-page websites are available for vendor accounts.
          </p>
        </div>
      )}

      {/* WordPress-Style Full Directory Trigger + Search */}
      <div className="space-y-2.5">
        <Button
          variant="solid"
          size="sm"
          onClick={() => setBrowserModalOpen(true)}
          className="w-full justify-center"
        >
          🎨 Browse Theme Directory ({availablePresets.length} Themes)
        </Button>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search themes (clinic, beauty, fashion...)"
          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-900 focus:outline-none focus:border-emerald-600"
        />

        {/* Compact Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {STOREFRONT_THEME_CATEGORIES.filter(
            (c) => (categoryCounts[c.id] || 0) > 0,
          ).map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer transition-all ${
                  active
                    ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                }`}
              >
                {cat.label} ({categoryCounts[cat.id] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline 2-Column Categorized Mini Theme Grids */}
      {groupedByCategory.length === 0 ? (
        <div className="py-8 text-center text-xs text-gray-400">
          No themes match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByCategory.map((group) => (
            <div key={group.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-800">
                  {group.label}
                </h3>
                <span className="text-[10px] font-semibold text-gray-400">
                  {group.items.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {group.items.map((preset) => {
                  const isActive = draftConfig.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyPreset(preset.id)}
                      className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer bg-white ${
                        isActive
                          ? "border-[#0d5c3a] ring-2 ring-emerald-600/20 shadow-xs"
                          : "border-gray-200 hover:border-gray-300 hover:shadow-xs"
                      }`}
                    >
                      <ThemePreviewThumbnail preset={preset} compact />
                      <div className="p-2 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold text-gray-900 truncate">
                            {preset.name}
                          </span>
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-gray-500 line-clamp-1">
                          {preset.categoryFocus}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* =====================================================================
          FULL-WIDTH WORDPRESS-STYLE THEME DIRECTORY MODAL (3-COLUMN GRIDS)
         ===================================================================== */}
      <ModalShell
        open={browserModalOpen}
        onClose={() => setBrowserModalOpen(false)}
        size="2xl"
        title="Storefront Theme Directory"
        subtitle="Browse themes grouped by industry. Every theme adapts automatically to your products, bookable services, and brand colors."
      >
        <div className="space-y-5">
          {/* Search + Category Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {STOREFRONT_THEME_CATEGORIES.filter(
                (c) => (categoryCounts[c.id] || 0) > 0,
              ).map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                      active
                        ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {cat.label} ({categoryCounts[cat.id] || 0})
                  </button>
                );
              })}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search themes..."
              className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-900 w-full sm:w-56 focus:outline-none focus:border-emerald-600"
            />
          </div>

          {/* Categorized 3-Column WordPress Theme Grids */}
          {groupedByCategory.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-400">
              No storefront themes matched your search.
            </div>
          ) : (
            <div className="space-y-7">
              {groupedByCategory.map((group) => (
                <div key={group.id} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <h3 className="text-sm font-black text-gray-900">
                      {group.label}
                    </h3>
                    <span className="text-xs font-semibold text-gray-400">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "theme" : "themes"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.items.map((preset) => {
                      const isActive = draftConfig.presetId === preset.id;
                      return (
                        <div
                          key={preset.id}
                          className={`group rounded-2xl border overflow-hidden flex flex-col justify-between bg-white transition-all ${
                            isActive
                              ? "border-[#0d5c3a] ring-2 ring-emerald-600/20 shadow-sm"
                              : "border-gray-200 hover:border-gray-300 hover:shadow-md"
                          }`}
                        >
                          <div>
                            <div className="relative">
                              <ThemePreviewThumbnail preset={preset} />
                              {isActive && (
                                <div className="absolute top-3.5 right-2.5">
                                  <StatusBadge label="Active" tone="success" dot />
                                </div>
                              )}
                            </div>

                            <div className="p-4 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-extrabold text-gray-900 truncate">
                                  {preset.name}
                                </h4>
                                <span
                                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                                  style={{
                                    backgroundColor:
                                      preset.config.theme.accentColor,
                                  }}
                                  title={`Accent ${preset.config.theme.accentColor}`}
                                />
                              </div>
                              <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">
                                {preset.tagline}
                              </p>
                              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-gray-100 text-[10px] font-semibold text-gray-600">
                                  {preset.recommendedTier === "GROWTH_PRO"
                                    ? "Full Website"
                                    : "Catalog Storefront"}
                                </span>
                                <span className="text-[10px] text-gray-400 truncate">
                                  {preset.categoryFocus}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="px-4 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
                            <Button
                              variant="default"
                              size="xs"
                              onClick={() => handleSelectAndClose(preset.id)}
                            >
                              Live Preview
                            </Button>
                            <Button
                              variant={isActive ? "highlight" : "solid"}
                              size="xs"
                              onClick={() => handleSelectAndClose(preset.id)}
                            >
                              {isActive ? "Active Theme" : "Activate"}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ModalShell>
    </div>
  );
}
