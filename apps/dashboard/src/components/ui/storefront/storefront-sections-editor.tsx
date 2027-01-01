"use client";

import type { Dispatch, SetStateAction } from "react";
import type {
  StorefrontActivePage,
  StorefrontConfig,
  StudioSectionId,
} from "@/lib/storefront-presets";
import {
  PAGE_DISPLAY_NAME,
  type SectionTreeItem,
} from "@/lib/storefront/storefront-helpers";
import { VariantOptionCard } from "./variant-option-card";

export interface StorefrontSectionsEditorProps {
  draftConfig: StorefrontConfig;
  setDraftConfig: Dispatch<SetStateAction<StorefrontConfig>>;
  activePreviewPage: StorefrontActivePage;
  activeSection: StudioSectionId;
  setActiveSection: Dispatch<SetStateAction<StudioSectionId>>;
  sectionTree: SectionTreeItem[];
}

export function StorefrontSectionsEditor({
  draftConfig,
  setDraftConfig,
  activePreviewPage,
  activeSection,
  setActiveSection,
  sectionTree,
}: StorefrontSectionsEditorProps) {
  return (
    <div className="space-y-2.5">
      <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
            Active Page Sections
          </div>
          <div className="text-xs font-black text-emerald-950">
            {PAGE_DISPLAY_NAME[activePreviewPage]} ({sectionTree.length})
          </div>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
          Live
        </span>
      </div>
      <p className="text-[11px] text-gray-500 px-1">
        Showing all editable sections on{" "}
        <strong>{PAGE_DISPLAY_NAME[activePreviewPage]}</strong>. Switch pages
        above to edit Shop, Lookbook, or Story sections.
      </p>

      {sectionTree.map((sec) => {
        const isOpen = activeSection === sec.id;
        const isVisible = sec.visibilityKey
          ? draftConfig.visibility[sec.visibilityKey]
          : true;

        return (
          <div
            key={sec.id}
            className={`rounded-xl border transition-all overflow-hidden ${
              isOpen
                ? "border-indigo-600 shadow-xs bg-white"
                : "border-gray-200 bg-gray-50/60 hover:bg-white"
            }`}
          >
            {/* Section Accordion Header */}
            <div
              onClick={() => setActiveSection(sec.id)}
              className="px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer select-none"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    !isVisible
                      ? "bg-gray-300"
                      : isOpen
                        ? "bg-indigo-600"
                        : "bg-emerald-500"
                  }`}
                />
                <span className="text-xs font-extrabold text-gray-900 truncate">
                  {sec.title}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {sec.visibilityKey && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const key = sec.visibilityKey!;
                      setDraftConfig((prev: StorefrontConfig) => ({
                        ...prev,
                        visibility: {
                          ...prev.visibility,
                          [key]: !prev.visibility[key],
                        },
                      }));
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      isVisible
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {isVisible ? "Visible" : "Hidden"}
                  </button>
                )}
                <span className="text-xs text-gray-400">
                  {isOpen ? "▾" : "▸"}
                </span>
              </div>
            </div>

            {/* Section Expanded Visual Picker + Inline Copy Fields */}
            {isOpen && (
              <div className="p-3.5 pt-2 border-t border-gray-100 space-y-3 bg-white text-xs">
                {/* 1. HEADER SECTION OPTIONS */}
                {sec.id === "header" && (
                  <>
                    <div className="space-y-2">
                      <VariantOptionCard
                        selected={draftConfig.headerVariant === "minimal-inline"}
                        title="Minimal Inline"
                        subtitle="Brand left, navigation links center, search & bag right (Guza / Stuffsus)"
                        badge="Clean"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            headerVariant: "minimal-inline",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.headerVariant === "centered-editorial"}
                        title="Centered Editorial Wordmark"
                        subtitle="Navigation left, centered brand wordmark, utility icons right (Glowing / Bagkin)"
                        badge="Editorial"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            headerVariant: "centered-editorial",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.headerVariant === "bordered-editorial"}
                        title="Bordered Magazine Grid"
                        subtitle="Architectural hairline grid dividing Brand, Navigation & Bag (Jenahara)"
                        badge="Couture"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            headerVariant: "bordered-editorial",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.headerVariant === "stacked-boutique"}
                        title="Stacked 2-Row Boutique"
                        subtitle="Top row with search, framed logo & bag; second row with navigation links (SA)"
                        badge="Boutique"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            headerVariant: "stacked-boutique",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.headerVariant === "service-cta-bar"}
                        title="Service & Clinic CTA Bar"
                        subtitle="Brand left, centered nav links, prominent Book Appointment pill CTA right"
                        badge="Clinic / Service"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            headerVariant: "service-cta-bar",
                          }))
                        }
                      />
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-2">
                      <label className="flex items-center justify-between font-bold text-gray-700">
                        <span>Top Announcement Bar</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.visibility.showAnnouncementBar}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              visibility: {
                                ...p.visibility,
                                showAnnouncementBar: e.target.checked,
                              },
                            }))
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={draftConfig.copy.announcementText}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, announcementText: e.target.value },
                          }))
                        }
                        placeholder="Announcement text..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200"
                      />
                    </div>
                  </>
                )}

                {/* 2. BRAND HERO HEADER OPTIONS */}
                {sec.id === "hero" && (
                  <>
                    <div className="space-y-2">
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "split-studio"}
                        title="50/50 Editorial Studio Split"
                        subtitle="Badge pill, bold headline & dual CTAs left; framed lookbook portrait with floating product card right"
                        badge="Nyture / Glowing"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "split-studio",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "magazine-layered"}
                        title="Magazine Cover Masthead"
                        subtitle="Oversized serif masthead above 3-column editorial stage & central arched model frame"
                        badge="Jenahara"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "magazine-layered",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "product-spotlight"}
                        title="Product Spotlight + Stat Callouts"
                        subtitle="Watermark 01 numeral, dual CTAs, feature columns & floating stat badges"
                        badge="Homepage-01"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "product-spotlight",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "editorial-center-overlay"}
                        title="Full-Bleed Cinema Center Overlay"
                        subtitle="Full-width photography with vignette overlay, frosted badge & centered typography"
                        badge="Bagkin / Kylie"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "editorial-center-overlay",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "dark-luxury"}
                        title="Obsidian Dark Luxury Showcase"
                        subtitle="High-contrast dark radial-lit hero with gold price badge & spotlight card"
                        badge="Illuminate"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "dark-luxury",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "script-overlap"}
                        title="Script Accent Split"
                        subtitle="Framed portrait left; decorative italic script accent above bold display title right"
                        badge="Orgamic"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "script-overlap",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "botanical-full-bleed"}
                        title="Botanical Full-Bleed Hero"
                        subtitle="Full-bleed tinted skincare banner with focal product, subtle link & carousel dots"
                        badge="Glowing"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "botanical-full-bleed",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "clinical-care-split"}
                        title="Clinical & Service Split + Floating Badges"
                        subtitle="Headline, dual CTAs, 3 inline KPI stats & specialist portrait with trust badges"
                        badge="Anti / Dental"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "clinical-care-split",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.heroVariant === "medicare-portrait-stats"}
                        title="Modern Clinic Portrait + 4-Stat Strip"
                        subtitle="Trust pill, circular framed portrait & 4-column horizontal metrics strip"
                        badge="MediCare+"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            heroVariant: "medicare-portrait-stats",
                          }))
                        }
                      />
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-2.5">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Eyebrow / Subtitle
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.heroSubtitle}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, heroSubtitle: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Main Hero Headline
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.heroTitle}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, heroTitle: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Hero Subcopy
                        </label>
                        <textarea
                          rows={2}
                          value={draftConfig.copy.heroDescription}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, heroDescription: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">
                            Primary Button
                          </label>
                          <input
                            type="text"
                            value={draftConfig.copy.heroPrimaryCta}
                            onChange={(e) =>
                              setDraftConfig((p: StorefrontConfig) => ({
                                ...p,
                                copy: { ...p.copy, heroPrimaryCta: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">
                            Secondary Button
                          </label>
                          <input
                            type="text"
                            value={draftConfig.copy.heroSecondaryCta}
                            onChange={(e) =>
                              setDraftConfig((p: StorefrontConfig) => ({
                                ...p,
                                copy: { ...p.copy, heroSecondaryCta: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Hero Banner Image URL
                        </label>
                        <input
                          type="url"
                          value={draftConfig.copy.heroImageUrl ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, heroImageUrl: e.target.value },
                            }))
                          }
                          placeholder="https://images.unsplash.com/..."
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* 3. SHOP BANNER OPTIONS */}
                {sec.id === "shop-banner" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={draftConfig.shopBannerVariant === "overlap-typographic"}
                      title="Typographic Overlap + Docked Search"
                      subtitle="Oversized display title over photo with floating search card docked at bottom"
                      badge="Shoppage-01"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          shopBannerVariant: "overlap-typographic",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.shopBannerVariant === "curved-arch"}
                      title="Curved Arch + Straddling Pill CTA"
                      subtitle="Curved bottom-edge banner with floating white pill button straddling the seam"
                      badge="Shoppage-03"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          shopBannerVariant: "curved-arch",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.shopBannerVariant === "split-breadcrumb"}
                      title="Split Breadcrumb + Product Cards"
                      subtitle="Page title & breadcrumb left; interactive product showcase cards right"
                      badge="Guza"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          shopBannerVariant: "split-breadcrumb",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.shopBannerVariant === "minimal-rack"}
                      title="Full-Bleed Studio Rack"
                      subtitle="Warm full-width product photography with bottom-left caption"
                      badge="Ugmonk"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          shopBannerVariant: "minimal-rack",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.shopBannerVariant === "promo-box"}
                      title="Architectural Muted Promo Box"
                      subtitle="Clean bordered promo header box above catalog grid"
                      badge="Drexel"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          shopBannerVariant: "promo-box",
                        }))
                      }
                    />

                    <div className="pt-2 border-t border-gray-100 space-y-2.5">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Shop Banner Title
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.shopBannerTitle ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, shopBannerTitle: e.target.value },
                            }))
                          }
                          placeholder="e.g. Shop Categories"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Shop Banner Subtitle
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.shopBannerSubtitle ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, shopBannerSubtitle: e.target.value },
                            }))
                          }
                          placeholder="e.g. Curated essentials ready for dispatch"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Shop Banner Image URL
                        </label>
                        <input
                          type="url"
                          value={draftConfig.copy.shopBannerImageUrl ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, shopBannerImageUrl: e.target.value },
                            }))
                          }
                          placeholder="https://... (leave blank to auto-use product photo)"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. PRODUCT CARDS & CATALOG FILTER OPTIONS */}
                {sec.id === "catalog" && (
                  <div className="space-y-3">
                    <p className="font-bold text-gray-700">Product Card Design</p>
                    <div className="space-y-2">
                      <VariantOptionCard
                        selected={draftConfig.productCardVariant === "dual-action-rounded"}
                        title="Dual Action Pills: [Add to Bag] + [Buy Now]"
                        subtitle="Rounded studio frame, category pill, star reviews & dual bottom CTA pills"
                        badge="Stuffsus"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            productCardVariant: "dual-action-rounded",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.productCardVariant === "pastel-floating-cart"}
                        title="Pastel Backdrop + Floating Circle Bag Button"
                        subtitle="Soft pastel tinted card top with floating circular cart button on seam"
                        badge="Constructor"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            productCardVariant: "pastel-floating-cart",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={
                          draftConfig.productCardVariant === "lookbook-gradient-overlay"
                        }
                        title="Tall 3:4 Lookbook Gradient Overlay"
                        subtitle="Full-bleed portrait photo with title, price & bag icon inside bottom fade"
                        badge="Jenahara"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            productCardVariant: "lookbook-gradient-overlay",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.productCardVariant === "minimal-swatch-studio"}
                        title="Minimal Studio + Interactive Color Swatches"
                        subtitle="Clean 4:5 studio portrait, hover quick-add & clickable color dots below"
                        badge="Guza / Bagkin"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            productCardVariant: "minimal-swatch-studio",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={draftConfig.productCardVariant === "boutique-badged"}
                        title="Boutique Badged (HOT / -15% / NEW)"
                        subtitle="Corner promo tags, star rating, compare-at price & centered CTA"
                        badge="Drexel / Glowing"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            productCardVariant: "boutique-badged",
                          }))
                        }
                      />
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-2">
                      <p className="font-bold text-gray-700">Filter & Toolbar Layout</p>
                      <VariantOptionCard
                        selected={draftConfig.filterLayoutVariant === "sidebar-full"}
                        title="Left Sidebar Filters"
                        subtitle="Categories with counts, Price tiers, Color circles & Size matrix grid"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            filterLayoutVariant: "sidebar-full",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={
                          draftConfig.filterLayoutVariant === "horizontal-popover-bar"
                        }
                        title="Top Popover Bar + 2/3/4 Column Switcher"
                        subtitle="Horizontal filter dropdowns + sort + grid column density toggle"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            filterLayoutVariant: "horizontal-popover-bar",
                          }))
                        }
                      />
                      <VariantOptionCard
                        selected={
                          draftConfig.filterLayoutVariant === "centered-category-tabs"
                        }
                        title="Centered Category Tabs"
                        subtitle="Minimal pill/underline category tabs above product grid"
                        onClick={() =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            filterLayoutVariant: "centered-category-tabs",
                          }))
                        }
                      />
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-2.5">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Desktop Product Grid Columns
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {([2, 3, 4] as const).map((cols) => (
                            <button
                              key={cols}
                              type="button"
                              onClick={() =>
                                setDraftConfig((p: StorefrontConfig) => ({
                                  ...p,
                                  gridColumns: cols,
                                }))
                              }
                              className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                                draftConfig.gridColumns === cols
                                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                  : "border-gray-200 text-gray-600"
                              }`}
                            >
                              {cols} Cols
                            </button>
                          ))}
                        </div>
                      </div>
                      <label className="flex items-center justify-between font-bold text-gray-700">
                        <span>Show Featured Products Strip</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.visibility.showFeaturedCarousel}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              visibility: {
                                ...p.visibility,
                                showFeaturedCarousel: e.target.checked,
                              },
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* 5. TRUST STRIP OPTIONS */}
                {sec.id === "trust-strip" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={draftConfig.trustStripVariant === "4-col-horizontal-icons"}
                      title="4-Column Horizontal Value Strip"
                      subtitle="Compact icon + title + subtitle row (Dispatch, CAC Verified, Stock Lock, Escrow)"
                      badge="Luxora"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          trustStripVariant: "4-col-horizontal-icons",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.trustStripVariant === "3-col-feature-cards"}
                      title="3-Column 'Why Choose Us?' Feature Grid"
                      subtitle="Large centered circular icons with editorial value pillars"
                      badge="Homepage-01"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          trustStripVariant: "3-col-feature-cards",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.trustStripVariant === "authentic-stamp-strip"}
                      title="Authenticity Stamp Strip"
                      subtitle="Bordered vintage authenticity badges row"
                      badge="Kylie"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          trustStripVariant: "authentic-stamp-strip",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.trustStripVariant === "3-col-clinic-cards"}
                      title="3-Column Clinic Overview Cards"
                      subtitle="3 rounded feature cards with circular icon badges & soft pill CTAs"
                      badge="Dental"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          trustStripVariant: "3-col-clinic-cards",
                        }))
                      }
                    />
                  </div>
                )}

                {/* 6. CATEGORY BENTO MOSAIC OPTIONS */}
                {sec.id === "category-bento" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={draftConfig.categoryBentoVariant === "4-tile-left-tall"}
                      title="4-Tile Left Tall Showcase"
                      subtitle="1 tall vertical feature left + 1 wide top-right + 2 square bottom-right"
                      badge="Bagkin"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "4-tile-left-tall",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.categoryBentoVariant === "4-tile-right-tall"}
                      title="4-Tile Right Tall Lookbook Edit"
                      subtitle="Editorial title card & 3 portrait tiles left + 1 tall lookbook tile right"
                      badge="Nyture"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "4-tile-right-tall",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={
                        draftConfig.categoryBentoVariant === "6-tile-editorial-mosaic"
                      }
                      title="6-Tile Pastel Editorial Mosaic"
                      subtitle="2 stacked pastel banners + 1 large square + 3 asymmetric bottom cards"
                      badge="Kylie"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "6-tile-editorial-mosaic",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.categoryBentoVariant === "2-col-split-banners"}
                      title="2-Column Split Collection Cards"
                      subtitle="Two wide side-by-side landscape collection banners"
                      badge="Funio / Glowing"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "2-col-split-banners",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.categoryBentoVariant === "thumbnail-strip"}
                      title="5-Column Category Thumbnail Strip"
                      subtitle="Clean row of 5 square category thumbnails with item counts"
                      badge="Top Categories"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "thumbnail-strip",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.categoryBentoVariant === "lifestyle-4col-strip"}
                      title="4-Column Lifestyle Category Strip"
                      subtitle="Centered editorial heading above 4 tall portrait category cards"
                      badge="Glowing"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          categoryBentoVariant: "lifestyle-4col-strip",
                        }))
                      }
                    />
                    <div className="pt-2 border-t border-gray-100 space-y-2">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Lookbook / Collections Headline
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.lookbookHeadline ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, lookbookHeadline: e.target.value },
                            }))
                          }
                          placeholder="e.g. Seasonal Lookbook Edit"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Lookbook Subtitle
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.lookbookSubtitle ?? ""}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, lookbookSubtitle: e.target.value },
                            }))
                          }
                          placeholder="e.g. Tap any piece to inspect options or reserve immediately"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. PROMO DEAL & COUNTDOWN OPTIONS */}
                {sec.id === "promo-deal" && (
                  <div className="space-y-2.5">
                    <VariantOptionCard
                      selected={draftConfig.promoDealVariant === "countdown-banner"}
                      title="Full-Width Flash Deal Countdown"
                      subtitle="Frosted glass Days : Hours : Mins : Sec timer tied to active discounts"
                      badge="Bagkin"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          promoDealVariant: "countdown-banner",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.promoDealVariant === "split-story-stats"}
                      title="Split Editorial Promo + Stat Card"
                      subtitle="Image with floating stat badge left + story headline & CTA right"
                      badge="Homepage-01"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          promoDealVariant: "split-story-stats",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.promoDealVariant === "collection-split-banner"}
                      title="Full-Width Collection Split Banner"
                      subtitle="Clean editorial collection copy left + full-bleed product flat-lay right"
                      badge="Glowing"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          promoDealVariant: "collection-split-banner",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.promoDealVariant === "clinical-highlight-strip"}
                      title="Tinted Clinical Highlight Strip"
                      subtitle="Soft accent horizontal band with copy left, visual center & dark CTA right"
                      badge="Dental"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          promoDealVariant: "clinical-highlight-strip",
                        }))
                      }
                    />
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Promo / Deal Headline
                      </label>
                      <input
                        type="text"
                        value={draftConfig.copy.dealHeadline}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, dealHeadline: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                      />
                    </div>
                  </div>
                )}

                {/* 8. BRAND STORY OPTIONS */}
                {sec.id === "brand-story" && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Story Headline
                      </label>
                      <input
                        type="text"
                        value={draftConfig.copy.storyHeadline}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, storyHeadline: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Story Description
                      </label>
                      <textarea
                        rows={2}
                        value={draftConfig.copy.storyDescription}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, storyDescription: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Stat Highlight
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.storyStatNumber}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, storyStatNumber: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">
                          Stat Label
                        </label>
                        <input
                          type="text"
                          value={draftConfig.copy.storyStatLabel}
                          onChange={(e) =>
                            setDraftConfig((p: StorefrontConfig) => ({
                              ...p,
                              copy: { ...p.copy, storyStatLabel: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Brand Story Image URL
                      </label>
                      <input
                        type="url"
                        value={draftConfig.copy.storyImageUrl ?? ""}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, storyImageUrl: e.target.value },
                          }))
                        }
                        placeholder="https://... (founder or studio photo)"
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                      />
                    </div>
                  </div>
                )}

                {/* 9. TESTIMONIALS OPTIONS */}
                {sec.id === "testimonials" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={draftConfig.testimonialsVariant === "single-pull-quote"}
                      title="5-Star Editorial Pull Quote"
                      subtitle="Large centered serif pull quote with 5-star badge"
                      badge="Luxora"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          testimonialsVariant: "single-pull-quote",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.testimonialsVariant === "numbered-3col"}
                      title="3-Column Numbered Review Cards"
                      subtitle="Three bordered customer review cards numbered 1, 2, 3"
                      badge="Minim"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          testimonialsVariant: "numbered-3col",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.testimonialsVariant === "press-quote-grid"}
                      title="'As Seen In' Press & Review Grid"
                      subtitle="Publication/brand headers with verified customer quotes below"
                      badge="Glowing"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          testimonialsVariant: "press-quote-grid",
                        }))
                      }
                    />
                  </div>
                )}

                {/* 10. NEWSLETTER & INSTAGRAM OPTIONS */}
                {sec.id === "newsletter" && (
                  <div className="space-y-2.5">
                    <VariantOptionCard
                      selected={draftConfig.socialNewsletterVariant === "dark-rounded-card"}
                      title="Dark Rounded Floating CTA Banner"
                      subtitle="High-contrast dark rounded container with pill email subscribe bar"
                      badge="Stuffsus"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          socialNewsletterVariant: "dark-rounded-card",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={
                        draftConfig.socialNewsletterVariant ===
                        "instagram-strip-plus-minimal"
                      }
                      title="6-Tile Shoppable Instagram Strip + Newsletter"
                      subtitle="Edge-to-edge 6-photo shoppable strip with minimal underline newsletter bar"
                      badge="Bagkin"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          socialNewsletterVariant: "instagram-strip-plus-minimal",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.socialNewsletterVariant === "inline-fomo-bar"}
                      title="Compact Horizontal FOMO Bar"
                      subtitle="Single-line horizontal email capture strip"
                      badge="Kylie"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          socialNewsletterVariant: "inline-fomo-bar",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.socialNewsletterVariant === "service-cta-banner"}
                      title="Full-Width Service Booking CTA Banner"
                      subtitle="Accent closing banner with Book Appointment button & circular portrait"
                      badge="Anti"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          socialNewsletterVariant: "service-cta-banner",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.socialNewsletterVariant === "inline-consultation-form"}
                      title="Inline Consultation Quick Form"
                      subtitle="Split consultation request form left + specialist photo right"
                      badge="MediCare+"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          socialNewsletterVariant: "inline-consultation-form",
                        }))
                      }
                    />
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Newsletter Headline
                      </label>
                      <input
                        type="text"
                        value={draftConfig.copy.newsletterHeadline}
                        onChange={(e) =>
                          setDraftConfig((p: StorefrontConfig) => ({
                            ...p,
                            copy: { ...p.copy, newsletterHeadline: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-200"
                      />
                    </div>
                  </div>
                )}

                {/* 12. SERVICE / CLINIC SHOWCASE SECTION OPTIONS */}
                {sec.id === "services-grid" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={(draftConfig.servicesShowcaseVariant ?? "grid-8-cards") === "grid-8-cards"}
                      title="8-Card Icon Services Grid (4×2)"
                      subtitle="4×2 bookable service cards with Explore All Services CTA"
                      badge="Anti"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          servicesShowcaseVariant: "grid-8-cards",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.servicesShowcaseVariant === "bento-4-plus-2"}
                      title="Bento 4+2 Services Grid"
                      subtitle="4 centered service cards top row + 2 wide horizontal cards below"
                      badge="MediCare+"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          servicesShowcaseVariant: "bento-4-plus-2",
                        }))
                      }
                    />
                  </div>
                )}

                {sec.id === "why-choose-us" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={(draftConfig.whyChooseUsVariant ?? "teal-4-cards") === "teal-4-cards"}
                      title="Accent 4-Card Highlight Banner"
                      subtitle="Bold accent banner containing 4 white value-proposition cards"
                      badge="Anti"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          whyChooseUsVariant: "teal-4-cards",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.whyChooseUsVariant === "dark-video-split"}
                      title="Dark Accent Video/Photo Split + Checklist"
                      subtitle="Playable media visual left + checkmarked trust points & CTA right"
                      badge="MediCare+"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          whyChooseUsVariant: "dark-video-split",
                        }))
                      }
                    />
                  </div>
                )}

                {sec.id === "team-specialists" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={(draftConfig.teamSpecialistsVariant ?? "4-col-bookable-cards") === "4-col-bookable-cards"}
                      title="4-Column Bookable Specialist Cards"
                      subtitle="4 portrait cards with specialty, rating & Book Now CTA"
                      badge="Anti / MediCare+"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          teamSpecialistsVariant: "4-col-bookable-cards",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.teamSpecialistsVariant === "split-clinic-spotlight"}
                      title="Split Clinic Lead Spotlight"
                      subtitle="Dual editorial portraits flanking lead specialist bio & booking CTA"
                      badge="Dental"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          teamSpecialistsVariant: "split-clinic-spotlight",
                        }))
                      }
                    />
                  </div>
                )}

                {/* 11. FOOTER OPTIONS */}
                {sec.id === "footer" && (
                  <div className="space-y-2">
                    <VariantOptionCard
                      selected={draftConfig.footerVariant === "clean-4col"}
                      title="Clean 4-Column Brand Footer"
                      subtitle="Brand info, Navigation, Orders & Delivery, and Payment badges"
                      badge="Drexel / Bagkin"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          footerVariant: "clean-4col",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.footerVariant === "dark-instagram-grid"}
                      title="Dark Charcoal Footer + 6-Tile Gallery"
                      subtitle="Rich dark footer with a 6-photo shoppable gallery in column 4"
                      badge="Storefront-01"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          footerVariant: "dark-instagram-grid",
                        }))
                      }
                    />
                    <VariantOptionCard
                      selected={draftConfig.footerVariant === "minimal-single-row"}
                      title="Minimal Single-Row Footer"
                      subtitle="Ultra-clean horizontal row with wordmark, links & payment pills"
                      badge="Minim"
                      onClick={() =>
                        setDraftConfig((p: StorefrontConfig) => ({
                          ...p,
                          footerVariant: "minimal-single-row",
                        }))
                      }
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
