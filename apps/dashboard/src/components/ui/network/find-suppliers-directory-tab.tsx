"use client";

import React from "react";
import { getLgasForState } from "@caterlog/shared";
import { NIGERIAN_STATES } from "../../views/market-boost-view";
import {
  getShippingBadge,
  type DirectoryShippingFilter,
  type NetworkSupplierProfile,
} from "@/lib/network/network-helpers";
import { Button, StatusBadge } from "../../utility";

export interface FindSuppliersDirectoryTabProps {
  filteredSuppliers: NetworkSupplierProfile[];
  directorySearch: string;
  onChangeSearch: (value: string) => void;
  directoryShippingFilter: DirectoryShippingFilter;
  onChangeShippingFilter: (value: DirectoryShippingFilter) => void;
  resellerState: string;
  onChangeResellerState: (value: string) => void;
  resellerLga: string;
  onChangeResellerLga: (value: string) => void;
  isSupplierDeliverable: (sup: NetworkSupplierProfile) => boolean;
  onViewSupplierCatalog: (sup: NetworkSupplierProfile) => void;
}

export function FindSuppliersDirectoryTab({
  filteredSuppliers,
  directorySearch,
  onChangeSearch,
  directoryShippingFilter,
  onChangeShippingFilter,
  resellerState,
  onChangeResellerState,
  resellerLga,
  onChangeResellerLga,
  isSupplierDeliverable,
  onViewSupplierCatalog,
}: FindSuppliersDirectoryTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-gray-900">
          Verified Nigerian Supplier Directory
        </h2>
        <p className="text-xs text-gray-500 max-w-2xl leading-relaxed">
          Connect with verified Lagos and nationwide importers. Suppliers set
          their geographic visibility to ensure you only mirror catalogs that
          can reliably be fulfilled to your customers without interstate
          logistics failure.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-3 text-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              🔍
            </span>
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Global search suppliers, products, categories, or states (e.g. Flask, Fashion, Lagos)..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
            />
          </div>

          <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl shrink-0">
            {(
              [
                { id: "NATIONWIDE", label: "🌐 Nationwide (Default)" },
                { id: "MY_STATE", label: `📍 ${resellerState}` },
                { id: "ALL", label: "All Suppliers" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeShippingFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  directoryShippingFilter === opt.id
                    ? "bg-[#0d5c3a] text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {directoryShippingFilter === "MY_STATE" && (
          <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-gray-100">
            <span className="font-bold text-gray-900">📍 Target State:</span>
            <select
              value={resellerState}
              onChange={(e) => {
                onChangeResellerState(e.target.value);
                onChangeResellerLga("All LGAs");
              }}
              className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-600"
            >
              {NIGERIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st} State
                </option>
              ))}
            </select>

            <select
              value={resellerLga}
              onChange={(e) => onChangeResellerLga(e.target.value)}
              className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-600"
            >
              <option value="All LGAs">All LGAs ({resellerState})</option>
              {getLgasForState(resellerState).map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filteredSuppliers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
            🏢
          </div>
          <h3 className="text-base font-bold text-gray-900">
            No Suppliers Match Your Current Filter
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
            {directoryShippingFilter === "NATIONWIDE"
              ? "No nationwide-shipping suppliers matched your search yet. Switch to All Suppliers to browse regional and local suppliers as well."
              : `No suppliers matched "${directorySearch || resellerState}".`}
          </p>
          <Button
            variant="link"
            size="xs"
            onClick={() => {
              onChangeSearch("");
              onChangeShippingFilter("ALL");
            }}
          >
            Show all directory suppliers
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSuppliers.map((sup) => {
            const deliverable = isSupplierDeliverable(sup);
            const badge = getShippingBadge(sup);

            return (
              <div
                key={sup.id}
                className={`bg-white rounded-3xl border p-6 shadow-2xs space-y-5 transition-all flex flex-col justify-between ${
                  deliverable
                    ? "border-gray-100 hover:border-emerald-300"
                    : "border-amber-200/80 bg-amber-50/10"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base text-gray-900">
                          {sup.name}
                        </h3>
                        <StatusBadge label="CAC Verified" tone="emerald" />
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5 font-mono">
                        {sup.cacNumber} · {sup.category}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 shrink-0">
                      ★ {sup.rating}
                    </span>
                  </div>

                  {!deliverable ? (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span>🔒</span>
                        <span>
                          Supplier does not deliver to{" "}
                          <strong>{resellerState}</strong>. Interstate catalog
                          mirroring is restricted.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 rounded-xl bg-emerald-50/60 border border-emerald-100 text-emerald-900 text-[11px] flex items-center gap-1.5">
                      <span>✓</span>
                      <span>
                        Eligible for <strong>{resellerState}</strong>{" "}
                        fulfillment &amp; instant catalog mirroring.
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-gray-600 leading-relaxed">
                    Warehouse: {sup.warehouseAddress}. Fulfillment cutoff:{" "}
                    {sup.cutoffTime}.
                  </p>

                  <div className="bg-gray-50 rounded-2xl p-3.5 space-y-1.5 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Dropship MOQ:</span>
                      <span className="font-semibold text-gray-900">
                        {sup.wholesaleTerms.moqDropship} unit
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Escrow Settlement:</span>
                      <span className="font-semibold text-emerald-700">
                        Instant via Monnify
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Catalog Size:</span>
                      <span className="font-semibold text-gray-900">
                        {sup.products.length} Products Available
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant={deliverable ? "solid" : "default"}
                    size="md"
                    fullWidth
                    onClick={() => onViewSupplierCatalog(sup)}
                    className={
                      deliverable
                        ? ""
                        : "bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300"
                    }
                  >
                    {deliverable
                      ? "View Products & Terms"
                      : `Inspect Catalog (Restricted to ${sup.state})`}
                  </Button>
                  <Button
                    variant="default"
                    size="md"
                    url={`https://wa.me/${sup.whatsapp}`}
                    external
                    className="shrink-0"
                  >
                    WhatsApp Desk
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FindSuppliersDirectoryTab;
