"use client";

import React from "react";
import {
  getShippingBadge,
  type NetworkSupplierProfile,
} from "@/lib/network/network-helpers";
import { CheckIcon } from "../../icons";
import { Button, StatusBadge } from "../../utility";

export interface MySuppliersTabProps {
  connectedSuppliers: NetworkSupplierProfile[];
  onFindSuppliers: () => void;
  onViewSupplierCatalog: (supplier: NetworkSupplierProfile) => void;
}

export function MySuppliersTab({
  connectedSuppliers,
  onFindSuppliers,
  onViewSupplierCatalog,
}: MySuppliersTabProps) {
  if (connectedSuppliers.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
        <div className="text-4xl">🤝</div>
        <h3 className="text-base font-bold text-gray-900">
          No Connected Suppliers Yet
        </h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Explore the verified supplier directory to mirror products and start
          selling kitchenware, electronics, and home goods with zero inventory
          capital.
        </p>
        <Button variant="solid" size="lg" onClick={onFindSuppliers}>
          Find Verified Suppliers →
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {connectedSuppliers.map((sup) => {
        const shippingBadge = getShippingBadge(sup);
        const waHref = `https://wa.me/${sup.whatsapp}?text=${encodeURIComponent(
          `Hello ${sup.name}, reaching out regarding our wholesale partnership on Caterlog.`,
        )}`;

        return (
          <div
            key={sup.id}
            className="bg-white rounded-3xl border border-gray-100 shadow-2xs p-6 sm:p-8 space-y-6 hover:border-gray-200 transition-colors"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gray-100 pb-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 font-extrabold text-xl flex items-center justify-center shrink-0">
                  {sup.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-gray-900">
                      {sup.name}
                    </h2>
                    <StatusBadge
                      label={
                        <span className="inline-flex items-center gap-1">
                          <CheckIcon className="w-3 h-3" />
                          Verified Importer
                        </span>
                      }
                      tone="emerald"
                    />
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${shippingBadge.color}`}
                    >
                      {shippingBadge.label}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-gray-700 font-semibold">
                      {sup.cacNumber}
                    </span>
                    <span>•</span>
                    <span>{sup.category}</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-semibold">
                      ★ {sup.rating} ({sup.totalFulfilled} fulfilled)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <Button variant="default" size="md" url={waHref} external>
                  WhatsApp Desk ↗
                </Button>
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => onViewSupplierCatalog(sup)}
                >
                  View All Products ({sup.products.length}) →
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="bg-gray-50/70 rounded-2xl p-5 space-y-3 border border-gray-100">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <span>🏢</span>
                  <span>Business &amp; Fulfillment Details</span>
                </div>
                <div className="space-y-2 text-gray-600">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Warehouse Location:</span>
                    <span className="font-medium text-gray-900 text-right max-w-[220px]">
                      {sup.warehouseAddress}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Shipping Reach:</span>
                    <span className="font-semibold text-gray-900 text-right max-w-[220px]">
                      {shippingBadge.label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Interstate Mirroring:</span>
                    <span
                      className={`font-semibold ${sup.allowInterstate ? "text-emerald-700" : "text-amber-800"}`}
                    >
                      {sup.allowInterstate
                        ? "Supported ✅"
                        : "Blocked 🔒 (Local only)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Dispatch Cutoff:</span>
                    <span className="font-semibold text-gray-900">
                      {sup.cutoffTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Fulfillment Lead Time:</span>
                    <span className="font-medium text-gray-900 text-right max-w-[220px]">
                      {sup.leadTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Monnify Sub-Account:</span>
                    <span className="font-mono font-bold text-emerald-800">
                      {sup.subAccountCode} (Escrow Route)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Contact Line:</span>
                    <span className="font-mono text-gray-800">{sup.phone}</span>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-50/40 rounded-2xl p-5 space-y-3 border border-emerald-100">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-2">
                  <span>📄</span>
                  <span>Wholesale Agreement &amp; Terms</span>
                </div>
                <div className="space-y-2 text-gray-700">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Dropship MOQ:</span>
                    <span className="font-bold text-emerald-950">
                      {sup.wholesaleTerms.moqDropship} unit (No pre-funding)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Settlement Terms:</span>
                    <span className="font-medium text-emerald-950 text-right max-w-[220px]">
                      {sup.wholesaleTerms.settlementTerms}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Suggested Retail Margin:</span>
                    <span className="font-bold text-emerald-800">
                      {sup.wholesaleTerms.suggestedMargin}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Damages &amp; Returns:</span>
                    <span className="font-medium text-gray-800 text-right max-w-[220px]">
                      {sup.wholesaleTerms.returnWindow}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Inventory Sync:</span>
                    <span className="font-medium text-gray-800 text-right max-w-[220px]">
                      {sup.wholesaleTerms.inventorySync}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-gray-700">
                  Popular Catalog Items
                </span>
                <Button
                  variant="link"
                  size="xs"
                  onClick={() => onViewSupplierCatalog(sup)}
                >
                  Browse all {sup.products.length} products →
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {sup.products.slice(0, 3).map((prod) => (
                  <div
                    key={prod.id}
                    className="p-3 rounded-2xl border border-gray-100 bg-gray-50/50 flex items-center gap-3"
                  >
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-xs text-gray-900 truncate">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        Wholesale:{" "}
                        <span className="font-bold text-emerald-800">
                          ₦{prod.wholesaleCost?.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Stock: {prod.stock} units
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default MySuppliersTab;
