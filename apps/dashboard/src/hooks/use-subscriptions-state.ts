"use client";

import { useCallback, useRef, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import { notify } from "@/components/utility/feedback-provider";
import type {
  BillingCycle,
  SubscriptionInfo,
  SubscriptionPlanId,
  VendorProfile,
} from "@/lib/types";
import type {
  CurrencyMode,
  PlanDefinition,
  SubscriptionPaymentMethod,
} from "@/lib/subscriptions/subscriptions-helpers";

interface UseSubscriptionsStateParams {
  vendor: VendorProfile;
  subscription?: SubscriptionInfo;
  onUpgradePlan?: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => Promise<boolean>;
}

export function useSubscriptionsState({
  vendor,
  subscription,
  onUpgradePlan,
}: UseSubscriptionsStateParams) {
  const currentPlanId: SubscriptionPlanId =
    subscription?.planId || vendor.subscription?.planId || "GROWTH";

  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    subscription?.billingCycle || vendor.subscription?.billingCycle || "MONTHLY",
  );
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>("USD");
  const [confirmModalPlan, setConfirmModalPlan] =
    useState<PlanDefinition | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<SubscriptionPaymentMethod>("CARD");
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const onUpgradePlanRef = useRef(onUpgradePlan);
  onUpgradePlanRef.current = onUpgradePlan;

  const isAnnual = billingCycle === "ANNUALLY";

  const upgradeMutation = useAsyncMutation(
    async (planId: SubscriptionPlanId, cycle: BillingCycle, planName?: string) => {
      if (!onUpgradePlanRef.current) return false;
      const ok = await onUpgradePlanRef.current(planId, cycle);
      if (ok) {
        notify.success(
          planName
            ? `Successfully upgraded to the ${planName}!`
            : "Subscription plan updated!",
        );
        setConfirmModalPlan(null);
      }
      return ok;
    },
    {
      fallbackErrorMessage: "Could not complete plan switch. Please try again.",
    },
  );

  const handleOpenUpgrade = useCallback(
    (plan: PlanDefinition) => {
      if (plan.id === currentPlanId) return;
      setConfirmModalPlan(plan);
    },
    [currentPlanId],
  );

  const handleConfirmUpgrade = useCallback(async () => {
    if (!confirmModalPlan) return;
    await upgradeMutation.run(
      confirmModalPlan.id,
      billingCycle,
      confirmModalPlan.name,
    );
  }, [confirmModalPlan, billingCycle, upgradeMutation]);

  const handleSelectFreePlan = useCallback(() => {
    void upgradeMutation.run("FREE", "MONTHLY", "Free Explorer");
  }, [upgradeMutation]);

  const handleApplyPromo = useCallback(() => {
    if (promoCode.trim().length > 3) {
      setPromoApplied(true);
    }
  }, [promoCode]);

  const toggleFaq = useCallback((index: number) => {
    setExpandedFaq((prev) => (prev === index ? null : index));
  }, []);

  return {
    currentPlanId,
    billingCycle,
    setBillingCycle,
    isAnnual,
    currencyMode,
    setCurrencyMode,
    confirmModalPlan,
    setConfirmModalPlan,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    promoCode,
    setPromoCode,
    promoApplied,
    handleApplyPromo,
    expandedFaq,
    toggleFaq,
    upgrading: upgradeMutation.loading,
    handleOpenUpgrade,
    handleConfirmUpgrade,
    handleSelectFreePlan,
  };
}
