import {
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type {
  OrderItem,
  PayoutWithdrawalItem,
  SettlementSplitRuleItem,
  VendorProfile,
} from "@/lib/types";

export type PaymentsTab = "splits" | "accounts" | "detail" | "rules";

export interface PaymentsViewProps {
  initialTab?: PaymentsTab;
  initialOrderCode?: string;
  orders?: OrderItem[];
  vendor?: VendorProfile;
  payoutWithdrawals?: PayoutWithdrawalItem[];
  settlementSplitRules?: SettlementSplitRuleItem[];
  onSaveSplitRule?: (input: {
    supplierShareBps: number;
    resellerShareBps: number;
  }) => Promise<boolean>;
  onNavigateToOrder?: (orderCode: string) => void;
  onSimulateTransfer?: (
    orderCode: string,
    amountNaira: number,
  ) => Promise<void>;
  onOpenTour?: () => void;
}

export interface TransactionItem {
  id: string;
  orderCode: string;
  rawDateIso: string;
  salesChannel: string;
  amount: number;
  gatewayRef: string;
  date: string;
  time: string;
  supplierGross: number;
  repGross: number;
  repNet: number;
  fee: number;
  customerStatus: "Paid" | "Payment failed";
  supplierSettlement: "Supplier pending" | "Both settled" | "Not created";
  repSettlement: "Rep failed" | "Both settled" | "Not created" | "Settled";
}

export const BANK_NAME_TO_CODE: Record<string, string> = {
  "Guaranty Trust Bank": "058",
  GTBank: "058",
  "Access Bank": "044",
  "Zenith Bank": "057",
  "First Bank of Nigeria": "011",
  "United Bank for Africa (UBA)": "033",
  "Moniepoint MFB": "50515",
  "Kuda Bank": "50211",
  OPay: "999992",
  PalmPay: "999991",
  "Wema Bank": "035",
  FCMB: "214",
  "Providus Bank": "101",
};

export const PAYMENT_CHANNEL_OPTIONS = [
  { value: "ALL", label: "All Channels" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "WEB_STOREFRONT", label: "Web Storefront" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "PAYMENT_LINK", label: "Payment Link" },
  { value: "RESELLER_NETWORK", label: "Reseller Network" },
];

export const PAYMENT_SETTLEMENT_OPTIONS = [
  { value: "ALL", label: "All Settlements" },
  { value: "Both settled", label: "Both Settled" },
  { value: "Action needed", label: "Action Needed" },
];

export function buildTransactions(orders: OrderItem[] = []): TransactionItem[] {
  if (!orders || orders.length === 0) return [];

  return orders
    .filter(
      (o) =>
        o.amountPaidNaira > 0 ||
        o.status === "PAID" ||
        o.status === "PARTIALLY_PAID",
    )
    .map((o, idx) => {
      const gross = o.amountPaidNaira || o.totalAmountNaira;
      const fee =
        o.platformFeeNaira !== undefined
          ? o.platformFeeNaira
          : Math.round(gross * 0.015);
      const isDropship = Boolean(o.isDropship);
      const supplierGross =
        isDropship && o.supplierShareNaira !== undefined
          ? o.supplierShareNaira
          : Math.max(0, gross - fee);
      const repNet =
        isDropship && o.resellerShareNaira !== undefined
          ? o.resellerShareNaira
          : 0;
      const repGross = isDropship ? repNet + fee : 0;

      const rawDateIso = o.paidAt || o.createdAt;
      const orderDate = new Date(rawDateIso);
      const isSettled =
        o.splitSettlementStatus === "SETTLED" || o.status === "PAID";

      return {
        id: `tx-${o.id || idx}`,
        orderCode: o.shortCode,
        rawDateIso,
        salesChannel: o.salesChannel || "WHATSAPP",
        amount: gross,
        gatewayRef: o.invoiceReference || `MNFY-${o.shortCode}`,
        date: orderDate.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        time:
          orderDate.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          }) + " WAT",
        supplierGross,
        repGross,
        repNet,
        fee,
        customerStatus: "Paid" as const,
        supplierSettlement: isSettled
          ? ("Both settled" as const)
          : ("Supplier pending" as const),
        repSettlement: isSettled
          ? ("Both settled" as const)
          : ("Not created" as const),
      };
    });
}

export function filterTransactions(
  transactions: TransactionItem[],
  criteria: {
    searchTx: string;
    statusFilter: string;
    settlementFilter: string;
    universalFilter: UniversalRecordFilterState;
  },
): TransactionItem[] {
  const { searchTx, statusFilter, settlementFilter, universalFilter } =
    criteria;
  const q = searchTx.trim().toLowerCase();

  return transactions.filter((t) => {
    if (
      universalFilter.preset !== "ALL" &&
      !matchesUniversalDateFilter(t.rawDateIso, universalFilter)
    ) {
      return false;
    }
    if (
      universalFilter.channel !== "ALL" &&
      t.salesChannel !== universalFilter.channel
    ) {
      return false;
    }
    if (q) {
      const matches =
        t.orderCode.toLowerCase().includes(q) ||
        t.gatewayRef.toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (statusFilter !== "All statuses" && t.customerStatus !== statusFilter) {
      return false;
    }
    if (settlementFilter === "Both settled") {
      if (t.supplierSettlement !== "Both settled") return false;
    } else if (settlementFilter === "Action needed") {
      if (
        t.repSettlement !== "Rep failed" &&
        t.supplierSettlement !== "Supplier pending"
      ) {
        return false;
      }
    }
    return true;
  });
}

export function exportTransactionsCsv(transactions: TransactionItem[]) {
  const header =
    "Order ID,Gateway Ref,Date,Time,Amount (NGN),Supplier (NGN),Rep Gross (NGN),Fee (NGN),Rep Net (NGN),Customer Status,Settlement Status\n";
  const rows = transactions
    .map(
      (t) =>
        `"${t.orderCode}","${t.gatewayRef}","${t.date}","${t.time}",${t.amount},${t.supplierGross},${t.repGross},${t.fee},${t.repNet},"${t.customerStatus}","${t.supplierSettlement} / ${t.repSettlement}"`,
    )
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `caterlog-split-transactions-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
