"use client";

import React, { useState } from "react";
import { resolveImageUrl } from "@/lib/api";
import { getLgasForState } from "@caterlog/shared";
import type { MarketBoostState } from "@/hooks/use-market-boost-state";
import type { WholesaleDiscountRule } from "@/lib/types";
import { NIGERIAN_STATES } from "@/lib/market-boost/market-boost-helpers";
import { Button, StatusBadge } from "@/components/utility";

interface MarketBoostSetupTabProps {
  state: MarketBoostState;
}

export function MarketBoostSetupTab({ state }: MarketBoostSetupTabProps) {
  const {
    products,
    vendorName,
    businessName,
    category,
    setCategory,
    vendorState,
    setVendorState,
    vendorCity,
    setVendorCity,
    shippingScope,
    setShippingScope,
    allowInterstate,
    setAllowInterstate,
    coveredStates,
    setCoveredStates,
    coveredLgas,
    setCoveredLgas,
    targetSpecificLgas,
    setTargetSpecificLgas,
    description,
    setDescription,
    moq,
    setMoq,
    startingPrice,
    setStartingPrice,
    fulfillment,
    setFulfillment,
    deliveryNote,
    setDeliveryNote,
    listingPublished,
    mirroredCategories,
    wholesaleDiscountRules,
    previewReseller,
    setPreviewReseller,
    categorizedProducts,
    networkResellers,
    effectiveMirroredSkus,
    mirroredProducts,
    liveStartingPrice,
    liveTotalStock,
    previewCoverProduct,
    featuredCatalogsCount,
    visibilityBadge,
    hasUnsavedChanges,
    draftSaved,
    publishSuccess,
    syncState,
    isSaving,
    markDirty,
    toggleEntireCategoryMirror,
    toggleSingleProductMirror,
    selectAllCatalogForMirror,
    clearAllCatalogMirror,
    handleScopeChange,
    toggleCoveredState,
    selectSouthWestStates,
    selectMajorHubs,
    addDiscountRule,
    toggleDiscountRule,
    deleteDiscountRule,
    getEffectivePrice,
    saveDraft,
    setShowDirPreviewModal,
    setShowPublishConfirmModal,
  } = state;

  // Local UI state for category accordions & discount rule builder
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});
  const [ruleName, setRuleName] = useState("");
  const [ruleType, setRuleType] = useState<"PERCENTAGE" | "FLAT_NAIRA">(
    "PERCENTAGE",
  );
  const [ruleValue, setRuleValue] = useState("10");
  const [ruleScope, setRuleScope] = useState<
    "ENTIRE_MIRROR_CATALOG" | "CATEGORY" | "SPECIFIC_PRODUCTS"
  >("ENTIRE_MIRROR_CATALOG");
  const [ruleTargetCategories, setRuleTargetCategories] = useState<string[]>(
    [],
  );
  const [ruleTargetSkus, setRuleTargetSkus] = useState<string[]>([]);
  const [ruleResellerScope, setRuleResellerScope] = useState<
    "ALL_RESELLERS" | "SPECIFIC_RESELLERS"
  >("ALL_RESELLERS");
  const [ruleTargetResellers, setRuleTargetResellers] = useState<string[]>([]);
  const [customResellerInput, setCustomResellerInput] = useState("");

  const handleAddDiscountRule = () => {
    const numericVal = Number(ruleValue);
    if (!Number.isFinite(numericVal) || numericVal <= 0) return;
    if (ruleScope === "CATEGORY" && ruleTargetCategories.length === 0) return;
    if (ruleScope === "SPECIFIC_PRODUCTS" && ruleTargetSkus.length === 0) return;
    if (
      ruleResellerScope === "SPECIFIC_RESELLERS" &&
      ruleTargetResellers.length === 0
    ) {
      return;
    }

    const autoLabel =
      ruleName.trim() ||
      `${ruleType === "PERCENTAGE" ? `${numericVal}% Off` : `₦${numericVal.toLocaleString()} Off`} · ${
        ruleScope === "ENTIRE_MIRROR_CATALOG"
          ? "Entire Mirror Catalog"
          : ruleScope === "CATEGORY"
            ? ruleTargetCategories.join(", ")
            : `${ruleTargetSkus.length} Product(s)`
      }`;

    const newRule: WholesaleDiscountRule = {
      id: `wdisc-${Date.now()}`,
      name: autoLabel,
      discountType: ruleType,
      value: numericVal,
      scope: ruleScope,
      targetCategories: ruleScope === "CATEGORY" ? ruleTargetCategories : [],
      targetProductSkus:
        ruleScope === "SPECIFIC_PRODUCTS" ? ruleTargetSkus : [],
      resellerScope: ruleResellerScope,
      targetResellers:
        ruleResellerScope === "SPECIFIC_RESELLERS" ? ruleTargetResellers : [],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    addDiscountRule(newRule);
    setRuleName("");
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Eligibility Banner */}
      <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-1">
        <div className="font-bold text-emerald-900 flex items-center gap-1.5">
          <span>✓</span>
          <span>
            Market Boost Active by Default in Your Subscription Tier
          </span>
        </div>
        <p className="text-[11px] text-emerald-800 leading-relaxed">
          {businessName || vendorName || "Your store"} has full wholesale
          directory &amp; reseller mirroring access included in your plan.
          Select the products you want resellers to see below, then click{" "}
          <strong>Publish &amp; Sync to Database</strong> when you are done.
        </p>
      </div>

      {/* 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Wholesale Listing Details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Wholesale Directory Profile
                </h3>
                <p className="text-[11px] text-gray-500">
                  Supplier identity:{" "}
                  <span className="font-semibold text-gray-800">
                    {businessName || vendorName}
                  </span>{" "}
                  · Synced from Profile Settings
                </p>
              </div>
              <StatusBadge tone="emerald" label="Wholesale Supplier" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    markDirty();
                  }}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>Home &amp; living</option>
                  <option>Kitchenware</option>
                  <option>Storage &amp; Organization</option>
                  <option>Electronics &amp; Gadgets</option>
                  <option>Fashion &amp; Apparel</option>
                  <option>Beauty &amp; Personal Care</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Base State (HQ / Warehouse)
                </label>
                <select
                  value={vendorState}
                  onChange={(e) => {
                    const newState = e.target.value;
                    setVendorState(newState);
                    if (shippingScope === "LOCAL_STATE") {
                      setCoveredStates([newState]);
                    } else if (!coveredStates.includes(newState)) {
                      setCoveredStates([...coveredStates, newState]);
                    }
                    markDirty();
                  }}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white font-medium text-gray-900"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  City / Hub Area
                </label>
                <input
                  type="text"
                  value={vendorCity}
                  onChange={(e) => {
                    setVendorCity(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. Ikeja, Trade Fair, Alaba"
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Wholesale description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  markDirty();
                }}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg resize-none focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Geographic Visibility & Interstate Mirroring Scope */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span>📍</span>
                  <span>
                    Geographic Visibility &amp; Interstate Mirroring Scope
                  </span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Define which regions can discover your catalogs. Restrict
                  visibility if you cannot ship interstate.
                </p>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border self-start sm:self-center ${visibilityBadge.color}`}
              >
                {visibilityBadge.label}
              </span>
            </div>

            {/* Scope Selector Options */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-2">
                Delivery &amp; Reseller Discovery Reach
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleScopeChange("LOCAL_STATE")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    shippingScope === "LOCAL_STATE"
                      ? "border-emerald-600 bg-emerald-50/50 shadow-2xs ring-1 ring-emerald-600"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <div className="font-bold text-gray-900 flex items-center justify-between">
                    <span>🏢 Local State Only</span>
                    {shippingScope === "LOCAL_STATE" && (
                      <span className="text-emerald-700 text-xs font-bold">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    Only resellers in <strong>{vendorState}</strong> can view
                    &amp; mirror your products. No interstate orders.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleScopeChange("SELECTED_STATES")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    shippingScope === "SELECTED_STATES"
                      ? "border-emerald-600 bg-emerald-50/50 shadow-2xs ring-1 ring-emerald-600"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <div className="font-bold text-gray-900 flex items-center justify-between">
                    <span>🗺️ Selected States</span>
                    {shippingScope === "SELECTED_STATES" && (
                      <span className="text-emerald-700 text-xs font-bold">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    Choose specific states reachable by your preferred
                    interstate logistics &amp; haulage partners.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleScopeChange("NATIONWIDE")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    shippingScope === "NATIONWIDE"
                      ? "border-emerald-600 bg-emerald-50/50 shadow-2xs ring-1 ring-emerald-600"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <div className="font-bold text-gray-900 flex items-center justify-between">
                    <span>🌐 Nationwide</span>
                    {shippingScope === "NATIONWIDE" && (
                      <span className="text-emerald-700 text-xs font-bold">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    Visible to all resellers across Nigeria (36 States + FCT).
                    Full wholesale national distribution.
                  </p>
                </button>
              </div>
            </div>

            {/* Interstate Mirroring Toggle & Guardrail */}
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900 text-xs">
                    Allow Interstate Resellers to Mirror Catalog
                  </div>
                  <p className="text-[11px] text-gray-500">
                    When turned off, resellers registered outside your delivery
                    area cannot mirror your inventory.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (shippingScope === "LOCAL_STATE" && !allowInterstate) {
                      setShippingScope("SELECTED_STATES");
                      setAllowInterstate(true);
                    } else {
                      setAllowInterstate(!allowInterstate);
                    }
                    markDirty();
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    allowInterstate ? "bg-[#0d5c3a]" : "bg-gray-300"
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      allowInterstate ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {!allowInterstate ? (
                <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg text-amber-900 text-[11px] flex items-start gap-2">
                  <span className="text-amber-700 text-sm">🔒</span>
                  <div>
                    <strong className="font-semibold">
                      Interstate Mirroring Blocked:
                    </strong>{" "}
                    Only verified merchants operating in{" "}
                    <strong>{vendorState}</strong> can mirror your inventory.
                    This protects you from interstate haulage delays, transit
                    damages, and failed order fulfillment disputes.
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-lg text-emerald-900 text-[11px] flex items-start gap-2">
                  <span className="text-emerald-700 text-sm">✓</span>
                  <div>
                    <strong className="font-semibold">
                      Interstate Mirroring Enabled:
                    </strong>{" "}
                    Resellers in your designated states can mirror your
                    wholesale catalog and fulfill orders through your warehouse
                    dispatch desk.
                  </div>
                </div>
              )}
            </div>

            {/* State Picker for SELECTED_STATES */}
            {shippingScope === "SELECTED_STATES" && (
              <div className="space-y-3 pt-1 border-t border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block text-[11px] font-semibold text-gray-700">
                    Covered States ({coveredStates.length} of{" "}
                    {NIGERIAN_STATES.length} selected)
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={selectSouthWestStates}
                    >
                      + South-West Hubs
                    </Button>
                    <Button variant="ghost" size="xs" onClick={selectMajorHubs}>
                      + Major Hubs
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setCoveredStates([vendorState]);
                        markDirty();
                      }}
                    >
                      Reset to Base
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 border border-gray-200 rounded-xl bg-gray-50/40">
                  {NIGERIAN_STATES.map((st) => {
                    const isSelected = coveredStates.includes(st);
                    const isBase = st === vendorState;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => toggleCoveredState(st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                          isBase
                            ? "bg-emerald-800 text-white font-bold cursor-default"
                            : isSelected
                              ? "bg-emerald-600 text-white shadow-2xs"
                              : "bg-white border border-gray-200 text-gray-700 hover:border-gray-400"
                        }`}
                      >
                        {st} {isBase && "(HQ)"} {isSelected && !isBase && "✓"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LGA Geofencing Section */}
            {shippingScope !== "NATIONWIDE" && (
              <div className="space-y-3 pt-3 border-t border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-800">
                      LGA &amp; Territory Geofencing
                    </label>
                    <p className="text-[10px] text-gray-500">
                      Restrict catalog discovery and reseller mirroring to
                      specific Local Government Areas in {vendorState}.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-gray-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={targetSpecificLgas}
                      onChange={(e) => {
                        setTargetSpecificLgas(e.target.checked);
                        if (!e.target.checked) setCoveredLgas([]);
                        markDirty();
                      }}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Target Specific LGAs Only
                  </label>
                </div>

                {targetSpecificLgas && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-gray-500">
                      <span>
                        Available LGAs in {vendorState} ({coveredLgas.length}{" "}
                        selected):
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCoveredLgas(getLgasForState(vendorState));
                            markDirty();
                          }}
                          className="text-emerald-700 font-medium hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCoveredLgas([]);
                            markDirty();
                          }}
                          className="text-gray-500 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 border border-gray-200 rounded-xl bg-gray-50/50">
                      {getLgasForState(vendorState).map((lga) => {
                        const isSelected = coveredLgas.includes(lga);
                        return (
                          <button
                            key={lga}
                            type="button"
                            onClick={() => {
                              setCoveredLgas(
                                isSelected
                                  ? coveredLgas.filter((l) => l !== lga)
                                  : [...coveredLgas, lga],
                              );
                              markDirty();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all cursor-pointer ${
                              isSelected
                                ? "bg-emerald-600 text-white shadow-2xs font-semibold"
                                : "bg-white border border-gray-200 text-gray-700 hover:border-gray-400"
                            }`}
                          >
                            {lga} {isSelected && "✓"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Wholesale terms */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-sm font-bold text-gray-900">Wholesale terms</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Minimum order quantity
                </label>
                <input
                  type="text"
                  value={moq}
                  onChange={(e) => {
                    setMoq(e.target.value);
                    markDirty();
                  }}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Starting wholesale price
                </label>
                <input
                  type="text"
                  value={startingPrice}
                  onChange={(e) => {
                    setStartingPrice(e.target.value);
                    markDirty();
                  }}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Fulfillment options
              </label>
              <select
                value={fulfillment}
                onChange={(e) => {
                  setFulfillment(e.target.value);
                  markDirty();
                }}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
              >
                <option>Pickup or merchant-arranged delivery</option>
                <option>Nationwide shipping only</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Delivery note
              </label>
              <input
                type="text"
                value={deliveryNote}
                onChange={(e) => {
                  setDeliveryNote(e.target.value);
                  markDirty();
                }}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
              />
            </div>
          </div>

          {/* Catalogs & Products to Mirror */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Catalogs &amp; Products to Mirror
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Select individual products inside each category, or toggle{" "}
                  <strong>Entire Category</strong> to mirror every item in that
                  category.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                {hasUnsavedChanges && (
                  <StatusBadge
                    tone="warning"
                    dot
                    label="Unsaved selection (Publish or Save Draft to sync)"
                  />
                )}
                {!hasUnsavedChanges && syncState === "synced" && (
                  <StatusBadge tone="success" label="✓ Synced to PostgreSQL" />
                )}
                <StatusBadge
                  tone="emerald"
                  label={`${effectiveMirroredSkus.size} / ${products.length} products selected`}
                />
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={selectAllCatalogForMirror}
                >
                  Select All
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={clearAllCatalogMirror}
                >
                  Clear
                </Button>
              </div>
            </div>

            {categorizedProducts.length === 0 ? (
              <div className="p-6 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                No products in your catalog yet. Add products in the Products
                tab to configure mirroring.
              </div>
            ) : (
              <div className="space-y-3">
                {categorizedProducts.map((group) => {
                  const isEntireCatSelected = mirroredCategories.some(
                    (c) => c.toLowerCase() === group.category.toLowerCase(),
                  );
                  const selectedInGroup = group.items.filter((i) =>
                    effectiveMirroredSkus.has(i.skuCode.toUpperCase()),
                  ).length;
                  const isExpanded = expandedCategories[group.category] ?? true;

                  return (
                    <div
                      key={group.category}
                      className={`rounded-xl border transition-all overflow-hidden ${
                        isEntireCatSelected || selectedInGroup > 0
                          ? "border-emerald-300 bg-emerald-50/20"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/60 border-b border-gray-100">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCategories((prev) => ({
                              ...prev,
                              [group.category]: !isExpanded,
                            }))
                          }
                          className="flex items-center gap-2 text-left cursor-pointer"
                        >
                          <span className="text-gray-400 text-[10px]">
                            {isExpanded ? "▼" : "▶"}
                          </span>
                          <div>
                            <div className="font-bold text-gray-900 flex items-center gap-2">
                              <span>{group.category}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                                {selectedInGroup}/{group.items.length} selected
                              </span>
                              {isEntireCatSelected && (
                                <StatusBadge
                                  tone="success"
                                  label="Entire Category Mirrored"
                                />
                              )}
                            </div>
                            <div className="text-[11px] text-gray-400 mt-0.5">
                              {group.items.length} products · From ₦
                              {group.minPriceNaira.toLocaleString()}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <span className="text-[11px] font-medium text-gray-600">
                            Mirror entire category
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              toggleEntireCategoryMirror(
                                group.category,
                                group.items,
                              )
                            }
                            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                              isEntireCatSelected
                                ? "bg-[#0d5c3a]"
                                : "bg-gray-300"
                            }`}
                          >
                            <div
                              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                                isEntireCatSelected
                                  ? "translate-x-5"
                                  : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="divide-y divide-gray-100 bg-white">
                          {group.items.map((item) => {
                            const checked = effectiveMirroredSkus.has(
                              item.skuCode.toUpperCase(),
                            );
                            const pricing = getEffectivePrice(
                              item,
                              previewReseller,
                            );

                            return (
                              <label
                                key={item.id}
                                className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      toggleSingleProductMirror(
                                        item.skuCode,
                                        group.category,
                                        group.items,
                                      )
                                    }
                                    className="w-4 h-4 rounded border-gray-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                                  />
                                  {item.primaryImageUrl ? (
                                    <img
                                      src={resolveImageUrl(item.primaryImageUrl)}
                                      alt={item.name}
                                      className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-sm shrink-0">
                                      📦
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-gray-900 truncate">
                                      {item.name}
                                    </div>
                                    <div className="text-[10px] text-gray-400 font-mono">
                                      {item.skuCode} · {item.availableStock} in
                                      stock
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  {pricing.discountNaira > 0 ? (
                                    <div>
                                      <span className="text-[10px] line-through text-gray-400 mr-1.5">
                                        ₦{pricing.baseNaira.toLocaleString()}
                                      </span>
                                      <span className="font-bold text-emerald-700">
                                        ₦{pricing.netNaira.toLocaleString()}
                                      </span>
                                      <div className="text-[9px] text-emerald-600 font-semibold">
                                        -₦
                                        {pricing.discountNaira.toLocaleString()}{" "}
                                        ({pricing.appliedRule})
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="font-semibold text-gray-900">
                                      ₦{pricing.baseNaira.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Wholesale & Drop-Shipper Discount Rules */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span>🏷️</span>
                  <span>Wholesale &amp; Drop-Shipper Discount Rules</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Give discounts on your entire mirror catalog, an entire
                  category, or specific products—for all resellers or specific
                  drop-shippers in your network.
                </p>
              </div>
              <StatusBadge
                tone="emerald"
                label={`${wholesaleDiscountRules.filter((r) => r.isActive).length} Active Rules`}
              />
            </div>

            {/* Rule Builder Form */}
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Rule Label (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VIP Reseller Deal"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={ruleType}
                    onChange={(e) =>
                      setRuleType(
                        e.target.value as "PERCENTAGE" | "FLAT_NAIRA",
                      )
                    }
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="PERCENTAGE">Percentage (% Off)</option>
                    <option value="FLAT_NAIRA">Flat Amount (₦ Off)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    {ruleType === "PERCENTAGE"
                      ? "Discount %"
                      : "Discount Amount (₦)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={ruleType === "PERCENTAGE" ? 95 : undefined}
                    value={ruleValue}
                    onChange={(e) => setRuleValue(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                  />
                </div>
              </div>

              {/* Product Scope */}
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-gray-700">
                  Apply Discount To:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: "ENTIRE_MIRROR_CATALOG" as const,
                        label: "🌐 Entire Mirror Catalog",
                      },
                      {
                        id: "CATEGORY" as const,
                        label: "🗂️ Specific Categories",
                      },
                      {
                        id: "SPECIFIC_PRODUCTS" as const,
                        label: "📦 Specific Products",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRuleScope(opt.id)}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                        ruleScope === opt.id
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold"
                          : "border-gray-200 bg-white text-gray-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {ruleScope === "CATEGORY" && (
                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-white border border-gray-200 rounded-lg">
                    {categorizedProducts.map((g) => {
                      const active = ruleTargetCategories.includes(g.category);
                      return (
                        <button
                          key={g.category}
                          type="button"
                          onClick={() =>
                            setRuleTargetCategories(
                              active
                                ? ruleTargetCategories.filter(
                                    (c) => c !== g.category,
                                  )
                                : [...ruleTargetCategories, g.category],
                            )
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                            active
                              ? "bg-emerald-600 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          {g.category} ({g.items.length}) {active && "✓"}
                        </button>
                      );
                    })}
                  </div>
                )}

                {ruleScope === "SPECIFIC_PRODUCTS" && (
                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-white border border-gray-200 rounded-lg max-h-32 overflow-y-auto">
                    {products.map((p) => {
                      const sku = p.skuCode.toUpperCase();
                      const active = ruleTargetSkus.includes(sku);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setRuleTargetSkus(
                              active
                                ? ruleTargetSkus.filter((s) => s !== sku)
                                : [...ruleTargetSkus, sku],
                            )
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                            active
                              ? "bg-emerald-600 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          {p.name} ({p.skuCode}) {active && "✓"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reseller Audience */}
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-gray-700">
                  Eligible Drop-Shippers / Resellers:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRuleResellerScope("ALL_RESELLERS")}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                      ruleResellerScope === "ALL_RESELLERS"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold"
                        : "border-gray-200 bg-white text-gray-700"
                    }`}
                  >
                    👥 All Network Resellers &amp; Drop-Shippers
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuleResellerScope("SPECIFIC_RESELLERS")}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                      ruleResellerScope === "SPECIFIC_RESELLERS"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold"
                        : "border-gray-200 bg-white text-gray-700"
                    }`}
                  >
                    🎯 Specific Drop-Shipper / Seller in Network
                  </button>
                </div>

                {ruleResellerScope === "SPECIFIC_RESELLERS" && (
                  <div className="p-2.5 bg-white border border-gray-200 rounded-lg space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {networkResellers.map((reseller) => {
                        const active = ruleTargetResellers.includes(reseller);
                        return (
                          <button
                            key={reseller}
                            type="button"
                            onClick={() =>
                              setRuleTargetResellers(
                                active
                                  ? ruleTargetResellers.filter(
                                      (r) => r !== reseller,
                                    )
                                  : [...ruleTargetResellers, reseller],
                              )
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                              active
                                ? "bg-emerald-600 text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            }`}
                          >
                            {reseller} {active && "✓"}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add another drop-shipper / seller name..."
                        value={customResellerInput}
                        onChange={(e) => setCustomResellerInput(e.target.value)}
                        className="flex-1 text-xs px-2.5 py-1.5 border border-gray-200 rounded-lg"
                      />
                      <Button
                        variant="default"
                        size="xs"
                        onClick={() => {
                          const clean = customResellerInput.trim();
                          if (!clean) return;
                          if (!ruleTargetResellers.includes(clean)) {
                            setRuleTargetResellers([
                              ...ruleTargetResellers,
                              clean,
                            ]);
                          }
                          setCustomResellerInput("");
                        }}
                      >
                        + Add Seller
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Button variant="solid" size="sm" onClick={handleAddDiscountRule}>
                  + Add Discount Rule
                </Button>
              </div>
            </div>

            {/* Active Discount Rules List */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <span className="font-semibold text-gray-700">
                Configured Rules ({wholesaleDiscountRules.length})
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-gray-500">
                  Preview prices for:
                </span>
                <select
                  value={previewReseller}
                  onChange={(e) => setPreviewReseller(e.target.value)}
                  className="text-xs px-2.5 py-1 border border-gray-200 rounded-lg bg-white"
                >
                  <option value="ALL_RESELLERS">All Network Resellers</option>
                  {networkResellers.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {wholesaleDiscountRules.length === 0 ? (
              <p className="text-[11px] text-gray-400">
                No wholesale discount rules added yet. Create one above to offer
                category-wide, product-specific, or VIP drop-shipper pricing.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {wholesaleDiscountRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900">
                          {rule.name}
                        </span>
                        <StatusBadge
                          tone="success"
                          label={
                            rule.discountType === "PERCENTAGE"
                              ? `${rule.value}% OFF`
                              : `₦${rule.value.toLocaleString()} OFF`
                          }
                        />
                        <StatusBadge
                          tone={rule.isActive ? "info" : "neutral"}
                          label={rule.isActive ? "Active" : "Paused"}
                        />
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Scope:{" "}
                        <strong>
                          {rule.scope === "ENTIRE_MIRROR_CATALOG"
                            ? "Entire Mirror Catalog"
                            : rule.scope === "CATEGORY"
                              ? `Categories: ${(rule.targetCategories ?? []).join(", ")}`
                              : `Products: ${(rule.targetProductSkus ?? []).join(", ")}`}
                        </strong>{" "}
                        · Audience:{" "}
                        <strong>
                          {rule.resellerScope === "ALL_RESELLERS"
                            ? "All Resellers"
                            : `Specific: ${(rule.targetResellers ?? []).join(", ")}`}
                        </strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Button
                        variant="default"
                        size="xs"
                        onClick={() => toggleDiscountRule(rule.id)}
                      >
                        {rule.isActive ? "Pause" : "Activate"}
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="xs"
                        onClick={() => deleteDiscountRule(rule.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Listing preview & Publish checklist */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-gray-900">
                  Listing preview
                </h3>
                <p className="text-[11px] text-gray-400">
                  Live reseller view in Find suppliers
                </p>
              </div>
              <StatusBadge tone="emerald" dot pulse label="Live" />
            </div>

            <div className="border border-gray-200 rounded-xl p-4 space-y-3">
              {previewCoverProduct?.primaryImageUrl ? (
                <img
                  src={resolveImageUrl(previewCoverProduct.primaryImageUrl)}
                  alt={previewCoverProduct.name}
                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 mx-auto"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-[#eef2ff] text-[#1e1b4b] border border-indigo-200 flex items-center justify-center font-bold text-lg mx-auto">
                  {(businessName || "MS")
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-bold text-gray-900 text-sm">
                  {businessName}
                </div>
                <StatusBadge
                  tone="success"
                  label={
                    listingPublished
                      ? "Published & Verified"
                      : "Draft · Verified business"
                  }
                />
              </div>
              <p className="text-[11px] text-gray-500">
                {vendorCity || "Lagos"}, {vendorState || "Lagos"} · {category}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${visibilityBadge.color}`}
                >
                  {visibilityBadge.label}
                </span>
                {!allowInterstate && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                    🔒 Interstate Mirroring Blocked
                  </span>
                )}
              </div>
              <p className="text-gray-700 text-xs line-clamp-3">
                {description}
              </p>
              <div className="divide-y divide-gray-100 text-[11px] pt-1">
                <div className="py-1 flex justify-between">
                  <span className="text-gray-400">Mirrored catalog</span>
                  <span className="font-semibold text-gray-900">
                    {featuredCatalogsCount} categories ·{" "}
                    {effectiveMirroredSkus.size} items
                  </span>
                </div>
                <div className="py-1 flex justify-between">
                  <span className="text-gray-400">Available stock</span>
                  <span className="font-semibold text-gray-900">
                    {liveTotalStock.toLocaleString()} units
                  </span>
                </div>
                <div className="py-1 flex justify-between">
                  <span className="text-gray-400">Discount rules</span>
                  <span className="font-semibold text-emerald-700">
                    {wholesaleDiscountRules.filter((r) => r.isActive).length}{" "}
                    active
                  </span>
                </div>
                <div className="py-1 flex justify-between">
                  <span className="text-gray-400">Wholesale from</span>
                  <span className="font-semibold text-gray-900">
                    {liveStartingPrice}
                  </span>
                </div>
                <div className="py-1 flex justify-between">
                  <span className="text-gray-400">Minimum order</span>
                  <span className="font-semibold text-gray-900">{moq}</span>
                </div>
              </div>

              {mirroredProducts.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-1.5">
                  <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                    Mirrored items preview
                  </div>
                  {mirroredProducts.slice(0, 3).map((item) => (
                    <div
                      key={item.skuCode}
                      className="flex items-center justify-between text-[11px] bg-gray-50 px-2.5 py-1.5 rounded-lg"
                    >
                      <span className="truncate font-medium text-gray-800 max-w-[150px]">
                        {item.name}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 shrink-0">
                        ₦{item.basePriceNaira.toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {mirroredProducts.length > 3 && (
                    <div className="text-[10px] text-gray-400 text-center">
                      +{mirroredProducts.length - 3} more mirrored products
                    </div>
                  )}
                </div>
              )}

              <Button
                variant="default"
                fullWidth
                size="xs"
                onClick={() => setShowDirPreviewModal(true)}
              >
                View full preview ↗
              </Button>
            </div>
          </div>

          {/* Publish checklist card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-xs font-bold text-gray-900">
              Publish checklist
            </h3>

            <div className="space-y-2 text-gray-700">
              <div className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Business identity verified</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Included in active vendor subscription tier</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={
                    effectiveMirroredSkus.size > 0
                      ? "text-emerald-600 font-bold"
                      : "text-amber-600 font-bold"
                  }
                >
                  {effectiveMirroredSkus.size > 0 ? "✓" : "●"}
                </span>
                <span className="text-gray-900 font-medium">
                  {effectiveMirroredSkus.size} product
                  {effectiveMirroredSkus.size === 1 ? "" : "s"} selected for
                  wholesale visibility
                </span>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 leading-relaxed">
              Your product selections and discount rules stay in draft while you
              edit. Click <strong>Publish &amp; Sync Listing</strong> when you
              are ready to push all changes to the database.
            </p>

            <Button
              variant="solid"
              fullWidth
              onClick={() => setShowPublishConfirmModal(true)}
            >
              Publish &amp; Sync Listing →
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-white border-t border-gray-200 py-3 px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 z-30 shadow-lg text-xs">
        <div className="flex items-center gap-2">
          {hasUnsavedChanges ? (
            <span className="text-amber-700 font-semibold text-[11px]">
              ● You have unsaved Market Boost changes (
              {effectiveMirroredSkus.size} visible products selected).
            </span>
          ) : (
            <span className="text-gray-500 text-[11px]">
              All Market Boost settings are synced with the database.
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {draftSaved && (
            <span className="text-xs font-semibold text-emerald-700 mr-2">
              ✓ Draft saved to database
            </span>
          )}
          {publishSuccess && (
            <span className="text-xs font-semibold text-emerald-700 mr-2">
              ✓ Listing published &amp; synced to supplier directory!
            </span>
          )}
          <Button
            variant="default"
            size="sm"
            loading={isSaving}
            disabled={isSaving}
            onClick={() => void saveDraft()}
          >
            Save as Draft
          </Button>
          <Button
            variant="solid"
            size="sm"
            loading={isSaving}
            disabled={isSaving}
            onClick={() => setShowPublishConfirmModal(true)}
          >
            Publish &amp; Sync Listing
          </Button>
        </div>
      </div>
    </div>
  );
}

export default MarketBoostSetupTab;
