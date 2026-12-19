"use client";

import { SparklesIcon } from "@/components/icons";
import { Button, ModalShell } from "@/components/utility";
import type { BillingCycle } from "@/lib/types";
import type {
  CurrencyMode,
  PlanDefinition,
  SubscriptionPaymentMethod,
} from "@/lib/subscriptions/subscriptions-helpers";

export interface PlanUpgradeConfirmModalProps {
  plan: PlanDefinition | null;
  onClose: () => void;
  billingCycle: BillingCycle;
  currencyMode: CurrencyMode;
  promoCode: string;
  onPromoCodeChange: (value: string) => void;
  promoApplied: boolean;
  onApplyPromo: () => void;
  selectedPaymentMethod: SubscriptionPaymentMethod;
  onSelectPaymentMethod: (method: SubscriptionPaymentMethod) => void;
  upgrading: boolean;
  onConfirmUpgrade: () => Promise<void>;
}

export function PlanUpgradeConfirmModal({
  plan,
  onClose,
  billingCycle,
  currencyMode,
  promoCode,
  onPromoCodeChange,
  promoApplied,
  onApplyPromo,
  selectedPaymentMethod,
  onSelectPaymentMethod,
  upgrading,
  onConfirmUpgrade,
}: PlanUpgradeConfirmModalProps) {
  if (!plan) return null;

  const multiplier = promoApplied ? 0.8 : 1;
  const usdAmount =
    (billingCycle === "ANNUALLY" ? plan.annualUsd : plan.monthlyUsd) *
    multiplier;
  const nairaAmount =
    (billingCycle === "ANNUALLY" ? plan.annualNaira : plan.monthlyNaira) *
    multiplier;

  return (
    <ModalShell
      open={Boolean(plan)}
      onClose={onClose}
      size="md"
      icon={<SparklesIcon className="w-5 h-5 text-indigo-600" />}
      title={`Confirm Plan Switch: ${plan.name}`}
      footer={
        <div className="flex gap-3 w-full">
          <Button
            variant="default"
            size="sm"
            className="flex-1"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            variant="solid"
            size="sm"
            className="flex-1 !bg-indigo-600 hover:!bg-indigo-700"
            loading={upgrading}
            loadingText="Processing..."
            onClick={() => void onConfirmUpgrade()}
          >
            Activate {plan.name.split(" ")[0]}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        {/* Summary Box */}
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-500">Selected Plan:</span>
            <span className="font-bold text-gray-900">{plan.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Core Identity:</span>
            <span className="font-semibold text-indigo-900">
              {plan.coreIdentity}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Billing Cycle:</span>
            <span className="font-bold text-gray-900">
              {billingCycle === "ANNUALLY" ? "Annually (2 Mo Free)" : "Monthly"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Platform Fee:</span>
            <span className="font-bold text-emerald-700">
              {plan.platformFeePercent}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold">
            <span className="text-gray-900">Total Due Today:</span>
            <span className="text-gray-900">
              {currencyMode === "USD" ? (
                <span>
                  ${usdAmount.toFixed(0)}{" "}
                  <span className="text-xs font-normal text-gray-500">
                    (~₦{nairaAmount.toLocaleString()})
                  </span>
                </span>
              ) : (
                <span>₦{nairaAmount.toLocaleString()}</span>
              )}
            </span>
          </div>
        </div>

        {/* Promo Code Input */}
        <div className="space-y-1.5">
          <label className="font-semibold text-gray-700 text-[11px]">
            Promo / Referral Code
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. LAGOSGROWTH"
              value={promoCode}
              onChange={(e) => onPromoCodeChange(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono uppercase focus:outline-none focus:border-indigo-600"
            />
            <button
              type="button"
              onClick={onApplyPromo}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>
          {promoApplied && (
            <div className="text-[10px] text-emerald-700 font-bold">
              ✓ 20% promotional discount applied to first billing cycle!
            </div>
          )}
        </div>

        {/* Payment Method Selector */}
        <div className="space-y-2">
          <label className="font-semibold text-gray-700 text-[11px]">
            Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "CARD", title: "Debit Card", sub: "Paystack / Card" },
                {
                  id: "TRANSFER",
                  title: "Bank Transfer",
                  sub: "Monnify NUBAN",
                },
                { id: "USDT", title: "USDT / Crypto", sub: "TRC20 / ERC20" },
              ] as const
            ).map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => onSelectPaymentMethod(method.id)}
                className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                  selectedPaymentMethod === method.id
                    ? "border-indigo-600 bg-indigo-50/50 text-indigo-900 font-bold"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                }`}
              >
                <div className="text-[11px]">{method.title}</div>
                <div className="text-[9px] text-gray-400">{method.sub}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
