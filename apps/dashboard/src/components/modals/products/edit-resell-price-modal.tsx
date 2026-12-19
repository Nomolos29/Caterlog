"use client";

import React from "react";
import type { ResellingItem } from "@/lib/products/products-helpers";
import { Button, ModalShell } from "@/components/utility";

interface EditResellPriceModalProps {
  item: ResellingItem | null;
  priceInput: string;
  onPriceChange: (value: string) => void;
  saving: boolean;
  onClose: () => void;
  onSubmit: () => void;
}

export function EditResellPriceModal({
  item,
  priceInput,
  onPriceChange,
  saving,
  onClose,
  onSubmit,
}: EditResellPriceModalProps) {
  if (!item) return null;

  const projectedProfit = (Number(priceInput) || 0) - item.cost;

  return (
    <ModalShell
      open={Boolean(item)}
      onClose={onClose}
      badge="Reseller Markup"
      title="Edit Reselling Price"
      subtitle={item.name}
      size="sm"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="solid"
            size="sm"
            loading={saving}
            disabled={saving}
            onClick={onSubmit}
          >
            Save Price
          </Button>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4 text-xs"
      >
        <div className="bg-gray-50 rounded-xl p-3.5 space-y-1.5 border border-gray-100">
          <div className="flex justify-between">
            <span className="text-gray-500">Supplier wholesale cost</span>
            <span className="font-semibold text-gray-900">
              ₦{item.cost.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Projected profit / unit</span>
            <span
              className={`font-bold ${projectedProfit > 0 ? "text-emerald-700" : "text-rose-600"}`}
            >
              ₦{projectedProfit.toLocaleString()}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
            Your Retail Selling Price (₦)
          </label>
          <input
            type="number"
            min={1}
            required
            value={priceInput}
            onChange={(e) => onPriceChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-semibold"
          />
        </div>
      </form>
    </ModalShell>
  );
}

export default EditResellPriceModal;
