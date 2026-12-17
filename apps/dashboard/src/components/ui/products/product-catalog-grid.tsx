"use client";

import React, { useMemo, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import type { ProductsState } from "@/hooks/use-products-state";
import {
  confirmDeleteProductWithCartImpact,
  formatProductPriceDisplay,
  resolveProductCardImage,
} from "@/lib/products/products-helpers";

interface ProductCatalogGridProps {
  mode: "all" | "my-inventory";
  state: ProductsState;
  onDeleteProduct?: (skuCode: string) => Promise<boolean>;
  onNavigateToNetwork?: (tab?: string) => void;
}

export function ProductCatalogGrid({
  mode,
  state,
  onDeleteProduct,
  onNavigateToNetwork,
}: ProductCatalogGridProps) {
  const {
    products,
    isReseller,
    selectedCatalogSkus,
    setSelectedCatalogSkus,
    toggleSelectCatalogSku,
    clearCatalogSelection,
    bulkDeleting,
    bulkDeleteSelected,
    openEditorForNew,
    openEditorForProduct,
    openFlyerForProduct,
  } = state;

  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("ALL");
  const [catalogStockFilter, setCatalogStockFilter] = useState<
    "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
  >("ALL");

  const baseList = useMemo(
    () =>
      mode === "my-inventory"
        ? products.filter((p) => !p.customFields?.supplierSku)
        : products,
    [mode, products],
  );

  const displayedProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return baseList.filter((p) => {
      if (q) {
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.skuCode.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (
        catalogCategory !== "ALL" &&
        (p.category || "General") !== catalogCategory
      ) {
        return false;
      }
      if (catalogStockFilter === "IN_STOCK" && p.availableStock <= 5) {
        return false;
      }
      if (
        catalogStockFilter === "LOW_STOCK" &&
        (p.availableStock <= 0 || p.availableStock > 5)
      ) {
        return false;
      }
      if (catalogStockFilter === "OUT_OF_STOCK" && p.availableStock > 0) {
        return false;
      }
      return true;
    });
  }, [baseList, catalogSearch, catalogCategory, catalogStockFilter]);

  const categoryOptions = useMemo(
    () => Array.from(new Set(products.map((p) => p.category || "General"))),
    [products],
  );

  const allDisplayedSelected =
    displayedProducts.length > 0 &&
    displayedProducts.every((p) => selectedCatalogSkus.has(p.skuCode));

  return (
    <div className="space-y-4">
      {/* Search & Category Filter Bar */}
      {products.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search products by name or SKU..."
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            className="flex-1 text-xs px-3.5 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600"
          />
          <select
            value={catalogCategory}
            onChange={(e) => setCatalogCategory(e.target.value)}
            className="text-xs px-3.5 py-2 bg-white border border-gray-200 rounded-xl sm:w-48"
          >
            <option value="ALL">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={catalogStockFilter}
            onChange={(e) =>
              setCatalogStockFilter(
                e.target.value as
                  | "ALL"
                  | "IN_STOCK"
                  | "LOW_STOCK"
                  | "OUT_OF_STOCK",
              )
            }
            className="text-xs px-3.5 py-2 bg-white border border-gray-200 rounded-xl sm:w-44"
          >
            <option value="ALL">All Stock Levels</option>
            <option value="IN_STOCK">In Stock (&gt; 5)</option>
            <option value="LOW_STOCK">Low Stock (1–5)</option>
            <option value="OUT_OF_STOCK">Out of Stock (0)</option>
          </select>
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedCatalogSkus.size > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-emerald-950">
            {selectedCatalogSkus.size} product
            {selectedCatalogSkus.size === 1 ? "" : "s"} selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="xs"
              loading={bulkDeleting}
              disabled={bulkDeleting}
              onClick={() => void bulkDeleteSelected()}
            >
              🗑️ Delete Selected ({selectedCatalogSkus.size})
            </Button>
            <Button
              variant="default"
              size="xs"
              onClick={clearCatalogSelection}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Empty or Filtered Grid */}
      {baseList.length === 0 ? (
        <EmptyState
          badge={isReseller ? "Dropshipping Catalog" : "Product Catalog"}
          icon="📦"
          title={
            isReseller
              ? "No Mirrored Products Yet"
              : mode === "my-inventory"
                ? "No Own Inventory Products Yet"
                : "Your Product Catalog is Empty"
          }
          description={
            isReseller
              ? "As a Dropshipper, mirror live inventory from verified Nigerian wholesale suppliers to populate your storefront and start selling with zero stock capital."
              : "Add products with prices and inventory to begin selling. Your storefront and checkout links will sync automatically."
          }
          action={
            isReseller
              ? onNavigateToNetwork
                ? {
                    label: "Browse Verified Suppliers →",
                    onClick: () => onNavigateToNetwork("find-suppliers"),
                  }
                : undefined
              : {
                  label: "Add Your First Product",
                  icon: <PlusIcon className="w-4 h-4" />,
                  onClick: openEditorForNew,
                }
          }
          secondaryAction={
            !isReseller && onNavigateToNetwork
              ? {
                  label: "Explore Wholesale Suppliers",
                  onClick: () => onNavigateToNetwork("find-suppliers"),
                }
              : undefined
          }
        />
      ) : displayedProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-xs text-gray-500">
          No products match your search or category filter.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-gray-700">
              <input
                type="checkbox"
                checked={allDisplayedSelected}
                onChange={() => {
                  if (allDisplayedSelected) {
                    clearCatalogSelection();
                  } else {
                    setSelectedCatalogSkus(
                      new Set(displayedProducts.map((p) => p.skuCode)),
                    );
                  }
                }}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span>Select all ({displayedProducts.length})</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((p) => {
              const cardImg = resolveProductCardImage(p);
              return (
                <div
                  key={p.id}
                  onClick={() => openEditorForProduct(p)}
                  className="bg-white rounded-2xl border border-gray-100 hover:border-gray-300 overflow-hidden shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
                >
                  <div className="h-44 bg-gray-50 flex items-center justify-center border-b border-gray-100 overflow-hidden relative">
                    <div
                      className="absolute top-2.5 left-2.5 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCatalogSkus.has(p.skuCode)}
                        onChange={() => toggleSelectCatalogSku(p.skuCode)}
                        className="w-4 h-4 rounded text-emerald-600 bg-white/90 border-gray-300 shadow-xs cursor-pointer"
                        title="Select product for bulk actions"
                      />
                    </div>
                    {cardImg ? (
                      <img
                        src={cardImg}
                        alt={p.name}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="text-3xl">📦</div>
                    )}
                    {p.customFields?.supplierSku && (
                      <span className="absolute top-2.5 right-2.5 bg-emerald-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                        Mirrored · {p.customFields.supplierName || "Supplier"}
                      </span>
                    )}
                    {p.customFields?.isBookable === "true" &&
                      !p.customFields?.supplierSku && (
                        <span className="absolute top-2.5 right-2.5 bg-amber-500/95 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                          📅 Bookable
                        </span>
                      )}
                    {p.variants && p.variants.length > 0 && (
                      <span className="absolute top-2.5 left-9 bg-gray-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                        <span>🎛️</span>
                        <span>{p.variants.length} Variants</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm group-hover:text-emerald-700 transition-colors">
                          {p.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-[11px] font-mono text-gray-400">
                            {p.skuCode}
                          </span>
                          {p.category && (
                            <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                              {p.category}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="text-right">
                          {p.customFields?.compareAtPriceNaira &&
                            Number(p.customFields.compareAtPriceNaira) >
                              p.basePriceNaira && (
                              <div className="text-[10px] line-through text-gray-400">
                                ₦
                                {Number(
                                  p.customFields.compareAtPriceNaira,
                                ).toLocaleString()}
                              </div>
                            )}
                          <div className="font-bold text-emerald-800 text-sm">
                            {formatProductPriceDisplay(p)}
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Generate Social Flyer & QR Card"
                          onClick={(e) => {
                            e.stopPropagation();
                            openFlyerForProduct(p);
                          }}
                          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1 hover:bg-emerald-50 rounded-lg text-emerald-700 transition-all cursor-pointer text-xs"
                        >
                          🎨
                        </button>
                        {onDeleteProduct && (
                          <button
                            type="button"
                            title="Delete product"
                            onClick={async (e) => {
                              e.stopPropagation();
                              const confirmed =
                                await confirmDeleteProductWithCartImpact(p);
                              if (confirmed) {
                                void onDeleteProduct(p.skuCode);
                              }
                            }}
                            className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1 hover:bg-rose-50 rounded-lg text-rose-500 hover:text-rose-700 transition-all cursor-pointer"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-50 text-xs">
                      <span className="text-gray-500">
                        Total stock available:
                      </span>
                      <span className="font-bold text-gray-900">
                        {p.availableStock} units
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductCatalogGrid;
