"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { sanitizeOrders } from "@/lib/api-guards";
import { notify } from "@/components/utility/feedback-provider";
import { useAsyncMutation } from "@/hooks/use-async";
import { usePayoutsAndBank } from "@/hooks/use-payouts-and-bank";
import {
  createDefaultUniversalFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import {
  BANK_NAME_TO_CODE,
  buildTransactions,
  exportTransactionsCsv,
  filterTransactions,
  type PaymentsTab,
  type PaymentsViewProps,
  type TransactionItem,
} from "@/lib/payments/payments-helpers";

export function usePaymentsState({
  initialTab = "splits",
  initialOrderCode,
  orders: rawOrders = [],
  vendor,
  payoutWithdrawals = [],
  settlementSplitRules = [],
  onSaveSplitRule,
}: Pick<
  PaymentsViewProps,
  | "initialTab"
  | "initialOrderCode"
  | "orders"
  | "vendor"
  | "payoutWithdrawals"
  | "settlementSplitRules"
  | "onSaveSplitRule"
>) {
  const orders = useMemo(() => sanitizeOrders(rawOrders), [rawOrders]);

  const [activeTab, setActiveTab] = useState<PaymentsTab>(initialTab);
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(
    initialOrderCode || null,
  );

  // Modals
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  // Withdrawal state
  const [withdrawAmount, setWithdrawAmount] = useState("50000");
  const [withdrawBank, setWithdrawBank] = useState(
    vendor?.bankName || "Wema Bank",
  );
  const [withdrawAccount, setWithdrawAccount] = useState(
    vendor?.bankAccountNumber || "0123456789",
  );
  const [withdrawPin, setWithdrawPin] = useState("");
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);
  const [codeSentNotice, setCodeSentNotice] = useState<string | null>(null);

  // Transactions state (derived from orders + in-memory retry updates)
  const [transactions, setTransactions] = useState<TransactionItem[]>(() =>
    buildTransactions(orders),
  );

  useEffect(() => {
    setTransactions(buildTransactions(orders));
  }, [orders]);

  useEffect(() => {
    if (initialOrderCode) {
      setSelectedOrderCode(initialOrderCode);
    }
  }, [initialOrderCode]);

  // Ledger filters
  const [searchTx, setSearchTx] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [settlementFilter, setSettlementFilter] = useState("All statuses");
  const [universalFilter, setUniversalFilter] =
    useState<UniversalRecordFilterState>(() =>
      createDefaultUniversalFilter("ALL", "ALL"),
    );

  // Split rules config state
  const initialSupplierPct = Math.round(
    (settlementSplitRules[0]?.supplierShareBps ?? 7500) / 100,
  );
  const [splitSupplierPct, setSplitSupplierPct] =
    useState<number>(initialSupplierPct);
  const [splitScope, setSplitScope] = useState<string>(
    "All linked supplier products",
  );
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    if (settlementSplitRules[0]?.supplierShareBps !== undefined) {
      setSplitSupplierPct(
        Math.round(settlementSplitRules[0].supplierShareBps / 100),
      );
    }
  }, [settlementSplitRules]);

  // Payout accounts state
  const [bankSelect, setBankSelect] = useState(
    vendor?.bankName || "Moniepoint MFB",
  );
  const [accountNumber, setAccountNumber] = useState(
    vendor?.bankAccountNumber || "",
  );
  const [gatewayChecking, setGatewayChecking] = useState(false);
  const [replacementValidated, setReplacementValidated] = useState(
    Boolean(vendor?.monnifySubAccountCode),
  );
  const [gatewayTimeoutResolved, setGatewayTimeoutResolved] = useState(
    Boolean(vendor?.monnifySubAccountCode),
  );

  // Detail / refund review state
  const [retryPayoutLoading, setRetryPayoutLoading] = useState(false);
  const [payoutRetried, setPayoutRetried] = useState(false);

  const currentOrder = useMemo(() => {
    if (selectedOrderCode) {
      const match = orders.find((o) => o.shortCode === selectedOrderCode);
      if (match) return match;
    }
    return (
      orders.find((o) => o.status === "PAID" || o.amountPaidNaira > 0) ||
      orders[0] ||
      null
    );
  }, [orders, selectedOrderCode]);

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(transactions, {
        searchTx,
        statusFilter,
        settlementFilter,
        universalFilter,
      }),
    [transactions, searchTx, statusFilter, settlementFilter, universalFilter],
  );

  const {
    requestOtp,
    withdrawFunds,
    withdrawingFunds,
    linkBankAccount,
    linkingBankAccount,
  } = usePayoutsAndBank({
    notifyOnError: false,
    onError: (err, action) => {
      if (action === "linkBankAccount") {
        notify.error(
          err.message || "Failed to link settlement account.",
          "Settlement Link Failed",
        );
      } else if (action === "requestOtp") {
        setWithdrawError(err.message || "Failed to send WhatsApp code.");
      } else if (action === "withdrawFunds") {
        setWithdrawError(err.message || "Withdrawal failed.");
      }
    },
  });

  const requestWithdrawalPin = useCallback(async () => {
    setCodeSentNotice(null);
    setWithdrawError(null);
    const res = await requestOtp(
      vendor?.whatsappPhone || "+2348031234567",
      "WITHDRAWAL",
    );
    if (res) {
      setCodeSentNotice(
        `🔐 6-digit PIN sent to your WhatsApp (${res.destinationPhone})!`,
      );
    }
    return res;
  }, [requestOtp, vendor?.whatsappPhone]);

  const executeWithdrawal = useCallback(async () => {
    setWithdrawError(null);
    const cleanPin = withdrawPin.replace(/\D/g, "");
    if (cleanPin.length !== 6) {
      setWithdrawError(
        "Please enter the 6-digit WhatsApp verification code.",
      );
      return null;
    }
    const res = await withdrawFunds({
      amountNaira: Number(withdrawAmount) || 0,
      bankName: withdrawBank,
      accountNumber: withdrawAccount,
      securityCode: cleanPin,
    });
    if (res) {
      setWithdrawSuccess(
        `✓ Dispatched payout of ₦${Number(withdrawAmount).toLocaleString()}! Reference: ${res.reference}`,
      );
      setTimeout(() => {
        setShowWithdrawModal(false);
        setWithdrawPin("");
        setWithdrawSuccess(null);
        setCodeSentNotice(null);
      }, 2500);
    }
    return res ?? null;
  }, [withdrawPin, withdrawFunds, withdrawAmount, withdrawBank, withdrawAccount]);

  const validateAccount = useCallback(async () => {
    if (accountNumber.length !== 10) return null;
    const code = BANK_NAME_TO_CODE[bankSelect] || "50515";
    const res = await linkBankAccount({
      bankCode: code,
      accountNumber,
    });
    if (res) {
      setReplacementValidated(true);
      setGatewayTimeoutResolved(true);
      notify.success(
        `Monnify subaccount provisioned: ${res.subAccountCode}`,
        "Settlement Account Verified",
      );
    }
    return res ?? null;
  }, [accountNumber, bankSelect, linkBankAccount]);

  const saveSplitRuleMutation = useAsyncMutation(
    async (supplierShareBps: number, resellerShareBps: number) => {
      if (!onSaveSplitRule) return false;
      const ok = await onSaveSplitRule({ supplierShareBps, resellerShareBps });
      if (ok) {
        setConfigSaved(true);
        setTimeout(() => setConfigSaved(false), 2500);
      }
      return ok;
    },
    { fallbackErrorMessage: "Could not save split rule." },
  );

  const handleAccountChange = useCallback((val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 10);
    setAccountNumber(cleaned);
    setReplacementValidated(cleaned.length === 10);
  }, []);

  const handleRetryGateway = useCallback(() => {
    setGatewayChecking(true);
    setTimeout(() => {
      setGatewayChecking(false);
      setGatewayTimeoutResolved(true);
      setReplacementValidated(true);
    }, 1000);
  }, []);

  const handleRetryPayout = useCallback(() => {
    setRetryPayoutLoading(true);
    setTimeout(() => {
      setRetryPayoutLoading(false);
      setPayoutRetried(true);
      setTransactions((prev) =>
        prev.map((tx) =>
          currentOrder && tx.orderCode === currentOrder.shortCode
            ? { ...tx, repSettlement: "Settled" }
            : tx,
        ),
      );
    }, 1200);
  }, [currentOrder]);

  const closeWithdrawModal = useCallback(() => {
    setShowWithdrawModal(false);
    setWithdrawError(null);
    setWithdrawSuccess(null);
    setCodeSentNotice(null);
  }, []);

  const inspectOrderSplit = useCallback((orderCode: string) => {
    setSelectedOrderCode(orderCode);
    setActiveTab("detail");
  }, []);

  const exportCsv = useCallback(() => {
    exportTransactionsCsv(transactions);
  }, [transactions]);

  return {
    orders,
    vendor,
    payoutWithdrawals,
    settlementSplitRules,
    activeTab,
    setActiveTab,
    selectedOrderCode,
    inspectOrderSplit,
    currentOrder,
    transactions,
    filteredTransactions,

    // Ledger filters
    searchTx,
    setSearchTx,
    statusFilter,
    setStatusFilter,
    settlementFilter,
    setSettlementFilter,
    universalFilter,
    setUniversalFilter,
    exportCsv,

    // Withdraw modal
    showWithdrawModal,
    setShowWithdrawModal,
    closeWithdrawModal,
    withdrawAmount,
    setWithdrawAmount,
    withdrawBank,
    setWithdrawBank,
    withdrawAccount,
    setWithdrawAccount,
    withdrawPin,
    setWithdrawPin,
    withdrawSubmitting: withdrawingFunds,
    withdrawError,
    withdrawSuccess,
    codeSentNotice,
    requestWithdrawalPin,
    executeWithdrawal,

    // Bank accounts & verification modal
    showVerificationModal,
    setShowVerificationModal,
    bankSelect,
    setBankSelect,
    accountNumber,
    handleAccountChange,
    accountValidating: linkingBankAccount,
    validateAccount,
    gatewayChecking,
    replacementValidated,
    gatewayTimeoutResolved,
    handleRetryGateway,

    // Split rules
    splitSupplierPct,
    setSplitSupplierPct,
    splitScope,
    setSplitScope,
    savingRule: saveSplitRuleMutation.loading,
    configSaved,
    saveSplitRule: saveSplitRuleMutation.run,

    // Detail recovery
    retryPayoutLoading,
    payoutRetried,
    handleRetryPayout,
  };
}

export type PaymentsState = ReturnType<typeof usePaymentsState>;
