"use client";

import React, { useState } from "react";
import {
  buildStructuredVariantSku,
  PRESET_COLORS,
  PRESET_SIZES,
  type ProductVariantDraft,
} from "@/lib/products/sku-helpers";
import { Button } from "@/components/utility";

interface ProductVariantsTableProps {
  parentSku: string;
  sellingPrice: number;
  hasVariants: boolean;
  onHasVariantsChange: (value: boolean) => void;
  stockTotal: number;
  onStockTotalChange: (value: number) => void;
  lowStockThreshold: number;
  onLowStockThresholdChange: (value: number) => void;
  variants: ProductVariantDraft[];
  onVariantsChange: React.Dispatch<React.SetStateAction<ProductVariantDraft[]>>;
}

export function ProductVariantsTable({
  parentSku,
  sellingPrice,
  hasVariants,
  onHasVariantsChange,
  stockTotal,
  onStockTotalChange,
  lowStockThreshold,
  onLowStockThresholdChange,
  variants,
  onVariantsChange,
}: ProductVariantsTableProps) {
  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState(sellingPrice);
  const [newVariantStock, setNewVariantStock] = useState(10);

  const [matrixColors, setMatrixColors] = useState<string[]>([]);
  const [matrixSizes, setMatrixSizes] = useState<string[]>([]);
  const [customColorInput, setCustomColorInput] = useState("");
  const [customSizeInput, setCustomSizeInput] = useState("");
  const [matrixDefaultStock, setMatrixDefaultStock] = useState(10);

  const toggleMatrixColor = (label: string) => {
    setMatrixColors((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label],
    );
  };

  const toggleMatrixSize = (label: string) => {
    setMatrixSizes((prev) =>
      prev.includes(label) ? prev.filter((s) => s !== label) : [...prev, label],
    );
  };

  const handleGenerateMatrix = () => {
    const colorsToUse = [
      ...matrixColors,
      ...customColorInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    const sizesToUse = [
      ...matrixSizes,
      ...customSizeInput
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    ];
    const uniqueColors = Array.from(new Set(colorsToUse));
    const uniqueSizes = Array.from(new Set(sizesToUse));
    if (uniqueColors.length === 0 && uniqueSizes.length === 0) return;

    const combos: string[] = [];
    if (uniqueColors.length > 0 && uniqueSizes.length > 0) {
      for (const c of uniqueColors) {
        for (const s of uniqueSizes) {
          combos.push(`${c} / ${s}`);
        }
      }
    } else if (uniqueColors.length > 0) {
      combos.push(...uniqueColors);
    } else {
      combos.push(...uniqueSizes);
    }

    const existingNames = new Set(
      variants.map((v) => v.name.trim().toLowerCase()),
    );
    const usedSkus = new Set(variants.map((v) => v.sku.toUpperCase()));
    const additions: ProductVariantDraft[] = [];
    combos.forEach((comboName, idx) => {
      if (existingNames.has(comboName.toLowerCase())) return;
      existingNames.add(comboName.toLowerCase());
      additions.push({
        id: `v-${Date.now()}-${idx}`,
        name: comboName,
        sku: buildStructuredVariantSku(
          parentSku,
          comboName,
          variants.length + additions.length,
          usedSkus,
        ),
        priceNaira: Number(sellingPrice) || 0,
        stock: Math.max(0, Number(matrixDefaultStock) || 0),
      });
    });

    if (additions.length > 0) {
      onVariantsChange((prev) => [...prev, ...additions]);
    }
    setCustomColorInput("");
    setCustomSizeInput("");
  };

  const handleAddVariant = () => {
    if (!newVariantName.trim()) return;
    const used = new Set(variants.map((v) => v.sku.toUpperCase()));
    const newV: ProductVariantDraft = {
      id: `v-${Date.now()}`,
      name: newVariantName.trim(),
      sku: buildStructuredVariantSku(
        parentSku,
        newVariantName.trim(),
        variants.length,
        used,
      ),
      priceNaira: Number(newVariantPrice) || sellingPrice,
      stock: Number(newVariantStock) || 0,
    };
    onVariantsChange((prev) => [...prev, newV]);
    setNewVariantName("");
  };

  const handleUpdateVariantField = (
    id: string,
    field: "priceNaira" | "stock",
    value: number,
  ) => {
    onVariantsChange((prev) =>
      prev.map((v) =>
        v.id === id ? { ...v, [field]: Math.max(0, value) } : v,
      ),
    );
  };

  return (
    <div className="space-y-4 border-t border-gray-100 pt-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-gray-900">
            Variants &amp; Options Matrix
          </div>
          <div className="text-[11px] text-gray-500">
            Allow customers to choose size, color, or capacity.
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hasVariants}
            onChange={(e) => onHasVariantsChange(e.target.checked)}
            className="rounded text-emerald-600 cursor-pointer"
          />
          <span className="text-xs font-semibold text-gray-700">
            Enable Variants
          </span>
        </label>
      </div>

      {!hasVariants && (
        <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1">
              Available Stock Quantity (Units) *
            </label>
            <input
              type="number"
              min={0}
              value={stockTotal}
              onChange={(e) =>
                onStockTotalChange(Math.max(0, Number(e.target.value) || 0))
              }
              placeholder="e.g. 25"
              className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-bold text-gray-900 focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[10px] text-gray-500 mt-1">
              Synced directly with live inventory reservations &amp; storefront
              checkout.
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1">
              Low Stock Alert Threshold
            </label>
            <input
              type="number"
              min={0}
              value={lowStockThreshold}
              onChange={(e) =>
                onLowStockThresholdChange(
                  Math.max(0, Number(e.target.value) || 0),
                )
              }
              className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      )}

      {hasVariants && (
        <div className="space-y-4">
          {/* Structured Color & Size Matrix Generator */}
          <div className="bg-emerald-50/40 border border-emerald-200/70 rounded-2xl p-4 space-y-3">
            <div>
              <div className="text-xs font-extrabold text-gray-900">
                🎨 Color &amp; Size Matrix Generator
              </div>
              <p className="text-[11px] text-gray-500">
                Select colors and/or sizes to automatically generate structured
                combinations with live swatches on your storefront.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
                Colors ({matrixColors.length} selected)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_COLORS.map((c) => {
                  const active = matrixColors.includes(c.label);
                  return (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => toggleMatrixColor(c.label)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customColorInput}
                onChange={(e) => setCustomColorInput(e.target.value)}
                placeholder="Or type custom colors separated by commas (e.g. Wine, Champagne, Olive)"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-[11px] text-gray-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
                Sizes ({matrixSizes.length} selected)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SIZES.map((sz) => {
                  const active = matrixSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleMatrixSize(sz)}
                      className={`min-w-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customSizeInput}
                onChange={(e) => setCustomSizeInput(e.target.value)}
                placeholder="Or type custom sizes/volumes separated by commas (e.g. 250ML, 500ML, 128GB)"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-[11px] text-gray-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-semibold text-gray-600">
                  Default stock per variant:
                </span>
                <input
                  type="number"
                  min={0}
                  value={matrixDefaultStock}
                  onChange={(e) =>
                    setMatrixDefaultStock(
                      Math.max(0, Number(e.target.value) || 0),
                    )
                  }
                  className="w-20 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold text-gray-900"
                />
              </div>
              <Button variant="solid" size="xs" onClick={handleGenerateMatrix}>
                ✨ Generate Variations
              </Button>
            </div>
          </div>

          {/* Variants Table */}
          <div className="border border-gray-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-[10px] font-bold uppercase text-gray-400 border-b border-gray-200">
                <tr>
                  <th className="py-2.5 px-4">Variant Name</th>
                  <th className="py-2.5 px-4">SKU</th>
                  <th className="py-2.5 px-4">Retail Price (NGN)</th>
                  <th className="py-2.5 px-4">Available Stock</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {variants.map((v) => (
                  <tr key={v.id} className="hover:bg-gray-50/60">
                    <td className="py-2.5 px-4 font-semibold text-gray-900">
                      {v.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500">
                      {v.sku}
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={0}
                        value={v.priceNaira}
                        onChange={(e) =>
                          handleUpdateVariantField(
                            v.id,
                            "priceNaira",
                            Number(e.target.value) || 0,
                          )
                        }
                        className="w-28 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold text-gray-900 focus:outline-none focus:border-emerald-500"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) =>
                          handleUpdateVariantField(
                            v.id,
                            "stock",
                            Number(e.target.value) || 0,
                          )
                        }
                        className={`w-20 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:border-emerald-500 ${
                          v.stock <= lowStockThreshold
                            ? "text-rose-600"
                            : "text-gray-900"
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onVariantsChange((prev) =>
                            prev.filter((item) => item.id !== v.id),
                          )
                        }
                        className="text-gray-400 hover:text-rose-600 font-bold px-1.5 cursor-pointer"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Variant Inline Bar */}
          <div className="flex flex-col sm:flex-row gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs">
            <input
              type="text"
              placeholder="Variant name (e.g. 500ml / Navy Blue)"
              value={newVariantName}
              onChange={(e) => setNewVariantName(e.target.value)}
              className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              placeholder="Price (NGN)"
              value={newVariantPrice}
              onChange={(e) => setNewVariantPrice(Number(e.target.value))}
              className="w-28 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              placeholder="Stock"
              value={newVariantStock}
              onChange={(e) => setNewVariantStock(Number(e.target.value))}
              className="w-20 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
            <Button variant="solid" size="xs" onClick={handleAddVariant}>
              + Add Variant
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductVariantsTable;
