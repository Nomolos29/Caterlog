"use client";

import React from "react";
import type { MarketBoostState } from "@/hooks/use-market-boost-state";
import { Button, StatCard, StatusBadge } from "@/components/utility";

interface MarketplaceVisibilityTabProps {
  state: MarketBoostState;
}

export function MarketplaceVisibilityTab({
  state,
}: MarketplaceVisibilityTabProps) {
  const {
    businessName,
    category,
    location,
    listingPublished,
    allowInterstate,
    featuredCatalogsCount,
    effectiveMirroredSkus,
    wholesaleDiscountRules,
    mirroredProducts,
    liveVisibilityStats,
    resellerMirrors,
    visibilityBadge,
    isSaving,
    setActiveTab,
    setSelectedMirror,
    setShowDirPreviewModal,
    togglePublishStatus,
  } = state;

  if (!listingPublished) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
          🚀
        </div>
        <h3 className="text-base font-bold text-gray-900">
          No Active Market Boost Campaign
        </h3>
        <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
          Market Boost is included by default in your vendor subscription tier.
          Configure which products are visible to resellers and publish your
          listing to appear in the B2B Supplier Directory.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Button variant="solid" onClick={() => setActiveTab("setup")}>
            Set Up &amp; Publish Directory Listing →
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Directory listing banner card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-gray-900">
              {businessName} · Directory listing
            </h3>
            <StatusBadge
              tone={listingPublished ? "success" : "neutral"}
              label={
                listingPublished ? "Active · Published" : "Unpublished · Draft"
              }
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {category} · {location} · {featuredCatalogsCount} categories ·{" "}
            {effectiveMirroredSkus.size} mirrored products ·{" "}
            {wholesaleDiscountRules.filter((r) => r.isActive).length} discount
            rules
          </p>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            ✓ Included in your active vendor subscription tier · Synced with
            PostgreSQL
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <Button variant="solid" size="sm" onClick={() => setActiveTab("setup")}>
            Configure Visible Products
          </Button>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          variant="highlight"
          label="Listing discoveries"
          value={liveVisibilityStats.discoveries}
          subtext={
            listingPublished
              ? `${mirroredProducts.length} mirrored products indexed`
              : "Publish listing to appear in directory"
          }
        />
        <StatCard
          label="Profile views"
          value={liveVisibilityStats.profileViews}
          subtext={`${liveVisibilityStats.viewRate}% of discoveries`}
        />
        <StatCard
          label="Connected resellers"
          value={liveVisibilityStats.connected}
          subtext={`${liveVisibilityStats.connectRate}% of profile views`}
        />
      </div>

      {/* 2 Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Discovery to connection funnel */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Discovery to connection
              </h3>
              <p className="text-[11px] text-gray-400">
                Live directory funnel · Synced with database
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between mb-1.5 font-medium">
                  <span className="text-gray-700">Discovered in directory</span>
                  <span className="font-bold text-gray-900">
                    {liveVisibilityStats.discoveries}
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0d5c3a] rounded-full"
                    style={{
                      width:
                        liveVisibilityStats.discoveries > 0 ? "100%" : "0%",
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1.5 font-medium">
                  <span className="text-gray-700">Viewed supplier profile</span>
                  <span className="font-bold text-gray-900">
                    {liveVisibilityStats.profileViews}
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0d5c3a] rounded-full"
                    style={{
                      width: `${Math.min(100, liveVisibilityStats.viewRate)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1.5 font-medium">
                  <span className="text-gray-700">
                    Connected &amp; mirrored
                  </span>
                  <span className="font-bold text-gray-900">
                    {liveVisibilityStats.connected}
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0d5c3a] rounded-full"
                    style={{
                      width:
                        liveVisibilityStats.profileViews > 0
                          ? `${Math.max(4, Math.min(100, Math.round((liveVisibilityStats.connected / liveVisibilityStats.profileViews) * 100)))}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-gray-400 pt-1">
              Conversion: {liveVisibilityStats.connected} connected reseller
              {liveVisibilityStats.connected === 1 ? "" : "s"} ÷{" "}
              {liveVisibilityStats.profileViews} profile views ={" "}
              {liveVisibilityStats.connectRate}%.
            </p>
          </div>

          {/* Connected through your listing table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">
                Connected through your listing
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Partner / Mirror</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Linked Products</th>
                    <th className="px-5 py-3 text-right">Markup Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {resellerMirrors.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-6 text-center text-gray-400"
                      >
                        No resellers have mirrored your catalog yet. Publish
                        your listing to start receiving connections.
                      </td>
                    </tr>
                  ) : (
                    resellerMirrors.map((mirror) => (
                      <tr
                        key={mirror.id}
                        onClick={() => setSelectedMirror(mirror)}
                        className="hover:bg-gray-50 cursor-pointer"
                      >
                        <td className="px-5 py-3.5 font-semibold text-gray-900">
                          {mirror.supplierName ||
                            mirror.supplierSlug ||
                            mirror.supplierId}{" "}
                          ↗
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone="success" label={mirror.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          {mirror.mirroredProductSkus.length} products
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-gray-900">
                          +{(mirror.defaultMarkupBps / 100).toFixed(0)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {resellerMirrors.length > 0 && (
              <div className="p-4 border-t border-gray-100">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setSelectedMirror(resellerMirrors[0] ?? null)}
                >
                  Manage reseller relationship →
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Listing visibility */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-xs font-bold text-gray-900">
              Listing visibility
            </h3>

            <div className="divide-y divide-gray-100">
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Directory</span>
                <span
                  className={
                    listingPublished
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-gray-400"
                  }
                >
                  {listingPublished ? "Visible" : "Hidden"}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Supplier profile</span>
                <span
                  className={
                    listingPublished
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-gray-400"
                  }
                >
                  {listingPublished ? "Published" : "Draft"}
                </span>
              </div>
              <div className="py-2 flex justify-between items-center">
                <span className="text-gray-500">Delivery Reach</span>
                <span className="font-semibold text-gray-900 text-right">
                  {visibilityBadge.label}
                </span>
              </div>
              <div className="py-2 flex justify-between items-center">
                <span className="text-gray-500">Interstate Mirroring</span>
                <span
                  className={`font-semibold ${allowInterstate ? "text-emerald-700" : "text-amber-800"}`}
                >
                  {allowInterstate ? "Allowed ✅" : "Blocked 🔒"}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Catalog access</span>
                <span className="font-semibold text-gray-900">
                  Open catalogs only
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Button
                variant="default"
                fullWidth
                size="sm"
                onClick={() => setShowDirPreviewModal(true)}
              >
                Preview directory listing
              </Button>
              <Button
                variant={listingPublished ? "danger-outline" : "highlight"}
                fullWidth
                size="sm"
                loading={isSaving}
                disabled={isSaving}
                onClick={() => void togglePublishStatus()}
              >
                {listingPublished ? "Unpublish listing" : "Publish listing"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MarketplaceVisibilityTab;
