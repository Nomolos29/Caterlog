"use client";

import type { Dispatch, SetStateAction } from "react";
import type { VendorState } from "@/lib/types";
import {
  StorefrontRenderer,
  type StorefrontActivePage,
  type StorefrontConfig,
  type StudioSectionId,
} from "@/lib/storefront-presets";
import type {
  MobileStudioPane,
  VendorCategoryOption,
  ViewportMode,
} from "@/lib/storefront/storefront-helpers";

export interface StorefrontLivePreviewPaneProps {
  state: VendorState;
  vendorCategories: VendorCategoryOption[];
  effectivePreviewConfig: StorefrontConfig;
  activePreviewPage: StorefrontActivePage;
  activeSection: StudioSectionId;
  viewport: ViewportMode;
  inspectorCollapsed: boolean;
  setInspectorCollapsed: Dispatch<SetStateAction<boolean>>;
  mobileStudioPane: MobileStudioPane;
  setMobileStudioPane: Dispatch<SetStateAction<MobileStudioPane>>;
  standaloneStorefrontUrl: string;
  onSelectPreviewPage: (page: StorefrontActivePage) => void;
  onSelectSectionFromCanvas: (secId: StudioSectionId) => void;
  onOrderCompleted: () => Promise<void>;
}

export function StorefrontLivePreviewPane({
  state,
  vendorCategories,
  effectivePreviewConfig,
  activePreviewPage,
  activeSection,
  viewport,
  inspectorCollapsed,
  setInspectorCollapsed,
  mobileStudioPane,
  setMobileStudioPane,
  standaloneStorefrontUrl,
  onSelectPreviewPage,
  onSelectSectionFromCanvas,
  onOrderCompleted,
}: StorefrontLivePreviewPaneProps) {
  return (
    <div
      className={`w-full flex-1 min-w-0 flex flex-col items-center ${
        mobileStudioPane === "editor" ? "hidden lg:flex" : "flex"
      }`}
    >
      <div
        className={`w-full transition-all duration-300 bg-white border border-gray-300 rounded-2xl shadow-xl overflow-hidden ${
          viewport === "mobile"
            ? "max-w-[390px]"
            : viewport === "tablet"
              ? "max-w-[768px]"
              : "w-full"
        }`}
      >
        {/* Browser Bar */}
        <div className="bg-gray-100 border-b border-gray-200 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>

          <div className="flex-1 min-w-0 max-w-md mx-auto px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-mono text-gray-600 truncate text-center">
            {standaloneStorefrontUrl}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileStudioPane("editor")}
              className="lg:hidden text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#0d5c3a] text-white cursor-pointer whitespace-nowrap"
            >
              ✎ Edit Section
            </button>
            <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs bg-emerald-100 text-emerald-900">
              {viewport === "mobile"
                ? "Mobile · 390px"
                : viewport === "tablet"
                  ? "Tablet · 768px"
                  : "Click Section to Edit"}
            </span>
            <button
              type="button"
              onClick={() => setInspectorCollapsed((prev: boolean) => !prev)}
              className="hidden lg:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              {inspectorCollapsed ? "Show Panel" : "Expand"}
            </button>
          </div>
        </div>

        <div className="max-h-[78dvh] lg:max-h-[820px] overflow-y-auto overflow-x-hidden">
          <StorefrontRenderer
            vendor={{
              id: state.vendor.id,
              slug: state.vendor.slug,
              businessName: state.vendor.businessName,
              whatsappPhone: state.vendor.whatsappPhone,
              verificationStatus: state.vendor.verificationStatus,
              cacNumber: state.vendor.cacNumber,
              instagramHandle: state.vendor.instagramHandle,
              baseState: state.vendor.baseState,
              baseCity: state.vendor.baseCity,
              reservationTtlMinutes: state.vendor.reservationTtlMinutes,
            }}
            products={state.products}
            shippingZones={state.shippingZones}
            discounts={state.discounts}
            categories={vendorCategories}
            config={effectivePreviewConfig}
            activePageOverride={activePreviewPage}
            onActivePageChange={onSelectPreviewPage}
            isStudioMode
            activeStudioSection={activeSection}
            onSelectStudioSection={onSelectSectionFromCanvas}
            onOrderCompleted={onOrderCompleted}
          />
        </div>
      </div>
    </div>
  );
}
