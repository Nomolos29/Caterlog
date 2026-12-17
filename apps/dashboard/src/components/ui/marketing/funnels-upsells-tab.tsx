"use client";

import React, { useState } from "react";
import type { ProductItem } from "@/lib/types";
import type { MarketingState } from "@/hooks/use-marketing-state";
import { Button, StatusBadge } from "@/components/utility";
import { notify } from "@/components/utility/feedback-provider";

interface FunnelsUpsellsTabProps {
  marketing: MarketingState;
  products: ProductItem[];
}

export function FunnelsUpsellsTab({
  marketing,
  products,
}: FunnelsUpsellsTabProps) {
  const {
    upsells,
    combos,
    quantityDiscounts,
    categories,
    busy,
    saveUpsell,
    deleteUpsell,
    saveCombo,
    deleteCombo,
    saveQtyDiscount,
    deleteQtyDiscount,
    toggleItem,
  } = marketing;

  // Upsells draft state
  const [upsellTitle, setUpsellTitle] = useState("");
  const [upsellBadge, setUpsellBadge] = useState("One-Time Add-On");
  const [upsellTriggerSku, setUpsellTriggerSku] = useState("");
  const [upsellTargetSku, setUpsellTargetSku] = useState("");
  const [upsellDiscountPct, setUpsellDiscountPct] = useState("15");

  // Combos draft state
  const [comboTitle, setComboTitle] = useState("");
  const [comboDesc, setComboDesc] = useState("");
  const [comboSkus, setComboSkus] = useState<string[]>([]);
  const [comboDiscountPct, setComboDiscountPct] = useState("15");

  // Auto Quantity Discount draft state
  const [qtyRuleName, setQtyRuleName] = useState("");
  const [qtyMinCount, setQtyMinCount] = useState("3");
  const [qtyDiscountPct, setQtyDiscountPct] = useState("10");
  const [qtyCategory, setQtyCategory] = useState("");

  const handleSaveUpsell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upsellTitle.trim() || !upsellTargetSku) {
      notify.error("Enter an offer title and pick an upsell product.");
      return;
    }
    const ok = await saveUpsell({
      title: upsellTitle.trim(),
      badgeText: upsellBadge.trim() || "One-Time Add-On",
      triggerProductSkus: upsellTriggerSku ? [upsellTriggerSku] : [],
      upsellProductSku: upsellTargetSku,
      offerDiscountPercent: Number(upsellDiscountPct) || 0,
    });
    if (ok) {
      setUpsellTitle("");
      setUpsellTargetSku("");
    }
  };

  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comboTitle.trim() || comboSkus.length < 2) {
      notify.error("Enter a combo title and select at least 2 products.");
      return;
    }
    const ok = await saveCombo({
      title: comboTitle.trim(),
      description: comboDesc.trim(),
      productSkus: comboSkus,
      discountPercent: Math.max(1, Number(comboDiscountPct) || 10),
    });
    if (ok) {
      setComboTitle("");
      setComboDesc("");
      setComboSkus([]);
    }
  };

  const handleSaveQtyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyRuleName.trim()) {
      notify.error("Enter a name for this automatic quantity discount.");
      return;
    }
    const ok = await saveQtyDiscount({
      name: qtyRuleName.trim(),
      minQuantity: Math.max(2, Number(qtyMinCount) || 2),
      discountPercent: Math.max(1, Number(qtyDiscountPct) || 10),
      category: qtyCategory || undefined,
    });
    if (ok) {
      setQtyRuleName("");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1A. Product Upsells / Order Bumps */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            1. Product Upsells &amp; Order Bumps
          </h3>
          <p className="text-[11px] text-slate-500">
            Spotlight an add-on product on Single Product Pages and Checkout to
            lift average order value.
          </p>
        </div>
        <form onSubmit={handleSaveUpsell} className="space-y-2.5">
          <input
            type="text"
            required
            placeholder="Offer Headline (e.g. Add Matching Belt for 15% Off)"
            value={upsellTitle}
            onChange={(e) => setUpsellTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <select
            value={upsellTriggerSku}
            onChange={(e) => setUpsellTriggerSku(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Trigger: Show on ALL Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.skuCode}>
                When viewing: {p.name}
              </option>
            ))}
          </select>
          <select
            required
            value={upsellTargetSku}
            onChange={(e) => setUpsellTargetSku(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Select Upsell Product *</option>
            {products.map((p) => (
              <option key={p.id} value={p.skuCode}>
                {p.name} ({p.basePriceFormatted})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Badge (e.g. Hot Add-On)"
              value={upsellBadge}
              onChange={(e) => setUpsellBadge(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="number"
              min={0}
              max={80}
              placeholder="% Off"
              value={upsellDiscountPct}
              onChange={(e) => setUpsellDiscountPct(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <Button
            type="submit"
            variant="solid"
            fullWidth
            disabled={busy || products.length === 0}
          >
            + Publish Upsell Offer
          </Button>
        </form>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          {upsells.length === 0 ? (
            <p className="text-[11px] text-slate-400">No upsell offers yet.</p>
          ) : (
            upsells.map((u) => {
              const prod = products.find(
                (p) => p.skuCode === u.upsellProductSku,
              );
              return (
                <div
                  key={u.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                    u.active
                      ? "bg-emerald-50/40 border-emerald-200"
                      : "bg-slate-50 border-slate-200 opacity-75"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 truncate">
                        {u.title}
                      </span>
                      <StatusBadge
                        tone={u.active ? "success" : "neutral"}
                        label={u.active ? "Active" : "Paused"}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Add-on: {prod?.name || u.upsellProductSku} ·{" "}
                      {u.offerDiscountPercent}% off
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant={u.active ? "default" : "solid"}
                      size="xs"
                      disabled={busy}
                      onClick={() =>
                        void toggleItem("upsells", u.id, !u.active, "Upsell")
                      }
                    >
                      {u.active ? "Pause" : "Activate"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={busy}
                      onClick={() => void deleteUpsell(u.id)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 1B. Product Combos / Frequently Bought Together */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            2. Product Combos &amp; Bundles
          </h3>
          <p className="text-[11px] text-slate-500">
            Bundle 2+ products as &quot;Frequently Bought Together&quot; with a
            1-click bundle discount.
          </p>
        </div>
        <form onSubmit={handleSaveCombo} className="space-y-2.5">
          <input
            type="text"
            required
            placeholder="Bundle Name (e.g. Complete Skincare Trio)"
            value={comboTitle}
            onChange={(e) => setComboTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="text"
            placeholder="Short pitch (e.g. Everything you need + save 15%)"
            value={comboDesc}
            onChange={(e) => setComboDesc(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <div className="max-h-36 overflow-y-auto p-2.5 rounded-xl border border-slate-200 space-y-1.5 bg-slate-50">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Pick 2+ Products ({comboSkus.length} selected)
            </div>
            {products.map((p) => {
              const checked = comboSkus.includes(p.skuCode);
              return (
                <label
                  key={p.id}
                  className="flex items-center gap-2 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setComboSkus((prev) =>
                        checked
                          ? prev.filter((s) => s !== p.skuCode)
                          : [...prev, p.skuCode],
                      )
                    }
                  />
                  <span className="truncate flex-1">{p.name}</span>
                  <span className="text-[10px] font-bold text-slate-500">
                    {p.basePriceFormatted}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-slate-700 shrink-0">
              Bundle Discount %
            </label>
            <input
              type="number"
              min={1}
              max={70}
              value={comboDiscountPct}
              onChange={(e) => setComboDiscountPct(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <Button
            type="submit"
            variant="solid"
            fullWidth
            disabled={busy || comboSkus.length < 2}
          >
            + Create Product Combo
          </Button>
        </form>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          {combos.length === 0 ? (
            <p className="text-[11px] text-slate-400">No product combos yet.</p>
          ) : (
            combos.map((c) => (
              <div
                key={c.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  c.active
                    ? "bg-emerald-50/40 border-emerald-200"
                    : "bg-slate-50 border-slate-200 opacity-75"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 truncate">
                      {c.title}
                    </span>
                    <StatusBadge
                      tone={c.active ? "success" : "neutral"}
                      label={c.active ? "Active" : "Paused"}
                    />
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold">
                    {c.productSkus.length} products · Save {c.discountPercent}%
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant={c.active ? "default" : "solid"}
                    size="xs"
                    disabled={busy}
                    onClick={() =>
                      void toggleItem("combos", c.id, !c.active, "Combo")
                    }
                  >
                    {c.active ? "Pause" : "Activate"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={busy}
                    onClick={() => void deleteCombo(c.id)}
                    className="text-rose-600 hover:text-rose-700"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 1C. Automatic Quantity / Volume Discounts */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            3. Automatic Quantity Discounts
          </h3>
          <p className="text-[11px] text-slate-500">
            Auto-apply tiered discounts when shoppers buy 2+, 3+, or 5+
            items—no coupon needed.
          </p>
        </div>
        <form onSubmit={handleSaveQtyDiscount} className="space-y-2.5">
          <input
            type="text"
            required
            placeholder="Rule Name (e.g. Buy 3+ Get 10% Off)"
            value={qtyRuleName}
            onChange={(e) => setQtyRuleName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Min Items
              </label>
              <input
                type="number"
                min={2}
                value={qtyMinCount}
                onChange={(e) => setQtyMinCount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Auto % Off
              </label>
              <input
                type="number"
                min={1}
                max={70}
                value={qtyDiscountPct}
                onChange={(e) => setQtyDiscountPct(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <select
            value={qtyCategory}
            onChange={(e) => setQtyCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Applies to: Entire Store</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>
          <Button type="submit" variant="solid" fullWidth disabled={busy}>
            + Activate Auto Discount Rule
          </Button>
        </form>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          {quantityDiscounts.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              No automatic quantity rules yet.
            </p>
          ) : (
            quantityDiscounts.map((q) => (
              <div
                key={q.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  q.active
                    ? "bg-emerald-50/70 border-emerald-200"
                    : "bg-slate-50 border-slate-200 opacity-75"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 truncate">
                      {q.name}
                    </span>
                    <StatusBadge
                      tone={q.active ? "success" : "neutral"}
                      label={q.active ? "Active" : "Paused"}
                    />
                  </div>
                  <div className="text-[10px] text-emerald-800 font-semibold">
                    Buy {q.minQuantity}+ items → {q.discountPercent}% off{" "}
                    {q.category ? `(${q.category})` : "(Storewide)"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant={q.active ? "default" : "solid"}
                    size="xs"
                    disabled={busy}
                    onClick={() =>
                      void toggleItem(
                        "quantity-discounts",
                        q.id,
                        !q.active,
                        "Discount rule",
                      )
                    }
                  >
                    {q.active ? "Pause" : "Activate"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={busy}
                    onClick={() => void deleteQtyDiscount(q.id)}
                    className="text-rose-600 hover:text-rose-700"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default FunnelsUpsellsTab;
