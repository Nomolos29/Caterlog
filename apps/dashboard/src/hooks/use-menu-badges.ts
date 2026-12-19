"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { NavView } from "@/components/sidebar";
import { useMarketingCrm } from "@/hooks/use-marketing-crm";
import type { VendorNotificationItem, VendorState } from "@/lib/types";

type LastSeenMap = Partial<Record<NavView, number>>;

function getStorageKey(vendorId: string) {
  return `caterlog_menu_last_seen_v3:${vendorId}`;
}

function readLastSeen(vendorId: string): LastSeenMap | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(vendorId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as LastSeenMap) : null;
  } catch {
    return null;
  }
}

function writeLastSeen(vendorId: string, map: LastSeenMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(vendorId), JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function parseTimeMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function mapNotificationToView(n: VendorNotificationItem): NavView | null {
  const tv = (n.targetView || "").toLowerCase();
  if (
    tv === "orders" ||
    tv === "products" ||
    tv === "bookings" ||
    tv === "network" ||
    tv === "customers" ||
    tv === "marketing" ||
    tv === "payments" ||
    tv === "settings" ||
    tv === "notifications" ||
    tv === "storefront" ||
    tv === "market-boost" ||
    tv === "team"
  ) {
    return tv as NavView;
  }

  switch (n.category) {
    case "ORDERS":
      return "orders";
    case "INVENTORY":
      return "products";
    case "PAYOUTS":
    case "DISPUTES":
      return "payments";
    case "KYC":
    case "SECURITY":
    case "ACCOUNT":
      return "settings";
    case "COPILOT":
      return "marketing";
    default:
      return null;
  }
}

const TIMESTAMP_CLEARED_VIEWS: NavView[] = [
  "bookings",
  "customers",
  "marketing",
  "payments",
  "products",
  "network",
  "settings",
];

export interface UseMenuBadgesOptions {
  /** Called when the user navigates to Notifications while unread records exist. */
  onMarkAllNotificationsRead?: () => void | Promise<unknown>;
}

/**
 * Exact event- and timestamp-driven per-menu badge counts:
 * - Orders: unresolved `PENDING_PAYMENT` / `PARTIALLY_PAID` / `PAID` / `PROCESSING` orders (clears only when acted on)
 * - Bookings: `REQUESTED` / `DEPOSIT_PENDING` / `READY_FOR_DISPATCH` bookings (clears only when acted on)
 * - Customers: new Customer records with `firstSeenAt > customersLastSeenAt`
 * - Marketing: new lead form submissions (`NEW`), new active newsletter subscribers, or newly abandoned carts after `marketingLastSeenAt`
 * - Payments: new payouts/withdrawals or settlement dispute alerts after `paymentsLastSeenAt`
 * - Notifications: real unread `VendorNotification` records (`isRead === false`), synced read on visit
 * - Products / Network / Settings: unread domain alerts/events after that section's `lastSeenAt`
 */
export function useMenuBadges(
  state: VendorState | null,
  currentView: NavView,
  options: UseMenuBadgesOptions = {},
) {
  const { onMarkAllNotificationsRead } = options;
  const vendorId = state?.vendor?.id || "";

  const { overview: marketingOverview, refetchOverview: refetchMarketing } =
    useMarketingCrm({
      enableOverview: Boolean(vendorId),
      overviewKey: ["menu-badges-marketing", vendorId],
      silentError: true,
    });

  // Refresh marketing overview whenever orders/notifications change so new leads/subscribers appear promptly
  const ordersLength = state?.orders?.length ?? 0;
  const notifsLength = state?.notifications?.length ?? 0;
  useEffect(() => {
    if (!vendorId) return;
    void refetchMarketing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorId, ordersLength, notifsLength]);

  const [lastSeen, setLastSeen] = useState<LastSeenMap>({});

  // Hydrate or initialize per-section timestamps on vendor load
  useEffect(() => {
    if (!vendorId) return;
    const stored = readLastSeen(vendorId);
    if (stored) {
      setLastSeen(stored);
      return;
    }
    const now = Date.now();
    const initial: LastSeenMap = {};
    for (const v of TIMESTAMP_CLEARED_VIEWS) {
      initial[v] = now;
    }
    writeLastSeen(vendorId, initial);
    setLastSeen(initial);
  }, [vendorId]);

  const unreadNotifications = useMemo(() => {
    if (!state || !Array.isArray(state.notifications)) return [];
    return state.notifications.filter((n) => !n.isRead && !n.isDismissed);
  }, [state]);

  const markMenuSeen = useCallback(
    (view: NavView) => {
      if (!vendorId) return;

      if (view === "notifications") {
        if (unreadNotifications.length > 0) {
          void onMarkAllNotificationsRead?.();
        }
        return;
      }

      if (!TIMESTAMP_CLEARED_VIEWS.includes(view)) return;

      const now = Date.now();
      setLastSeen((prev) => {
        const next: LastSeenMap = { ...prev, [view]: now };
        writeLastSeen(vendorId, next);
        return next;
      });
    },
    [vendorId, unreadNotifications.length, onMarkAllNotificationsRead],
  );

  // Keep the currently active view cleared while open
  useEffect(() => {
    if (!vendorId || !state) return;
    if (currentView === "notifications") {
      if (unreadNotifications.length > 0) {
        void onMarkAllNotificationsRead?.();
      }
      return;
    }
    if (TIMESTAMP_CLEARED_VIEWS.includes(currentView)) {
      const now = Date.now();
      setLastSeen((prev) => {
        if ((prev[currentView] ?? 0) >= now - 1000) return prev;
        const next: LastSeenMap = { ...prev, [currentView]: now };
        writeLastSeen(vendorId, next);
        return next;
      });
    }
  }, [
    vendorId,
    state,
    currentView,
    unreadNotifications.length,
    onMarkAllNotificationsRead,
  ]);

  const badges = useMemo<Partial<Record<NavView, number>>>(() => {
    if (!state) return {};

    const countUnreadAlertsSince = (view: NavView) => {
      const seenAt = lastSeen[view] ?? 0;
      let count = 0;
      for (const n of unreadNotifications) {
        if (mapNotificationToView(n) !== view) continue;
        if (parseTimeMs(n.createdAt) > seenAt) count++;
      }
      return count;
    };

    const result: Partial<Record<NavView, number>> = {};

    // 1. Orders: unresolved PENDING_PAYMENT / PARTIALLY_PAID / PAID / PROCESSING
    const orders = Array.isArray(state.orders) ? state.orders : [];
    const unresolvedOrdersCount = orders.filter(
      (o) =>
        o.status === "PENDING_PAYMENT" ||
        o.status === "PARTIALLY_PAID" ||
        o.status === "PAID" ||
        o.status === "PROCESSING",
    ).length;
    if (unresolvedOrdersCount > 0) {
      result.orders = unresolvedOrdersCount;
    }

    // 2. Bookings: REQUESTED / DEPOSIT_PENDING / READY_FOR_DISPATCH + unseen appointment notifications
    const bookings = Array.isArray(state.wholesaleBookings)
      ? state.wholesaleBookings
      : [];
    const actionableBookingsCount = bookings.filter(
      (b) =>
        b.status === "REQUESTED" ||
        b.status === "DEPOSIT_PENDING" ||
        b.status === "READY_FOR_DISPATCH",
    ).length;
    const newBookingAlerts =
      currentView === "bookings" ? 0 : countUnreadAlertsSince("bookings");
    const totalBookingsBadge = actionableBookingsCount + newBookingAlerts;
    if (totalBookingsBadge > 0) {
      result.bookings = totalBookingsBadge;
    }

    // 3. Customers: new Customer records created after customersLastSeenAt
    if (currentView !== "customers") {
      const customersSeenAt = lastSeen.customers ?? 0;
      const customers = Array.isArray(state.customers) ? state.customers : [];
      const newCustomersCount = customers.filter(
        (c) => parseTimeMs(c.firstSeenAt) > customersSeenAt,
      ).length;
      const total = newCustomersCount + countUnreadAlertsSince("customers");
      if (total > 0) result.customers = total;
    }

    // 4. Marketing: new lead submissions, new active subscribers, or newly abandoned carts after marketingLastSeenAt
    if (currentView !== "marketing") {
      const marketingSeenAt = lastSeen.marketing ?? 0;
      const newSubmissions = (
        marketingOverview?.marketing?.submissions ?? []
      ).filter(
        (s) =>
          s.status === "NEW" && parseTimeMs(s.submittedAt) > marketingSeenAt,
      ).length;
      const newSubscribers = (
        marketingOverview?.marketing?.subscribers ?? []
      ).filter(
        (s) =>
          s.status === "ACTIVE" &&
          parseTimeMs(s.subscribedAt) > marketingSeenAt,
      ).length;
      const newAbandonedCarts = orders.filter(
        (o) =>
          (o.status === "PENDING_PAYMENT" || o.status === "EXPIRED") &&
          parseTimeMs(o.createdAt) > marketingSeenAt,
      ).length;
      const total =
        newSubmissions +
        newSubscribers +
        newAbandonedCarts +
        countUnreadAlertsSince("marketing");
      if (total > 0) result.marketing = total;
    }

    // 5. Payments: new payouts/withdrawals or settlement disputes after paymentsLastSeenAt
    if (currentView !== "payments") {
      const paymentsSeenAt = lastSeen.payments ?? 0;
      const withdrawals = Array.isArray(state.payoutWithdrawals)
        ? state.payoutWithdrawals
        : [];
      const newWithdrawals = withdrawals.filter(
        (w) => parseTimeMs(w.createdAt) > paymentsSeenAt,
      ).length;
      const total = newWithdrawals + countUnreadAlertsSince("payments");
      if (total > 0) result.payments = total;
    }

    // 6. Notifications: real unread VendorNotification records (isRead === false)
    if (unreadNotifications.length > 0) {
      result.notifications = unreadNotifications.length;
    }

    // 7. Products / Network / Settings: specific unread alerts/events only
    if (currentView !== "products") {
      const productsAlerts = countUnreadAlertsSince("products");
      if (productsAlerts > 0) result.products = productsAlerts;
    }

    if (currentView !== "network") {
      const networkAlerts = countUnreadAlertsSince("network");
      if (networkAlerts > 0) result.network = networkAlerts;
    }

    if (currentView !== "settings") {
      const settingsAlerts = countUnreadAlertsSince("settings");
      if (settingsAlerts > 0) result.settings = settingsAlerts;
    }

    return result;
  }, [state, lastSeen, unreadNotifications, marketingOverview, currentView]);

  return {
    menuBadges: badges,
    markMenuSeen,
  };
}
