"use client";

import React, { useMemo, useState } from "react";
import type { ProductsState } from "@/hooks/use-products-state";
import { Button, StatCard, StatusBadge } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { TableActionMenu } from "@/components/utility/table-action-menu";

interface ResellingCatalogTabProps {
  state: ProductsState;
  onNavigateToNetwork?: (tab?: string) => void;
}

export function ResellingCatalogTab({
  state,
  onNavigateToNetwork,
}: ResellingCatalogTabProps) {
  const {
    resellingList,
    suppliers,
    sellingExceptions,
    setActiveTab,
    openEditResellPrice,
    toggleListingPause,
  } = state;

  const [searchReselling, setSearchReselling] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("All linked products");

  const uniqueResellSuppliers = useMemo(
    () => Array.from(new Set(resellingList.map((i) => i.supplier))),
    [resellingList],
  );

  const filteredReselling = useMemo(() => {
    const q = searchReselling.trim().toLowerCase();
    return resellingList.filter((item) => {
      if (q) {
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.sku.toLowerCase().includes(q) &&
          !(item.catalogSku || "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (selectedSupplier !== "ALL" && item.supplier !== selectedSupplier) {
        return false;
      }
      if (selectedStatus === "In stock" && item.stock <= 0) return false;
      if (selectedStatus === "Paused" && item.status !== "Paused") return false;
      return true;
    });
  }, [resellingList, searchReselling, selectedSupplier, selectedStatus]);

  const metrics = useMemo(() => {
    const totalProfitSum = resellingList.reduce(
      (acc, i) => acc + (i.sellingPrice - i.cost),
      0,
    );
    const totalSellingSum = resellingList.reduce(
      (acc, i) => acc + (i.sellingPrice || 0),
      0,
    );
    const avgMarginPct =
      totalSellingSum > 0
        ? Math.round((totalProfitSum / totalSellingSum) * 100)
        : 0;
    const avgProfitNaira =
      resellingList.length > 0
        ? Math.round(totalProfitSum / resellingList.length)
        : 0;
    const syncedCount = resellingList.filter(
      (i) => i.status === "Synced",
    ).length;
    const pausedCount = resellingList.length - syncedCount;
    const lowStockOrMarginAlerts = resellingList.filter(
      (i) => i.stock <= 5 || i.sellingPrice <= i.cost,
    );
    return {
      avgMarginPct,
      avgProfitNaira,
      syncedCount,
      pausedCount,
      lowStockOrMarginAlerts,
    };
  }, [resellingList]);

  if (resellingList.length === 0) {
    return (
      <EmptyState
        badge="Wholesale Network"
        icon="🤝"
        title="No Supplier Products Mirrored Yet"
        description="You haven't connected with wholesale suppliers yet. Browse the Network directory to discover verified Nigerian importers and mirror their products with zero inventory capital."
        action={
          onNavigateToNetwork
            ? {
                label: "Explore Supplier Directory",
                onClick: () => onNavigateToNetwork("find-suppliers"),
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 3 Real-Time Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          variant="highlight"
          label="Linked products"
          value={resellingList.length}
          subtext={`Across ${uniqueResellSuppliers.length} supplier${uniqueResellSuppliers.length === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Average gross margin"
          value={`${metrics.avgMarginPct}%`}
          subtext={`₦${metrics.avgProfitNaira.toLocaleString()} avg profit / unit`}
        />
        <StatCard
          label="Inventory sync"
          value="Live"
          subtext={`${metrics.syncedCount} active · ${metrics.pausedCount} paused`}
        />
      </div>

      {/* Linked listings table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900">Linked listings</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Supplier wholesale cost is locked; you control your retail selling
            price and margin.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            <input
              type="text"
              placeholder="Search name or SKU"
              value={searchReselling}
              onChange={(e) => setSearchReselling(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option value="ALL">
                All suppliers ({uniqueResellSuppliers.length})
              </option>
              {uniqueResellSuppliers.map((supName) => (
                <option key={supName} value={supName}>
                  {supName}
                </option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option>All linked products</option>
              <option>In stock</option>
              <option>Paused</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
              <tr>
                <th className="px-5 py-3 whitespace-nowrap">Listing</th>
                <th className="px-4 py-3 whitespace-nowrap">Source / Stock</th>
                <th className="px-4 py-3 whitespace-nowrap">Wholesale Cost</th>
                <th className="px-4 py-3 whitespace-nowrap">Your Price</th>
                <th className="px-4 py-3 whitespace-nowrap">Profit / Unit</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 whitespace-nowrap">
              {filteredReselling.map((item) => {
                const profit = item.sellingPrice - item.cost;
                const marginPct =
                  item.sellingPrice > 0
                    ? Math.round((profit / item.sellingPrice) * 100)
                    : 0;
                const supInfo = suppliers.find((s) => s.name === item.supplier);
                const inheritedShipping = supInfo
                  ? `${supInfo.shippingScope === "NATIONWIDE" ? "Nationwide" : supInfo.coveredStates?.join(", ") || supInfo.state} · ${supInfo.leadTime || "Standard dispatch"}`
                  : "Inherited from supplier";

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50 transition-colors whitespace-nowrap"
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-gray-900 whitespace-nowrap">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono whitespace-nowrap">
                        {item.catalogSku
                          ? `${item.catalogSku} · Sup: ${item.sku}`
                          : item.sku}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-gray-900 font-medium whitespace-nowrap">
                        {item.supplier}
                      </div>
                      <div className="text-[10px] text-gray-500 whitespace-nowrap">
                        🚚 {inheritedShipping}
                      </div>
                      <div
                        className={`text-[11px] font-medium whitespace-nowrap ${
                          item.status === "Paused"
                            ? "text-amber-700"
                            : item.stock <= 5
                              ? "text-rose-600"
                              : "text-emerald-700"
                        }`}
                      >
                        {item.stock} in stock · {item.status}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium whitespace-nowrap">
                      ₦{item.cost.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-gray-900 whitespace-nowrap">
                      ₦{item.sellingPrice.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div
                        className={`font-semibold whitespace-nowrap ${profit > 0 ? "text-emerald-700" : "text-rose-600"}`}
                      >
                        ₦{profit.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-gray-400 whitespace-nowrap">
                        {marginPct}% margin
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          {
                            label: "Edit Retail Price",
                            icon: "✏️",
                            variant: "emerald",
                            onClick: () => openEditResellPrice(item),
                          },
                          {
                            label:
                              item.status === "Paused"
                                ? "Resume Listing"
                                : "Pause Listing",
                            icon: item.status === "Paused" ? "▶️" : "⏸️",
                            onClick: () => toggleListingPause(item.sku),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 text-[11px] text-gray-400">
          Showing {filteredReselling.length} of {resellingList.length} linked
          products · Published to storefront and WhatsApp
        </div>
      </div>

      {/* Bottom 2 Columns: Live Guardrails & Inventory Ownership */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-gray-900">
              Stock &amp; margin guardrails
            </h3>
            <StatusBadge
              tone={
                metrics.lowStockOrMarginAlerts.length > 0
                  ? "warning"
                  : "success"
              }
              label={
                metrics.lowStockOrMarginAlerts.length > 0
                  ? `${metrics.lowStockOrMarginAlerts.length} attention needed`
                  : "All healthy"
              }
            />
          </div>

          {metrics.lowStockOrMarginAlerts.length === 0 ? (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900">
              All mirrored supplier products have healthy wholesale margins and
              sufficient stock levels.
            </div>
          ) : (
            <div className="space-y-2">
              {metrics.lowStockOrMarginAlerts.map((alertItem) => (
                <div
                  key={alertItem.id}
                  className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-amber-900">
                      {alertItem.name}
                    </div>
                    <div className="text-[11px] text-amber-800">
                      {alertItem.sellingPrice <= alertItem.cost
                        ? `Retail ₦${alertItem.sellingPrice.toLocaleString()} is not above cost ₦${alertItem.cost.toLocaleString()}`
                        : `Low supplier stock: ${alertItem.stock} units remaining`}
                    </div>
                  </div>
                  <Button
                    variant="default"
                    size="xs"
                    onClick={() => openEditResellPrice(alertItem)}
                  >
                    Adjust
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="solid"
              size="sm"
              onClick={() => setActiveTab("exceptions")}
            >
              Review selling exceptions ({sellingExceptions.length}) →
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <h3 className="text-xs font-bold text-gray-900">
            Inventory ownership
          </h3>

          <div className="divide-y divide-gray-100">
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">Stock owner</span>
              <span className="font-semibold text-gray-900">
                {uniqueResellSuppliers[0] || "Wholesale Supplier"}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">Stock editing</span>
              <span className="font-semibold text-gray-900">Supplier only</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">Reseller control</span>
              <span className="font-semibold text-gray-900">
                Retail price &amp; channels
              </span>
            </div>
          </div>

          <p className="text-[10px] text-gray-400">
            Pausing your listing stops new checkouts; it does not cancel
            confirmed orders.
          </p>

          <Button
            variant="default"
            fullWidth
            size="sm"
            onClick={() => {
              if (onNavigateToNetwork) onNavigateToNetwork("my-suppliers");
              else setActiveTab("mirror-wizard");
            }}
          >
            View supplier catalog
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ResellingCatalogTab;
