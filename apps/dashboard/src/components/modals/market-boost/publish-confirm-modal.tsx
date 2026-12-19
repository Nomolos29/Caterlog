"use client";

import React from "react";
import type { MarketBoostState } from "@/hooks/use-market-boost-state";
import { Button, ModalShell } from "@/components/utility";

interface PublishConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: MarketBoostState;
}

export function PublishConfirmModal({
  isOpen,
  onClose,
  state,
}: PublishConfirmModalProps) {
  const {
    businessName,
    effectiveMirroredSkus,
    products,
    visibilityBadge,
    wholesaleDiscountRules,
    isSaving,
    confirmPublish,
  } = state;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Market Boost Sync"
      title="🚀 Confirm & Publish Market Boost"
      subtitle="Sync your wholesale visibility with PostgreSQL"
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button variant="default" size="sm" onClick={onClose}>
            Keep Editing
          </Button>
          <Button
            variant="solid"
            size="sm"
            loading={isSaving}
            disabled={isSaving}
            onClick={() => void confirmPublish()}
          >
            Confirm &amp; Publish Now
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-500">Supplier Name</span>
            <span className="font-bold text-gray-900">{businessName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Visible Products</span>
            <span className="font-bold text-emerald-700">
              {effectiveMirroredSkus.size} of {products.length} products
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Geographic Reach</span>
            <span className="font-semibold text-gray-900">
              {visibilityBadge.label}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Active Discount Rules</span>
            <span className="font-semibold text-gray-900">
              {wholesaleDiscountRules.filter((r) => r.isActive).length} rules
            </span>
          </div>
        </div>

        <p className="text-[11px] text-gray-500 leading-relaxed">
          Publishing will commit these visible products and wholesale discount
          rules to the database and immediately update your live catalog in the
          Wholesale Supplier Directory.
        </p>
      </div>
    </ModalShell>
  );
}

export default PublishConfirmModal;
