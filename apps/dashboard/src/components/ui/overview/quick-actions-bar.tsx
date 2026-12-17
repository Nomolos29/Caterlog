"use client";

import { Button, ViewTitleHeading } from "@/components/utility";
import type { VendorProfile } from "@/lib/types";

export interface QuickActionsBarProps {
  vendor: VendorProfile;
  isReseller: boolean;
  productsCount: number;
  hasProducts: boolean;
  hasOrders: boolean;
  completedSteps: number;
  onOpenTour?: () => void;
  onViewAllOrders?: () => void;
  onNavigateToPayments?: () => void;
  onNavigateToProducts?: () => void;
  onNavigateToNetwork?: () => void;
  onNavigateToSettings?: (
    tab?: "setup" | "conversations" | "detail" | "shipping" | "general",
  ) => void;
  onOpenSimulator?: () => void;
}

export function QuickActionsBar({
  vendor,
  isReseller,
  productsCount,
  hasProducts,
  hasOrders,
  completedSteps,
  onOpenTour,
  onViewAllOrders,
  onNavigateToPayments,
  onNavigateToProducts,
  onNavigateToNetwork,
  onNavigateToSettings,
  onOpenSimulator,
}: QuickActionsBarProps) {
  return (
    <>
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading={`Good morning, ${vendor.businessName}.`}
          description="Here's what's happening with your business today."
        />
        <div className="flex items-center gap-2">
          {onOpenTour && (
            <Button
              variant="highlight"
              size="sm"
              onClick={onOpenTour}
              title="Learn how the Overview & Co-Pilot setup works"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Overview Guide</span>
              <span className="sm:hidden">Guide</span>
            </Button>
          )}
          <Button variant="default" size="sm" onClick={onViewAllOrders}>
            Manage Orders
          </Button>
          <Button variant="solid" size="sm" onClick={onNavigateToPayments}>
            View Settlements
          </Button>
        </div>
      </div>

      {/* Onboarding Checklist for newly connected WhatsApp Business account */}
      {completedSteps < 3 && (
        <div
          data-tour="overview-onboarding"
          className="bg-gradient-to-r from-emerald-950 via-[#0d5c3a] to-emerald-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 text-emerald-200 text-xs font-semibold mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  WhatsApp Business Connected:{" "}
                  {vendor.whatsappPhone || "+234 Active"}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">
                Welcome to Caterlog, {vendor.businessName}!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl">
                Your store and AI Sales Co-Pilot are ready. Complete these setup
                steps to start receiving automated orders and verified Monnify
                bank transfers.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-3xl font-black text-emerald-300">
                {completedSteps}/3
              </span>
              <div className="text-[11px] text-emerald-200 uppercase tracking-wider font-bold">
                Setup Completed
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Step 1: WhatsApp Connected -> Links to Co-Pilot Setup */}
            <div
              onClick={() => onNavigateToSettings?.("setup")}
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-emerald-300/50"
              title="Configure Sales Co-Pilot & WhatsApp settings"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Step 1 · Ready
                </span>
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  ✓
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-emerald-200 transition-colors flex items-center justify-between">
                <span>WhatsApp Connected</span>
                <span className="text-xs text-emerald-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                Coexistence engine connected. Tap to manage Co-Pilot auto-pilot
                rules and away hours.
              </p>
            </div>

            {/* Step 2: Add Products or Mirror Wholesale Catalog */}
            <div
              onClick={
                isReseller
                  ? onNavigateToNetwork || onNavigateToProducts
                  : onNavigateToProducts
              }
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-amber-300/50"
              title={
                isReseller
                  ? "Mirror products from wholesale suppliers"
                  : "Manage and add store products"
              }
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    hasProducts ? "text-emerald-300" : "text-amber-300"
                  }`}
                >
                  {hasProducts ? "Step 2 · Done" : "Step 2 · Action Required"}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shadow-xs ${
                    hasProducts
                      ? "bg-emerald-500 text-white"
                      : "bg-amber-400 text-gray-900"
                  }`}
                >
                  {hasProducts ? "✓" : "2"}
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-amber-200 transition-colors flex items-center justify-between">
                <span>
                  {isReseller
                    ? "Mirror Supplier Products"
                    : "Add Store Products"}
                </span>
                <span className="text-xs text-amber-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                {isReseller
                  ? hasProducts
                    ? `${productsCount} supplier items mirrored. Tap to adjust your retail markup prices.`
                    : "Connect with verified Nigerian suppliers and mirror products with zero inventory capital."
                  : hasProducts
                    ? `${productsCount} products published. Tap to add more items, edit prices, or sync catalog.`
                    : "Add items with prices and stock so Co-Pilot knows what to sell."}
              </p>
            </div>

            {/* Step 3: Test Co-Pilot -> Opens Live Omnichannel Simulator */}
            <div
              onClick={onOpenSimulator}
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-emerald-300/50"
              title="Open Omnichannel Chat Simulator (WhatsApp, Instagram & Facebook)"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    hasOrders ? "text-emerald-300" : "text-emerald-200/70"
                  }`}
                >
                  {hasOrders ? "Step 3 · Verified" : "Step 3 · Verification"}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shadow-xs ${
                    hasOrders
                      ? "bg-emerald-500 text-white"
                      : "bg-white/20 text-white"
                  }`}
                >
                  {hasOrders ? "✓" : "3"}
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-emerald-200 transition-colors flex items-center justify-between">
                <span>Test Omnichannel Checkout</span>
                <span className="text-xs text-emerald-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                {hasOrders
                  ? "Checkout flow verified! Tap to launch simulator and test WhatsApp, Instagram & Facebook."
                  : "Tap to open the live simulator and test WhatsApp, Instagram DM & Messenger with instant Monnify NUBANs."}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
