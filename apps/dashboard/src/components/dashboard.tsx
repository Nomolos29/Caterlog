"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { api, ApiError, getStoredSessionToken, setStoredSessionToken } from "@/lib/api";
import { subscribeToNeonRealtime } from "@/lib/neon-realtime";
import { notify } from "./ui/feedback-provider";
import type { VendorState, OrderItem, PlatformRole } from "@/lib/types";
import {
  isResellerRole,
  isVendorRole,
  roleToPlanId,
  planIdToRole,
} from "@/lib/types";

import { Sidebar, type NavView } from "./sidebar";
import { TopNav } from "./top-nav";
import { OverviewView } from "./views/overview-view";
import { OrdersView } from "./views/orders-view";
import { ProductsView } from "./views/products-view";
import { NetworkView } from "./views/network-view";
import { CustomersView } from "./views/customers-view";
import { MarketingView } from "./views/marketing-view";
import { PaymentsView } from "./views/payments-view";
import { MarketBoostView } from "./views/market-boost-view";
import { PaymentLinksView } from "./views/payment-links-view";
import { SettingsView, type SettingsTabId } from "./views/settings-view";
import { ProfileView, type ProfileTabId } from "./views/profile-view";
import { AnalyticsView } from "./views/analytics-view";
import { VerificationView } from "./views/verification-view";
import { TeamView, type StaffRole } from "./views/team-view";
import { NotificationsView } from "./views/notifications-view";
import { SubscriptionsView } from "./views/subscriptions-view";
import { BookingsView } from "./views/bookings-view";
import { StorefrontView } from "./views/storefront-view";
import { AuthView } from "./views/auth-view";
import { ChatDrawer } from "./chat-drawer";
import { PlatformTourGuide } from "./platform-tour";
import { TwoFactorSetupModal } from "./modals/two-factor-setup-modal";
import { ManualOrderCreatorModal } from "./modals/manual-order-creator-modal";
import { StandbyLockOverlay } from "./modals/standby-lock-overlay";
import type { SubscriptionPlanId, BillingCycle } from "@/lib/types";

const INACTIVITY_STANDBY_MS = 15 * 60 * 1000; // 15 minutes idle -> 6-digit Standby Lock
const STANDBY_HARD_LIMIT_MS = 2 * 60 * 60 * 1000; // 2 hours idle/standby -> Full re-login required

export function Dashboard() {
  const [impersonatedStaffRole, setImpersonatedStaffRole] =
    useState<StaffRole | null>(null);
  const [authSession, setAuthSession] = useState<{
    email: string;
    businessName: string;
    role?: PlatformRole;
  } | null>(null);
  const [authVerifying, setAuthVerifying] = useState<boolean>(true);
  const [standbyLocked, setStandbyLocked] = useState<boolean>(false);
  const [standbyExpiresAt, setStandbyExpiresAt] = useState<string | null>(null);
  const [hasSecurityPin, setHasSecurityPin] = useState<boolean>(false);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [state, setState] = useState<VendorState | null>(null);
  const [currentView, setCurrentView] = useState<NavView>("overview");
  const [networkInitialTab, setNetworkInitialTab] = useState<
    "my-suppliers" | "find-suppliers" | "supplier-catalog" | "my-resellers" | undefined
  >(undefined);
  const [marketBoostInitialTab, setMarketBoostInitialTab] = useState<
    "visibility" | "setup" | "subscription" | undefined
  >(undefined);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("setup");
  const [profileTab, setProfileTab] = useState<ProfileTabId>("profile");
  const [productsTab, setProductsTab] = useState<
    "my-inventory" | "reselling" | "all" | "exceptions"
  >("my-inventory");
  const [editResellSku, setEditResellSku] = useState<string | null>(null);
  const [activeWorkspace, setActiveWorkspace] =
    useState<PlatformRole>("growth");

  useEffect(() => {
    const dbRole = state?.vendor?.role;
    if (
      dbRole === "reseller" ||
      dbRole === "starter" ||
      dbRole === "growth" ||
      dbRole === "pro"
    ) {
      setActiveWorkspace(dbRole);
    } else if (state?.subscription?.planId) {
      setActiveWorkspace(planIdToRole(state.subscription.planId));
    }
  }, [state?.vendor?.role, state?.subscription?.planId]);

  const currentPlanId =
    state?.subscription?.planId ||
    state?.vendor?.subscription?.planId ||
    roleToPlanId(activeWorkspace);

  useEffect(() => {
    let allowedViews: NavView[] = [];

    if (impersonatedStaffRole === "Dispatch Coordinator") {
      allowedViews = ["overview", "orders", "notifications", "profile"];
    } else if (impersonatedStaffRole === "Catalog Editor") {
      allowedViews = ["overview", "products", "storefront", "notifications", "profile"];
    } else if (impersonatedStaffRole === "Accountant") {
      allowedViews = ["overview", "payments", "notifications", "profile"];
    } else if (impersonatedStaffRole === "Store Attendant") {
      allowedViews = [
        "overview",
        "orders",
        "products",
        "storefront",
        "customers",
        "notifications",
        "profile",
      ];
    } else if (activeWorkspace === "reseller") {
      // 1. Reseller ($5)
      allowedViews = [
        "overview",
        "orders",
        "products",
        "storefront",
        "network",
        "customers",
        "marketing",
        "payments",
        "subscriptions",
        "notifications",
        "settings",
        "profile",
      ];
      if (settingsTab === "shipping") {
        setSettingsTab("setup");
      }
    } else if (activeWorkspace === "starter") {
      // 2. Starter Vendor ($10)
      allowedViews = [
        "overview",
        "orders",
        "products",
        "storefront",
        "network",
        "customers",
        "marketing",
        "payments",
        "subscriptions",
        "notifications",
        "settings",
        "profile",
      ];
    } else if (activeWorkspace === "growth") {
      // 3. Growth Vendor ($15) - includes Team & Audit capped at 4
      allowedViews = [
        "overview",
        "orders",
        "products",
        "storefront",
        "market-boost",
        "network",
        "customers",
        "marketing",
        "payments",
        "subscriptions",
        "analytics",
        "team",
        "notifications",
        "settings",
        "profile",
      ];
    } else {
      // 4. Pro Concierge Vendor ($20) - includes Bookings and My Resellers
      allowedViews = [
        "overview",
        "orders",
        "products",
        "storefront",
        "bookings",
        "market-boost",
        "network",
        "customers",
        "marketing",
        "payments",
        "subscriptions",
        "analytics",
        "team",
        "notifications",
        "settings",
        "profile",
      ];
    }

    if (!allowedViews.includes(currentView)) {
      setCurrentView("overview");
    }
  }, [activeWorkspace, currentView, settingsTab, impersonatedStaffRole]);
  const [ordersFilter, setOrdersFilter] = useState<string>("ALL");
  const [paymentLinkCustomer, setPaymentLinkCustomer] = useState<string>("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const selectedOrder =
    selectedOrderId && state?.orders
      ? (state.orders.find(
          (o) => o.id === selectedOrderId || o.shortCode === selectedOrderId,
        ) ?? null)
      : null;
  const [connected, setConnected] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [dashboardLocked, setDashboardLocked] = useState(false);
  const [lockPinInput, setLockPinInput] = useState("");
  const [lockError, setLockError] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourInitialChapter, setTourInitialChapter] = useState<NavView | null>(
    null,
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [twoFactorPrompt, setTwoFactorPrompt] = useState<
    "FIRST_PRODUCT" | "FIRST_MIRROR" | null
  >(null);
  const [twoFactorPromptDismissed, setTwoFactorPromptDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authInitialMode, setAuthInitialMode] = useState<"login" | "onboarding">("login");
  const [authClaimSlug, setAuthClaimSlug] = useState<string>("");

  const handleOpenTour = (chapter?: NavView) => {
    setTourInitialChapter(chapter || currentView);
    setTourOpen(true);
  };

  const handleSelectOrder = (order: OrderItem | null) => {
    setSelectedOrderId(order ? order.id : null);
  };

  const handleSelectRole = async (newRole: PlatformRole) => {
    setActiveWorkspace(newRole);
    if (newRole === "reseller") {
      setProductsTab("reselling");
    } else {
      setProductsTab("my-inventory");
    }
    const targetPlan = roleToPlanId(newRole);
    try {
      await api.upgradeSubscription({
        planId: targetPlan,
        billingCycle: "MONTHLY",
      });
      const updated = await api.updateProfile({ role: newRole });
      setState(updated);
    } catch {
      void api
        .updateProfile({ role: newRole })
        .then(setState)
        .catch(() => {});
    }
  };

  const handleToggleWorkspace = () => {
    const roles: PlatformRole[] = ["reseller", "starter", "growth", "pro"];
    const currentIndex = roles.indexOf(activeWorkspace);
    const nextRole = roles[(currentIndex + 1) % roles.length];
    void handleSelectRole(nextRole);
  };

  const [graceNowMs, setGraceNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onVendorState = (evt: Event) => {
      const detail = (evt as CustomEvent<VendorState>).detail;
      if (detail) setState(detail);
    };
    window.addEventListener("caterlog:vendor-state", onVendorState);
    return () => window.removeEventListener("caterlog:vendor-state", onVendorState);
  }, []);

  useEffect(() => {
    const sub = state?.subscription;
    if (!sub?.inGracePeriod || sub?.gracePeriodExhausted) return;
    setGraceNowMs(Date.now());
    const id = window.setInterval(() => setGraceNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [state?.subscription?.inGracePeriod, state?.subscription?.gracePeriodExhausted, state?.subscription?.gracePeriodEndsAt]);

  const graceCountdownLabel = (() => {
    const sub = state?.subscription;
    if (!sub?.inGracePeriod || sub?.gracePeriodExhausted) return null;
    if (!sub.gracePeriodEndsAt) {
      const d = sub.graceDaysRemaining ?? 7;
      return `${d} ${d === 1 ? "day" : "days"} left`;
    }
    const diffMs = new Date(sub.gracePeriodEndsAt).getTime() - graceNowMs;
    if (diffMs <= 0) return "0 mins left";
    const DAY_MS = 24 * 60 * 60 * 1000;
    const HOUR_MS = 60 * 60 * 1000;
    const MIN_MS = 60 * 1000;
    if (diffMs >= DAY_MS) {
      const d = Math.ceil(diffMs / DAY_MS);
      return `${d} ${d === 1 ? "day" : "days"} left`;
    }
    if (diffMs >= HOUR_MS) {
      const h = Math.ceil(diffMs / HOUR_MS);
      return `${h} ${h === 1 ? "hour" : "hours"} left`;
    }
    const m = Math.max(1, Math.ceil(diffMs / MIN_MS));
    return `${m} ${m === 1 ? "min" : "mins"} left`;
  })();

  const handleForceFullLogout = useCallback((reason?: string) => {
    void api.logoutAccount().catch(() => {});
    setAuthSession(null);
    setState(null);
    setStandbyLocked(false);
    setStandbyExpiresAt(null);
    setSessionExpiresAt(null);
    setStoredSessionToken(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("caterlog_auth");
      localStorage.removeItem("caterlog_last_active_at");
    }
    if (reason) {
      notify.info(reason, "Session Security");
    }
  }, []);

  const handleTriggerStandbyLock = useCallback(async () => {
    setStandbyLocked(true);
    try {
      const res = await api.lockStandbySession();
      if (res.standbyExpiresAt) setStandbyExpiresAt(res.standbyExpiresAt);
    } catch {
      setStandbyExpiresAt(new Date(Date.now() + STANDBY_HARD_LIMIT_MS).toISOString());
    }
  }, []);

  const seenLiveNotifKeysRef = useRef<Set<string>>(new Set());
  const liveNotifInitializedRef = useRef<boolean>(false);

  // Real-time VendorNotification sync (catches Super Admin broadcasts, KYC, payouts, disputes & security alerts live)
  useEffect(() => {
    if (!authSession || standbyLocked || typeof window === "undefined") return;
    let cancelled = false;

    let pollTick = 0;

    const pollLiveNotifications = async () => {
      if (document.visibilityState !== "visible") return;
      pollTick += 1;
      try {
        const res = await api.getLiveNotifications();
        if (cancelled || !Array.isArray(res.notifications)) return;

        let hasNewEvent = false;
        // Seed seen keys on first fetch so existing history doesn't spam toasts on reload
        if (!liveNotifInitializedRef.current) {
          res.notifications.forEach((n) => seenLiveNotifKeysRef.current.add(n.notificationKey));
          liveNotifInitializedRef.current = true;
        } else {
          for (const n of res.notifications) {
            if (!seenLiveNotifKeysRef.current.has(n.notificationKey)) {
              seenLiveNotifKeysRef.current.add(n.notificationKey);
              hasNewEvent = true;
              if (!n.isRead && !n.isDismissed) {
                notify.info(n.message, n.category === "ANNOUNCEMENT" ? `📢 ${n.title}` : n.title);
              }
            }
          }
        }

        setState((prev) => {
          if (!prev) return prev;
          const prevKeySig = (prev.notifications || [])
            .map((n) => `${n.notificationKey}:${n.isRead ? 1 : 0}:${n.isDismissed ? 1 : 0}`)
            .join("|");
          const nextKeySig = res.notifications
            .map((n) => `${n.notificationKey}:${n.isRead ? 1 : 0}:${n.isDismissed ? 1 : 0}`)
            .join("|");
          if (prevKeySig === nextKeySig) return prev;
          return { ...prev, notifications: res.notifications };
        });

        // Stream live storefront orders, payments, bookings & mirrored stock into the Dashboard automatically
        if (hasNewEvent || pollTick % 3 === 0) {
          void loadState();
        }
      } catch {
        // Non-fatal background sync
      }
    };

    void pollLiveNotifications();
    const intervalId = window.setInterval(() => void pollLiveNotifications(), 8_000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void pollLiveNotifications();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [authSession, standbyLocked]);

  // Listen for server HTTP 423 SESSION_STANDBY_LOCKED responses
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStandbyEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<{ standbyExpiresAt?: string; hasSecurityPin?: boolean }>).detail;
      if (detail?.standbyExpiresAt) setStandbyExpiresAt(detail.standbyExpiresAt);
      if (typeof detail?.hasSecurityPin === "boolean") setHasSecurityPin(detail.hasSecurityPin);
      setStandbyLocked(true);
    };
    window.addEventListener("caterlog:standby-locked", onStandbyEvent);
    return () => window.removeEventListener("caterlog:standby-locked", onStandbyEvent);
  }, []);

  // 2-Tier Bank-Grade Inactivity & Standby Watchdog (15m idle -> 6-digit Standby, 2h idle -> Full Re-Login)
  useEffect(() => {
    if (!authSession || typeof window === "undefined") return;

    const recordActivity = () => {
      if (standbyLocked) return;
      localStorage.setItem("caterlog_last_active_at", String(Date.now()));
    };

    if (!localStorage.getItem("caterlog_last_active_at")) {
      localStorage.setItem("caterlog_last_active_at", String(Date.now()));
    }

    const evaluateInactivity = () => {
      const now = Date.now();
      if (sessionExpiresAt && now >= new Date(sessionExpiresAt).getTime()) {
        handleForceFullLogout("Your 8-hour security session expired. Please sign in again.");
        return;
      }
      const lastActive = Number(localStorage.getItem("caterlog_last_active_at") || now);
      const idleMs = Math.max(0, now - lastActive);

      if (idleMs >= STANDBY_HARD_LIMIT_MS) {
        handleForceFullLogout(
          "Your session expired after extended inactivity. Please sign in again to protect your business."
        );
        return;
      }

      if (!standbyLocked && idleMs >= INACTIVITY_STANDBY_MS) {
        setStandbyExpiresAt(new Date(lastActive + STANDBY_HARD_LIMIT_MS).toISOString());
        void handleTriggerStandbyLock();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "mousemove",
      "scroll",
      "touchstart",
    ];
    let lastWrite = 0;
    const throttledActivity = () => {
      const now = Date.now();
      if (now - lastWrite >= 5_000) {
        lastWrite = now;
        recordActivity();
      }
    };

    events.forEach((ev) => window.addEventListener(ev, throttledActivity, { passive: true }));
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        evaluateInactivity();
      }
    };
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    const intervalId = window.setInterval(evaluateInactivity, 15_000);
    evaluateInactivity();

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, throttledActivity));
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [authSession, standbyLocked, sessionExpiresAt, handleForceFullLogout, handleTriggerStandbyLock]);

  const loadState = useCallback(async () => {
    try {
      const data = await api.getState();
      setState(data);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthSession(null);
        setStoredSessionToken(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("caterlog_auth");
        }
        setState(null);
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Strict production session check on mount (`GET /api/v1/auth/me`)
  // Security Rule: If the user explicitly navigated via ?auth=signup or ?auth=login
  // (e.g. clicking "Create Your Store" or "Sign In" from a storefront), NEVER silently
  // drop them into a previously logged-in dashboard — enforce explicit fresh auth.
  useEffect(() => {
    let active = true;
    void (async () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const authIntent = (params.get("auth") || "").trim().toLowerCase();
        const claimSlug = (params.get("claim") || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");

        if (authIntent === "signup" || authIntent === "register" || authIntent === "login") {
          setAuthInitialMode(authIntent === "login" ? "login" : "onboarding");
          if (claimSlug) setAuthClaimSlug(claimSlug);
          try {
            await api.logoutAccount();
          } catch {
            // Ignore if no prior server session exists
          }
          if (!active) return;
          setAuthSession(null);
          setStoredSessionToken(null);
          localStorage.removeItem("caterlog_auth");
          setLoading(false);
          setAuthVerifying(false);
          return;
        }
      }

      try {
        const me = await api.getCurrentSessionMe();
        if (!active) return;
        if (me.authenticated && me.vendor) {
          const nextAuth = {
            email: me.user.email,
            businessName: me.vendor.businessName,
            role: me.vendor.role,
          };
          setAuthSession(nextAuth);
          setActiveWorkspace(me.vendor.role);
          setSessionExpiresAt(me.expiresAt || null);
          setHasSecurityPin(Boolean(me.hasSecurityPin));
          if (me.standbyExpiresAt) setStandbyExpiresAt(me.standbyExpiresAt);
          if (typeof window !== "undefined") {
            localStorage.setItem("caterlog_auth", JSON.stringify(nextAuth));
            if (me.lastActiveAt) {
              localStorage.setItem(
                "caterlog_last_active_at",
                String(new Date(me.lastActiveAt).getTime())
              );
            }
          }
          if (me.standbyLocked) {
            setStandbyLocked(true);
            setLoading(false);
          } else {
            await loadState();
          }
        } else {
          setAuthSession(null);
          setStoredSessionToken(null);
          if (typeof window !== "undefined") {
            localStorage.removeItem("caterlog_auth");
          }
          setLoading(false);
        }
      } catch {
        if (!active) return;
        setAuthSession(null);
        setStoredSessionToken(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("caterlog_auth");
        }
        setLoading(false);
      } finally {
        if (active) setAuthVerifying(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadState]);

  // Check URL for 1-tap WhatsApp Magic Link Token (?token=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) {
      void (async () => {
        try {
          const res = await api.verifyMagicLinkToken(token);
          if (res.authenticated) {
            const user = {
              email: `${res.vendor.whatsappPhone.replace(/\D/g, "")}@caterlog.store`,
              businessName: res.vendor.businessName,
            };
            setAuthSession(user);
            localStorage.setItem("caterlog_auth", JSON.stringify(user));
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname,
            );
            void loadState();
          }
        } catch (err) {
          console.error("Token verification failed:", err);
        }
      })();
    }
  }, [loadState]);

  // Action-driven sync via BroadcastChannel + visibility refresh (no 3s polling spam or legacy SSE reload loop)
  // Plus 15-minute Inactivity Dashboard Lock requiring 6-digit PIN.
  useEffect(() => {
    if (typeof window === "undefined" || !authSession) return;
    setConnected(true);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel("caterlog_realtime_sync");
      channel.onmessage = () => {
        void loadState();
      };
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadState();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Inactivity Dashboard Lock (15 minutes -> locks behind 6-digit security PIN)
    const INACTIVITY_LOCK_MS = 15 * 60 * 1000;
    let inactivityTimer: number | null = null;
    const resetInactivity = () => {
      if (inactivityTimer !== null) window.clearTimeout(inactivityTimer);
      inactivityTimer = window.setTimeout(() => {
        setDashboardLocked(true);
      }, INACTIVITY_LOCK_MS);
    };
    resetInactivity();
    const activityEvents = ["mousemove", "keydown", "mousedown", "touchstart", "scroll"] as const;
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetInactivity, { passive: true })
    );

    return () => {
      if (channel) channel.close();
      document.removeEventListener("visibilitychange", handleVisibility);
      if (inactivityTimer !== null) window.clearTimeout(inactivityTimer);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetInactivity));
    };
  }, [authSession, loadState]);

  // Neon Realtime WebSocket live query subscription on Lakebase Postgres orders
  useEffect(() => {
    const vendorId = state?.vendor?.id;
    if (typeof window === "undefined" || !vendorId) return;

    let cleanup: (() => void) | null = null;
    let active = true;

    void subscribeToNeonRealtime(vendorId, () => {
      if (active) {
        void loadState();
      }
    })
      .then((unsub) => {
        if (active) {
          cleanup = unsub;
        } else {
          unsub();
        }
      })
      .catch(() => {
        // Fallback to SSE when Neon Realtime WebSocket is unreachable
      });

    return () => {
      active = false;
      if (cleanup) cleanup();
    };
  }, [state?.vendor?.id, loadState]);

  if (authVerifying) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#0d5c3a] text-white flex items-center justify-center font-black text-xl shadow-lg">
          C
        </div>
        <div className="text-sm font-bold text-gray-900 mt-4">
          Verifying your session...
        </div>
      </div>
    );
  }

  if (!authSession) {
    return (
      <AuthView
        initialMode={authInitialMode}
        initialClaimSlug={authClaimSlug}
        onLoginSuccess={(user) => {
          setAuthSession(user);
          setStandbyLocked(false);
          setStandbyExpiresAt(null);
          setSessionExpiresAt(new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString());
          if (typeof window !== "undefined") {
            localStorage.setItem("caterlog_auth", JSON.stringify(user));
            localStorage.setItem("caterlog_last_active_at", String(Date.now()));
            if (window.location.search.includes("auth=")) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          }
          const roleMap: Record<string, PlatformRole> = {
            reseller: "reseller",
            starter: "starter",
            growth: "growth",
            pro: "pro",
            vendor: "growth",
            supplier: "pro",
          };
          const targetRole = roleMap[user.role] || "growth";
          setActiveWorkspace(targetRole);

          // Role-based smart onboarding landing for newly registered accounts
          if (user.isNewUser) {
            if (targetRole === "reseller") {
              setNetworkInitialTab("find-suppliers");
              setCurrentView("network");
            } else if (targetRole === "pro") {
              setMarketBoostInitialTab("setup");
              setCurrentView("market-boost");
            } else {
              setCurrentView("products");
            }
          } else {
            setCurrentView("overview");
          }
          setLoading(true);
          void loadState();
        }}
      />
    );
  }

  if (standbyLocked) {
    return (
      <StandbyLockOverlay
        businessName={state?.vendor?.businessName || authSession.businessName}
        email={authSession.email}
        hasSecurityPin={hasSecurityPin}
        standbyExpiresAt={standbyExpiresAt}
        onUnlocked={() => {
          setHasSecurityPin(true);
          setStandbyLocked(false);
          setStandbyExpiresAt(null);
          if (typeof window !== "undefined") {
            localStorage.setItem("caterlog_last_active_at", String(Date.now()));
          }
          if (!state) {
            setLoading(true);
          }
          void loadState();
        }}
        onForceFullLogout={handleForceFullLogout}
      />
    );
  }

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-black text-xl animate-bounce shadow-lg">
          C
        </div>
        <div className="text-sm font-bold text-gray-900 mt-4">
          Loading Caterlog Business Manager...
        </div>
        <div className="text-xs text-gray-400 mt-1">
          Connecting to live WhatsApp Coexistence engine
        </div>
      </div>
    );
  }

  // Handlers for Views
  const handleAddProduct = async (input: {
    skuCode?: string;
    name: string;
    description?: string;
    category?: string;
    priceNaira: number;
    stockTotal: number;
    primaryImageUrl?: string;
    variants?: any[];
    customFields?: Record<string, string>;
  }) => {
    try {
      const wasFirstProduct = (state?.products?.length ?? 0) === 0;
      const next = await api.addProduct({
        skuCode: input.skuCode || undefined,
        name: input.name,
        description: input.description,
        category: input.category,
        priceNaira: input.priceNaira,
        stockTotal: input.stockTotal,
        primaryImageUrl: input.primaryImageUrl,
        variants: input.variants,
        customFields: input.customFields,
      });
      setState(next);
      if (
        wasFirstProduct &&
        !twoFactorPromptDismissed &&
        !next.vendor.totpEnabled
      ) {
        setTwoFactorPrompt("FIRST_PRODUCT");
      }
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleUpdateProduct = async (
    sku: string,
    input: {
      name?: string;
      description?: string;
      category?: string;
      priceNaira?: number | string;
      stockTotal?: number;
      primaryImageUrl?: string;
      variants?: any[];
      customFields?: Record<string, string>;
    },
  ) => {
    try {
      const next = await api.updateProduct(sku, input);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleUpdateStock = async (sku: string, stock: number) => {
    try {
      const next = await api.updateStock(sku, stock);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleDeleteProduct = async (sku: string) => {
    try {
      const next = await api.deleteProduct(sku);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleUpdateProfile = async (input: {
    businessName?: string;
    whatsappPhone?: string;
    instagramHandle?: string;
    baseState?: string;
    baseCity?: string;
  }) => {
    try {
      const next = await api.updateProfile(input);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleSimulateTransfer = async (
    orderCode: string,
    amountNaira: number,
  ) => {
    try {
      const res = await api.simulateTransfer(orderCode, amountNaira);
      if (res.state) setState(res.state);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleMarkDispatched = async (
    orderCode: string,
    riderPhone?: string,
  ) => {
    try {
      const next = await api.dispatchOrder(orderCode, riderPhone);
      setState(next);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRefundOrder = async (orderCode: string, reason?: string) => {
    try {
      const res = await api.refundOrder(orderCode, { reason });
      if (res.state) setState(res.state);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      throw err;
    }
  };

  const handleUpdateSettings = async (settings: {
    copilotMode?: "COPILOT" | "FULL_AUTO" | "MANUAL";
    copilotIdleSeconds?: number;
    reservationTtlMinutes?: number;
  }) => {
    try {
      const next = await api.updateSettings(settings);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleAddShippingZone = async (name: string, feeNaira: number) => {
    try {
      const next = await api.addShippingZone(name, feeNaira);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleDeleteShippingZone = async (code: number) => {
    try {
      const next = await api.deleteShippingZone(code);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleAddDiscount = async (
    code: string,
    type: "PERCENTAGE" | "FLAT_KOBO",
    value: number,
  ) => {
    try {
      const next = await api.addDiscount({ code, type, value });
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleDeleteDiscount = async (code: string) => {
    try {
      const next = await api.deleteDiscount(code);
      setState(next);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleSyncWhatsAppCatalog = async () => {
    try {
      const res = await api.syncWhatsAppCatalog(true);
      if (res.state) setState(res.state);
      return res.result;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return null;
    }
  };

  const handleSaveMarketBoost = async (
    input: Omit<
      Partial<NonNullable<VendorState["marketBoostListing"]>>,
      "startingPriceNaira"
    > & {
      startingPriceNaira?: number | string;
    },
  ) => {
    try {
      const res = await api.saveMarketBoost(input);
      if (res.state) setState(res.state);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleMirrorSupplier = async (
    supplierIdOrSlug: string,
    productSkus?: string[],
  ) => {
    const wasFirstMirror = (state?.resellerMirrors?.length ?? 0) === 0;
    const res = await api.mirrorSupplierCatalog({
      supplierIdOrSlug,
      productSkus,
    });
    if (res.state) {
      setState(res.state);
      if (
        wasFirstMirror &&
        !twoFactorPromptDismissed &&
        !res.state.vendor.totpEnabled
      ) {
        setTwoFactorPrompt("FIRST_MIRROR");
      }
    }
  };

  const handleCreatePaymentLink = async (input: {
    customerName?: string;
    customerPhone?: string;
    productSku?: string;
    description?: string;
    amountNaira: number | string;
  }) => {
    try {
      const res = await api.createPaymentLink(input);
      if (res.state) setState(res.state);
      return res.link;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return null;
    }
  };

  const handleDeletePaymentLink = async (slug: string) => {
    try {
      const next = await api.deletePaymentLink(slug);
      setState(next);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSaveSplitRule = async (input: {
    name?: string;
    supplierSubAccountCode?: string;
    supplierShareBps: number;
    resellerShareBps: number;
    platformFeeBps?: number;
  }) => {
    try {
      const res = await api.saveSplitRule(input);
      if (res.state) setState(res.state);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleSubmitKyc = async (input: {
    businessName: string;
    cacNumber?: string;
    tinNumber?: string;
    businessAddress?: string;
    businessCategory?: string;
    bankCode?: string;
    accountNumber?: string;
    resolvedAccountName?: string;
    whatsappPhone?: string;
    instagramHandle?: string;
  }) => {
    try {
      const res = await api.submitKyc({
        businessName: input.businessName,
        cacNumber: input.cacNumber || "",
        tinNumber: input.tinNumber,
        businessAddress: input.businessAddress,
        businessCategory: input.businessCategory,
        bankCode: input.bankCode || "035",
        accountNumber: input.accountNumber || "",
        resolvedAccountName: input.resolvedAccountName || input.businessName,
        whatsappPhone: input.whatsappPhone,
        instagramHandle: input.instagramHandle,
      });
      if (res.state) setState(res.state);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleSaveTeamMember = async (input: {
    name: string;
    email: string;
    phone?: string;
    role: string;
    status?: "Active" | "Invited" | "Suspended";
    canManageOrders?: boolean;
    canManageInventory?: boolean;
    canViewPayouts?: boolean;
    canProcessRefunds?: boolean;
    canOverrideCopilot?: boolean;
  }) => {
    try {
      const res = await api.saveTeamMember(input);
      if (res.state) setState(res.state);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteTeamMember = async (idOrEmail: string) => {
    try {
      const next = await api.deleteTeamMember(idOrEmail);
      setState(next);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSyncNotifications = async (input: {
    readKeys?: string[];
    dismissedKeys?: string[];
    markAllRead?: boolean;
  }) => {
    try {
      const next = await api.syncNotifications(input);
      setState(next);
      return true;
    } catch {
      return false;
    }
  };

  const handleUpgradePlan = async (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => {
    try {
      const res = await api.upgradeSubscription({
        planId,
        billingCycle: cycle,
      });
      if (res.state) setState(res.state);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleFastTrackTrustTier = async (cacNumber?: string) => {
    try {
      const res = await api.fastTrackTrustTier({ cacNumber });
      if (res.state) setState(res.state);
      return true;
    } catch (err) {
      notify.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  // WhatsApp Simulator Handlers
  const handleSendVendorKeyword = async (
    text: string,
    attachedImage?: string,
  ) => {
    const res = await api.simulateWhatsApp({
      role: "VENDOR_KEYWORD",
      text,
      attachedImageUrl: attachedImage,
    });
    if (res.state) setState(res.state);
  };

  const handleSendBuyerInquiry = async (
    text: string,
    phash?: string,
    buyerPhone?: string,
    buyerName?: string,
    attachedImageUrl?: string,
    sourceChannel?: "WHATSAPP" | "INSTAGRAM" | "FACEBOOK",
  ) => {
    const res = await api.simulateWhatsApp({
      role: "BUYER_INQUIRY",
      text,
      buyerPhone: buyerPhone || undefined,
      buyerName: buyerName || undefined,
      quotedStatusImagePhash: phash,
      attachedImageUrl,
      simulateFastForwardIdleTimer: true,
      sourceChannel,
    });
    if (res.state) setState(res.state);
  };

  const handleSendVendorManualEcho = async (
    text: string,
    buyerPhone?: string,
  ) => {
    const res = await api.simulateWhatsApp({
      role: "VENDOR_MANUAL_BUYER_REPLY",
      text,
      buyerPhone,
    });
    if (res.state) setState(res.state);
  };

  const getBreadcrumb = () => {
    switch (currentView) {
      case "overview":
        return "Overview";
      case "orders":
        return selectedOrder ? `Orders / ${selectedOrder.shortCode}` : "Orders";
      case "products":
        return "Products / Reselling";
      case "storefront":
        return activeWorkspace === "growth" || activeWorkspace === "pro"
          ? "Storefront & Website / Visual Brand Studio"
          : "Storefront / Catalog Customizer";
      case "bookings":
        return "Bookings / Wholesale & Network";
      case "network":
        return activeWorkspace === "pro"
          ? "My Resellers / Distribution Network"
          : activeWorkspace === "growth"
            ? "Network / Resellers & Suppliers"
            : activeWorkspace === "reseller"
              ? "Find Suppliers / Sourcing Directory"
              : "My Suppliers / Supply Chain";
      case "customers":
        return "Customers / Directory";
      case "marketing":
        return "Marketing & Funnels / CRM";
      case "payments":
        return "Payments / Split transactions";
      case "market-boost":
        return "Market Boost / Visibility & performance";
      case "analytics":
        return "Analytics / Performance & reports";
      case "team":
        return "Team & Roles / Activity log";
      case "verification":
        return "Verification / Business KYC";
      case "notifications":
        return "Notifications & Alerts / System & Activity";
      case "settings":
        return settingsTab === "shipping"
          ? "Settings / Delivery & Shipping"
          : settingsTab === "legal"
            ? "Settings / Legal Documents & Policies"
            : "Settings / Sales co-pilot / Setup";
      case "payment-links":
        return "Payment Links";
      case "subscriptions":
        return "Plans & Billing / Platform Subscriptions";
      case "profile":
        return profileTab === "billing"
          ? "Profile / Billing & Subscription"
          : profileTab === "trust-tier"
            ? "Profile / Account Trust Tier"
            : profileTab === "verification"
              ? "Profile / Business KYC"
              : profileTab === "plans"
                ? "Profile / Subscription Plans"
                : "Profile / Merchant Identity";
      default:
        return "Caterlog Business Manager";
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip bg-[#F9FAFB] flex text-gray-900 font-sans antialiased">
      {/* Sidebar Navigation (Desktop Persistent + Mobile Sliding Drawer) */}
      <Sidebar
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          handleSelectOrder(null);
          if (v === "orders") {
            setOrdersFilter("ALL");
          }
          if (v === "settings") {
            setSettingsTab("setup");
          }
          void loadState();
        }}
        pendingCount={state.analytics.pendingOrdersCount}
        onOpenNewOrder={() => setManualOrderOpen(true)}
        activeWorkspace={activeWorkspace}
        onToggleWorkspace={handleToggleWorkspace}
        onSelectRole={handleSelectRole}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        vendorName={state.vendor.businessName}
        subscription={state.subscription}
        impersonatedStaffRole={impersonatedStaffRole}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full overflow-x-clip">
        {/* Top Header */}
        <TopNav
          vendor={state.vendor}
          connected={connected}
          onOpenSimulator={() => setSimulatorOpen(true)}
          simulatorOpen={simulatorOpen}
          onOpenTour={handleOpenTour}
          currentView={currentView}
          breadcrumb={getBreadcrumb()}
          activeWorkspace={activeWorkspace}
          onToggleWorkspace={handleToggleWorkspace}
          onSelectRole={handleSelectRole}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          orders={state.orders}
          products={state.products}
          onSelectOrder={(ord) => {
            handleSelectOrder(ord);
            setCurrentView("orders");
          }}
          onSelectProduct={() => {
            setCurrentView("products");
          }}
          onNavigateToView={(v) => {
            if (v === "shipping") {
              setCurrentView("settings");
              setSettingsTab("shipping");
            } else if (v === "profile-settings" || v === "profile") {
              setProfileTab("profile");
              setCurrentView("profile");
            } else if (v === "verification") {
              setProfileTab("verification");
              setCurrentView("profile");
            } else if (v === "notification-settings") {
              setCurrentView("settings");
              setSettingsTab("notifications");
            } else if (v === "billing") {
              setCurrentView("settings");
              setSettingsTab("billing");
            } else if (v === "trust-tier") {
              setProfileTab("trust-tier");
              setCurrentView("profile");
            } else if (v === "subscriptions" || v === "plans") {
              setCurrentView("subscriptions");
            } else if (v === "settings") {
              setCurrentView("settings");
              setSettingsTab("setup");
            } else {
              setCurrentView(v as NavView);
            }
          }}
          onLockStandby={() => {
            void handleTriggerStandbyLock();
          }}
          onSignOut={() => {
            handleForceFullLogout();
          }}
        />

        {/* Staff Role Impersonation Banner */}
        {impersonatedStaffRole && (
          <div className="bg-amber-600 text-white px-4 py-2.5 text-xs font-semibold flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-md z-30 sticky top-14">
            <div className="flex items-center gap-2">
              <span className="bg-black/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                Impersonation Testing Mode
              </span>
              <span>
                Viewing dashboard as <strong>{impersonatedStaffRole}</strong>.
                Menus and capabilities are restricted to this role&apos;s RBAC
                scope.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={impersonatedStaffRole}
                onChange={(e) => {
                  const role = e.target.value as StaffRole;
                  setImpersonatedStaffRole(role === "Owner" ? null : role);
                }}
                className="bg-white text-gray-900 text-xs rounded-lg px-2.5 py-1 font-semibold cursor-pointer border-0 shadow-xs"
              >
                <option value="Owner">👑 Return to Owner</option>
                <option value="Store Manager">👔 Store Manager</option>
                <option value="Store Attendant">🛎️ Store Attendant</option>
                <option value="Dispatch Coordinator">
                  🚚 Dispatch Coordinator
                </option>
                <option value="Catalog Editor">📦 Catalog Editor</option>
                <option value="Accountant">💰 Accountant</option>
              </select>
              <button
                onClick={() => setImpersonatedStaffRole(null)}
                className="bg-black/30 hover:bg-black/40 px-3 py-1 rounded-lg text-xs cursor-pointer font-bold transition-colors"
              >
                Exit Preview
              </button>
            </div>
          </div>
        )}

        {/* Dismissible Super Admin Broadcast Announcement Banner */}
        {(() => {
          const unreadAnnouncement = (state.notifications || []).find(
            (n) =>
              n.category === "ANNOUNCEMENT" &&
              !n.isRead &&
              !n.isDismissed
          );
          if (!unreadAnnouncement) return null;
          return (
            <div className="bg-indigo-600 text-white px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider shrink-0">
                  📢 Announcement
                </span>
                <span className="font-bold truncate">{unreadAnnouncement.title}:</span>
                <span className="text-indigo-100 truncate">{unreadAnnouncement.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCurrentView("notifications")}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] cursor-pointer"
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleSyncNotifications({
                      readKeys: [unreadAnnouncement.notificationKey],
                    });
                  }}
                  className="px-2 py-1 rounded-lg hover:bg-white/15 text-indigo-100 hover:text-white font-bold text-xs cursor-pointer"
                  title="Dismiss announcement"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })()}

        {/* Adaptive Grace Period Banner — shown ONLY during the 1-week grace period */}
        {state.subscription?.inGracePeriod && !state.subscription?.gracePeriodExhausted && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 font-black text-[11px]">
                ⏳ {graceCountdownLabel}
              </span>
              <span className="font-semibold">
                Your 1-week subscription grace period is active. Renew before it ends to keep all premium features active.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentView("subscriptions")}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer"
            >
              Renew Plan →
            </button>
          </div>
        )}

        {/* View Surface */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 overflow-y-auto overflow-x-hidden min-w-0">
          {state.subscription?.gracePeriodExhausted &&
          ["storefront", "market-boost", "analytics", "bookings", "team"].includes(currentView) ? (
            <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl border border-rose-200/80 shadow-[0_24px_70px_-15px_rgba(15,23,42,0.12)] p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center text-3xl mx-auto">
                🔒
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  1-Week Grace Period Exhausted
                </span>
                <h2 className="text-xl font-black text-slate-900">
                  Reactivate Your Subscription to Access This Premium Feature
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  You have exhausted your 1-week grace period. To continue using premium features
                  (Storefront Studio, Market Boost, Bookings, Team, and Advanced Analytics), please
                  reactivate your subscription. All your products, customers, and orders remain
                  safely preserved.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentView("subscriptions")}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                >
                  Reactivate Subscription →
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView("overview")}
                  className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Back to Overview
                </button>
              </div>
            </div>
          ) : (
            <>
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex justify-between items-center animate-popup-spring">
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                className="text-rose-500 hover:text-rose-700"
              >
                ✕
              </button>
            </div>
          )}

          <div key={`${currentView}-${settingsTab}-${profileTab}-${activeWorkspace}`} className="animate-view-transition">
          {currentView === "overview" && (
            <OverviewView
              analytics={state.analytics}
              vendor={state.vendor}
              workspaceRole={activeWorkspace}
              orders={state.orders}
              products={state.products}
              onSelectOrder={(ord) => {
                handleSelectOrder(ord);
                setCurrentView("orders");
              }}
              onViewAllOrders={() => {
                setOrdersFilter("ALL");
                handleSelectOrder(null);
                setCurrentView("orders");
              }}
              onNavigateToPayments={() => setCurrentView("payments")}
              onNavigateToNetwork={() => setCurrentView("network")}
              onFilterOrdersByStatus={(status) => {
                const target =
                  status === "PENDING"
                    ? "PENDING_PAYMENT"
                    : status === "PROCESSING"
                      ? "OUT_FOR_DELIVERY"
                      : status;
                setOrdersFilter(target);
                handleSelectOrder(null);
                setCurrentView("orders");
              }}
              onNavigateToProducts={() => setCurrentView("products")}
              onNavigateToSettings={(tab) => {
                if (tab) setSettingsTab(tab);
                setCurrentView("settings");
              }}
              onOpenSimulator={() => setSimulatorOpen(true)}
              onOpenTour={() => handleOpenTour("overview")}
            />
          )}

          {currentView === "orders" && (
            <OrdersView
              orders={state.orders}
              products={state.products}
              shippingZones={state.shippingZones}
              discounts={state.discounts}
              selectedOrder={selectedOrder}
              vendor={state.vendor}
              workspaceRole={activeWorkspace}
              onStateChange={setState}
              initialStatusFilter={ordersFilter}
              onSelectOrder={handleSelectOrder}
              onSimulateTransfer={handleSimulateTransfer}
              onMarkDispatched={handleMarkDispatched}
              onRefundOrder={handleRefundOrder}
              onNavigateToPayments={() => setCurrentView("payments")}
              onNavigateToSettings={() => setCurrentView("settings")}
              onOpenTour={() => handleOpenTour("orders")}
            />
          )}

          {currentView === "products" && (
            <ProductsView
              products={state.products}
              discounts={state.discounts}
              vendor={state.vendor}
              bookingCatalogRules={state.bookingCatalogRules}
              suppliers={state.suppliers}
              resellerMirrors={state.resellerMirrors}
              workspaceRole={activeWorkspace}
              onStateChange={setState}
              initialTab={productsTab}
              initialEditResellSku={editResellSku}
              onConsumeEditResellSku={() => setEditResellSku(null)}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onUpdateStock={handleUpdateStock}
              onDeleteProduct={handleDeleteProduct}
              onNavigateToNetwork={() => setCurrentView("network")}
              onNavigateToSettings={() => setCurrentView("settings")}
              onSyncWhatsAppCatalog={handleSyncWhatsAppCatalog}
              onOpenTour={() => handleOpenTour("products")}
              onNavigateToBookings={() => setCurrentView("bookings")}
            />
          )}

          {currentView === "storefront" && (
            <StorefrontView
              state={state}
              activeWorkspace={activeWorkspace}
              onStateChange={setState}
              onNavigateToPlans={() => setCurrentView("subscriptions")}
            />
          )}

          {currentView === "bookings" && (
            <BookingsView
              products={state.products}
              orders={state.orders}
              dbBookings={state.wholesaleBookings}
              bookingCatalogRules={state.bookingCatalogRules}
              onStateChange={setState}
              onNavigateToProducts={() => setCurrentView("products")}
              onNavigateToPayments={() => setCurrentView("payments")}
              onNavigateToLegalSettings={() => {
                setSettingsTab("legal");
                setCurrentView("settings");
              }}
              onOpenTour={() => handleOpenTour("bookings")}
            />
          )}

          {currentView === "network" && (
            <NetworkView
              initialTab={networkInitialTab}
              workspaceRole={activeWorkspace}
              suppliers={state.suppliers}
              resellerMirrors={state.resellerMirrors}
              availableBalanceNaira={Math.max(
                0,
                (state.analytics?.paidGrossNaira ?? 0) -
                  (state.payoutWithdrawals || []).reduce(
                    (sum, w) => sum + Number(w.amountNaira || 0),
                    0
                  )
              )}
              onStateChange={setState}
              onMirrorSupplier={handleMirrorSupplier}
              onMirrorProducts={(skus) => {
                setProductsTab("reselling");
                setEditResellSku(skus?.[0] ?? null);
                setCurrentView("products");
              }}
              onOpenTour={() => handleOpenTour("network")}
            />
          )}

          {currentView === "customers" && (
            <CustomersView
              orders={state.orders}
              dbCustomers={state.customers}
              discounts={state.discounts}
              onStateChange={setState}
              onSelectOrder={(ord) => {
                handleSelectOrder(ord);
                setCurrentView("orders");
              }}
              onNavigateToPaymentLinks={(customerName) => {
                setPaymentLinkCustomer(customerName);
                setCurrentView("payment-links");
              }}
            />
          )}

          {currentView === "marketing" && (
            <MarketingView
              vendor={state.vendor}
              products={state.products}
              discounts={state.discounts}
              activeWorkspace={activeWorkspace}
            />
          )}

          {currentView === "payments" && (
            <PaymentsView
              orders={state.orders}
              vendor={state.vendor}
              payoutWithdrawals={state.payoutWithdrawals}
              settlementSplitRules={state.settlementSplitRules}
              onSaveSplitRule={handleSaveSplitRule}
              initialOrderCode={selectedOrder?.shortCode}
              onSimulateTransfer={handleSimulateTransfer}
              onOpenTour={() => handleOpenTour("payments")}
              onNavigateToOrder={(code) => {
                const target =
                  state.orders.find((o) => o.shortCode === code) ||
                  state.orders[0];
                if (target) {
                  handleSelectOrder(target);
                  setCurrentView("orders");
                }
              }}
            />
          )}

          {currentView === "market-boost" && (
            <MarketBoostView
              initialTab={marketBoostInitialTab}
              vendorName={state.vendor.businessName}
              listing={state.marketBoostListing}
              products={state.products}
              suppliers={state.suppliers}
              resellerMirrors={state.resellerMirrors}
              onSaveListing={handleSaveMarketBoost}
            />
          )}

          {currentView === "analytics" && (
            <AnalyticsView
              analytics={state.analytics}
              orders={state.orders}
              products={state.products}
              workspaceRole={activeWorkspace}
              trustTier={state.trustTier}
              resellerMirrors={state.resellerMirrors}
              chatMessages={state.chatMessages}
              onNavigateToOrders={() => setCurrentView("orders")}
              onNavigateToPayments={() => setCurrentView("payments")}
              onNavigateToProducts={() => setCurrentView("products")}
              onOpenTour={() => handleOpenTour("analytics")}
            />
          )}

          {currentView === "payment-links" && (
            <PaymentLinksView
              products={state.products}
              orders={state.orders}
              shippingZones={state.shippingZones}
              discounts={state.discounts}
              paymentLinks={state.paymentLinks}
              onStateChange={setState}
              onCreatePaymentLink={handleCreatePaymentLink}
              onDeletePaymentLink={handleDeletePaymentLink}
              vendorName={state.vendor.businessName}
              initialCustomerName={paymentLinkCustomer}
            />
          )}

          {currentView === "team" && (
            <TeamView
              vendorName={state.vendor.businessName}
              workspaceRole={activeWorkspace}
              teamMembers={state.teamMembers}
              commerceEvents={state.commerceEvents}
              activeImpersonatedRole={impersonatedStaffRole}
              onImpersonateRole={setImpersonatedStaffRole}
              onSaveTeamMember={handleSaveTeamMember}
              onDeleteTeamMember={handleDeleteTeamMember}
              onOpenTour={() => handleOpenTour("team")}
            />
          )}

          {currentView === "verification" && (
            <VerificationView
              vendor={state.vendor}
              vendorName={state.vendor.businessName}
              whatsappPhone={state.vendor.whatsappPhone}
              kycSubmissions={state.kycSubmissions}
              onSubmitKyc={handleSubmitKyc}
              onBack={() => setCurrentView("overview")}
              onComplete={() => setCurrentView("overview")}
            />
          )}

          {currentView === "notifications" && (
            <NotificationsView
              orders={state.orders}
              products={state.products}
              chatMessages={state.chatMessages}
              dbNotifications={state.notifications}
              onSyncNotifications={handleSyncNotifications}
              onNavigateToOrder={(code) => {
                const target =
                  state.orders.find((o) => o.shortCode === code) ||
                  state.orders[0];
                if (target) {
                  handleSelectOrder(target);
                  setCurrentView("orders");
                }
              }}
              onNavigateToPayments={() => setCurrentView("payments")}
              onNavigateToProducts={() => setCurrentView("products")}
            />
          )}

          {currentView === "subscriptions" && (
            <SubscriptionsView
              vendor={state.vendor}
              subscription={state.subscription}
              trustTier={state.trustTier}
              onUpgradePlan={handleUpgradePlan}
              onNavigateToKyc={() => {
                setProfileTab("verification");
                setCurrentView("profile");
              }}
              onNavigateToBilling={() => {
                setProfileTab("billing");
                setCurrentView("profile");
              }}
            />
          )}

          {currentView === "profile" && (
            <ProfileView
              key={profileTab}
              initialTab={profileTab}
              vendor={state.vendor}
              kycSubmissions={state.kycSubmissions}
              subscription={state.subscription}
              trustTier={state.trustTier}
              invoices={state.platformInvoices}
              onUpdateProfile={handleUpdateProfile}
              onSubmitKyc={handleSubmitKyc}
              onUpgradePlan={handleUpgradePlan}
              onFastTrackTrustTier={handleFastTrackTrustTier}
            />
          )}

          {currentView === "settings" && (
            <SettingsView
              key={settingsTab}
              initialTab={settingsTab}
              vendor={state.vendor}
              workspaceRole={activeWorkspace}
              bookingCatalogRules={state.bookingCatalogRules}
              storefrontConfig={state.storefrontConfig ?? state.vendor.storefrontConfig}
              onStateChange={setState}
              shippingZones={state.shippingZones}
              discounts={state.discounts}
              chatMessages={state.chatMessages}
              orders={state.orders}
              activeBuyerSession={state.activeBuyerSession}
              subscription={state.subscription}
              trustTier={state.trustTier}
              invoices={state.platformInvoices}
              onNavigateToPlans={() => setCurrentView("subscriptions")}
              onUpgradePlan={handleUpgradePlan}
              onFastTrackTrustTier={handleFastTrackTrustTier}
              onSendVendorManualEcho={handleSendVendorManualEcho}
              onUpdateSettings={handleUpdateSettings}
              onAddShippingZone={handleAddShippingZone}
              onDeleteShippingZone={handleDeleteShippingZone}
              onAddDiscount={handleAddDiscount}
              onDeleteDiscount={handleDeleteDiscount}
              onNavigateToOrder={(code) => {
                const target =
                  state.orders.find((o) => o.shortCode === code) ||
                  state.orders[0];
                if (target) {
                  handleSelectOrder(target);
                  setCurrentView("orders");
                }
              }}
            />
          )}
          </div>
            </>
          )}
        </main>
      </div>

      {/* Omnichannel Live Interactive Simulator Drawer & Phone Mockup */}
      <ChatDrawer
        isOpen={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        chatMessages={state.chatMessages}
        orders={state.orders}
        products={state.products}
        vendor={state.vendor}
        activeBuyerSession={state.activeBuyerSession}
        onSendVendorKeyword={handleSendVendorKeyword}
        onSendBuyerInquiry={handleSendBuyerInquiry}
        onSendVendorManualEcho={handleSendVendorManualEcho}
        onSimulateTransfer={handleSimulateTransfer}
        onNavigateToAnalytics={() => setCurrentView("analytics")}
        onNavigateToOrders={() => setCurrentView("orders")}
      />

      {/* Role-Aware Platform Tour Guide (Owners & Sub-Account Managers) */}
      <PlatformTourGuide
        isOpen={tourOpen}
        onClose={() => setTourOpen(false)}
        activeWorkspace={activeWorkspace}
        impersonatedStaffRole={impersonatedStaffRole}
        vendorName={state.vendor.businessName}
        onNavigate={(view) => setCurrentView(view)}
        onOpenSimulator={() => setSimulatorOpen(true)}
        initialChapter={tourInitialChapter}
      />

      {/* Post-First-Product / Post-First-Mirror 2-Step Verification Prompt */}
      <TwoFactorSetupModal
        isOpen={Boolean(twoFactorPrompt)}
        triggerReason={twoFactorPrompt || "FIRST_PRODUCT"}
        vendor={state.vendor}
        onClose={() => {
          setTwoFactorPrompt(null);
          setTwoFactorPromptDismissed(true);
        }}
        onStateChange={setState}
      />

      {/* Sidebar "New Order" Manual Sale & Invoice Creator Modal */}
      <ManualOrderCreatorModal
        isOpen={manualOrderOpen}
        onClose={() => setManualOrderOpen(false)}
        products={state.products}
        shippingZones={state.shippingZones}
        discounts={state.discounts}
        vendorName={state.vendor.businessName}
        onOrderCreated={(_order, nextState) => {
          setState(nextState);
          setManualOrderOpen(false);
          notify.success("Order recorded and inventory updated.", "Order Created");
        }}
      />

      {/* Inactivity Dashboard Lock Overlay (6-Digit Security PIN) */}
      {dashboardLocked &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9995] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full p-7 shadow-2xl border border-slate-200 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-2xl mx-auto">
                🔒
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Dashboard Locked</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Locked after 15 minutes of inactivity for{" "}
                  <strong className="text-slate-700">{state.vendor.businessName}</strong>. Enter your
                  6-digit security PIN to resume.
                </p>
              </div>
              {lockError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {lockError}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = lockPinInput.replace(/\D/g, "");
                  if (clean.length !== 6) {
                    setLockError("Please enter your 6-digit security PIN.");
                    return;
                  }
                  const configuredPin =
                    typeof window !== "undefined"
                      ? window.localStorage.getItem(`caterlog_pin_${state.vendor.slug}`)
                      : null;
                  if (configuredPin && configuredPin !== clean) {
                    setLockError("Incorrect 6-digit PIN. Please try again.");
                    return;
                  }
                  if (!configuredPin && typeof window !== "undefined") {
                    window.localStorage.setItem(`caterlog_pin_${state.vendor.slug}`, clean);
                  }
                  setLockError(null);
                  setLockPinInput("");
                  setDashboardLocked(false);
                }}
                className="space-y-3"
              >
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={lockPinInput}
                  onChange={(e) => {
                    setLockPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setLockError(null);
                  }}
                  placeholder="• • • • • •"
                  className="w-full px-4 py-3 text-center text-xl font-mono font-black tracking-[0.5em] rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer"
                >
                  Unlock Dashboard
                </button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setDashboardLocked(false);
                  void api.logoutAccount().catch(() => {});
                  setAuthSession(null);
                  setStoredSessionToken(null);
                  if (typeof window !== "undefined") localStorage.removeItem("caterlog_auth");
                }}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Sign out instead
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
