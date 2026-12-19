"use client";

import type { Dispatch, SetStateAction } from "react";
import type {
  StorefrontActivePage,
  StorefrontConfig,
  StorefrontPresetDefinition,
} from "@/lib/storefront-presets";
import { VariantOptionCard } from "./variant-option-card";

export interface StorefrontPresetsGalleryProps {
  isFullWebsiteEligible: boolean;
  draftConfig: StorefrontConfig;
  setDraftConfig: Dispatch<SetStateAction<StorefrontConfig>>;
  setActivePreviewPage: Dispatch<SetStateAction<StorefrontActivePage>>;
  growthProPresets: StorefrontPresetDefinition[];
  starterPresets: StorefrontPresetDefinition[];
  onApplyPreset: (presetId: string) => void;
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
  return (
    <div className="space-y-5">
      {isFullWebsiteEligible && (
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-2">
            Active Experience Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftConfig((p: StorefrontConfig) => ({ ...p, mode: "FULL_WEBSITE" }));
                setActivePreviewPage("home");
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                draftConfig.mode === "FULL_WEBSITE"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-700 border-gray-200"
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
              className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                draftConfig.mode === "STOREFRONT_ONLY"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-700 border-gray-200"
              }`}
            >
              🛍️ Storefront Only
            </button>
          </div>
        </div>
      )}

      {!isFullWebsiteEligible && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
          <p className="font-bold">Storefront-only account</p>
          <p className="mt-1 text-amber-800">
            Dropshippers and resellers can customize a catalog storefront (products, theme, and share link). Full multi-page websites are for vendor accounts.
          </p>
        </div>
      )}

      {isFullWebsiteEligible && (
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 mb-2">
            Full Brand Website Presets (Growth &amp; Pro)
          </h3>
          <div className="space-y-2">
            {growthProPresets.map((preset: StorefrontPresetDefinition) => (
              <VariantOptionCard
                key={preset.id}
                selected={draftConfig.presetId === preset.id}
                title={preset.name}
                subtitle={preset.tagline}
                badge={preset.mockupReference}
                onClick={() => onApplyPreset(preset.id)}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 mb-2">
          {isFullWebsiteEligible
            ? "Catalog Storefront Presets (Starter & Dropshipper)"
            : "Your Storefront Presets"}
        </h3>
        <div className="space-y-2">
          {starterPresets.map((preset: StorefrontPresetDefinition) => (
            <VariantOptionCard
              key={preset.id}
              selected={draftConfig.presetId === preset.id}
              title={preset.name}
              subtitle={preset.tagline}
              badge={preset.mockupReference}
              onClick={() => onApplyPreset(preset.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
