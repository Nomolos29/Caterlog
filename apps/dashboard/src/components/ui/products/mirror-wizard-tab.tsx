"use client";

import React from "react";
import { Button } from "@/components/utility";

interface MirrorWizardTabProps {
  onBack: () => void;
  onNavigateToNetwork?: (tab?: string) => void;
}

export function MirrorWizardTab({
  onBack,
  onNavigateToNetwork,
}: MirrorWizardTabProps) {
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-24">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-gray-500 hover:text-gray-900 mb-2 flex items-center gap-1 cursor-pointer"
        >
          ← Back to products
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Mirror Products &amp; Set Margins
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Link products from verified wholesale suppliers and set your custom
          retail markup.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
          🤝
        </div>
        <h3 className="text-base font-bold text-gray-900">
          No Supplier Products Selected
        </h3>
        <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
          Visit the Supplier Network directory to select items from verified
          wholesale importers before configuring retail markup.
        </p>
        {onNavigateToNetwork && (
          <Button
            variant="solid"
            onClick={() => onNavigateToNetwork("find-suppliers")}
          >
            Browse Verified Suppliers →
          </Button>
        )}
      </div>
    </div>
  );
}

export default MirrorWizardTab;
