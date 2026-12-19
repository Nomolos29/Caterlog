"use client";

import React from "react";

interface StructuredSkuPreviewProps {
  sku: string;
  autoGenerateSku: boolean;
  isEditing: boolean;
  onSkuChange: (nextSku: string) => void;
  onToggleAutoGenerate: () => void;
}

export function StructuredSkuPreview({
  sku,
  autoGenerateSku,
  isEditing,
  onSkuChange,
  onToggleAutoGenerate,
}: StructuredSkuPreviewProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
          SKU Identifier *
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
            {autoGenerateSku ? "Auto-Structured" : "Custom"}
          </span>
          {!isEditing && (
            <button
              type="button"
              onClick={onToggleAutoGenerate}
              className="text-[10px] font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              {autoGenerateSku ? "Customize" : "Auto-Generate"}
            </button>
          )}
        </div>
      </div>
      <input
        type="text"
        value={sku}
        readOnly={autoGenerateSku || isEditing}
        onChange={(e) => onSkuChange(e.target.value.toUpperCase())}
        className={`w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold focus:outline-none ${
          autoGenerateSku || isEditing
            ? "bg-emerald-50/40 border-emerald-200 text-emerald-950"
            : "bg-white border-gray-200 text-gray-900 focus:border-emerald-500"
        }`}
      />
    </div>
  );
}

export default StructuredSkuPreview;
