import type {
  ChatMessageItem,
  OrderItem,
  ProductItem,
  VendorNotificationItem,
} from "@/lib/types";

export const MAX_NOTIFICATION_SLOTS = 500;

export type NotificationCategory =
  | "ANNOUNCEMENT"
  | "KYC"
  | "DISPUTES"
  | "SECURITY"
  | "ACCOUNT"
  | "ORDERS"
  | "PAYOUTS"
  | "INVENTORY"
  | "COPILOT"
  | "SYSTEM";

export type NotificationFilter =
  | "ALL"
  | "ANNOUNCEMENT"
  | "UNREAD"
  | "ORDERS"
  | "PAYOUTS"
  | "INVENTORY"
  | "SYSTEM";

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  timestamp: string;
  read: boolean;
  linkText?: string;
  targetView?: string;
  targetRef?: string;
}

export interface NotificationsViewProps {
  orders?: OrderItem[];
  products?: ProductItem[];
  chatMessages?: ChatMessageItem[];
  dbNotifications?: VendorNotificationItem[];
  onSyncNotifications?: (input: {
    readKeys?: string[];
    dismissedKeys?: string[];
    markAllRead?: boolean;
  }) => Promise<boolean>;
  onNavigateToOrder?: (code: string) => void;
  onNavigateToPayments?: () => void;
  onNavigateToProducts?: () => void;
}

export function buildAllNotifications(params: {
  orders: OrderItem[];
  products: ProductItem[];
  chatMessages: ChatMessageItem[];
  dbNotifications: VendorNotificationItem[];
  readIds: Set<string>;
  deletedIds: Set<string>;
}): NotificationRecord[] {
  const {
    orders,
    products,
    chatMessages,
    dbNotifications,
    readIds,
    deletedIds,
  } = params;
  const list: NotificationRecord[] = [];
  const seen = new Set<string>();

  // 0. Persisted DB notifications
  for (const dn of dbNotifications) {
    if (dn.isDismissed || deletedIds.has(dn.notificationKey)) continue;
    if (seen.has(dn.notificationKey)) continue;
    seen.add(dn.notificationKey);
    list.push({
      id: dn.notificationKey,
      title: dn.title,
      message: dn.message,
      category: (dn.category as NotificationCategory) || "SYSTEM",
      timestamp: new Date(dn.createdAt).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      read: dn.isRead || readIds.has(dn.notificationKey),
      linkText: dn.linkText,
      targetView: dn.targetView,
      targetRef: dn.targetRef,
    });
  }

  // 1. Orders and Escrow settlements
  for (const o of orders) {
    const orderDate = new Date(o.paidAt || o.createdAt);
    const timeStr = orderDate.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const paidKey = `notif-paid-${o.shortCode}`;
    if (o.status === "PAID" && !seen.has(paidKey)) {
      seen.add(paidKey);
      list.push({
        id: paidKey,
        title: `Payment Verified: ${o.shortCode}`,
        message: `Monnify verified ₦${(o.amountPaidNaira || o.totalAmountNaira).toLocaleString()} transfer from ${o.customerName} (${o.customerPhone}). Escrow split allocated.`,
        category: "PAYOUTS",
        timestamp: timeStr,
        read: readIds.has(paidKey),
        linkText: "View Settlement",
        targetView: "payments",
        targetRef: o.shortCode,
      });
    }

    const ordKey = `notif-ord-${o.shortCode}`;
    if (!seen.has(ordKey)) {
      seen.add(ordKey);
      const itemsSummary =
        o.items && o.items.length > 0
          ? o.items
              .map(
                (it) =>
                  `${it.quantity}× ${it.productName}${it.variantName ? ` (${it.variantName})` : ""}`,
              )
              .join(", ")
          : `${o.quantity}× ${o.productName}${o.variantName ? ` (${o.variantName})` : ""}`;

      list.push({
        id: ordKey,
        title: `Order Placed: ${o.shortCode}`,
        message: `${o.customerName} ordered ${itemsSummary} (${o.totalAmountFormatted}). Status: ${o.status}. Delivery to ${o.shippingZoneName || "Local Delivery"}.`,
        category: "ORDERS",
        timestamp: timeStr,
        read: readIds.has(ordKey) || o.status === "PAID",
        linkText: "Inspect Order",
        targetView: "orders",
        targetRef: o.shortCode,
      });
    }
  }

  // 2. Inventory / Low Stock Alerts
  for (const p of products) {
    if (p.variants && p.variants.length > 0) {
      for (const v of p.variants) {
        if (v.stock <= 5) {
          const notifId = `notif-stock-${v.sku}`;
          if (!seen.has(notifId)) {
            seen.add(notifId);
            list.push({
              id: notifId,
              title: `Low Stock: ${p.name} (${v.name})`,
              message: `Variant SKU ${v.sku} has only ${v.stock} unit${v.stock === 1 ? "" : "s"} left.`,
              category: "INVENTORY",
              timestamp: "Live Alert",
              read: readIds.has(notifId),
              linkText: "Update Stock",
              targetView: "products",
              targetRef: p.skuCode,
            });
          }
        }
      }
    } else if (p.availableStock <= 5) {
      const notifId = `notif-stock-${p.skuCode}`;
      if (!seen.has(notifId)) {
        seen.add(notifId);
        list.push({
          id: notifId,
          title: `Low Stock: ${p.name}`,
          message: `SKU ${p.skuCode} has only ${p.availableStock} unit${p.availableStock === 1 ? "" : "s"} left.`,
          category: "INVENTORY",
          timestamp: "Live Alert",
          read: readIds.has(notifId),
          linkText: "Update Stock",
          targetView: "products",
          targetRef: p.skuCode,
        });
      }
    }
  }

  // 3. Buyer WhatsApp Inquiries / Handoffs
  if (chatMessages && chatMessages.length > 0) {
    const recentBuyerMessages = chatMessages
      .filter((m) => m.sender === "BUYER")
      .slice(-5);
    for (const msg of recentBuyerMessages) {
      const notifId = `notif-chat-${msg.id}`;
      if (!seen.has(notifId)) {
        seen.add(notifId);
        const isAssist =
          /talk|human|owner|vendor|support|help|assistance|care|agent/i.test(
            msg.text,
          );
        list.push({
          id: notifId,
          title: isAssist
            ? `🔔 Customer Assistance: ${msg.fromPhone || "Buyer"}`
            : `WhatsApp Inquiry: ${msg.fromPhone || "Buyer"}`,
          message: `"${msg.text}"`,
          category: "COPILOT",
          timestamp: new Date(msg.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          read: readIds.has(notifId),
          linkText: isAssist ? "Assist Customer" : "Open Chat",
          targetView: "orders",
        });
      }
    }
  }

  return list.filter((n) => !deletedIds.has(n.id));
}

export function filterNotifications(
  notifications: NotificationRecord[],
  filter: NotificationFilter,
  searchQuery: string,
): NotificationRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return notifications.filter((n) => {
    if (filter === "UNREAD" && n.read) return false;
    if (filter === "ANNOUNCEMENT" && n.category !== "ANNOUNCEMENT")
      return false;
    if (
      filter === "ORDERS" &&
      n.category !== "ORDERS" &&
      n.category !== "COPILOT"
    )
      return false;
    if (filter === "PAYOUTS" && n.category !== "PAYOUTS") return false;
    if (filter === "INVENTORY" && n.category !== "INVENTORY") return false;
    if (
      filter === "SYSTEM" &&
      n.category !== "SYSTEM" &&
      n.category !== "KYC" &&
      n.category !== "DISPUTES" &&
      n.category !== "SECURITY" &&
      n.category !== "ACCOUNT"
    ) {
      return false;
    }
    if (
      q &&
      !n.title.toLowerCase().includes(q) &&
      !n.message.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export function getNotificationCategoryStyle(category: NotificationCategory): {
  bgClass: string;
  icon: string;
} {
  switch (category) {
    case "ANNOUNCEMENT":
      return { bgClass: "bg-indigo-100 text-indigo-700", icon: "📢" };
    case "SECURITY":
      return { bgClass: "bg-rose-100 text-rose-700", icon: "🛡️" };
    case "DISPUTES":
      return { bgClass: "bg-rose-100 text-rose-700", icon: "⚖️" };
    case "KYC":
      return { bgClass: "bg-teal-100 text-teal-700", icon: "✓" };
    case "PAYOUTS":
      return { bgClass: "bg-purple-100 text-purple-700", icon: "₦" };
    case "ORDERS":
      return { bgClass: "bg-blue-100 text-blue-700", icon: "📦" };
    case "INVENTORY":
      return { bgClass: "bg-amber-100 text-amber-700", icon: "📊" };
    case "COPILOT":
      return { bgClass: "bg-emerald-100 text-emerald-700", icon: "💬" };
    default:
      return { bgClass: "bg-gray-100 text-gray-700", icon: "🔔" };
  }
}
