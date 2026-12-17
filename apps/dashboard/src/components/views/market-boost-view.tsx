"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { Button, StatusBadge, TabBar, type TabItem } from "@/components/utility";
import { useMarketBoostState } from "@/hooks/use-market-boost-state";
import {
  NIGERIAN_STATES,
  type MarketBoostTab,
  type MarketBoostViewProps,
} from "@/lib/market-boost/market-boost-helpers";

export { NIGERIAN_STATES };

const TabFallback = () => (
  <div className="p-8 text-center text-xs font-semibold text-gray-400">
    Loading section…
  </div>
);

const MarketplaceVisibilityTab = dynamic(
  () => import("@/components/ui/market-boost/marketplace-visibility-tab"),
  { ssr: false, loading: TabFallback },
);

const MarketBoostSetupTab = dynamic(
  () => import("@/components/ui/market-boost/market-boost-setup-tab"),
  { ssr: false, loading: TabFallback },
);

const PublishConfirmModal = dynamic(
  () => import("@/components/modals/market-boost/publish-confirm-modal"),
  { ssr: false },
);

const DirectoryPreviewModal = dynamic(
  () => import("@/components/modals/market-boost/directory-preview-modal"),
  { ssr: false },
);

const MirrorDetailModal = dynamic(
  () => import("@/components/modals/market-boost/mirror-detail-modal"),
  { ssr: false },
);

export function MarketBoostView(props: MarketBoostViewProps) {
  const state = useMarketBoostState(props);
  const {
    activeTab,
    setActiveTab,
    businessName,
    showPublishConfirmModal,
    setShowPublishConfirmModal,
    showDirPreviewModal,
    setShowDirPreviewModal,
    selectedMirror,
    setSelectedMirror,
  } = state;

  const tabs = useMemo<TabItem<MarketBoostTab>[]>(
    () => [
      { id: "setup", label: "Listing setup" },
      { id: "visibility", label: "Visibility & performance" },
    ],
    [],
  );

  const isSetup = activeTab === "setup";

  return (
    <div
      className={`space-y-6 max-w-6xl mx-auto ${isSetup ? "pb-24" : "pb-16"}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1">
            Market Boost / {isSetup ? "Listing setup" : "Visibility & performance"}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {isSetup
              ? "Set up your wholesale listing"
              : "Visibility & performance"}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {isSetup
              ? "Configure your visible products, territory reach, and discount rules. Changes are only synced to the database when you save or publish."
              : `See how resellers discover and connect with ${businessName}.`}
          </p>
        </div>

        {isSetup ? (
          <StatusBadge
            tone="emerald"
            label="✓ Included in Your Vendor Tier"
            className="self-start sm:self-center"
          />
        ) : (
          <Button
            variant="default"
            size="sm"
            onClick={() => setActiveTab("setup")}
            className="self-start sm:self-center"
          >
            Edit listing
          </Button>
        )}
      </div>

      {/* Tab Strip */}
      <TabBar
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="underline"
      />

      {/* Active Tab */}
      {isSetup ? (
        <MarketBoostSetupTab state={state} />
      ) : (
        <MarketplaceVisibilityTab state={state} />
      )}

      {/* Lazy-loaded Modals */}
      {showPublishConfirmModal && (
        <PublishConfirmModal
          isOpen={showPublishConfirmModal}
          onClose={() => setShowPublishConfirmModal(false)}
          state={state}
        />
      )}

      {showDirPreviewModal && (
        <DirectoryPreviewModal
          isOpen={showDirPreviewModal}
          onClose={() => setShowDirPreviewModal(false)}
          state={state}
        />
      )}

      {selectedMirror && (
        <MirrorDetailModal
          mirror={selectedMirror}
          onClose={() => setSelectedMirror(null)}
        />
      )}
    </div>
  );
}
