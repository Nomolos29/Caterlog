"use client";

import type { Dispatch, SetStateAction } from "react";
import type {
  BorderRadiusToken,
  CardToneToken,
  StorefrontConfig,
} from "@/lib/storefront-presets";
import {
  ACCENT_COLOR_SWATCHES,
  FONT_PAIRING_OPTIONS,
  HEADING_STYLE_OPTIONS,
  SURFACE_MODE_OPTIONS,
} from "@/lib/storefront/storefront-helpers";
import { VariantOptionCard } from "./variant-option-card";

export interface StorefrontThemeEditorProps {
  draftConfig: StorefrontConfig;
  setDraftConfig: Dispatch<SetStateAction<StorefrontConfig>>;
}

export function StorefrontThemeEditor({
  draftConfig,
  setDraftConfig,
}: StorefrontThemeEditorProps) {
  return (
    <div className="space-y-5 text-xs">
      <div>
        <label className="block font-bold text-gray-800 mb-2">
          Brand Primary Accent Color
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENT_COLOR_SWATCHES.map((swatch) => {
            const isSelected =
              draftConfig.theme.accentColor.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                onClick={() =>
                  setDraftConfig((prev: StorefrontConfig) => ({
                    ...prev,
                    theme: { ...prev.theme, accentColor: swatch.hex },
                  }))
                }
                className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                  isSelected ? "scale-115 ring-2 ring-offset-2 ring-indigo-600" : ""
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          <input
            type="color"
            value={draftConfig.theme.accentColor}
            onChange={(e) =>
              setDraftConfig((prev: StorefrontConfig) => ({
                ...prev,
                theme: { ...prev.theme, accentColor: e.target.value },
              }))
            }
            className="w-8 h-8 rounded-lg cursor-pointer border border-gray-200"
          />
        </div>
      </div>

      <div>
        <label className="block font-bold text-gray-800 mb-2">
          Typography Pairing
        </label>
        <div className="grid grid-cols-2 gap-2">
          {FONT_PAIRING_OPTIONS.map((f) => (
            <VariantOptionCard
              key={f.id}
              selected={draftConfig.theme.fontPairing === f.id}
              title={f.label}
              subtitle={f.sub}
              onClick={() =>
                setDraftConfig((prev: StorefrontConfig) => ({
                  ...prev,
                  theme: { ...prev.theme, fontPairing: f.id },
                }))
              }
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block font-bold text-gray-800 mb-2">
          Page Surface Mode
        </label>
        <div className="grid grid-cols-2 gap-2">
          {SURFACE_MODE_OPTIONS.map((s) => (
            <VariantOptionCard
              key={s.id}
              selected={draftConfig.theme.surfaceMode === s.id}
              title={s.label}
              subtitle={s.sub}
              onClick={() =>
                setDraftConfig((prev: StorefrontConfig) => ({
                  ...prev,
                  theme: { ...prev.theme, surfaceMode: s.id },
                }))
              }
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block font-bold text-gray-800 mb-2">
          Section Heading Style
        </label>
        <div className="grid grid-cols-2 gap-2">
          {HEADING_STYLE_OPTIONS.map((h) => (
            <VariantOptionCard
              key={h.id}
              selected={draftConfig.sectionHeadingStyle === h.id}
              title={h.label}
              subtitle={h.sub}
              onClick={() =>
                setDraftConfig((prev: StorefrontConfig) => ({
                  ...prev,
                  sectionHeadingStyle: h.id,
                }))
              }
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-bold text-gray-800 mb-1.5">
            Corner Radius
          </label>
          <select
            value={draftConfig.theme.borderRadius}
            onChange={(e) =>
              setDraftConfig((prev: StorefrontConfig) => ({
                ...prev,
                theme: {
                  ...prev.theme,
                  borderRadius: e.target.value as BorderRadiusToken,
                },
              }))
            }
            className="w-full px-3 py-2 rounded-xl border border-gray-200 font-semibold"
          >
            <option value="sharp">Sharp (0px)</option>
            <option value="soft">Soft (8px)</option>
            <option value="rounded">Rounded (16px)</option>
            <option value="pill">Pill (24px)</option>
          </select>
        </div>

        <div>
          <label className="block font-bold text-gray-800 mb-1.5">
            Card Backdrop
          </label>
          <select
            value={draftConfig.theme.cardTone}
            onChange={(e) =>
              setDraftConfig((prev: StorefrontConfig) => ({
                ...prev,
                theme: {
                  ...prev.theme,
                  cardTone: e.target.value as CardToneToken,
                },
              }))
            }
            className="w-full px-3 py-2 rounded-xl border border-gray-200 font-semibold"
          >
            <option value="studio-gray">Studio Neutral Gray</option>
            <option value="pastel-tint">Multi-Color Pastel Tints</option>
            <option value="pure-white">Pure White</option>
            <option value="warm-sand">Editorial Warm Sand</option>
          </select>
        </div>
      </div>
    </div>
  );
}
