import type {
  VendorProfile,
  VendorState,
  ShippingZoneItem,
  DiscountItem,
  ChatMessageItem,
  OrderItem,
  BuyerSession,
  PlatformRole,
  SubscriptionInfo,
  TrustTierInfo,
  PlatformInvoiceItem,
  SubscriptionPlanId,
  BillingCycle,
  VendorFeatureFlags,
  BookingCatalogRules,
} from "@/lib/types";
import type { StorefrontConfig } from "@/lib/storefront-presets";

export type SettingsTabId =
  | "notifications"
  | "setup"
  | "conversations"
  | "detail"
  | "shipping"
  | "billing"
  | "features"
  | "legal"
  | "general";

export interface SettingsViewProps {
  vendor: VendorProfile;
  workspaceRole?: PlatformRole;
  bookingCatalogRules?: BookingCatalogRules;
  storefrontConfig?: StorefrontConfig | null;
  onStateChange?: (state: VendorState) => void;
  shippingZones: ShippingZoneItem[];
  discounts: DiscountItem[];
  chatMessages?: ChatMessageItem[];
  orders?: OrderItem[];
  initialTab?: SettingsTabId;
  activeBuyerSession?: BuyerSession | null;
  subscription?: SubscriptionInfo;
  trustTier?: TrustTierInfo;
  invoices?: PlatformInvoiceItem[];
  onNavigateToPlans?: () => void;
  onUpgradePlan?: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => Promise<boolean>;
  onFastTrackTrustTier?: (cacNumber?: string) => Promise<boolean>;
  onSendVendorManualEcho?: (text: string, buyerPhone?: string) => Promise<void>;
  onUpdateSettings: (settings: {
    copilotMode?: "COPILOT" | "FULL_AUTO" | "MANUAL";
    copilotIdleSeconds?: number;
    reservationTtlMinutes?: number;
  }) => Promise<boolean>;
  onAddShippingZone: (name: string, feeNaira: number) => Promise<boolean>;
  onDeleteShippingZone: (code: number) => Promise<boolean>;
  onAddDiscount: (
    code: string,
    type: "PERCENTAGE" | "FLAT_KOBO",
    value: number,
  ) => Promise<boolean>;
  onDeleteDiscount: (code: string) => Promise<boolean>;
  onNavigateToOrder?: (orderCode: string) => void;
}

export interface SettingsMessageItem {
  id: string;
  sender: string;
  type: "buyer" | "copilot" | "system" | "handoff" | "merchant";
  time: string;
  text: string;
}

export interface SettingsSessionItem {
  id: string;
  customerName: string;
  threadCode: string;
  channel: string;
  state: "Needs you" | "Automated" | "Handed over";
  outcome: string;
  amount?: string;
  time: string;
  log: string;
}

export interface FeatureConfirmModalState {
  key: keyof VendorFeatureFlags;
  nextValue: boolean;
  title: string;
  description: string;
  impact: string;
  requiresPasskey?: boolean;
}

export function buildLiveMessages(
  chatMessages: ChatMessageItem[],
  businessName?: string,
): SettingsMessageItem[] {
  if (!chatMessages || chatMessages.length === 0) return [];
  return chatMessages.map((m) => {
    const type: SettingsMessageItem["type"] =
      m.sender === "BUYER"
        ? "buyer"
        : m.sender === "CATERLOG_BOT"
          ? "copilot"
          : "merchant";
    const sender =
      m.sender === "BUYER"
        ? "Buyer"
        : m.sender === "CATERLOG_BOT"
          ? "Sales co-pilot · Automated"
          : businessName || "Store Owner";
    return {
      id: m.id,
      sender,
      type,
      time: new Date(m.timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      text: m.text,
    };
  });
}

export function buildSessionsFromChatAndOrders(
  chatMessages: ChatMessageItem[],
  orders: OrderItem[],
): SettingsSessionItem[] {
  const byPhone = new Map<string, ChatMessageItem[]>();
  if (chatMessages && chatMessages.length > 0) {
    for (const msg of chatMessages) {
      if (msg.fromPhone === "CATERLOG") continue;
      const phone = msg.fromPhone || "buyer";
      const list = byPhone.get(phone) || [];
      list.push(msg);
      byPhone.set(phone, list);
    }
  }

  const resolveChannelInfo = (phone: string, src?: string) => {
    const upper = (src || "").toUpperCase();
    if (
      upper === "INSTAGRAM" ||
      phone.toLowerCase().startsWith("ig_") ||
      phone.startsWith("@")
    ) {
      return { channel: "Instagram", prefix: "IG" };
    }
    if (upper === "FACEBOOK" || phone.toLowerCase().startsWith("fb_")) {
      return { channel: "Facebook", prefix: "FB" };
    }
    return { channel: "WhatsApp", prefix: "WA" };
  };

  const result: SettingsSessionItem[] = Array.from(byPhone.entries()).map(
    ([phone, msgs], idx) => {
      const lastMsg = msgs[msgs.length - 1];
      const matchedOrder = orders.find((o) => o.customerPhone === phone);
      const { channel, prefix } = resolveChannelInfo(
        phone,
        lastMsg.sourceChannel || matchedOrder?.salesChannel,
      );
      return {
        id: `sess-${idx}`,
        customerName: matchedOrder
          ? matchedOrder.customerName
          : `${channel} Customer (${phone})`,
        threadCode: `${prefix}-${phone.slice(-4).toUpperCase()}`,
        channel,
        state: "Automated" as const,
        outcome: matchedOrder
          ? `${matchedOrder.status} · ${matchedOrder.shortCode}`
          : "Inquiry Active",
        amount: matchedOrder?.totalAmountFormatted,
        time: new Date(lastMsg.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        log: lastMsg.text,
      };
    },
  );

  for (const ord of orders) {
    if (!byPhone.has(ord.customerPhone)) {
      const { channel, prefix } = resolveChannelInfo(
        ord.customerPhone,
        ord.salesChannel,
      );
      result.push({
        id: `sess-ord-${ord.id}`,
        customerName: ord.customerName,
        threadCode: `${prefix}-${ord.shortCode.replace("ORD-", "")}`,
        channel,
        state: "Automated" as const,
        outcome: `${ord.status} · ${ord.shortCode}`,
        amount: ord.totalAmountFormatted,
        time: new Date(ord.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        log: `Order ${ord.shortCode} for ${ord.quantity}x ${ord.productName} via ${channel} Co-Pilot.`,
      });
    }
  }

  return result;
}
