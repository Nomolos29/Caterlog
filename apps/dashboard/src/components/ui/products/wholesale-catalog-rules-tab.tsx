"use client";

import React from "react";
import type { ProductsState } from "@/hooks/use-products-state";
import { Button, StatusBadge, ViewTitleHeading } from "@/components/utility";
import { TableActionMenu } from "@/components/utility/table-action-menu";

interface WholesaleCatalogRulesTabProps {
  state: ProductsState;
}

export function WholesaleCatalogRulesTab({
  state,
}: WholesaleCatalogRulesTabProps) {
  const {
    products,
    allCategories,
    allCatalogBookable,
    selectedBookableCategories,
    bookableProductOverrides,
    toggleAllBookable,
    toggleCategoryBookable,
    toggleProductBookable,
    openEditorForProduct,
  } = state;

  return (
    <div className="space-y-6">
      {/* Master 1-Click Toggle Card */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <StatusBadge tone="emerald" label="1-Click Master Control" />
            {allCatalogBookable && (
              <StatusBadge tone="success" label="Active" />
            )}
          </div>
          <ViewTitleHeading
            size="md"
            titleHeading="Make Entire Catalog Bookable for Wholesalers"
            description="When enabled, all published products in your catalog can be booked in advance by verified wholesale buyers and reseller networks, subject to your default MOQ and deposit rules."
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant={allCatalogBookable ? "solid" : "default"}
            size="sm"
            onClick={() => void toggleAllBookable()}
          >
            {allCatalogBookable
              ? "✓ Entire Catalog Bookable"
              : "Enable Entire Catalog"}
          </Button>
        </div>
      </div>

      {/* Category-Level Bookability */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <ViewTitleHeading
            size="sm"
            titleHeading="Bookable Product Categories"
            description="Select which product categories wholesalers can place pre-orders and advance reservations on."
          />
          <StatusBadge
            tone="emerald"
            label={
              allCatalogBookable
                ? "All categories open"
                : `${selectedBookableCategories.length} categories active`
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
          {allCategories.map((cat) => {
            const isSelected =
              allCatalogBookable || selectedBookableCategories.includes(cat);
            const count = products.filter((p) => p.category === cat).length;
            return (
              <div
                key={cat}
                onClick={() => void toggleCategoryBookable(cat)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? "border-emerald-300 bg-emerald-50/50 shadow-2xs"
                    : "border-gray-200 hover:border-gray-300 bg-gray-50/40"
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-gray-900">{cat}</div>
                  <div className="text-[11px] text-gray-500">
                    {count} products
                  </div>
                </div>
                <StatusBadge
                  tone={isSelected ? "success" : "neutral"}
                  label={isSelected ? "Bookable" : "Off"}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* SKU-Level Granular Overrides Table */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <ViewTitleHeading
            size="sm"
            titleHeading="Product Wholesale & Advance Booking Rules"
            description="Override booking status, set specific Minimum Order Quantities (MOQ), and custom escrow deposit % per SKU."
          />
          <span className="text-xs text-gray-500">
            {products.length} products listed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead>
              <tr className="bg-gray-50/80 text-gray-500 font-semibold border-b border-gray-100 whitespace-nowrap">
                <th className="py-3 px-5 whitespace-nowrap">
                  Product &amp; SKU
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Retail Price</th>
                <th className="py-3 px-4 whitespace-nowrap">Wholesale MOQ</th>
                <th className="py-3 px-4 whitespace-nowrap">Escrow Deposit</th>
                <th className="py-3 px-4 whitespace-nowrap">Bookability</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {products.map((p) => {
                const override = bookableProductOverrides[p.skuCode];
                const explicitBookable = p.customFields?.isBookable === "true";
                const isBookable =
                  allCatalogBookable ||
                  Boolean(
                    p.category &&
                      selectedBookableCategories.includes(p.category),
                  ) ||
                  explicitBookable ||
                  Boolean(override?.isBookable);
                const moq =
                  override?.moq ||
                  (p.customFields?.bookingMoq
                    ? Number(p.customFields.bookingMoq)
                    : 10);
                const dep =
                  override?.depositPercent ||
                  (p.customFields?.bookingDepositPercent
                    ? Number(p.customFields.bookingDepositPercent)
                    : 30);

                return (
                  <tr
                    key={p.id}
                    className="hover:bg-gray-50/50 transition-colors whitespace-nowrap"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-bold text-gray-900 whitespace-nowrap">
                        {p.name}
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono whitespace-nowrap">
                        {p.skuCode}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-600 whitespace-nowrap">
                      {p.category || "General"}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 whitespace-nowrap">
                      ₦{p.basePriceNaira.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-800 whitespace-nowrap">
                      {moq} units min.
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-emerald-800 whitespace-nowrap">
                      {dep}% deposit
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        tone={isBookable ? "success" : "neutral"}
                        label={isBookable ? "✓ Bookable" : "Not Bookable"}
                      />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          {
                            label: isBookable
                              ? "Disable Wholesale Booking"
                              : "Enable Wholesale Booking",
                            icon: isBookable ? "🚫" : "✅",
                            variant: "emerald",
                            onClick: () => void toggleProductBookable(p.skuCode),
                          },
                          {
                            label: "Edit SKU & MOQ Rules",
                            icon: "✏️",
                            onClick: () => openEditorForProduct(p),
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
      </div>
    </div>
  );
}

export default WholesaleCatalogRulesTab;
