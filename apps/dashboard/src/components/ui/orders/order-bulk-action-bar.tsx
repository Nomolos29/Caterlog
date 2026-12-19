"use client";

import React from "react";
import { Button } from "@/components/utility";

interface OrderBulkActionBarProps {
  selectedCount: number;
  onExportSelected: () => void;
  onClearSelection: () => void;
}

export function OrderBulkActionBar({
  selectedCount,
  onExportSelected,
  onClearSelection,
}: OrderBulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="font-bold text-emerald-950">
        {selectedCount} order{selectedCount === 1 ? "" : "s"} selected
      </span>
      <div className="flex items-center gap-2">
        <Button variant="solid" size="xs" onClick={onExportSelected}>
          📥 Export Selected CSV ({selectedCount})
        </Button>
        <Button variant="default" size="xs" onClick={onClearSelection}>
          Clear
        </Button>
      </div>
    </div>
  );
}

export default OrderBulkActionBar;
