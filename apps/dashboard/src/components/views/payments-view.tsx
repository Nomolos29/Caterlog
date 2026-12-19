"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { ExportIcon } from "@/components/icons";
import {
  Button,
  TabBar,
  ViewTitleHeading,
  type TabItem,
} from "@/components/utility";
import { usePaymentsState } from "@/hooks/use-payments-state";
import type {
  PaymentsTab,
  PaymentsViewProps,
} from "@/lib/payments/payments-helpers";

const TabFallback = () => (
  <div className="p-8 text-center text-xs font-semibold text-gray-400">
    Loading section…
  </div>
);

const PayoutSplitsLedgerTab = dynamic(
  () => import("@/components/ui/payments/payout-splits-ledger-tab"),
  { ssr: false, loading: TabFallback },
);

const BankAccountsTab = dynamic(
  () => import("@/components/ui/payments/bank-accounts-tab"),
  { ssr: false, loading: TabFallback },
);

const SettlementDetailTab = dynamic(
  () => import("@/components/ui/payments/settlement-detail-tab"),
  { ssr: false, loading: TabFallback },
);

const SplitRulesConfigTab = dynamic(
  () => import("@/components/ui/payments/split-rules-config-tab"),
  { ssr: false, loading: TabFallback },
);

const WithdrawFundsModal = dynamic(
  () => import("@/components/modals/payments/withdraw-funds-modal"),
  { ssr: false },
);

const BankVerificationModal = dynamic(
  () => import("@/components/modals/payments/bank-verification-modal"),
  { ssr: false },
);

export function PaymentsView({
  initialTab = "splits",
  initialOrderCode,
  orders = [],
  vendor,
  payoutWithdrawals = [],
  settlementSplitRules = [],
  onSaveSplitRule,
  onNavigateToOrder,
  onSimulateTransfer,
  onOpenTour,
}: PaymentsViewProps) {
  const state = usePaymentsState({
    initialTab,
    initialOrderCode,
    orders,
    vendor,
    payoutWithdrawals,
    settlementSplitRules,
    onSaveSplitRule,
  });

  const {
    activeTab,
    setActiveTab,
    exportCsv,
    showWithdrawModal,
    setShowWithdrawModal,
    closeWithdrawModal,
    showVerificationModal,
    setShowVerificationModal,
  } = state;

  const tabs = useMemo<TabItem<PaymentsTab>[]>(
    () => [
      { id: "splits", label: "Split transactions" },
      { id: "accounts", label: "Payout accounts" },
      { id: "rules", label: "Split rules" },
    ],
    [],
  );

  if (activeTab === "detail") {
    return (
      <>
        <SettlementDetailTab
          state={state}
          onNavigateToOrder={onNavigateToOrder}
        />
        {showWithdrawModal && (
          <WithdrawFundsModal
            isOpen={showWithdrawModal}
            onClose={closeWithdrawModal}
            state={state}
          />
        )}
      </>
    );
  }

  return (
    <div
      className={`space-y-6 max-w-6xl mx-auto ${activeTab === "splits" ? "pb-16" : "pb-24"}`}
    >
      {/* Contextual Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1">
            Payments /{" "}
            {activeTab === "accounts"
              ? "Payout accounts"
              : activeTab === "rules"
                ? "Split rules"
                : "Split transactions"}
          </div>
          <ViewTitleHeading
            size="lg"
            titleHeading={
              activeTab === "accounts"
                ? "Payout accounts & bank setup"
                : activeTab === "rules"
                  ? "Automated split rules"
                  : "Split transactions"
            }
            description={
              activeTab === "accounts"
                ? "Manage your settlement NUBAN, Monnify subaccount, and payout withdrawals."
                : activeTab === "rules"
                  ? "Define how checkout funds are automatically routed between supplier cost and reseller margin."
                  : "Track customer payments separately from each recipient's settlement."
            }
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {activeTab === "accounts" && (
            <Button
              variant="solid"
              size="sm"
              onClick={() => setShowWithdrawModal(true)}
            >
              Withdraw funds
            </Button>
          )}
          {activeTab === "splits" && (
            <>
              {onOpenTour && (
                <Button
                  variant="highlight"
                  size="sm"
                  onClick={onOpenTour}
                  title="Learn how Monnify Split Settlements & Bank Withdrawals work"
                >
                  <span>🧭</span>
                  <span className="hidden sm:inline">Payments Guide</span>
                  <span className="sm:hidden">Guide</span>
                </Button>
              )}
              <Button
                variant="default"
                size="sm"
                leftIcon={<ExportIcon className="w-3.5 h-3.5 text-gray-500" />}
                onClick={exportCsv}
              >
                Export CSV
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tab Strip */}
      <TabBar
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="underline"
      />

      {/* Lazy-Loaded Tab Views */}
      {activeTab === "splits" && (
        <PayoutSplitsLedgerTab
          state={state}
          onNavigateToOrder={onNavigateToOrder}
          onSimulateTransfer={onSimulateTransfer}
        />
      )}

      {activeTab === "accounts" && <BankAccountsTab state={state} />}

      {activeTab === "rules" && <SplitRulesConfigTab state={state} />}

      {/* Lazy-Loaded Shared Modals */}
      {showWithdrawModal && (
        <WithdrawFundsModal
          isOpen={showWithdrawModal}
          onClose={closeWithdrawModal}
          state={state}
        />
      )}

      {showVerificationModal && (
        <BankVerificationModal
          isOpen={showVerificationModal}
          onClose={() => setShowVerificationModal(false)}
          vendor={vendor}
          settlementSplitRules={settlementSplitRules}
        />
      )}
    </div>
  );
}
