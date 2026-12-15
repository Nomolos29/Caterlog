"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { api, buildStorefrontUrl } from "@/lib/api";
import { notify } from "../utility/feedback-provider";
import type {
  SupplierProfile as DbSupplierProfile,
  ResellerMirror,
  PlatformRole,
} from "@/lib/types";
import { isResellerRole, isVendorRole } from "@/lib/types";
import { FilterIcon, CheckIcon } from "../icons";
import { NIGERIAN_STATES } from "./market-boost-view";
import { getLgasForState, isTerritoryDeliverable } from "@caterlog/shared";
import { ViewTitleHeading } from "../utility";

interface NetworkViewProps {
  initialTab?:
    | "my-suppliers"
    | "find-suppliers"
    | "supplier-catalog"
    | "my-resellers";
  workspaceRole?: PlatformRole;
  suppliers?: DbSupplierProfile[];
  resellerMirrors?: ResellerMirror[];
  availableBalanceNaira?: number;
  onStateChange?: (nextState: import("@/lib/types").VendorState) => void;
  onMirrorSupplier?: (
    supplierIdOrSlug: string,
    productSkus?: string[],
  ) => Promise<void>;
  onMirrorProducts?: (selectedSkus?: string[]) => void;
  onOpenTour?: () => void;
}

interface SupplierProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  wholesaleCost: number;
  suggestedRetail: number;
  stock: number;
  imageUrl: string;
  moq: number;
  isBookable?: boolean;
  bookingDepositPercent?: number;
  bookingLeadTimeDays?: number;
  bookingAllowedTiers?: string;
}

interface SupplierProfile {
  id: string;
  name: string;
  slug: string;
  verified: boolean;
  cacNumber: string;
  category: string;
  location: string;
  state: string;
  shippingScope: "LOCAL_STATE" | "SELECTED_STATES" | "NATIONWIDE";
  allowInterstate: boolean;
  coveredStates: string[];
  coveredLgas?: string[];
  warehouseAddress: string;
  phone: string;
  whatsapp: string;
  rating: number;
  totalFulfilled: number;
  subAccountCode: string;
  leadTime: string;
  cutoffTime: string;
  wholesaleTerms: {
    moqDropship: number;
    moqWholesale: number;
    settlementTerms: string;
    returnWindow: string;
    suggestedMargin: string;
    inventorySync: string;
  };
  products: SupplierProduct[];
}

const SUPPLIERS_DATA: SupplierProfile[] = [
  {
    id: "sup-1",
    name: "Aroko Wholesale",
    slug: "aroko-wholesale",
    verified: true,
    cacNumber: "RC-1928401",
    category: "Kitchenware & Home Living",
    location: "Lagos, Nigeria",
    state: "Lagos",
    shippingScope: "LOCAL_STATE",
    allowInterstate: false,
    coveredStates: ["Lagos"],
    warehouseAddress:
      "Warehouse 3B, International Trade Fair Complex, Badagry Expressway, Lagos",
    phone: "+234 802 888 1920",
    whatsapp: "2348028881920",
    rating: 4.9,
    totalFulfilled: 1420,
    subAccountCode: "SUB-AW-001",
    leadTime:
      "Same day dispatch if ordered before 1:00 PM; 24h pickup at Ikeja hub",
    cutoffTime: "1:00 PM WAT daily",
    wholesaleTerms: {
      moqDropship: 1,
      moqWholesale: 5,
      settlementTerms:
        "Instant escrow split via Monnify upon customer payment confirmation (0 net days)",
      returnWindow:
        "48-hour return window for transit damage with unboxing video/photo proof",
      suggestedMargin: "25% – 35% gross retail margin",
      inventorySync:
        "Real-time webhook inventory reservations with automatic 15-minute hold TTL",
    },
    products: [
      {
        id: "p1",
        sku: "AW-FL750",
        name: "Stainless Steel Vacuum Flask · 750ml",
        category: "Drinkware",
        wholesaleCost: 8000,
        suggestedRetail: 10000,
        stock: 42,
        imageUrl:
          "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p2",
        sku: "AW-LB1200",
        name: "Insulated Lunch Box · 1.2L Double Compartment",
        category: "Storage",
        wholesaleCost: 6000,
        suggestedRetail: 7500,
        stock: 28,
        imageUrl:
          "https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p3",
        sku: "AW-SJ1000",
        name: "Borosilicate Glass Storage Jar · 1L Airtight",
        category: "Storage",
        wholesaleCost: 3000,
        suggestedRetail: 4000,
        stock: 62,
        imageUrl:
          "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p4",
        sku: "AW-AF5500",
        name: "5.5L Digital Touchscreen Hot Air Fryer",
        category: "Appliances",
        wholesaleCost: 48000,
        suggestedRetail: 65000,
        stock: 15,
        imageUrl:
          "https://images.unsplash.com/photo-1585659722983-3a675dabf23d?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p5",
        sku: "AW-EK2000",
        name: "Electric Borosilicate Glass Kettle 2.0L",
        category: "Appliances",
        wholesaleCost: 14000,
        suggestedRetail: 19500,
        stock: 34,
        imageUrl:
          "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p6",
        sku: "AW-KU1200",
        name: "Silicone Kitchen Utensils 12-Piece Set",
        category: "Kitchen Tools",
        wholesaleCost: 9500,
        suggestedRetail: 13500,
        stock: 50,
        imageUrl:
          "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
    ],
  },
  {
    id: "sup-2",
    name: "MegaKitch Importers",
    slug: "megakitch-importers",
    verified: true,
    cacNumber: "RC-2049182",
    category: "Kitchen Organizers & Storage",
    location: "Alaba, Lagos",
    state: "Lagos",
    shippingScope: "NATIONWIDE",
    allowInterstate: true,
    coveredStates: ["Nationwide (All 36 States + FCT)"],
    warehouseAddress: "Section C, Alaba International Market, Ojo, Lagos",
    phone: "+234 814 333 4455",
    whatsapp: "2348143334455",
    rating: 4.8,
    totalFulfilled: 890,
    subAccountCode: "SUB-MK-002",
    leadTime:
      "Next-day dispatch for all Mainland & Island deliveries; 48-72h interstate haulage",
    cutoffTime: "3:00 PM WAT daily",
    wholesaleTerms: {
      moqDropship: 1,
      moqWholesale: 2,
      settlementTerms: "Instant Monnify escrow split on order payment",
      returnWindow: "72-hour factory defect replacement",
      suggestedMargin: "30% – 45% gross retail margin",
      inventorySync: "Daily morning inventory reconciliation",
    },
    products: [
      {
        id: "p7",
        sku: "MK-CRT30",
        name: "3-Tier Rolling Heavy Duty Metal Utility Cart",
        category: "Organizers",
        wholesaleCost: 18000,
        suggestedRetail: 25000,
        stock: 20,
        imageUrl:
          "https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p8",
        sku: "MK-SP160",
        name: "16-Jar Rotating Carousel Spice Rack",
        category: "Organizers",
        wholesaleCost: 7500,
        suggestedRetail: 11000,
        stock: 45,
        imageUrl:
          "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
    ],
  },
  {
    id: "sup-3",
    name: "Kano Northern Wholesale Hub",
    slug: "kano-northern-hub",
    verified: true,
    cacNumber: "RC-3184910",
    category: "Household & Textiles",
    location: "Kano, Nigeria",
    state: "Kano",
    shippingScope: "SELECTED_STATES",
    allowInterstate: true,
    coveredStates: ["Kano", "Kaduna", "Jigawa", "FCT - Abuja"],
    warehouseAddress: "Block 4, Singer Market, Fagge, Kano State",
    phone: "+234 803 111 8899",
    whatsapp: "2348031118899",
    rating: 4.7,
    totalFulfilled: 620,
    subAccountCode: "SUB-KN-003",
    leadTime: "Same day dispatch within Kano; 24-48h to Abuja/Kaduna hubs",
    cutoffTime: "12:00 PM WAT daily",
    wholesaleTerms: {
      moqDropship: 1,
      moqWholesale: 4,
      settlementTerms: "Instant Monnify escrow split on order payment",
      returnWindow: "48-hour return window with unboxing verification",
      suggestedMargin: "25% – 40% gross retail margin",
      inventorySync: "Live inventory reservations with instant webhook sync",
    },
    products: [
      {
        id: "p9",
        sku: "KN-TC500",
        name: "Premium Cotton Thermal Blanket · Double Size",
        category: "Textiles",
        wholesaleCost: 12000,
        suggestedRetail: 17500,
        stock: 35,
        imageUrl:
          "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
      {
        id: "p10",
        sku: "KN-SS300",
        name: "Stainless Steel Traditional Tea Pot Set",
        category: "Kitchenware",
        wholesaleCost: 8500,
        suggestedRetail: 12000,
        stock: 50,
        imageUrl:
          "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60",
        moq: 1,
      },
    ],
  },
];

export function NetworkView({
  initialTab,
  workspaceRole = "growth",
  suppliers: dbSuppliers = [],
  resellerMirrors = [],
  availableBalanceNaira = 0,
  onStateChange,
  onMirrorSupplier,
  onMirrorProducts,
  onOpenTour,
}: NetworkViewProps) {
  const isVendor = isVendorRole(workspaceRole);
  const isReseller = isResellerRole(workspaceRole);
  // Connected suppliers list & wholesale directory (hydrated strictly from PostgreSQL)
  const [connectedSuppliers, setConnectedSuppliers] = useState<
    SupplierProfile[]
  >([]);
  const [directorySuppliers, setDirectorySuppliers] = useState<
    SupplierProfile[]
  >([]);
  const [selectedSupplier, setSelectedSupplier] =
    useState<SupplierProfile | null>(null);

  useEffect(() => {
    if (!dbSuppliers || dbSuppliers.length === 0) {
      setDirectorySuppliers([]);
      setConnectedSuppliers([]);
      return;
    }
    const mapped: SupplierProfile[] = dbSuppliers.map((sup) => ({
      id: sup.id,
      name: sup.name,
      slug: sup.slug,
      verified: sup.verified,
      cacNumber: sup.cacNumber || "RC-1928401",
      category: sup.category,
      location: sup.location,
      state: sup.state || "Lagos",
      shippingScope: sup.shippingScope || "LOCAL_STATE",
      allowInterstate: sup.allowInterstate ?? false,
      coveredStates:
        sup.coveredStates && sup.coveredStates.length > 0
          ? sup.coveredStates
          : [sup.state || "Lagos"],
      warehouseAddress: sup.warehouseAddress || sup.location,
      phone: sup.phone,
      whatsapp: sup.whatsapp,
      rating: sup.rating || 4.9,
      totalFulfilled: sup.totalFulfilled || 100,
      subAccountCode: sup.subAccountCode || "MFY_SUB_01",
      leadTime: sup.leadTime || "Same day dispatch",
      cutoffTime: sup.cutoffTime || "2:00 PM WAT",
      wholesaleTerms: {
        moqDropship: 1,
        moqWholesale: 4,
        settlementTerms:
          sup.wholesaleTerms?.[0] ||
          "Instant escrow split via Monnify upon customer payment",
        returnWindow:
          sup.wholesaleTerms?.[1] || "48-hour return window for transit damage",
        suggestedMargin:
          sup.wholesaleTerms?.[2] || "25% – 35% gross retail margin",
        inventorySync:
          "Real-time webhook inventory reservations with automatic 15-minute hold TTL",
      },
      products: (sup.catalogProducts || []).map((cp, idx) => {
        const raw = cp as unknown as Record<string, unknown>;
        const wholesaleCost = Number(
          cp.wholesalePriceNaira ?? raw.wholesaleCost ?? 0,
        );
        const suggestedRetail = Number(
          cp.suggestedRetailNaira ??
            raw.suggestedRetail ??
            (wholesaleCost > 0 ? Math.round(wholesaleCost * 1.25) : 0),
        );
        return {
          id: `${sup.id}-p-${idx}`,
          sku: cp.sku,
          name: cp.name,
          category: cp.category || sup.category,
          wholesaleCost,
          suggestedRetail,
          stock: cp.stock,
          imageUrl:
            (raw.imageUrl as string | undefined) ||
            "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&auto=format&fit=crop&q=60",
          moq: Number(raw.bookingMoq ?? cp.moq ?? 1) || 1,
          isBookable: raw.isBookable !== false && raw.isBookable !== "false",
          bookingDepositPercent: Number(raw.bookingDepositPercent ?? 30) || 30,
          bookingLeadTimeDays: Number(raw.bookingLeadTimeDays ?? 7) || 7,
          bookingAllowedTiers:
            (raw.bookingAllowedTiers as string | undefined) || "ALL",
        };
      }),
    }));
    setDirectorySuppliers(mapped);
    const mirroredIds = new Set(
      resellerMirrors.flatMap((m) => [m.supplierId, m.supplierSlug || ""]),
    );
    const connected = mapped.filter(
      (s) => mirroredIds.has(s.id) || mirroredIds.has(s.slug),
    );
    setConnectedSuppliers(connected);
  }, [dbSuppliers, resellerMirrors]);

  const isPro = workspaceRole === "pro";
  const isGrowth = workspaceRole === "growth";
  const showResellersTab = isPro || isGrowth;
  const showSuppliersTabs = true; // Every role (Solo Brand / Starter, Reseller, Growth, Pro) can browse suppliers & book products

  // Default tab based on role (defaults to Find Suppliers when user has no connected suppliers yet)
  const [activeTab, setActiveTab] = useState<
    "my-suppliers" | "find-suppliers" | "supplier-catalog" | "my-resellers"
  >(
    initialTab ||
      (isPro
        ? "my-resellers"
        : resellerMirrors.length === 0
          ? "find-suppliers"
          : "my-suppliers"),
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (!showResellersTab && activeTab === "my-resellers") {
      setActiveTab("find-suppliers");
    }
  }, [showResellersTab, activeTab]);

  // Supplier Catalog selection
  const [selectedProductSkus, setSelectedProductSkus] = useState<string[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("ALL");
  const [mirrorToast, setMirrorToast] = useState<string | null>(null);
  const [mirroring, setMirroring] = useState(false);
  const [mirrorModal, setMirrorModal] = useState<{
    type: "success" | "error" | "warning";
    title: string;
    message: string;
    pendingMirroredSkus?: string[];
  } | null>(null);

  // Global supplier directory search & nationwide-by-default shipping filter
  const [directorySearch, setDirectorySearch] = useState("");
  const [directoryShippingFilter, setDirectoryShippingFilter] = useState<
    "NATIONWIDE" | "MY_STATE" | "ALL"
  >("NATIONWIDE");
  const [resellerState, setResellerState] = useState("Lagos");
  const [resellerLga, setResellerLga] = useState("All LGAs");
  const [filterDeliverableOnly, setFilterDeliverableOnly] = useState(false);
  const [incompatibleModalSup, setIncompatibleModalSup] =
    useState<SupplierProfile | null>(null);

  // Direct Supplier Booking Modal (2-Step Payment-Gated Flow enforcing supplier MOQ, deposit, tier & lead-time rules)
  const [bookingTarget, setBookingTarget] = useState<{
    supplier: SupplierProfile;
    product: SupplierProduct;
  } | null>(null);
  const [bookingStep, setBookingStep] = useState<"DETAILS" | "PAYMENT">(
    "DETAILS",
  );
  const [bookingPayMethod, setBookingPayMethod] = useState<
    "WALLET_BALANCE" | "CARD" | "BANK_TRANSFER"
  >("WALLET_BALANCE");
  const [bookingCardNumber, setBookingCardNumber] = useState("");
  const [bookingCardExpiry, setBookingCardExpiry] = useState("");
  const [bookingCardCvv, setBookingCardCvv] = useState("");
  const [bookingQty, setBookingQty] = useState<number>(5);
  const [bookingDate, setBookingDate] = useState<string>("");
  const [bookingNotes, setBookingNotes] = useState<string>("");
  const [bookingPaymentRef, setBookingPaymentRef] = useState<string>("");
  const [bookingInvoiceCode, setBookingInvoiceCode] = useState<string>("");
  const [bookingPaymentConfirmed, setBookingPaymentConfirmed] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [openProductMenuSku, setOpenProductMenuSku] = useState<string | null>(
    null,
  );

  const isTierEligibleForBooking = (product: SupplierProduct): boolean => {
    const raw = (product.bookingAllowedTiers || "ALL").trim();
    if (!raw || raw.toUpperCase() === "ALL") return true;
    const allowed = raw
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const currentRole = (workspaceRole || "starter").toLowerCase();
    return allowed.includes(currentRole);
  };

  const openSupplierBookingModal = (
    supplier: SupplierProfile,
    product: SupplierProduct,
  ) => {
    if (!isTierEligibleForBooking(product)) {
      notify.info(
        `This product's advance booking is restricted to: ${product.bookingAllowedTiers}.`,
        "Booking Tier Restriction",
      );
      return;
    }
    const minMoq = Math.max(
      1,
      product.moq || supplier.wholesaleTerms.moqWholesale || 1,
    );
    const leadDays = Math.max(1, product.bookingLeadTimeDays ?? 7);
    const earliestDate = new Date(Date.now() + leadDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setBookingTarget({ supplier, product });
    setBookingStep("DETAILS");
    setBookingQty(minMoq);
    setBookingDate(earliestDate);
    setBookingNotes("");
    setBookingPaymentRef("");
    setBookingPaymentConfirmed(false);
    setBookingInvoiceCode(
      `BK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    );
  };

  const handleProceedToBookingPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    const { supplier, product } = bookingTarget;
    const minMoq = Math.max(
      1,
      product.moq || supplier.wholesaleTerms.moqWholesale || 1,
    );
    const leadDays = Math.max(1, product.bookingLeadTimeDays ?? 7);
    const earliestDate = new Date(Date.now() + leadDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    if (bookingQty < minMoq) {
      notify.error(
        `Minimum booking quantity set by ${supplier.name} is ${minMoq} unit(s).`,
      );
      return;
    }
    if (bookingDate < earliestDate) {
      notify.error(
        `${supplier.name} requires at least ${leadDays} days lead time (earliest date: ${earliestDate}).`,
      );
      return;
    }
    setBookingStep("PAYMENT");
  };

  const handleSubmitSupplierBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    const { supplier, product } = bookingTarget;
    const depositPct = product.bookingDepositPercent ?? 30;
    const totalNaira = product.wholesaleCost * bookingQty;
    const depositNaira = Math.round((totalNaira * depositPct) / 100);

    if (
      bookingPayMethod === "WALLET_BALANCE" &&
      availableBalanceNaira < depositNaira
    ) {
      notify.error(
        `Insufficient business balance (₦${availableBalanceNaira.toLocaleString()} available). Switch to Card or Bank Transfer.`,
      );
      return;
    }

    let cardLast4: string | undefined;
    if (bookingPayMethod === "CARD") {
      const digits = bookingCardNumber.replace(/\D/g, "");
      if (
        digits.length < 12 ||
        bookingCardExpiry.trim().length < 4 ||
        bookingCardCvv.replace(/\D/g, "").length < 3
      ) {
        notify.error(
          "Please enter valid card details (card number, expiry MM/YY, and CVV).",
        );
        return;
      }
      cardLast4 = digits.slice(-4);
    }

    const cleanRef = bookingPaymentRef.trim();
    if (
      bookingPayMethod === "BANK_TRANSFER" &&
      (!bookingPaymentConfirmed || cleanRef.length < 5)
    ) {
      notify.error(
        "Complete the bank transfer and enter your transfer reference (min. 5 characters).",
      );
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await api.payAndConfirmBooking({
        paymentMethod: bookingPayMethod,
        supplierName: supplier.name,
        supplierSlug: supplier.slug,
        supplierPhone: supplier.phone || supplier.whatsapp,
        productSku: product.sku,
        productName: product.name,
        quantity: bookingQty,
        targetDeliveryDate: bookingDate,
        totalAmountNaira: totalNaira,
        depositRequiredNaira: depositNaira,
        depositPercent: depositPct,
        clientType:
          workspaceRole === "starter" ? "CORPORATE" : "RESELLER_NETWORK",
        paymentReference:
          bookingPayMethod === "BANK_TRANSFER" ? cleanRef : undefined,
        cardLast4,
        notes: bookingNotes.trim(),
      });
      if (res.state) onStateChange?.(res.state);
      notify.success(
        `Paid ₦${depositNaira.toLocaleString()} via ${
          bookingPayMethod === "WALLET_BALANCE"
            ? "Business Balance"
            : bookingPayMethod === "CARD"
              ? `Card •••• ${cardLast4}`
              : "Bank Transfer"
        } (${res.paymentReference}). Booking confirmed with ${supplier.name}!`,
        "Booking Paid & Confirmed",
      );
      setBookingTarget(null);
      setBookingCardNumber("");
      setBookingCardExpiry("");
      setBookingCardCvv("");
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Could not complete booking payment.",
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const checkSupplierDeliverable = (
    sup: SupplierProfile,
    targetState: string = resellerState,
    targetLga: string = resellerLga,
  ) => {
    return isTerritoryDeliverable(
      {
        shippingScope: sup.shippingScope,
        baseState: sup.state,
        state: sup.state,
        coveredStates: sup.coveredStates,
        coveredLgas: sup.coveredLgas,
      },
      {
        state: targetState,
        lga: targetLga === "All LGAs" ? undefined : targetLga,
      },
    );
  };

  const isSupplierDeliverable = (
    sup: SupplierProfile,
    targetState: string = resellerState,
    targetLga: string = resellerLga,
  ) => {
    return checkSupplierDeliverable(sup, targetState, targetLga).deliverable;
  };

  const getShippingBadge = (sup: SupplierProfile) => {
    const lgaNote =
      sup.coveredLgas && sup.coveredLgas.length > 0
        ? ` (${sup.coveredLgas.length} LGAs)`
        : "";
    if (sup.shippingScope === "LOCAL_STATE") {
      return {
        label: `📍 ${sup.state}${lgaNote} (Local)`,
        color: "bg-amber-50 text-amber-900 border-amber-200",
        interstate: "🔒 Local Territory Only",
      };
    }
    if (sup.shippingScope === "SELECTED_STATES") {
      return {
        label: `🗺️ ${sup.coveredStates.length} States: ${sup.coveredStates.slice(0, 2).join(", ")}${
          sup.coveredStates.length > 2 ? "..." : ""
        }${lgaNote}`,
        color: "bg-blue-50 text-blue-900 border-blue-200",
        interstate: "Regional Delivery",
      };
    }
    return {
      label: "🌐 Nationwide Delivery",
      color: "bg-emerald-50 text-emerald-900 border-emerald-200",
      interstate: "All 36 States + FCT",
    };
  };

  // Supplier Messaging Modal
  const [supplierMsgModal, setSupplierMsgModal] = useState(false);
  const [selectedReseller, setSelectedReseller] =
    useState<ResellerMirror | null>(null);
  const [supplierMsgText, setSupplierMsgText] = useState("");

  // Resellers permission states
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteSent, setInviteSent] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<
    Array<{ email: string; sentAt: string }>
  >([]);

  const toggleSelectSku = (sku: string) => {
    if (selectedProductSkus.includes(sku)) {
      setSelectedProductSkus(selectedProductSkus.filter((s) => s !== sku));
    } else {
      setSelectedProductSkus([...selectedProductSkus, sku]);
    }
  };

  const handleSelectAllInCatalog = (filteredProducts: SupplierProduct[]) => {
    const allSkus = filteredProducts.map((p) => p.sku);
    const allSelected = allSkus.every((s) => selectedProductSkus.includes(s));
    if (allSelected) {
      setSelectedProductSkus(
        selectedProductSkus.filter((s) => !allSkus.includes(s)),
      );
    } else {
      setSelectedProductSkus(
        Array.from(new Set([...selectedProductSkus, ...allSkus])),
      );
    }
  };

  const handleMirrorSelected = async () => {
    if (selectedProductSkus.length === 0) {
      setMirrorModal({
        type: "warning",
        title: "No Products Selected",
        message:
          "Select at least one supplier product before publishing to your store inventory.",
      });
      return;
    }
    if (selectedSupplier && !isSupplierDeliverable(selectedSupplier)) {
      setIncompatibleModalSup(selectedSupplier);
      return;
    }
    setMirroring(true);
    try {
      const mirroredSkus = [...selectedProductSkus];
      const mirroredCount = mirroredSkus.length;
      if (selectedSupplier && onMirrorSupplier) {
        await onMirrorSupplier(selectedSupplier.slug, mirroredSkus);
      }
      setSelectedProductSkus([]);
      setMirrorModal({
        type: "success",
        title: "Products Mirrored to Store",
        message: `${mirroredCount} product${mirroredCount === 1 ? "" : "s"} from ${selectedSupplier?.name || "supplier"} synced to your catalog and Reselling inventory. Set your retail selling price next.`,
        pendingMirroredSkus: mirroredSkus,
      });
    } catch (err) {
      setMirrorModal({
        type: "error",
        title: "Mirroring Failed",
        message:
          err instanceof Error
            ? err.message
            : "Could not mirror selected supplier products.",
      });
    } finally {
      setMirroring(false);
    }
  };

  const handleViewSupplierCatalog = (sup: SupplierProfile) => {
    setSelectedSupplier(sup);
    setSupplierMsgText(
      `Hello ${sup.name}, we have mirrored your catalog products and would like to confirm fulfillment dispatch turnaround for Lagos deliveries.`,
    );
    setActiveTab("supplier-catalog");
  };

  // Filter products in catalog view
  const catalogProducts = selectedSupplier
    ? selectedSupplier.products.filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
          p.sku.toLowerCase().includes(catalogSearch.toLowerCase());
        const matchesCat =
          catalogCategory === "ALL" || p.category === catalogCategory;
        return matchesSearch && matchesCat;
      })
    : [];

  const uniqueCategories = selectedSupplier
    ? Array.from(new Set(selectedSupplier.products.map((p) => p.category)))
    : [];

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-16">
      {/* Toast Notification */}
      {mirrorToast && (
        <div className="fixed top-18 right-8 z-50 bg-[#0d5c3a] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <span>✓</span>
          <span>{mirrorToast}</span>
        </div>
      )}

      {/* Mirror Result Modal Card with Icon */}
      {mirrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  mirrorModal.type === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : mirrorModal.type === "error"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-700"
                }`}
              >
                {mirrorModal.type === "success" ? (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : mirrorModal.type === "error" ? (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                    />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-gray-900">
                  {mirrorModal.title}
                </h3>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  {mirrorModal.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              {mirrorModal.type === "success" && (
                <button
                  onClick={() => setMirrorModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer transition-colors"
                >
                  Stay in Network
                </button>
              )}
              <button
                onClick={() => {
                  const skus = mirrorModal.pendingMirroredSkus;
                  const isSuccess = mirrorModal.type === "success";
                  setMirrorModal(null);
                  if (
                    isSuccess &&
                    skus &&
                    skus.length > 0 &&
                    onMirrorProducts
                  ) {
                    onMirrorProducts(skus);
                  }
                }}
                className={`px-5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors ${
                  mirrorModal.type === "success"
                    ? "bg-[#0d5c3a] hover:bg-[#0b4b2f]"
                    : mirrorModal.type === "error"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {mirrorModal.type === "success"
                  ? "Set Retail Price →"
                  : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading={
            isPro
              ? "My Resellers & Distribution Network"
              : isGrowth
                ? "Wholesale Network (Resellers & Suppliers)"
                : "Supplier Network & Wholesale Directory"
          }
          description={
            isPro
              ? "Manage your network of independent retailers, mirror your catalog with custom split rules, and track subaccount settlements."
              : isGrowth
                ? "Manage both your downstream dropshipper network and upstream wholesale suppliers with dynamic Monnify split settlements."
                : "Partner with verified Nigerian wholesale importers, mirror live product stock, and split payments via Monnify."
          }
        />
        <div className="flex items-center gap-2">
          {onOpenTour && (
            <button
              onClick={onOpenTour}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 hover:bg-emerald-100 transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Learn how Reseller Networks &amp; Supplier Sourcing work"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Network Guide</span>
              <span className="sm:hidden">Guide</span>
            </button>
          )}
          {activeTab === "supplier-catalog" && (
            <button
              onClick={handleMirrorSelected}
              disabled={mirroring}
              className="bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 flex items-center gap-2"
            >
              <span>
                {mirroring
                  ? "Mirroring..."
                  : `Publish (${selectedProductSkus.length}) to My Store`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Strip: Adapts to Pro (Resellers) vs Starter/Growth/Reseller (Suppliers) */}
      <div
        data-tour="network-tabs"
        className="flex border-b border-gray-200 text-xs font-semibold gap-6 overflow-x-auto pb-0.5"
      >
        {showResellersTab && (
          <button
            onClick={() => setActiveTab("my-resellers")}
            className={`pb-2.5 border-b-2 whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
              activeTab === "my-resellers"
                ? "border-emerald-600 text-emerald-700 font-bold"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            My Resellers ({resellerMirrors.length})
          </button>
        )}

        {showSuppliersTabs && (
          <>
            <button
              onClick={() => setActiveTab("my-suppliers")}
              className={`pb-2.5 border-b-2 whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                activeTab === "my-suppliers"
                  ? "border-emerald-600 text-emerald-700 font-bold"
                  : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
              }`}
            >
              My Suppliers ({connectedSuppliers.length})
            </button>

            <button
              onClick={() => setActiveTab("find-suppliers")}
              className={`pb-2.5 border-b-2 whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                activeTab === "find-suppliers"
                  ? "border-emerald-600 text-emerald-700 font-bold"
                  : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
              }`}
            >
              Find Suppliers (Directory)
            </button>
          </>
        )}

        {activeTab === "supplier-catalog" && selectedSupplier && (
          <button
            onClick={() => setActiveTab("supplier-catalog")}
            className="pb-2.5 border-b-2 border-emerald-600 text-emerald-700 font-bold whitespace-nowrap cursor-pointer active:scale-95"
          >
            {selectedSupplier.name} · All Products
          </button>
        )}
      </div>

      {/* ---------------------------------------------------------------------- */}
      {/* TAB 1: MY SUPPLIERS (FIRST! Shows Business Details & Wholesale Terms)  */}
      {/* ---------------------------------------------------------------------- */}
      {activeTab === "my-suppliers" && (
        <div className="space-y-6">
          {connectedSuppliers.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
              <div className="text-4xl">🤝</div>
              <h3 className="text-base font-bold text-gray-900">
                No Connected Suppliers Yet
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Explore the verified supplier directory to mirror products and
                start selling kitchenware, electronics, and home goods with zero
                inventory capital.
              </p>
              <button
                onClick={() => setActiveTab("find-suppliers")}
                className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-2xs cursor-pointer active:scale-95 transition-all"
              >
                Find Verified Suppliers →
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {connectedSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-2xs p-6 sm:p-8 space-y-6 hover:border-gray-200 transition-colors"
                >
                  {/* Supplier Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gray-100 pb-5">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 font-extrabold text-xl flex items-center justify-center shrink-0">
                        {sup.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg font-bold text-gray-900">
                            {sup.name}
                          </h2>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                            <CheckIcon className="w-3 h-3" />
                            <span>Verified Importer</span>
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getShippingBadge(sup).color}`}
                          >
                            {getShippingBadge(sup).label}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-3">
                          <span className="font-mono text-gray-700 font-semibold">
                            {sup.cacNumber}
                          </span>
                          <span>•</span>
                          <span>{sup.category}</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">
                            ★ {sup.rating} ({sup.totalFulfilled} fulfilled)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <a
                        href={`https://wa.me/${sup.whatsapp}?text=${encodeURIComponent(
                          `Hello ${sup.name}, reaching out regarding our wholesale partnership on Caterlog.`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl border border-gray-300 hover:border-gray-500 hover:bg-gray-100 text-gray-700 hover:text-gray-900 text-xs font-semibold transition-all shadow-2xs hover:shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <span>WhatsApp Desk</span>
                        <span>↗</span>
                      </a>
                      <button
                        onClick={() => handleViewSupplierCatalog(sup)}
                        className="px-4 py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold transition-all shadow-2xs hover:shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <span>View All Products ({sup.products.length}) →</span>
                      </button>
                    </div>
                  </div>

                  {/* 2 Column Details: Business Information vs Wholesale Terms */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    {/* Left: Business Details */}
                    <div className="bg-gray-50/70 rounded-2xl p-5 space-y-3 border border-gray-100">
                      <div className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                        <span>🏢</span>
                        <span>Business & Fulfillment Details</span>
                      </div>
                      <div className="space-y-2 text-gray-600">
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Warehouse Location:
                          </span>
                          <span className="font-medium text-gray-900 text-right max-w-[220px]">
                            {sup.warehouseAddress}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Shipping Reach:</span>
                          <span className="font-semibold text-gray-900 text-right max-w-[220px]">
                            {getShippingBadge(sup).label}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Interstate Mirroring:
                          </span>
                          <span
                            className={`font-semibold ${sup.allowInterstate ? "text-emerald-700" : "text-amber-800"}`}
                          >
                            {sup.allowInterstate
                              ? "Supported ✅"
                              : "Blocked 🔒 (Local only)"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Dispatch Cutoff:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {sup.cutoffTime}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Fulfillment Lead Time:
                          </span>
                          <span className="font-medium text-gray-900 text-right max-w-[220px]">
                            {sup.leadTime}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Monnify Sub-Account:
                          </span>
                          <span className="font-mono font-bold text-emerald-800">
                            {sup.subAccountCode} (Escrow Route)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Contact Line:</span>
                          <span className="font-mono text-gray-800">
                            {sup.phone}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Wholesale Terms */}
                    <div className="bg-emerald-50/40 rounded-2xl p-5 space-y-3 border border-emerald-100">
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-2">
                        <span>📄</span>
                        <span>Wholesale Agreement & Terms</span>
                      </div>
                      <div className="space-y-2 text-gray-700">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Dropship MOQ:</span>
                          <span className="font-bold text-emerald-950">
                            {sup.wholesaleTerms.moqDropship} unit (No
                            pre-funding)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Settlement Terms:
                          </span>
                          <span className="font-medium text-emerald-950 text-right max-w-[220px]">
                            {sup.wholesaleTerms.settlementTerms}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Suggested Retail Margin:
                          </span>
                          <span className="font-bold text-emerald-800">
                            {sup.wholesaleTerms.suggestedMargin}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Damages & Returns:
                          </span>
                          <span className="font-medium text-gray-800 text-right max-w-[220px]">
                            {sup.wholesaleTerms.returnWindow}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Inventory Sync:</span>
                          <span className="font-medium text-gray-800 text-right max-w-[220px]">
                            {sup.wholesaleTerms.inventorySync}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Catalog Preview Bar */}
                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-700">
                        Popular Catalog Items
                      </span>
                      <button
                        onClick={() => handleViewSupplierCatalog(sup)}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        Browse all {sup.products.length} products →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {sup.products.slice(0, 3).map((prod) => (
                        <div
                          key={prod.id}
                          className="p-3 rounded-2xl border border-gray-100 bg-gray-50/50 flex items-center gap-3"
                        >
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-xs text-gray-900 truncate">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-gray-500 mt-0.5">
                              Wholesale:{" "}
                              <span className="font-bold text-emerald-800">
                                ₦{prod.wholesaleCost?.toLocaleString()}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-400">
                              Stock: {prod.stock} units
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* TAB 2: SUPPLIER CATALOG (View All Products from a Supplier)             */}
      {/* ---------------------------------------------------------------------- */}
      {activeTab === "supplier-catalog" &&
        (!selectedSupplier ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
              📦
            </div>
            <h3 className="text-base font-bold text-gray-900">
              No Supplier Selected
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Select a connected wholesale partner or browse the verified
              supplier directory to inspect and mirror product catalogs.
            </p>
            <button
              onClick={() => setActiveTab("find-suppliers")}
              className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-2xs cursor-pointer active:scale-95 transition-all"
            >
              Find Suppliers →
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Back button & Supplier Context Banner */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <button
                  onClick={() => setActiveTab("my-suppliers")}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-900 mb-2 flex items-center gap-1 cursor-pointer"
                >
                  ← Back to My Suppliers
                </button>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-gray-900">
                    {selectedSupplier.name} · Wholesale Catalog
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {selectedSupplier.products.length} Products
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getShippingBadge(selectedSupplier).color}`}
                  >
                    {getShippingBadge(selectedSupplier).label}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Warehouse: {selectedSupplier.warehouseAddress} · Lead time:{" "}
                  {selectedSupplier.leadTime}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSupplierMsgModal(true)}
                  className="px-3.5 py-2 border border-gray-300 hover:border-gray-500 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
                >
                  Message Supplier
                </button>
                {!isSupplierDeliverable(selectedSupplier) ? (
                  <button
                    onClick={() => setIncompatibleModalSup(selectedSupplier)}
                    className="bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <span>🔒</span>
                    <span>Mirroring Restricted ({resellerState})</span>
                  </button>
                ) : (
                  <button
                    onClick={handleMirrorSelected}
                    className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
                  >
                    Mirror Selected ({selectedProductSkus.length})
                  </button>
                )}
              </div>
            </div>

            {/* Interstate Restriction Notice if outside delivery zone */}
            {!isSupplierDeliverable(selectedSupplier) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start gap-3">
                  <span className="text-xl">🔒</span>
                  <div>
                    <div className="font-bold flex items-center gap-2">
                      <span>Geographic Mirroring Guardrail Active</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                        Out of Delivery Scope
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900 mt-1 leading-relaxed">
                      {selectedSupplier.name} only fulfills deliveries within{" "}
                      <strong>
                        {selectedSupplier.shippingScope === "LOCAL_STATE"
                          ? selectedSupplier.state
                          : selectedSupplier.coveredStates.join(", ")}
                      </strong>{" "}
                      and has disabled interstate fulfillment. Because your
                      store operates in <strong>{resellerState}</strong>,
                      product mirroring is restricted to protect your brand from
                      failed delivery fulfillment disputes.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSupplierMsgModal(true)}
                  className="px-3.5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl font-semibold text-xs whitespace-nowrap cursor-pointer transition-all shrink-0"
                >
                  Inquire on WhatsApp Desk →
                </button>
              </div>
            )}

            {/* Search & Category Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 text-xs">
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Search products by title or SKU..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto">
                <button
                  onClick={() => setCatalogCategory("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    catalogCategory === "ALL"
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  All Categories
                </button>
                {uniqueCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCatalogCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      catalogCategory === cat
                        ? "bg-emerald-600 text-white shadow-2xs"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Supplier All Products Table */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={
                      catalogProducts.length > 0 &&
                      catalogProducts.every((p) =>
                        selectedProductSkus.includes(p.sku),
                      )
                    }
                    onChange={() => handleSelectAllInCatalog(catalogProducts)}
                    className="rounded text-emerald-600 cursor-pointer"
                  />
                  <span>Select all in view ({catalogProducts.length})</span>
                </label>
                <span className="text-xs text-gray-400 font-medium">
                  {selectedProductSkus.length} of{" "}
                  {selectedSupplier.products.length} selected to mirror
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[700px]">
                  <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100">
                    <tr>
                      <th className="py-3 px-6 w-12">Select</th>
                      <th className="py-3 px-6">Product</th>
                      <th className="py-3 px-6">Category</th>
                      <th className="py-3 px-6">Wholesale Cost</th>
                      <th className="py-3 px-6">Suggested Retail</th>
                      <th className="py-3 px-6">Gross Margin</th>
                      <th className="py-3 px-6">Stock Available</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {catalogProducts.map((p) => {
                      const isSelected = selectedProductSkus.includes(p.sku);
                      const margin = p.suggestedRetail - p.wholesaleCost;
                      const marginPct = Math.round(
                        (margin / p.suggestedRetail) * 100,
                      );
                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-gray-50/60 transition-colors ${isSelected ? "bg-emerald-50/20" : ""}`}
                        >
                          <td className="py-3.5 px-6">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectSku(p.sku)}
                              className="rounded text-emerald-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="w-10 h-10 rounded-xl object-cover shrink-0"
                              />
                              <div>
                                <div className="font-bold text-gray-900">
                                  {p.name}
                                </div>
                                <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                                  {p.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-6 text-gray-600">
                            {p.category}
                          </td>
                          <td className="py-3.5 px-6 font-bold text-gray-900">
                            ₦{p.wholesaleCost?.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-6 font-medium text-gray-600">
                            ₦{p.suggestedRetail?.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-6 font-bold text-emerald-700">
                            +{marginPct}% (₦{margin?.toLocaleString()})
                          </td>
                          <td className="py-3.5 px-6">
                            <span
                              className={`font-semibold ${p.stock < 15 ? "text-amber-600 font-bold" : "text-gray-900"}`}
                            >
                              {p.stock} units
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-right relative">
                            <div className="inline-block relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenProductMenuSku((prev) =>
                                    prev === p.sku ? null : p.sku,
                                  );
                                }}
                                aria-label="Product actions"
                                className="w-8 h-8 rounded-xl border border-gray-200 hover:border-gray-400 hover:bg-gray-100 text-gray-600 hover:text-gray-900 inline-flex items-center justify-center font-black text-base transition-all cursor-pointer"
                              >
                                ⋮
                              </button>

                              {openProductMenuSku === p.sku && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 mt-1.5 w-48 bg-white rounded-2xl border border-gray-200 shadow-xl py-1.5 z-30 text-left animate-dropdown-pop"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      toggleSelectSku(p.sku);
                                      setOpenProductMenuSku(null);
                                    }}
                                    className="w-full px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <span>{isSelected ? "✓" : "✨"}</span>
                                    <span>
                                      {isSelected
                                        ? "Remove Mirror Selection"
                                        : "Mirror SKU to Store"}
                                    </span>
                                  </button>

                                  {p.isBookable !== false && (
                                    <button
                                      type="button"
                                      disabled={!isTierEligibleForBooking(p)}
                                      onClick={() => {
                                        setOpenProductMenuSku(null);
                                        openSupplierBookingModal(
                                          selectedSupplier,
                                          p,
                                        );
                                      }}
                                      className="w-full px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-45 flex items-center gap-2 cursor-pointer"
                                    >
                                      <span>📅</span>
                                      <span>
                                        {isTierEligibleForBooking(p)
                                          ? `Book Units (${p.bookingDepositPercent ?? 30}% Upfront)`
                                          : `Tier Locked (${p.bookingAllowedTiers})`}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

      {/* ---------------------------------------------------------------------- */}
      {/* TAB 3: FIND SUPPLIERS (Verified Directory)                             */}
      {/* ---------------------------------------------------------------------- */}
      {activeTab === "find-suppliers" && (
        <div className="space-y-6">
          {/* Directory Hero */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              Verified Nigerian Supplier Directory
            </h2>
            <p className="text-xs text-gray-500 max-w-2xl leading-relaxed">
              Connect with verified Lagos and nationwide importers. Suppliers
              set their geographic visibility to ensure you only mirror catalogs
              that can reliably be fulfilled to your customers without
              interstate logistics failure.
            </p>
          </div>

          {/* Global Supplier & Product Search + Nationwide Default Filter Bar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-3 text-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  🔍
                </span>
                <input
                  type="text"
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  placeholder="Global search suppliers, products, categories, or states (e.g. Flask, Fashion, Lagos)..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                />
              </div>

              <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl shrink-0">
                {(
                  [
                    { id: "NATIONWIDE", label: "🌐 Nationwide (Default)" },
                    { id: "MY_STATE", label: `📍 ${resellerState}` },
                    { id: "ALL", label: "All Suppliers" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDirectoryShippingFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      directoryShippingFilter === opt.id
                        ? "bg-[#0d5c3a] text-white shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {directoryShippingFilter === "MY_STATE" && (
              <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-gray-100">
                <span className="font-bold text-gray-900">
                  📍 Target State:
                </span>
                <select
                  value={resellerState}
                  onChange={(e) => {
                    setResellerState(e.target.value);
                    setResellerLga("All LGAs");
                  }}
                  className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-600"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st} State
                    </option>
                  ))}
                </select>

                <select
                  value={resellerLga}
                  onChange={(e) => setResellerLga(e.target.value)}
                  className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-600"
                >
                  <option value="All LGAs">All LGAs ({resellerState})</option>
                  {getLgasForState(resellerState).map((lga) => (
                    <option key={lga} value={lga}>
                      {lga}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Directory Supplier Cards or Empty State */}
          {(() => {
            const q = directorySearch.trim().toLowerCase();
            const filteredSuppliers = directorySuppliers.filter((sup) => {
              if (
                directoryShippingFilter === "NATIONWIDE" &&
                sup.shippingScope !== "NATIONWIDE"
              ) {
                return false;
              }
              if (
                directoryShippingFilter === "MY_STATE" &&
                !isSupplierDeliverable(sup)
              ) {
                return false;
              }
              if (!q) return true;
              const matchesSupplier =
                sup.name.toLowerCase().includes(q) ||
                sup.category.toLowerCase().includes(q) ||
                sup.state.toLowerCase().includes(q) ||
                sup.location.toLowerCase().includes(q);
              const matchesProduct = sup.products.some(
                (p) =>
                  p.name.toLowerCase().includes(q) ||
                  p.sku.toLowerCase().includes(q) ||
                  p.category.toLowerCase().includes(q),
              );
              return matchesSupplier || matchesProduct;
            });

            if (filteredSuppliers.length === 0) {
              return (
                <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-2xs space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
                    🏢
                  </div>
                  <h3 className="text-base font-bold text-gray-900">
                    No Suppliers Match Your Current Filter
                  </h3>
                  <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                    {directoryShippingFilter === "NATIONWIDE"
                      ? "No nationwide-shipping suppliers matched your search yet. Switch to All Suppliers to browse regional and local suppliers as well."
                      : `No suppliers matched "${directorySearch || resellerState}".`}
                  </p>
                  <button
                    onClick={() => {
                      setDirectorySearch("");
                      setDirectoryShippingFilter("ALL");
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                  >
                    Show all directory suppliers
                  </button>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredSuppliers.map((sup) => {
                  const deliverable = isSupplierDeliverable(sup);
                  const badge = getShippingBadge(sup);

                  return (
                    <div
                      key={sup.id}
                      className={`bg-white rounded-3xl border p-6 shadow-2xs space-y-5 transition-all flex flex-col justify-between ${
                        deliverable
                          ? "border-gray-100 hover:border-emerald-300"
                          : "border-amber-200/80 bg-amber-50/10"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-base text-gray-900">
                                {sup.name}
                              </h3>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                                CAC Verified
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.color}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5 font-mono">
                              {sup.cacNumber} · {sup.category}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-emerald-700 shrink-0">
                            ★ {sup.rating}
                          </span>
                        </div>

                        {/* Geographic delivery warning if outside delivery zone */}
                        {!deliverable ? (
                          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span>🔒</span>
                              <span>
                                Supplier does not deliver to{" "}
                                <strong>{resellerState}</strong>. Interstate
                                catalog mirroring is restricted.
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="p-2 rounded-xl bg-emerald-50/60 border border-emerald-100 text-emerald-900 text-[11px] flex items-center gap-1.5">
                            <span>✓</span>
                            <span>
                              Eligible for <strong>{resellerState}</strong>{" "}
                              fulfillment &amp; instant catalog mirroring.
                            </span>
                          </div>
                        )}

                        <p className="text-xs text-gray-600 leading-relaxed">
                          Warehouse: {sup.warehouseAddress}. Fulfillment cutoff:{" "}
                          {sup.cutoffTime}.
                        </p>

                        <div className="bg-gray-50 rounded-2xl p-3.5 space-y-1.5 text-xs text-gray-600">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Dropship MOQ:</span>
                            <span className="font-semibold text-gray-900">
                              {sup.wholesaleTerms.moqDropship} unit
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">
                              Escrow Settlement:
                            </span>
                            <span className="font-semibold text-emerald-700">
                              Instant via Monnify
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Catalog Size:</span>
                            <span className="font-semibold text-gray-900">
                              {sup.products.length} Products Available
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          onClick={() => handleViewSupplierCatalog(sup)}
                          className={`flex-1 text-xs font-semibold py-2.5 px-4 rounded-xl shadow-2xs cursor-pointer active:scale-95 transition-all text-center ${
                            deliverable
                              ? "bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white"
                              : "bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                          }`}
                        >
                          {deliverable
                            ? "View Products & Terms"
                            : `Inspect Catalog (Restricted to ${sup.state})`}
                        </button>
                        <a
                          href={`https://wa.me/${sup.whatsapp}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2.5 border border-gray-300 hover:border-gray-500 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl cursor-pointer transition-all"
                        >
                          WhatsApp Desk
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* TAB 4: MY RESELLERS (Downstream Network Distribution)                  */}
      {/* ---------------------------------------------------------------------- */}
      {activeTab === "my-resellers" && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <ViewTitleHeading
                size="md"
                titleHeading={"My Resellers Network"}
                description={
                  "Manage sub-resellers authorized to mirror your products and sell downstream."
                }
              />
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="reseller@example.ng"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => {
                    const clean = inviteEmail.trim();
                    if (clean) {
                      setPendingInvites((prev) => [
                        { email: clean, sentAt: "Just now" },
                        ...prev.filter(
                          (p) => p.email.toLowerCase() !== clean.toLowerCase(),
                        ),
                      ]);
                      setInviteSent(true);
                      setTimeout(() => setInviteSent(false), 3000);
                      setInviteEmail("");
                    }
                  }}
                  className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer active:scale-95"
                >
                  {inviteSent ? "✓ Sent" : "Invite Reseller"}
                </button>
              </div>
            </div>

            {/* Reseller Permissions Summary */}
            <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/50 flex flex-wrap gap-4 text-xs text-gray-600">
              <span className="font-bold text-gray-900">
                Default Reseller Permissions:
              </span>
              <span>✓ View shared wholesale stock</span>
              <span>✓ Set custom retail markup</span>
              <span>✕ Cannot edit master catalog inventory</span>
            </div>
          </div>

          {pendingInvites.length > 0 && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-2xs space-y-3">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Pending Invitations ({pendingInvites.length})
              </h3>
              <div className="divide-y divide-gray-100 text-xs">
                {pendingInvites.map((inv) => (
                  <div
                    key={inv.email}
                    className="py-2.5 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-gray-900">
                        {inv.email}
                      </span>
                      <span className="text-[11px] text-gray-400 ml-2">
                        Sent {inv.sentAt}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      Pending Acceptance
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {resellerMirrors.length > 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-2xs">
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">
                  Active Network Mirrors ({resellerMirrors.length})
                </h3>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Live DB Synced
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[520px]">
                  <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Partner / Store</th>
                      <th className="px-4 py-3">Mirrored Items</th>
                      <th className="px-4 py-3">Markup Rule</th>
                      <th className="px-5 py-3 text-right">Sync Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {resellerMirrors.map((mirror) => (
                      <tr
                        key={mirror.id}
                        onClick={() => setSelectedReseller(mirror)}
                        className="hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                      >
                        <td className="px-5 py-3.5 font-semibold text-gray-900">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                              {(
                                mirror.supplierName ||
                                mirror.supplierSlug ||
                                "R"
                              )
                                .slice(0, 1)
                                .toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-gray-900 group-hover:text-emerald-700 transition-colors truncate">
                                {mirror.supplierName ||
                                  mirror.supplierSlug ||
                                  mirror.supplierId}
                              </div>
                              {mirror.supplierSlug && (
                                <div className="text-[11px] font-mono text-gray-400">
                                  @{mirror.supplierSlug}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-gray-700">
                          {mirror.mirroredProductSkus.length} products
                        </td>
                        <td className="px-4 py-3.5 font-mono text-gray-700">
                          +{(mirror.defaultMarkupBps / 100).toFixed(0)}%
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              {mirror.status}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                              Profile →
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mx-auto">
                👥
              </div>
              <h3 className="text-sm font-bold text-gray-900">
                No Resellers Connected Yet
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Send an invite to downstream distributors, retail partners, or
                affiliate vendors to allow them to mirror your inventory.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Portaled Reseller Profile Modal (Centered on Global Viewport, Click Outside to Close) */}
      {selectedReseller &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setSelectedReseller(null)}
            className="fixed inset-0 z-[9990] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-[0_28px_80px_-12px_rgba(15,23,42,0.28)] border border-slate-200/80 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-lg flex items-center justify-center shrink-0">
                    {(
                      selectedReseller.supplierName ||
                      selectedReseller.supplierSlug ||
                      "R"
                    )
                      .slice(0, 1)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {selectedReseller.supplierName ||
                        selectedReseller.supplierSlug}
                    </h3>
                    <p className="text-xs font-mono text-slate-500">
                      @
                      {selectedReseller.supplierSlug ||
                        selectedReseller.supplierId}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReseller(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Mirrored
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {selectedReseller.mirroredProductSkus.length} SKUs
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Markup
                  </div>
                  <div className="text-sm font-black text-emerald-700 mt-0.5">
                    +{(selectedReseller.defaultMarkupBps / 100).toFixed(0)}%
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Status
                  </div>
                  <div className="text-xs font-extrabold text-emerald-700 mt-1">
                    {selectedReseller.status}
                  </div>
                </div>
              </div>

              {selectedReseller.mirroredProductSkus.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Mirrored SKUs
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {selectedReseller.mirroredProductSkus.map((sku) => (
                      <span
                        key={sku}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[11px] font-semibold"
                      >
                        {sku}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                {selectedReseller.supplierSlug && (
                  <a
                    href={buildStorefrontUrl(selectedReseller.supplierSlug)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                  >
                    Visit Reseller Storefront ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedReseller(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Message Supplier Modal */}
      {supplierMsgModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-sm">
                  Message {selectedSupplier.name}
                </h3>
                <p className="text-xs text-gray-400">
                  Direct WhatsApp wholesale desk inquiry
                </p>
              </div>
              <button
                onClick={() => setSupplierMsgModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div>
              <textarea
                rows={4}
                value={supplierMsgText}
                onChange={(e) => setSupplierMsgText(e.target.value)}
                className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSupplierMsgModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <a
                href={`https://wa.me/${selectedSupplier.whatsapp}?text=${encodeURIComponent(supplierMsgText)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setSupplierMsgModal(false)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
              >
                Send via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Incompatible Supplier Geographic Restriction Modal */}
      {incompatibleModalSup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🔒</span>
                <h3 className="font-bold text-gray-900 text-sm">
                  Geographic Fulfillment Restriction
                </h3>
              </div>
              <button
                onClick={() => setIncompatibleModalSup(null)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-gray-700 space-y-3">
              <p>
                <strong>{incompatibleModalSup.name}</strong> operates out of{" "}
                <strong>{incompatibleModalSup.warehouseAddress}</strong> and
                only fulfills orders within:
              </p>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl font-medium text-amber-950">
                {incompatibleModalSup.shippingScope === "LOCAL_STATE" ? (
                  <span>
                    📍 <strong>{incompatibleModalSup.state} State Only</strong>{" "}
                    (Interstate shipping disabled)
                  </span>
                ) : (
                  <span>
                    🗺️{" "}
                    <strong>
                      {incompatibleModalSup.coveredStates.join(", ")}
                    </strong>
                  </span>
                )}
              </div>

              <p className="text-[11px] text-gray-500 leading-relaxed">
                Because your reseller business is based in{" "}
                <strong>{resellerState}</strong>, mirroring these products to
                your catalog would result in failed customer orders and escrow
                refund deductions when buyers order items that cannot be
                delivered.
              </p>

              <p className="text-[11px] text-gray-600">
                If you have independent haulage arrangements (e.g., GIG
                Logistics, ABC Cargo, interstate bus parcel), you can request
                custom dispatch directly from their wholesale desk.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setIncompatibleModalSup(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs rounded-xl cursor-pointer"
              >
                Dismiss
              </button>
              <a
                href={`https://wa.me/${incompatibleModalSup.whatsapp}?text=${encodeURIComponent(
                  `Hello ${incompatibleModalSup.name}, reaching out from a store in ${resellerState}. We are interested in your catalog on Caterlog and would like to ask if you can fulfill interstate orders to our state via custom courier.`,
                )}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setIncompatibleModalSup(null)}
                className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-semibold px-4 py-2 rounded-xl text-center cursor-pointer"
              >
                Inquire on WhatsApp Desk →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Product Booking Modal (Enforces Supplier MOQ, Deposit %, and Lead-Time Rules) */}
      {bookingTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setBookingTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-5 text-xs"
            >
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    Supplier Advance Booking
                  </span>
                  <h3 className="text-base font-extrabold text-gray-900 mt-1">
                    {bookingTarget.product.name}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Supplier: <strong>{bookingTarget.supplier.name}</strong> ·
                    Wholesale Unit Cost:{" "}
                    <strong>
                      ₦{bookingTarget.product.wholesaleCost.toLocaleString()}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingTarget(null)}
                  className="text-gray-400 hover:text-gray-700 font-bold px-2 py-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Supplier Enforced Rules Summary */}
              <div className="grid grid-cols-3 gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-center">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Min. Order (MOQ)
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {Math.max(
                      1,
                      bookingTarget.product.moq ||
                        bookingTarget.supplier.wholesaleTerms.moqWholesale ||
                        1,
                    )}{" "}
                    units
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Escrow Deposit
                  </div>
                  <div className="text-sm font-black text-emerald-700 mt-0.5">
                    {bookingTarget.product.bookingDepositPercent ?? 30}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Lead Time
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {bookingTarget.product.bookingLeadTimeDays ?? 7} days
                  </div>
                </div>
              </div>

              {bookingStep === "DETAILS" ? (
                <form
                  onSubmit={handleProceedToBookingPayment}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Quantity to Book *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={bookingQty === 0 ? "" : String(bookingQty)}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "");
                          setBookingQty(raw === "" ? 0 : Number(raw));
                        }}
                        placeholder={`Min ${Math.max(1, bookingTarget.product.moq || bookingTarget.supplier.wholesaleTerms.moqWholesale || 1)}`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-900"
                      />
                      {bookingQty > 0 &&
                        bookingQty <
                          Math.max(
                            1,
                            bookingTarget.product.moq ||
                              bookingTarget.supplier.wholesaleTerms
                                .moqWholesale ||
                              1,
                          ) && (
                          <p className="text-[10px] font-bold text-rose-600 mt-1">
                            Minimum order quantity is{" "}
                            {Math.max(
                              1,
                              bookingTarget.product.moq ||
                                bookingTarget.supplier.wholesaleTerms
                                  .moqWholesale ||
                                1,
                            )}{" "}
                            units.
                          </p>
                        )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Target Delivery Date *
                      </label>
                      <input
                        type="date"
                        required
                        min={new Date(
                          Date.now() +
                            Math.max(
                              1,
                              bookingTarget.product.bookingLeadTimeDays ?? 7,
                            ) *
                              24 *
                              60 *
                              60 *
                              1000,
                        )
                          .toISOString()
                          .slice(0, 10)}
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Customization / Delivery Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                      placeholder="Specify preferred colors, sizes, packaging, or delivery instructions..."
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-gray-900"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                    <div className="text-[11px] font-semibold text-emerald-900">
                      Total Value: ₦
                      {(
                        bookingTarget.product.wholesaleCost * bookingQty
                      ).toLocaleString()}
                    </div>
                    <div className="text-xs font-black text-emerald-800">
                      {(bookingTarget.product.bookingDepositPercent ?? 30) >=
                      100
                        ? "Required Full Payment (100%)"
                        : `Required Upfront Escrow Deposit (${bookingTarget.product.bookingDepositPercent ?? 30}%)`}
                      : ₦
                      {Math.round(
                        (bookingTarget.product.wholesaleCost *
                          bookingQty *
                          (bookingTarget.product.bookingDepositPercent ?? 30)) /
                          100,
                      ).toLocaleString()}
                    </div>
                    <p className="text-[10px] text-emerald-700">
                      🔒 Booking cannot be confirmed until the specified upfront
                      payment is completed.
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setBookingTarget(null)}
                      className="px-4 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-extrabold cursor-pointer"
                    >
                      Proceed to Escrow Payment →
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleSubmitSupplierBooking}
                  className="space-y-4"
                >
                  {(() => {
                    const depositPct =
                      bookingTarget.product.bookingDepositPercent ?? 30;
                    const depositDue = Math.round(
                      (bookingTarget.product.wholesaleCost *
                        bookingQty *
                        depositPct) /
                        100,
                    );
                    const hasEnoughWallet = availableBalanceNaira >= depositDue;
                    return (
                      <>
                        <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                              Step 2 of 2 ·{" "}
                              {depositPct >= 100
                                ? "Full Payment"
                                : `${depositPct}% Upfront Deposit`}
                            </div>
                            <div className="text-2xl font-black text-white mt-0.5">
                              ₦{depositDue.toLocaleString()}
                            </div>
                          </div>
                          <div className="text-right text-[11px] text-slate-300">
                            <div className="font-mono text-emerald-300">
                              {bookingInvoiceCode}
                            </div>
                            <div>{bookingTarget.supplier.name}</div>
                          </div>
                        </div>

                        {/* Payment Method Selector */}
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              {
                                id: "WALLET_BALANCE",
                                icon: "💰",
                                label: "Business Balance",
                              },
                              {
                                id: "CARD",
                                icon: "💳",
                                label: "Debit / Credit Card",
                              },
                              {
                                id: "BANK_TRANSFER",
                                icon: "🏦",
                                label: "Bank Transfer",
                              },
                            ] as const
                          ).map((pm) => (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setBookingPayMethod(pm.id)}
                              className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                                bookingPayMethod === pm.id
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600 font-extrabold"
                                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 font-semibold"
                              }`}
                            >
                              <div className="text-base">{pm.icon}</div>
                              <div className="text-[10px] mt-0.5 leading-tight">
                                {pm.label}
                              </div>
                            </button>
                          ))}
                        </div>

                        {/* Option 1: Pay from Caterlog Business Balance */}
                        {bookingPayMethod === "WALLET_BALANCE" && (
                          <div
                            className={`p-3.5 rounded-2xl border space-y-1.5 ${
                              hasEnoughWallet
                                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                                : "bg-rose-50 border-rose-200 text-rose-900"
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>Available Business Balance:</span>
                              <span className="font-black">
                                ₦{availableBalanceNaira.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-[11px]">
                              {hasEnoughWallet
                                ? `✓ Instant 1-click deduction of ₦${depositDue.toLocaleString()} from your Caterlog revenue wallet into supplier escrow.`
                                : `Insufficient balance for ₦${depositDue.toLocaleString()}. Switch to Debit/Credit Card or Bank Transfer above.`}
                            </p>
                          </div>
                        )}

                        {/* Option 2: Pay with Card */}
                        {bookingPayMethod === "CARD" && (
                          <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                            <div>
                              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                                Card Number *
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                required
                                value={bookingCardNumber}
                                onChange={(e) =>
                                  setBookingCardNumber(
                                    e.target.value
                                      .replace(/\D/g, "")
                                      .slice(0, 16)
                                      .replace(/(\d{4})(?=\d)/g, "$1 "),
                                  )
                                }
                                placeholder="5399 4100 0000 0000"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                                  Expiry (MM/YY) *
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={5}
                                  value={bookingCardExpiry}
                                  onChange={(e) =>
                                    setBookingCardExpiry(e.target.value)
                                  }
                                  placeholder="08/28"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                                  CVV *
                                </label>
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  required
                                  maxLength={4}
                                  value={bookingCardCvv}
                                  onChange={(e) =>
                                    setBookingCardCvv(
                                      e.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 4),
                                    )
                                  }
                                  placeholder="•••"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Option 3: Bank Transfer */}
                        {bookingPayMethod === "BANK_TRANSFER" && (
                          <div className="space-y-3">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5 text-slate-700">
                              <div>
                                Account:{" "}
                                <strong>
                                  {bookingTarget.supplier.name} (Caterlog
                                  Escrow)
                                </strong>
                              </div>
                              <div>
                                Subaccount:{" "}
                                <strong className="font-mono">
                                  {bookingTarget.supplier.subAccountCode ||
                                    "Monnify Escrow Desk"}
                                </strong>{" "}
                                · Ref:{" "}
                                <strong className="font-mono text-emerald-700">
                                  {bookingInvoiceCode}
                                </strong>
                              </div>
                            </div>
                            <input
                              type="text"
                              required
                              minLength={5}
                              value={bookingPaymentRef}
                              onChange={(e) =>
                                setBookingPaymentRef(e.target.value)
                              }
                              placeholder="Enter bank transfer reference..."
                              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs text-gray-900"
                            />
                            <label className="flex items-start gap-2 text-[11px] text-gray-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={bookingPaymentConfirmed}
                                onChange={(e) =>
                                  setBookingPaymentConfirmed(e.target.checked)
                                }
                                className="mt-0.5 rounded text-emerald-600 cursor-pointer"
                              />
                              <span>
                                I confirm I transferred{" "}
                                <strong>₦{depositDue.toLocaleString()}</strong>.
                              </span>
                            </label>
                          </div>
                        )}

                        <div className="flex justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setBookingStep("DETAILS")}
                            className="px-4 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                          >
                            ← Back
                          </button>
                          <button
                            type="submit"
                            disabled={
                              submittingBooking ||
                              (bookingPayMethod === "WALLET_BALANCE" &&
                                !hasEnoughWallet) ||
                              (bookingPayMethod === "BANK_TRANSFER" &&
                                (!bookingPaymentConfirmed ||
                                  bookingPaymentRef.trim().length < 5))
                            }
                            className="px-5 py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-50 text-white font-extrabold cursor-pointer"
                          >
                            {submittingBooking
                              ? "Processing Payment..."
                              : `Pay ₦${depositDue.toLocaleString()} & Confirm Booking ✓`}
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </form>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
