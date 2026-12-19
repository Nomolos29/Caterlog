"use client";

import React, { useMemo, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import { useProducts } from "@/hooks/use-products";
import {
  buildHierarchicalCategories,
  type VendorCategoryNode,
} from "@/lib/products/sku-helpers";
import { Button } from "@/components/utility";

interface ProductCategorySelectorProps {
  vendorCategories: VendorCategoryNode[];
  selectedCategoryIds: string[];
  onVendorCategoriesChange: (next: VendorCategoryNode[]) => void;
  onSelectedCategoryIdsChange: (next: string[]) => void;
  onPrimaryCategoryNameChange: (name: string) => void;
}

export function ProductCategorySelector({
  vendorCategories,
  selectedCategoryIds,
  onVendorCategoriesChange,
  onSelectedCategoryIdsChange,
  onPrimaryCategoryNameChange,
}: ProductCategorySelectorProps) {
  const [quickCatName, setQuickCatName] = useState("");
  const [quickCatParentId, setQuickCatParentId] = useState("");

  const orderedCategories = useMemo(
    () => buildHierarchicalCategories(vendorCategories),
    [vendorCategories],
  );

  const { saveVendorCategoryMutation } = useProducts({ notifyOnError: true });

  const quickAddMutation = useAsyncMutation(
    async () => {
      if (!quickCatName.trim()) return;
      const res = (await saveVendorCategoryMutation.run({
        name: quickCatName.trim(),
        parentId: quickCatParentId || null,
      })) as
        | {
            category?: { id: string; name: string };
            categories?: VendorCategoryNode[];
          }
        | undefined;
      if (!res) return;
      if (Array.isArray(res.categories)) {
        onVendorCategoriesChange(res.categories);
      }
      if (res.category?.id) {
        const nextIds = selectedCategoryIds.includes(res.category.id)
          ? selectedCategoryIds
          : [...selectedCategoryIds, res.category.id];
        onSelectedCategoryIdsChange(nextIds);
        onPrimaryCategoryNameChange(res.category.name);
      }
      setQuickCatName("");
      setQuickCatParentId("");
    },
    { notifyOnError: false },
  );

  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
        Product Categories (Select all that apply)
      </label>
      <div className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
        {vendorCategories.length === 0 ? (
          <p className="text-[11px] text-gray-400">
            No categories yet — add your first category below or in Products →
            Categories.
          </p>
        ) : (
          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
            {orderedCategories.map(({ cat, depth }) => {
              const checked = selectedCategoryIds.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer hover:text-emerald-700"
                  style={{ paddingLeft: `${depth * 14}px` }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? selectedCategoryIds.filter((id) => id !== cat.id)
                        : [...selectedCategoryIds, cat.id];
                      onSelectedCategoryIdsChange(next);
                      const first = vendorCategories.find(
                        (vc) => vc.id === next[0],
                      );
                      if (first) onPrimaryCategoryNameChange(first.name);
                    }}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className={depth === 0 ? "font-bold" : "font-medium"}>
                    {cat.name}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Inline Quick Add Category */}
        <div className="pt-2 border-t border-gray-100 flex flex-wrap gap-1.5">
          <input
            type="text"
            placeholder="Quick add category..."
            value={quickCatName}
            onChange={(e) => setQuickCatName(e.target.value)}
            className="flex-1 min-w-[110px] px-2.5 py-1.5 text-[11px] rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:border-emerald-500"
          />
          {vendorCategories.length > 0 && (
            <select
              value={quickCatParentId}
              onChange={(e) => setQuickCatParentId(e.target.value)}
              className="px-2 py-1.5 text-[11px] rounded-lg border border-gray-200 bg-white max-w-[110px]"
            >
              <option value="">Parent: None</option>
              {vendorCategories.map((vc) => (
                <option key={vc.id} value={vc.id}>
                  Under: {vc.name}
                </option>
              ))}
            </select>
          )}
          <Button
            variant="solid"
            size="xs"
            loading={quickAddMutation.loading}
            disabled={quickAddMutation.loading || !quickCatName.trim()}
            onClick={() => void quickAddMutation.run()}
          >
            + Add
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ProductCategorySelector;
