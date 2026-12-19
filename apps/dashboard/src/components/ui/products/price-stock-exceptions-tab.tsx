"use client";

import React from "react";
import type { ProductsState } from "@/hooks/use-products-state";
import { Button, StatusBadge } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";

interface PriceStockExceptionsTabProps {
  state: ProductsState;
}

export function PriceStockExceptionsTab({
  state,
}: PriceStockExceptionsTabProps) {
  const {
    sellingExceptions,
    setActiveTab,
    openEditorForProduct,
    openEditResellPrice,
  } = state;

  if (sellingExceptions.length === 0) {
    return (
      <EmptyState
        badge="In Sync"
        icon="✓"
        title="No Selling Exceptions"
        description="All catalog products, wholesale margins, and WhatsApp stock guardrails are in sync. When a supplier updates pricing or items run low, action items will appear here."
        action={{
          label: "Manage Inventory",
          onClick: () => setActiveTab("my-inventory"),
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {sellingExceptions.map((ex) => (
        <div
          key={ex.id}
          className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <StatusBadge
                tone={ex.kind === "OUT_OF_STOCK" ? "danger" : "warning"}
                label={ex.kind.replace(/_/g, " ")}
              />
              <span className="font-mono text-[11px] text-gray-400">
                {ex.sku}
              </span>
            </div>
            <h3 className="text-sm font-bold text-gray-900">{ex.title}</h3>
            <p className="text-xs text-gray-500">{ex.detail}</p>
          </div>
          {ex.product ? (
            <Button
              variant="solid"
              size="sm"
              onClick={() => openEditorForProduct(ex.product!)}
              className="shrink-0"
            >
              Fix in Editor
            </Button>
          ) : ex.resellItem ? (
            <Button
              variant="solid"
              size="sm"
              onClick={() => openEditResellPrice(ex.resellItem!)}
              className="shrink-0"
            >
              Adjust Price
            </Button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default PriceStockExceptionsTab;
