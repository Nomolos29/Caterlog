"use client";

import React, { useState } from "react";
import type { ProductItem } from "@/lib/types";
import type { ProductSaveInput } from "@/lib/products/products-helpers";
import { buildStructuredSku } from "@/lib/products/sku-helpers";
import { Button } from "@/components/utility";

interface QuickAddProductFormProps {
  products: ProductItem[];
  onAddProduct: (input: ProductSaveInput) => Promise<boolean>;
  onCreated: () => void;
}

export function QuickAddProductForm({
  products,
  onAddProduct,
  onCreated,
}: QuickAddProductFormProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;
    setSaving(true);
    try {
      const ok = await onAddProduct({
        name,
        priceNaira: Number(price),
        stockTotal: 10,
      });
      if (ok) {
        setName("");
        setPrice("");
        onCreated();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-lg font-bold text-gray-900">Add New Product</h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Create a new item in your digital catalog for customers to browse and
          order.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Product Name
            </label>
            <input
              type="text"
              placeholder="e.g. 750ml Stainless Flask"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
                Auto-Generated SKU
              </label>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                Structured
              </span>
            </div>
            <input
              type="text"
              readOnly
              value={buildStructuredSku(name, "General", products)}
              className="w-full bg-emerald-50/40 border border-emerald-200 rounded-xl px-4 py-2 text-xs font-mono font-bold text-emerald-950 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Price (NGN)
            </label>
            <input
              type="number"
              placeholder="10000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <Button type="submit" variant="solid" loading={saving} disabled={saving}>
          Save Product
        </Button>
      </form>
    </div>
  );
}

export default QuickAddProductForm;
