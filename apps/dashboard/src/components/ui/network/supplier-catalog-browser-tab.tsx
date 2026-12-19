"use client";

import React, { useState } from "react";
import type { PlatformRole } from "@/lib/types";
import {
  getShippingBadge,
  isTierEligibleForBooking,
  type NetworkSupplierProduct,
  type NetworkSupplierProfile,
} from "@/lib/network/network-helpers";
import { Button, StatusBadge } from "../../utility";

export interface SupplierCatalogBrowserTabProps {
  selectedSupplier: NetworkSupplierProfile | null;
  workspaceRole: PlatformRole;
  resellerState: string;
  deliverable: boolean;
  catalogProducts: NetworkSupplierProduct[];
  uniqueCategories: string[];
  selectedProductSkus: string[];
  catalogSearch: string;
  onChangeCatalogSearch: (value: string) => void;
  catalogCategory: string;
  onChangeCatalogCategory: (value: string) => void;
  mirroring: boolean;
  onBackToSuppliers: () => void;
  onFindSuppliers: () => void;
  onOpenMessageModal: () => void;
  onOpenIncompatibleModal: (sup: NetworkSupplierProfile) => void;
  onMirrorSelected: () => void;
  onToggleSelectSku: (sku: string) => void;
  onSelectAllInCatalog: (products: NetworkSupplierProduct[]) => void;
  onOpenBookingModal: (
    sup: NetworkSupplierProfile,
    prod: NetworkSupplierProduct,
  ) => void;
}

export function SupplierCatalogBrowserTab({
  selectedSupplier,
  workspaceRole,
  resellerState,
  deliverable,
  catalogProducts,
  uniqueCategories,
  selectedProductSkus,
  catalogSearch,
  onChangeCatalogSearch,
  catalogCategory,
  onChangeCatalogCategory,
  mirroring,
  onBackToSuppliers,
  onFindSuppliers,
  onOpenMessageModal,
  onOpenIncompatibleModal,
  onMirrorSelected,
  onToggleSelectSku,
  onSelectAllInCatalog,
  onOpenBookingModal,
}: SupplierCatalogBrowserTabProps) {
  const [openProductMenuSku, setOpenProductMenuSku] = useState<string | null>(
    null,
  );

  if (!selectedSupplier) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
          📦
        </div>
        <h3 className="text-base font-bold text-gray-900">
          No Supplier Selected
        </h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Select a connected wholesale partner or browse the verified supplier
          directory to inspect and mirror product catalogs.
        </p>
        <Button variant="solid" size="lg" onClick={onFindSuppliers}>
          Find Suppliers →
        </Button>
      </div>
    );
  }

  const shippingBadge = getShippingBadge(selectedSupplier);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Button
            variant="link"
            size="xs"
            onClick={onBackToSuppliers}
            className="mb-2 text-gray-500"
          >
            ← Back to My Suppliers
          </Button>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-gray-900">
              {selectedSupplier.name} · Wholesale Catalog
            </h2>
            <StatusBadge
              label={`${selectedSupplier.products.length} Products`}
              tone="success"
            />
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${shippingBadge.color}`}
            >
              {shippingBadge.label}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Warehouse: {selectedSupplier.warehouseAddress} · Lead time:{" "}
            {selectedSupplier.leadTime}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="default" size="md" onClick={onOpenMessageModal}>
            Message Supplier
          </Button>
          {!deliverable ? (
            <Button
              variant="default"
              size="md"
              onClick={() => onOpenIncompatibleModal(selectedSupplier)}
              className="bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-950"
            >
              🔒 Mirroring Restricted ({resellerState})
            </Button>
          ) : (
            <Button
              variant="solid"
              size="md"
              loading={mirroring}
              loadingText="Mirroring..."
              onClick={onMirrorSelected}
            >
              Mirror Selected ({selectedProductSkus.length})
            </Button>
          )}
        </div>
      </div>

      {!deliverable && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <span className="text-xl">🔒</span>
            <div>
              <div className="font-bold flex items-center gap-2">
                <span>Geographic Mirroring Guardrail Active</span>
                <StatusBadge label="Out of Delivery Scope" tone="warning" />
              </div>
              <p className="text-[11px] text-amber-900 mt-1 leading-relaxed">
                {selectedSupplier.name} only fulfills deliveries within{" "}
                <strong>
                  {selectedSupplier.shippingScope === "LOCAL_STATE"
                    ? selectedSupplier.state
                    : selectedSupplier.coveredStates.join(", ")}
                </strong>{" "}
                and has disabled interstate fulfillment. Because your store
                operates in <strong>{resellerState}</strong>, product mirroring
                is restricted to protect your brand from failed delivery
                fulfillment disputes.
              </p>
            </div>
          </div>
          <Button
            variant="dark"
            size="sm"
            onClick={onOpenMessageModal}
            className="bg-amber-900 hover:bg-amber-950 shrink-0"
          >
            Inquire on WhatsApp Desk →
          </Button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            placeholder="Search products by title or SKU..."
            value={catalogSearch}
            onChange={(e) => onChangeCatalogSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <Button
            variant={catalogCategory === "ALL" ? "solid" : "default"}
            size="xs"
            onClick={() => onChangeCatalogCategory("ALL")}
          >
            All Categories
          </Button>
          {uniqueCategories.map((cat) => (
            <Button
              key={cat}
              variant={catalogCategory === cat ? "solid" : "default"}
              size="xs"
              onClick={() => onChangeCatalogCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={
                catalogProducts.length > 0 &&
                catalogProducts.every((p) =>
                  selectedProductSkus.includes(p.sku),
                )
              }
              onChange={() => onSelectAllInCatalog(catalogProducts)}
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span>Select all in view ({catalogProducts.length})</span>
          </label>
          <span className="text-xs text-gray-400 font-medium">
            {selectedProductSkus.length} of {selectedSupplier.products.length}{" "}
            selected to mirror
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100">
              <tr>
                <th className="py-3 px-6 w-12">Select</th>
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Wholesale Cost</th>
                <th className="py-3 px-6">Suggested Retail</th>
                <th className="py-3 px-6">Gross Margin</th>
                <th className="py-3 px-6">Stock Available</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {catalogProducts.map((p) => {
                const isSelected = selectedProductSkus.includes(p.sku);
                const margin = p.suggestedRetail - p.wholesaleCost;
                const marginPct =
                  p.suggestedRetail > 0
                    ? Math.round((margin / p.suggestedRetail) * 100)
                    : 0;
                const eligibleForBooking = isTierEligibleForBooking(
                  p,
                  workspaceRole,
                );

                return (
                  <tr
                    key={p.id}
                    className={`hover:bg-gray-50/60 transition-colors ${isSelected ? "bg-emerald-50/20" : ""}`}
                  >
                    <td className="py-3.5 px-6">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectSku(p.sku)}
                        className="rounded text-emerald-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <div className="font-bold text-gray-900">{p.name}</div>
                          <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                            {p.sku}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-gray-600">{p.category}</td>
                    <td className="py-3.5 px-6 font-bold text-gray-900">
                      ₦{p.wholesaleCost?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 font-medium text-gray-600">
                      ₦{p.suggestedRetail?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-emerald-700">
                      +{marginPct}% (₦{margin?.toLocaleString()})
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`font-semibold ${p.stock < 15 ? "text-amber-600 font-bold" : "text-gray-900"}`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right relative">
                      <div className="inline-block relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenProductMenuSku((prev) =>
                              prev === p.sku ? null : p.sku,
                            );
                          }}
                          aria-label="Product actions"
                          className="w-8 h-8 rounded-xl border border-gray-200 hover:border-gray-400 hover:bg-gray-100 text-gray-600 hover:text-gray-900 inline-flex items-center justify-center font-black text-base transition-all cursor-pointer"
                        >
                          ⋮
                        </button>

                        {openProductMenuSku === p.sku && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 mt-1.5 w-48 bg-white rounded-2xl border border-gray-200 shadow-xl py-1.5 z-30 text-left animate-dropdown-pop"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onToggleSelectSku(p.sku);
                                setOpenProductMenuSku(null);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 cursor-pointer"
                            >
                              <span>{isSelected ? "✓" : "✨"}</span>
                              <span>
                                {isSelected
                                  ? "Remove Mirror Selection"
                                  : "Mirror SKU to Store"}
                              </span>
                            </button>

                            {p.isBookable !== false && (
                              <button
                                type="button"
                                disabled={!eligibleForBooking}
                                onClick={() => {
                                  setOpenProductMenuSku(null);
                                  onOpenBookingModal(selectedSupplier, p);
                                }}
                                className="w-full px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-45 flex items-center gap-2 cursor-pointer"
                              >
                                <span>📅</span>
                                <span>
                                  {eligibleForBooking
                                    ? `Book Units (${p.bookingDepositPercent ?? 30}% Upfront)`
                                    : `Tier Locked (${p.bookingAllowedTiers})`}
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default SupplierCatalogBrowserTab;
