"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  sanitizeResellerMirrors,
  sanitizeSupplierList,
  sanitizeVendorState,
} from "@/lib/api-guards";
import { useAsyncMutation } from "@/hooks/use-async";
import type { ResellerMirror } from "@/lib/types";
import { notify } from "@/components/utility/feedback-provider";
import {
  checkSupplierDeliverable,
  filterDirectorySuppliers,
  isTierEligibleForBooking,
  mapDbSuppliersToProfiles,
  type BookingPayMethod,
  type BookingStep,
  type BookingTarget,
  type DirectoryShippingFilter,
  type MirrorModalState,
  type NetworkSupplierProduct,
  type NetworkSupplierProfile,
  type NetworkTabId,
  type NetworkViewProps,
  type PendingResellerInvite,
} from "@/lib/network/network-helpers";

export function useNetworkState({
  initialTab,
  workspaceRole = "growth",
  suppliers: dbSuppliers = [],
  resellerMirrors = [],
  availableBalanceNaira = 0,
  onStateChange,
  onMirrorSupplier,
  onMirrorProducts,
}: NetworkViewProps) {
  const isPro = workspaceRole === "pro";
  const isGrowth = workspaceRole === "growth";
  const showResellersTab = isPro || isGrowth;

  const safeMirrors = useMemo(
    () => sanitizeResellerMirrors(resellerMirrors),
    [resellerMirrors],
  );

  const directorySuppliers = useMemo(
    () => mapDbSuppliersToProfiles(sanitizeSupplierList(dbSuppliers)),
    [dbSuppliers],
  );

  const connectedSuppliers = useMemo(() => {
    const mirroredIds = new Set(
      safeMirrors.flatMap((m) => [m.supplierId, m.supplierSlug || ""]),
    );
    return directorySuppliers.filter(
      (s) => mirroredIds.has(s.id) || mirroredIds.has(s.slug),
    );
  }, [directorySuppliers, safeMirrors]);

  const [selectedSupplier, setSelectedSupplier] =
    useState<NetworkSupplierProfile | null>(null);

  const [activeTab, setActiveTab] = useState<NetworkTabId>(
    initialTab ||
      (isPro
        ? "my-resellers"
        : resellerMirrors.length === 0
          ? "find-suppliers"
          : "my-suppliers"),
  );

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!showResellersTab && activeTab === "my-resellers") {
      setActiveTab("find-suppliers");
    }
  }, [showResellersTab, activeTab]);

  // Catalog selection & mirroring
  const [selectedProductSkus, setSelectedProductSkus] = useState<string[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("ALL");
  const [mirrorModal, setMirrorModal] = useState<MirrorModalState | null>(null);

  // Directory filters
  const [directorySearch, setDirectorySearch] = useState("");
  const [directoryShippingFilter, setDirectoryShippingFilter] =
    useState<DirectoryShippingFilter>("NATIONWIDE");
  const [resellerState, setResellerState] = useState("Lagos");
  const [resellerLga, setResellerLga] = useState("All LGAs");
  const [incompatibleModalSup, setIncompatibleModalSup] =
    useState<NetworkSupplierProfile | null>(null);

  // Messaging & reseller modal
  const [supplierMsgModal, setSupplierMsgModal] = useState(false);
  const [supplierMsgText, setSupplierMsgText] = useState("");
  const [selectedReseller, setSelectedReseller] =
    useState<ResellerMirror | null>(null);

  // Reseller invitations
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteSent, setInviteSent] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<PendingResellerInvite[]>(
    [],
  );

  // Direct Supplier Booking Modal state
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);
  const [bookingStep, setBookingStep] = useState<BookingStep>("DETAILS");
  const [bookingPayMethod, setBookingPayMethod] =
    useState<BookingPayMethod>("WALLET_BALANCE");
  const [bookingCardNumber, setBookingCardNumber] = useState("");
  const [bookingCardExpiry, setBookingCardExpiry] = useState("");
  const [bookingCardCvv, setBookingCardCvv] = useState("");
  const [bookingQty, setBookingQty] = useState<number>(5);
  const [bookingDate, setBookingDate] = useState<string>("");
  const [bookingNotes, setBookingNotes] = useState<string>("");
  const [bookingPaymentRef, setBookingPaymentRef] = useState<string>("");
  const [bookingInvoiceCode, setBookingInvoiceCode] = useState<string>("");
  const [bookingPaymentConfirmed, setBookingPaymentConfirmed] = useState(false);

  const isSupplierDeliverable = useCallback(
    (
      sup: NetworkSupplierProfile,
      targetState: string = resellerState,
      targetLga: string = resellerLga,
    ) => checkSupplierDeliverable(sup, targetState, targetLga).deliverable,
    [resellerState, resellerLga],
  );

  const filteredDirectorySuppliers = useMemo(
    () =>
      filterDirectorySuppliers(
        directorySuppliers,
        directorySearch,
        directoryShippingFilter,
        resellerState,
        resellerLga,
      ),
    [
      directorySuppliers,
      directorySearch,
      directoryShippingFilter,
      resellerState,
      resellerLga,
    ],
  );

  const catalogProducts = useMemo(() => {
    if (!selectedSupplier) return [];
    const q = catalogSearch.toLowerCase();
    return selectedSupplier.products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      const matchesCat =
        catalogCategory === "ALL" || p.category === catalogCategory;
      return matchesSearch && matchesCat;
    });
  }, [selectedSupplier, catalogSearch, catalogCategory]);

  const uniqueCategories = useMemo(
    () =>
      selectedSupplier
        ? Array.from(new Set(selectedSupplier.products.map((p) => p.category)))
        : [],
    [selectedSupplier],
  );

  const toggleSelectSku = useCallback((sku: string) => {
    setSelectedProductSkus((prev) =>
      prev.includes(sku) ? prev.filter((s) => s !== sku) : [...prev, sku],
    );
  }, []);

  const handleSelectAllInCatalog = useCallback(
    (productsToToggle: NetworkSupplierProduct[]) => {
      const allSkus = productsToToggle.map((p) => p.sku);
      setSelectedProductSkus((prev) => {
        const allSelected = allSkus.every((s) => prev.includes(s));
        return allSelected
          ? prev.filter((s) => !allSkus.includes(s))
          : Array.from(new Set([...prev, ...allSkus]));
      });
    },
    [],
  );

  const handleViewSupplierCatalog = useCallback(
    (sup: NetworkSupplierProfile) => {
      setSelectedSupplier(sup);
      setCatalogSearch("");
      setCatalogCategory("ALL");
      setSupplierMsgText(
        `Hello ${sup.name}, we have mirrored your catalog products and would like to confirm fulfillment dispatch turnaround for Lagos deliveries.`,
      );
      setActiveTab("supplier-catalog");
    },
    [],
  );

  const mirrorMutation = useAsyncMutation(
    async (supplierSlug: string, mirroredSkus: string[], supplierName: string) => {
      if (onMirrorSupplier) {
        await onMirrorSupplier(supplierSlug, mirroredSkus);
      }
      return { mirroredSkus, supplierName };
    },
    {
      notifyOnError: false,
      onSuccess: ({ mirroredSkus, supplierName }) => {
        setSelectedProductSkus([]);
        setMirrorModal({
          type: "success",
          title: "Products Mirrored to Store",
          message: `${mirroredSkus.length} product${mirroredSkus.length === 1 ? "" : "s"} from ${supplierName} synced to your catalog and Reselling inventory. Set your retail selling price next.`,
          pendingMirroredSkus: mirroredSkus,
        });
      },
      onError: (err) => {
        setMirrorModal({
          type: "error",
          title: "Mirroring Failed",
          message: err.message || "Could not mirror selected supplier products.",
        });
      },
    },
  );

  const handleMirrorSelected = useCallback(async () => {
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
    if (!selectedSupplier) return;
    await mirrorMutation.run(
      selectedSupplier.slug,
      [...selectedProductSkus],
      selectedSupplier.name,
    );
  }, [
    selectedProductSkus,
    selectedSupplier,
    isSupplierDeliverable,
    mirrorMutation,
  ]);

  const handleConfirmMirrorModal = useCallback(() => {
    if (!mirrorModal) return;
    const skus = mirrorModal.pendingMirroredSkus;
    const isSuccess = mirrorModal.type === "success";
    setMirrorModal(null);
    if (isSuccess && skus && skus.length > 0 && onMirrorProducts) {
      onMirrorProducts(skus);
    }
  }, [mirrorModal, onMirrorProducts]);

  const openSupplierBookingModal = useCallback(
    (supplier: NetworkSupplierProfile, product: NetworkSupplierProduct) => {
      if (!isTierEligibleForBooking(product, workspaceRole)) {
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
    },
    [workspaceRole],
  );

  const handleProceedToBookingPayment = useCallback(
    (e: React.FormEvent) => {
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
    },
    [bookingTarget, bookingQty, bookingDate],
  );

  const bookingMutation = useAsyncMutation(
    async (payload: Parameters<typeof api.payAndConfirmBooking>[0]) => {
      return api.payAndConfirmBooking(payload);
    },
    {
      fallbackErrorMessage: "Could not complete booking payment.",
    },
  );

  const handleSubmitSupplierBooking = useCallback(
    async (e: React.FormEvent) => {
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

      const res = await bookingMutation.run({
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
      if (!res) return;

      if (res.state) onStateChange?.(sanitizeVendorState(res.state));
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
    },
    [
      bookingTarget,
      bookingQty,
      bookingPayMethod,
      availableBalanceNaira,
      bookingCardNumber,
      bookingCardExpiry,
      bookingCardCvv,
      bookingPaymentRef,
      bookingPaymentConfirmed,
      bookingDate,
      workspaceRole,
      bookingNotes,
      bookingMutation,
      onStateChange,
    ],
  );

  const handleSendResellerInvite = useCallback(() => {
    const clean = inviteEmail.trim();
    if (!clean) return;
    setPendingInvites((prev) => [
      { email: clean, sentAt: "Just now" },
      ...prev.filter((p) => p.email.toLowerCase() !== clean.toLowerCase()),
    ]);
    setInviteSent(true);
    setTimeout(() => setInviteSent(false), 3000);
    setInviteEmail("");
  }, [inviteEmail]);

  return {
    isPro,
    isGrowth,
    showResellersTab,
    activeTab,
    setActiveTab,
    connectedSuppliers,
    directorySuppliers,
    filteredDirectorySuppliers,
    selectedSupplier,
    catalogProducts,
    uniqueCategories,
    selectedProductSkus,
    catalogSearch,
    setCatalogSearch,
    catalogCategory,
    setCatalogCategory,
    mirroring: mirrorMutation.loading,
    mirrorModal,
    setMirrorModal,
    directorySearch,
    setDirectorySearch,
    directoryShippingFilter,
    setDirectoryShippingFilter,
    resellerState,
    setResellerState,
    resellerLga,
    setResellerLga,
    incompatibleModalSup,
    setIncompatibleModalSup,
    supplierMsgModal,
    setSupplierMsgModal,
    supplierMsgText,
    setSupplierMsgText,
    selectedReseller,
    setSelectedReseller,
    inviteEmail,
    setInviteEmail,
    inviteSent,
    pendingInvites,
    bookingTarget,
    setBookingTarget,
    bookingStep,
    setBookingStep,
    bookingPayMethod,
    setBookingPayMethod,
    bookingCardNumber,
    setBookingCardNumber,
    bookingCardExpiry,
    setBookingCardExpiry,
    bookingCardCvv,
    setBookingCardCvv,
    bookingQty,
    setBookingQty,
    bookingDate,
    setBookingDate,
    bookingNotes,
    setBookingNotes,
    bookingPaymentRef,
    setBookingPaymentRef,
    bookingInvoiceCode,
    bookingPaymentConfirmed,
    setBookingPaymentConfirmed,
    submittingBooking: bookingMutation.loading,
    isSupplierDeliverable,
    toggleSelectSku,
    handleSelectAllInCatalog,
    handleViewSupplierCatalog,
    handleMirrorSelected,
    handleConfirmMirrorModal,
    openSupplierBookingModal,
    handleProceedToBookingPayment,
    handleSubmitSupplierBooking,
    handleSendResellerInvite,
  };
}
