"use client";

import dynamic from "next/dynamic";
import { CheckIcon, ShieldCheckIcon, SparklesIcon } from "@/components/icons";
import { Button, StatusBadge } from "@/components/utility";
import { useSubscriptionsState } from "@/hooks/use-subscriptions-state";
import {
  formatPlanPrices,
  PLANS,
  type SubscriptionsViewProps,
} from "@/lib/subscriptions/subscriptions-helpers";

const PlanComparisonTable = dynamic(
  () =>
    import("@/components/ui/subscriptions/plan-comparison-table").then(
      (m) => m.PlanComparisonTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 rounded-2xl border border-gray-200 bg-white animate-pulse" />
    ),
  },
);

const PlanUpgradeConfirmModal = dynamic(
  () =>
    import("@/components/modals/subscriptions/plan-upgrade-confirm-modal").then(
      (m) => m.PlanUpgradeConfirmModal,
    ),
  { ssr: false },
);

export function SubscriptionsView({
  vendor,
  subscription,
  trustTier,
  onUpgradePlan,
  onNavigateToKyc,
  onNavigateToBilling,
}: SubscriptionsViewProps) {
  const subs = useSubscriptionsState({
    vendor,
    subscription,
    onUpgradePlan,
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto w-full pb-24 text-gray-900">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3 pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold tracking-wide uppercase">
          <SparklesIcon className="w-3.5 h-3.5 text-indigo-600" />
          <span>The Balanced 4-Tier Value Ladder</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
          Distinct tiers built for your stage of growth
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Separating <strong>Distribution (Market Boost)</strong> from{" "}
          <strong>Fulfillment (Concierge Shipping)</strong> so you never overpay
          for features you don&apos;t use.
        </p>

        {/* Currency & Billing Cycle Controls */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          {/* Monthly / Annual Toggle */}
          <div className="bg-gray-100 p-1 rounded-xl inline-flex items-center gap-1 border border-gray-200">
            <button
              type="button"
              onClick={() => subs.setBillingCycle("MONTHLY")}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                subs.billingCycle === "MONTHLY"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => subs.setBillingCycle("ANNUALLY")}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                subs.billingCycle === "ANNUALLY"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                2 Mo Free
              </span>
            </button>
          </div>

          {/* Currency Toggle (USD vs NGN) */}
          <div className="bg-gray-100 p-1 rounded-xl inline-flex items-center gap-1 border border-gray-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => subs.setCurrencyMode("USD")}
              className={`px-3 py-2 rounded-lg transition-all cursor-pointer ${
                subs.currencyMode === "USD"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              USD ($ / USDT)
            </button>
            <button
              type="button"
              onClick={() => subs.setCurrencyMode("NGN")}
              className={`px-3 py-2 rounded-lg transition-all cursor-pointer ${
                subs.currencyMode === "NGN"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              NGN (₦)
            </button>
          </div>
        </div>
      </div>

      {/* Trust Tier Bridge Banner */}
      <div className="bg-linear-to-r from-[#eef2ff] via-white to-[#f0fdf4] border border-indigo-100 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheckIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-900">
                Current Trust Tier:{" "}
                {trustTier?.tierName || "Level 1: Dispatch Payouts"}
              </span>
              <StatusBadge label="Active" tone="success" />
            </div>
            <p className="text-[11px] text-gray-600 mt-0.5 leading-relaxed">
              Your subscription plan determines software limits and automation
              features. Your <strong>Account Trust Tier</strong> determines how
              quickly courier escrow funds release to your bank.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="default" size="xs" onClick={onNavigateToBilling}>
            Manage Billing
          </Button>
          <Button
            variant="solid"
            size="xs"
            onClick={onNavigateToKyc}
            className="!bg-indigo-600 hover:!bg-indigo-700"
          >
            Fast-Track to Level 2 →
          </Button>
        </div>
      </div>

      {/* 4 Main Pricing Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCurrent =
            plan.id === subs.currentPlanId ||
            (subs.currentPlanId === "SCALE" && plan.id === "PRO");

          const { displayPrice, secondaryPrice, periodLabel } =
            formatPlanPrices(plan, subs.currencyMode, subs.isAnnual);

          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-5 transition-all relative flex flex-col justify-between ${
                plan.isPopular
                  ? "bg-white border-2 border-emerald-500 shadow-md ring-4 ring-emerald-500/10"
                  : isCurrent
                    ? "bg-white border-2 border-indigo-500 shadow-sm"
                    : "bg-white border border-gray-200 shadow-xs hover:border-gray-300"
              }`}
            >
              {plan.badge && (
                <div
                  className={`absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-xs ${plan.badgeColor}`}
                >
                  {plan.badge}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-base font-bold text-gray-900 leading-tight">
                    {plan.name}
                  </h3>
                </div>

                <div className="mt-1 text-xs font-semibold text-indigo-900 italic">
                  &quot;{plan.coreIdentity}&quot;
                </div>

                <p className="text-[11px] text-gray-500 mt-1 min-h-[38px] leading-relaxed">
                  {plan.tagline}
                </p>

                <div className="mt-4 pb-4 border-b border-gray-100">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                      {displayPrice}
                    </span>
                    <span className="text-xs font-semibold text-gray-500">
                      {periodLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {secondaryPrice}
                  </div>
                  {subs.isAnnual && (
                    <div className="text-[10px] text-emerald-700 font-bold mt-1">
                      Includes 2 months free!
                    </div>
                  )}
                </div>

                <div className="py-2.5 px-3 my-3 bg-gray-50 border border-gray-100 rounded-xl text-[10px] text-gray-700 leading-snug">
                  <strong className="text-gray-900">Why upgrade: </strong>
                  <span>{plan.whyUpgrade}</span>
                </div>

                <div className="space-y-1.5 text-[11px] pb-3 border-b border-gray-100">
                  <div className="flex items-center justify-between text-gray-600">
                    <span className="text-[10px]">Platform Fee:</span>
                    <span className="font-bold text-gray-900">
                      {plan.platformFeePercent}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span className="text-[10px]">Catalog:</span>
                    <span className="font-bold text-gray-900 truncate max-w-[130px]">
                      {plan.productsLimit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span className="text-[10px]">Shipping Model:</span>
                    <span className="font-bold text-indigo-950 truncate max-w-[130px]">
                      {plan.shippingIdentity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span className="text-[10px]">Team:</span>
                    <span className="font-bold text-gray-900">
                      {plan.teamSeats}
                    </span>
                  </div>
                </div>

                <div className="pt-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">
                    Included Perks
                  </div>
                  <ul className="space-y-1.5 text-xs text-gray-600">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-tight text-[11px] text-gray-700">
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-gray-100">
                {isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 font-bold text-xs cursor-default flex items-center justify-center gap-1.5"
                  >
                    <span>✓ Active on your store</span>
                  </button>
                ) : (
                  <Button
                    variant={
                      plan.isPopular || plan.id === "PRO" ? "solid" : "default"
                    }
                    size="sm"
                    fullWidth
                    onClick={() => subs.handleOpenUpgrade(plan)}
                    className={
                      plan.id === "PRO"
                        ? "!bg-indigo-600 hover:!bg-indigo-700"
                        : undefined
                    }
                  >
                    {plan.ctaLabel}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Free Plan Callout Bar */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-gray-900">
            Need a free trial or explorer account?{" "}
          </span>
          <span className="text-gray-600">
            Our Free Explorer tier ($0/mo) includes manual order logging, up to
            25 catalog items, standard WhatsApp payment links, and
            delivery-triggered escrow.
          </span>
        </div>
        <Button
          variant="default"
          size="xs"
          onClick={subs.handleSelectFreePlan}
          className="shrink-0"
        >
          Select Free Explorer ($0)
        </Button>
      </div>

      {/* Lazy-Loaded Feature Comparison Matrix & FAQ */}
      <PlanComparisonTable
        expandedFaq={subs.expandedFaq}
        onToggleFaq={subs.toggleFaq}
      />

      {/* Lazy-Loaded Upgrade Confirmation Modal */}
      {subs.confirmModalPlan && (
        <PlanUpgradeConfirmModal
          plan={subs.confirmModalPlan}
          onClose={() => subs.setConfirmModalPlan(null)}
          billingCycle={subs.billingCycle}
          currencyMode={subs.currencyMode}
          promoCode={subs.promoCode}
          onPromoCodeChange={subs.setPromoCode}
          promoApplied={subs.promoApplied}
          onApplyPromo={subs.handleApplyPromo}
          selectedPaymentMethod={subs.selectedPaymentMethod}
          onSelectPaymentMethod={subs.setSelectedPaymentMethod}
          upgrading={subs.upgrading}
          onConfirmUpgrade={subs.handleConfirmUpgrade}
        />
      )}
    </div>
  );
}
