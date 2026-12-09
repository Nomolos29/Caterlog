"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  PublicStorefrontMarketingConfig,
  StorefrontDiscount,
  StorefrontOrderReceipt,
  StorefrontProduct,
  StorefrontProductVariant,
  StorefrontShippingZone,
} from "./types";
import {
  resolveHeadingFontStyle,
  resolveRadiusClass,
  resolveSurfacePalette,
  type StorefrontThemeTokens,
} from "./presets";
import {
  computeSyntheticRating,
  extractProductSwatches,
  parseVariantMatrix,
  resolveStorefrontImageUrl,
  StorefrontButton,
  StorefrontColorSwatches,
  StorefrontStarRating,
} from "./primitives";

export interface StorefrontCartItem {
  product: StorefrontProduct;
  variant?: StorefrontProductVariant;
  selectedColor?: string;
  quantity: number;
}

// ---------------------------------------------------------------------------
// 1. PRODUCT QUICK-VIEW & DETAIL MODAL (Pure Web E-Commerce)
// ---------------------------------------------------------------------------

export function StorefrontProductQuickViewModal({
  product,
  theme,
  businessName,
  vendorSlug,
  vendorRole,
  subscriptionPlanId,
  apiBaseUrl = "",
  onClose,
  onAddToCart,
  onBuyNow,
}: {
  product: StorefrontProduct | null;
  theme: StorefrontThemeTokens;
  businessName: string;
  vendorSlug?: string;
  vendorRole?: string;
  subscriptionPlanId?: string;
  apiBaseUrl?: string;
  onClose: () => void;
  onAddToCart: (item: StorefrontCartItem) => void;
  onBuyNow: (item: StorefrontCartItem) => void;
}) {
  if (!product) return null;

  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");

  const matrix = useMemo(() => parseVariantMatrix(product), [product]);
  const swatches = matrix.colors;
  const firstInStockVariant =
    product.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ?? product.variants?.[0];

  const [selectedVariant, setSelectedVariant] = useState<StorefrontProductVariant | undefined>(
    firstInStockVariant
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    (firstInStockVariant ? matrix.getVariantColor(firstInStockVariant) : null) ??
      swatches[0]?.label ??
      ""
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    (firstInStockVariant ? matrix.getVariantSize(firstInStockVariant) : null) ??
      matrix.sizes[0] ??
      ""
  );
  const [quantity, setQuantity] = useState(1);

  // Advance Product Booking state (for eligible Starter, Growth & Concierge stores)
  const planOrRoleUpper = String(subscriptionPlanId || vendorRole || "GROWTH").toUpperCase();
  const isBookingTierEligible =
    planOrRoleUpper !== "RESELLER" && planOrRoleUpper !== "FREE";
  const isBookableProduct =
    isBookingTierEligible && product.customFields?.isBookable === "true";
  const bookingMoq = Math.max(1, Number(product.customFields?.bookingMoq || 1));
  const bookingLeadDays = Math.max(
    1,
    Number(product.customFields?.bookingLeadTimeDays || 3)
  );
  const bookingDepositPct = Math.min(
    100,
    Math.max(10, Number(product.customFields?.bookingDepositPercent || 50))
  );
  const earliestDeliveryDate = new Date(
    Date.now() + bookingLeadDays * 24 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 10);

  const [bookingMode, setBookingMode] = useState(false);
  const [bookingQtyInput, setBookingQtyInput] = useState(String(bookingMoq));
  const bookingQty = Number(bookingQtyInput.replace(/\D/g, "")) || 0;
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingOrg, setBookingOrg] = useState("");
  const [bookingDate, setBookingDate] = useState(earliestDeliveryDate);
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingPaymentMethod, setBookingPaymentMethod] = useState<"CARD" | "BANK_TRANSFER">("CARD");
  const [bookingAwaitingPayment, setBookingAwaitingPayment] = useState<{
    bookingCode: string;
    depositAmountNaira: number;
    totalAmountNaira: number;
    depositPercent: number;
    targetDeliveryDate: string;
  } | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<{
    bookingCode: string;
    depositAmountNaira: number;
    totalAmountNaira: number;
    depositPercent: number;
    targetDeliveryDate: string;
  } | null>(null);

  useEffect(() => {
    const initialVar =
      product.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ?? product.variants?.[0];
    setSelectedVariant(initialVar);
    setSelectedColor(
      (initialVar ? matrix.getVariantColor(initialVar) : null) ?? matrix.colors[0]?.label ?? ""
    );
    setSelectedSize(
      (initialVar ? matrix.getVariantSize(initialVar) : null) ?? matrix.sizes[0] ?? ""
    );
    setQuantity(1);
    setActiveImageIdx(0);
    setBookingMode(false);
    setBookingQtyInput(String(Math.max(1, Number(product.customFields?.bookingMoq || 1))));
    setBookingAwaitingPayment(null);
    setBookingDate(
      new Date(
        Date.now() +
          Math.max(1, Number(product.customFields?.bookingLeadTimeDays || 3)) *
            24 *
            60 *
            60 *
            1000
      )
        .toISOString()
        .slice(0, 10)
    );
    setBookingError("");
    setBookingSuccess(null);
  }, [product.id]);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingName.trim() || !bookingPhone.trim()) {
      setBookingError("Please enter your full name and WhatsApp phone number.");
      return;
    }
    if (bookingQty < bookingMoq) {
      setBookingError(`Minimum booking quantity is ${bookingMoq} units.`);
      return;
    }
    setBookingSubmitting(true);
    setBookingError("");
    try {
      const endpoint = vendorSlug
        ? `${apiBaseUrl}/api/v1/public/storefront/${encodeURIComponent(vendorSlug)}/bookings`
        : `${apiBaseUrl}/api/v1/public/storefront/bookings`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: bookingName.trim(),
          clientPhone: bookingPhone.trim(),
          clientOrganization: bookingOrg.trim() || undefined,
          productSku: product.skuCode,
          quantity: bookingQty,
          targetDeliveryDate: bookingDate || earliestDeliveryDate,
          notes:
            [
              selectedVariant ? `Variant: ${selectedVariant.name}` : "",
              bookingNotes.trim(),
            ]
              .filter(Boolean)
              .join(" · ") || "Advance Storefront Booking",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        booking?: { reference?: string; bookingCode?: string; targetDeliveryDate?: string };
        depositAmountNaira?: number;
        totalAmountNaira?: number;
        depositPercent?: number;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not submit booking request.");
      }
      const computedTotal = unitPriceNaira * bookingQty;
      setBookingAwaitingPayment({
        bookingCode: data.booking?.reference || data.booking?.bookingCode || "BK-PENDING",
        depositAmountNaira:
          data.depositAmountNaira ??
          Math.round((computedTotal * bookingDepositPct) / 100),
        totalAmountNaira: data.totalAmountNaira ?? computedTotal,
        depositPercent: data.depositPercent ?? bookingDepositPct,
        targetDeliveryDate:
          data.booking?.targetDeliveryDate || bookingDate || earliestDeliveryDate,
      });
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : "Could not submit booking request."
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handlePayBookingDeposit = async () => {
    if (!bookingAwaitingPayment) return;
    setBookingSubmitting(true);
    setBookingError("");
    try {
      const payEndpoint = `${apiBaseUrl}/api/v1/public/storefront/${encodeURIComponent(vendorSlug || "store")}/bookings/${encodeURIComponent(bookingAwaitingPayment.bookingCode)}/pay`;
      const res = await fetch(payEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: bookingPaymentMethod,
          depositAmountNaira: bookingAwaitingPayment.depositAmountNaira,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not validate deposit payment.");
      }
      setBookingSuccess(bookingAwaitingPayment);
      setBookingAwaitingPayment(null);
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : "Could not validate deposit payment."
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleSelectColor = (colorLabel: string) => {
    setSelectedColor(colorLabel);
    if (product.variants && product.variants.length > 0) {
      const matchingColor = product.variants.filter(
        (v) => matrix.getVariantColor(v)?.toLowerCase() === colorLabel.toLowerCase()
      );
      if (matchingColor.length > 0) {
        const exact = selectedSize
          ? matchingColor.find(
              (v) =>
                matrix.getVariantSize(v)?.toLowerCase() === selectedSize.toLowerCase() &&
                (v.availableStock ?? v.stock) > 0
            )
          : undefined;
        const chosen =
          exact ??
          matchingColor.find((v) => (v.availableStock ?? v.stock) > 0) ??
          matchingColor[0]!;
        setSelectedVariant(chosen);
        const nextSize = matrix.getVariantSize(chosen);
        if (nextSize) setSelectedSize(nextSize);
      }
    }
  };

  const handleSelectSize = (sizeLabel: string) => {
    setSelectedSize(sizeLabel);
    if (product.variants && product.variants.length > 0) {
      const matchingSize = product.variants.filter(
        (v) => matrix.getVariantSize(v)?.toLowerCase() === sizeLabel.toLowerCase()
      );
      if (matchingSize.length > 0) {
        const exact = selectedColor
          ? matchingSize.find(
              (v) =>
                matrix.getVariantColor(v)?.toLowerCase() === selectedColor.toLowerCase() &&
                (v.availableStock ?? v.stock) > 0
            )
          : undefined;
        const chosen =
          exact ??
          matchingSize.find((v) => (v.availableStock ?? v.stock) > 0) ??
          matchingSize[0]!;
        setSelectedVariant(chosen);
        const nextColor = matrix.getVariantColor(chosen);
        if (nextColor) setSelectedColor(nextColor);
      }
    }
  };

  const galleryList = useMemo(() => {
    if (product.customFields?.galleryUrls) {
      try {
        const parsed = JSON.parse(product.customFields.galleryUrls);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((u) => resolveStorefrontImageUrl(String(u))).filter(Boolean);
        }
      } catch {}
    }
    const primary =
      resolveStorefrontImageUrl(product.primaryImageUrl) ||
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80";
    return [primary];
  }, [product]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const unitPriceNaira = selectedVariant ? selectedVariant.priceNaira : product.basePriceNaira;
  const compareAtNaira = product.customFields?.compareAtPriceNaira
    ? Number(product.customFields.compareAtPriceNaira)
    : 0;
  const availableStock = selectedVariant
    ? (selectedVariant.availableStock ?? selectedVariant.stock)
    : product.availableStock;
  const isOutOfStock = availableStock <= 0;
  const ratingInfo = computeSyntheticRating(product);

  const imageUrl = galleryList[activeImageIdx] || galleryList[0]!;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 @sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-3xl max-h-[90vh] overflow-y-auto ${cardRadius} shadow-2xl border grid grid-cols-1 @md:grid-cols-12`}
        style={{
          backgroundColor: palette.cardSurfaceBg,
          borderColor: palette.borderSubtle,
          color: palette.textPrimary,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center text-sm font-bold cursor-pointer"
          style={{ color: palette.textPrimary }}
        >
          ✕
        </button>

        <div
          className="@md:col-span-6 aspect-square @md:aspect-auto flex flex-col items-center justify-center p-4 @sm:p-6 gap-3"
          style={{ backgroundColor: palette.sectionAltBg }}
        >
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full max-h-72 @md:max-h-88 object-cover rounded-xl shadow-sm"
          />
          {galleryList.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
              {galleryList.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    activeImageIdx === idx ? "scale-105 shadow-xs" : "opacity-60 hover:opacity-100"
                  }`}
                  style={{
                    borderColor:
                      activeImageIdx === idx ? theme.accentColor : palette.borderSubtle,
                  }}
                >
                  <img src={thumb} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="@md:col-span-6 p-5 @sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full"
                style={{
                  backgroundColor: palette.sectionAltBg,
                  color: palette.textSecondary,
                }}
              >
                {product.category || "Collection"} · {product.skuCode}
              </span>
              <span
                className={`text-[11px] font-bold ${
                  isOutOfStock ? "text-red-600" : "text-emerald-600"
                }`}
              >
                {isOutOfStock ? "Out of Stock" : `${availableStock} in stock`}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold leading-snug mb-1.5" style={headingFont}>
              {product.name}
            </h2>

            <div className="mb-3">
              <StorefrontStarRating
                rating={ratingInfo.rating}
                reviewsCount={ratingInfo.reviewsCount}
                mutedColor={palette.textMuted}
              />
            </div>

            <div className="flex items-baseline gap-2.5 mb-3">
              <p className="text-2xl font-black" style={{ color: theme.accentColor }}>
                ₦{unitPriceNaira.toLocaleString()}
              </p>
              {compareAtNaira > unitPriceNaira && (
                <span className="text-sm line-through opacity-55">
                  ₦{compareAtNaira.toLocaleString()}
                </span>
              )}
              {product.customFields?.productType === "DIGITAL" && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 uppercase">
                  ⚡ Instant Digital Delivery
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed mb-4" style={{ color: palette.textSecondary }}>
              {product.description ||
                `Authentic ${product.name} from ${businessName}. Includes instant stock reservation and doorway courier delivery.`}
            </p>

            {matrix.useStructuredSelectors ? (
              <div className="space-y-4 mb-4">
                {matrix.hasColorAxis && (
                  <div>
                    <label
                      className="block text-[11px] font-bold uppercase tracking-wider mb-2"
                      style={{ color: palette.textMuted }}
                    >
                      Color: <span style={{ color: palette.textPrimary }}>{selectedColor}</span>
                    </label>
                    <StorefrontColorSwatches
                      swatches={swatches}
                      selectedColor={selectedColor}
                      onSelectColor={handleSelectColor}
                      size="md"
                    />
                  </div>
                )}

                {matrix.hasSizeAxis && (
                  <div>
                    <label
                      className="block text-[11px] font-bold uppercase tracking-wider mb-2"
                      style={{ color: palette.textMuted }}
                    >
                      Size: <span style={{ color: palette.textPrimary }}>{selectedSize}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {matrix.sizes.map((sz) => {
                        const matchingVar = matrix.hasColorAxis
                          ? product.variants?.find(
                              (v) =>
                                matrix.getVariantSize(v)?.toLowerCase() === sz.toLowerCase() &&
                                matrix.getVariantColor(v)?.toLowerCase() ===
                                  selectedColor.toLowerCase()
                            )
                          : product.variants?.find(
                              (v) => matrix.getVariantSize(v)?.toLowerCase() === sz.toLowerCase()
                            );
                        const szAvail = matchingVar
                          ? (matchingVar.availableStock ?? matchingVar.stock) > 0
                          : false;
                        const isSelected = selectedSize.toLowerCase() === sz.toLowerCase();
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled={!szAvail}
                            onClick={() => handleSelectSize(sz)}
                            className="min-w-[44px] px-3 py-1.5 text-xs font-bold border rounded-lg transition-all cursor-pointer disabled:opacity-35 disabled:line-through"
                            style={{
                              borderColor: isSelected ? theme.accentColor : palette.borderSubtle,
                              backgroundColor: isSelected ? theme.accentColor : "transparent",
                              color: isSelected ? "#FFFFFF" : palette.textPrimary,
                            }}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedVariant && (
                  <div className="text-[11px] font-medium" style={{ color: palette.textMuted }}>
                    Selected: <strong style={{ color: palette.textPrimary }}>{selectedVariant.name}</strong> ·{" "}
                    <span>{availableStock > 0 ? `${availableStock} in stock` : "Out of stock"}</span>
                  </div>
                )}
              </div>
            ) : (
              <>
                {product.variants && product.variants.length > 0 && (
                  <div className="mb-4">
                    <label
                      className="block text-[11px] font-bold uppercase tracking-wider mb-2"
                      style={{ color: palette.textMuted }}
                    >
                      Select Option
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((v) => {
                        const isSelected = selectedVariant?.id === v.id;
                        const vAvail = (v.availableStock ?? v.stock) > 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!vAvail}
                            onClick={() => {
                              setSelectedVariant(v);
                              const c = matrix.getVariantColor(v);
                              if (c) setSelectedColor(c);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold border rounded-lg transition-all cursor-pointer disabled:opacity-40"
                            style={{
                              borderColor: isSelected ? theme.accentColor : palette.borderSubtle,
                              backgroundColor: isSelected ? theme.accentColor : "transparent",
                              color: isSelected ? "#FFFFFF" : palette.textPrimary,
                            }}
                          >
                            {v.name} (₦{v.priceNaira.toLocaleString()})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {swatches.length > 0 && (
                  <div className="mb-4">
                    <label
                      className="block text-[11px] font-bold uppercase tracking-wider mb-2"
                      style={{ color: palette.textMuted }}
                    >
                      Color: <span style={{ color: palette.textPrimary }}>{selectedColor}</span>
                    </label>
                    <StorefrontColorSwatches
                      swatches={swatches}
                      selectedColor={selectedColor}
                      onSelectColor={handleSelectColor}
                      size="md"
                    />
                  </div>
                )}
              </>
            )}

            <div className="flex items-center gap-3">
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: palette.textMuted }}
              >
                Qty
              </span>
              <div
                className="inline-flex items-center border rounded-lg overflow-hidden"
                style={{ borderColor: palette.borderSubtle }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1 text-sm font-bold hover:opacity-75 cursor-pointer"
                >
                  −
                </button>
                <span className="px-3 py-1 text-xs font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))
                  }
                  className="px-3 py-1 text-sm font-bold hover:opacity-75 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

            <div className="space-y-3 pt-3">
              {bookingMode ? (
                bookingSuccess ? (
                  <div
                    className="p-4 rounded-xl border space-y-2.5"
                    style={{
                      backgroundColor: palette.sectionAltBg,
                      borderColor: theme.accentColor,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                        ✓ Advance Booking Submitted
                      </span>
                      <span className="text-xs font-mono font-bold">
                        {bookingSuccess.bookingCode}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: palette.textSecondary }}>
                      Your reservation for <strong>{bookingQty}× {product.name}</strong> (Target:{" "}
                      <strong>{bookingSuccess.targetDeliveryDate}</strong>) has been sent directly to{" "}
                      <strong>{businessName}</strong>.
                    </p>
                    <div className="text-xs space-y-1 pt-1 border-t" style={{ borderColor: palette.borderSubtle }}>
                      <div className="flex justify-between">
                        <span style={{ color: palette.textMuted }}>Total Value:</span>
                        <strong>₦{bookingSuccess.totalAmountNaira.toLocaleString()}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: palette.textMuted }}>
                          Upfront Deposit ({bookingSuccess.depositPercent}%):
                        </span>
                        <strong style={{ color: theme.accentColor }}>
                          ₦{bookingSuccess.depositAmountNaira.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingMode(false);
                        setBookingSuccess(null);
                      }}
                      className="w-full py-2 text-xs font-bold rounded-lg border cursor-pointer"
                      style={{ borderColor: palette.borderSubtle }}
                    >
                      Back to Product
                    </button>
                  </div>
                ) : bookingAwaitingPayment ? (
                  <div
                    className="p-4 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: palette.sectionAltBg,
                      borderColor: theme.accentColor,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider">
                        💳 Pay Deposit to Validate Booking
                      </span>
                      <span className="text-xs font-mono font-bold">
                        {bookingAwaitingPayment.bookingCode}
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: palette.textSecondary }}>
                      Your reservation is held temporarily. Complete the{" "}
                      <strong>{bookingAwaitingPayment.depositPercent}% upfront deposit</strong> to
                      validate and lock your slot.
                    </p>
                    {bookingError && (
                      <div className="p-2 rounded-lg bg-red-500/10 text-red-600 text-xs font-semibold">
                        {bookingError}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setBookingPaymentMethod("CARD")}
                        className="py-2 px-3 rounded-lg border text-xs font-bold cursor-pointer"
                        style={{
                          borderColor:
                            bookingPaymentMethod === "CARD"
                              ? theme.accentColor
                              : palette.borderSubtle,
                          backgroundColor:
                            bookingPaymentMethod === "CARD"
                              ? theme.accentColor
                              : "transparent",
                          color:
                            bookingPaymentMethod === "CARD"
                              ? "#FFFFFF"
                              : palette.textPrimary,
                        }}
                      >
                        💳 Debit / Credit Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingPaymentMethod("BANK_TRANSFER")}
                        className="py-2 px-3 rounded-lg border text-xs font-bold cursor-pointer"
                        style={{
                          borderColor:
                            bookingPaymentMethod === "BANK_TRANSFER"
                              ? theme.accentColor
                              : palette.borderSubtle,
                          backgroundColor:
                            bookingPaymentMethod === "BANK_TRANSFER"
                              ? theme.accentColor
                              : "transparent",
                          color:
                            bookingPaymentMethod === "BANK_TRANSFER"
                              ? "#FFFFFF"
                              : palette.textPrimary,
                        }}
                      >
                        🏦 Bank Transfer
                      </button>
                    </div>
                    <div className="text-xs space-y-1 pt-1 border-t" style={{ borderColor: palette.borderSubtle }}>
                      <div className="flex justify-between">
                        <span style={{ color: palette.textMuted }}>Order Total ({bookingQty}×):</span>
                        <strong>₦{bookingAwaitingPayment.totalAmountNaira.toLocaleString()}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: palette.textMuted }}>
                          Due Now ({bookingAwaitingPayment.depositPercent}%):
                        </span>
                        <strong style={{ color: theme.accentColor }}>
                          ₦{bookingAwaitingPayment.depositAmountNaira.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                    <StorefrontButton
                      theme={theme}
                      variant="solid"
                      size="md"
                      type="button"
                      disabled={bookingSubmitting}
                      onClick={handlePayBookingDeposit}
                      className="w-full"
                    >
                      {bookingSubmitting
                        ? "Validating Payment…"
                        : `Pay ₦${bookingAwaitingPayment.depositAmountNaira.toLocaleString()} & Validate Booking →`}
                    </StorefrontButton>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitBooking}
                    noValidate
                    className="p-4 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: palette.sectionAltBg,
                      borderColor: palette.borderSubtle,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider">
                        📅 Book in Advance
                      </span>
                      <button
                        type="button"
                        onClick={() => setBookingMode(false)}
                        className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="text-[11px]" style={{ color: palette.textSecondary }}>
                      MOQ: <strong>{bookingMoq}</strong> · Deposit:{" "}
                      <strong>{bookingDepositPct}%</strong> · Lead time:{" "}
                      <strong>{bookingLeadDays} days</strong>
                    </p>
                    {bookingError && (
                      <div className="p-2 rounded-lg bg-red-500/10 text-red-600 text-xs font-semibold">
                        {bookingError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Your Full Name *"
                        value={bookingName}
                        onChange={(e) => setBookingName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                        style={{ borderColor: palette.borderSubtle }}
                      />
                      <input
                        type="tel"
                        required
                        placeholder="WhatsApp Phone *"
                        value={bookingPhone}
                        onChange={(e) => setBookingPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                        style={{ borderColor: palette.borderSubtle }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1 opacity-70">
                          Quantity (Min {bookingMoq})
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={bookingQtyInput}
                          onChange={(e) => {
                            setBookingQtyInput(e.target.value.replace(/\D/g, ""));
                            setBookingError("");
                          }}
                          placeholder={`Min ${bookingMoq}`}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border bg-transparent"
                          style={{ borderColor: palette.borderSubtle }}
                        />
                        {bookingQtyInput !== "" && bookingQty < bookingMoq && (
                          <p className="text-[10px] font-bold text-red-600 mt-1">
                            Minimum required is {bookingMoq} units.
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1 opacity-70">
                          Target Delivery
                        </label>
                        <input
                          type="date"
                          min={earliestDeliveryDate}
                          required
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border bg-transparent"
                          style={{ borderColor: palette.borderSubtle }}
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Business / Organization (Optional)"
                      value={bookingOrg}
                      onChange={(e) => setBookingOrg(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                      style={{ borderColor: palette.borderSubtle }}
                    />
                    <input
                      type="text"
                      placeholder="Special instructions or customization notes (Optional)"
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                      style={{ borderColor: palette.borderSubtle }}
                    />
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span style={{ color: palette.textMuted }}>
                        Required Deposit ({bookingDepositPct}%):
                      </span>
                      <strong style={{ color: theme.accentColor }}>
                        ₦{Math.round((unitPriceNaira * bookingQty * bookingDepositPct) / 100).toLocaleString()}{" "}
                        <span className="font-normal opacity-70">
                          / ₦{(unitPriceNaira * bookingQty).toLocaleString()}
                        </span>
                      </strong>
                    </div>
                    <StorefrontButton
                      theme={theme}
                      variant="solid"
                      size="md"
                      type="submit"
                      disabled={bookingSubmitting}
                      className="w-full"
                    >
                      {bookingSubmitting ? "Submitting Booking…" : "Confirm Advance Booking →"}
                    </StorefrontButton>
                  </form>
                )
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <StorefrontButton
                      theme={theme}
                      variant="outline"
                      size="lg"
                      disabled={isOutOfStock}
                      onClick={() => {
                        onAddToCart({
                          product,
                          variant: selectedVariant,
                          selectedColor,
                          quantity,
                        });
                        onClose();
                      }}
                    >
                      Add to Bag
                    </StorefrontButton>

                    <StorefrontButton
                      theme={theme}
                      variant="solid"
                      size="lg"
                      disabled={isOutOfStock}
                      onClick={() => {
                        onBuyNow({
                          product,
                          variant: selectedVariant,
                          selectedColor,
                          quantity,
                        });
                        onClose();
                      }}
                    >
                      {isOutOfStock ? "Sold Out" : "Buy It Now →"}
                    </StorefrontButton>
                  </div>

                  {isBookableProduct && (
                    <button
                      type="button"
                      onClick={() => {
                        setBookingQtyInput(String(Math.max(bookingMoq, quantity)));
                        setBookingMode(true);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 cursor-pointer"
                      style={{
                        borderColor: theme.accentColor,
                        color: theme.accentColor,
                        backgroundColor: palette.sectionAltBg,
                      }}
                    >
                      <span>📅 Book in Advance</span>
                      <span className="opacity-75 font-semibold">
                        (MOQ {bookingMoq} · {bookingDepositPct}% Deposit)
                      </span>
                    </button>
                  )}

                  {vendorSlug && (
                    <a
                      href={`/${encodeURIComponent(vendorSlug)}/product/${encodeURIComponent(product.skuCode)}`}
                      className="block text-center text-[11px] font-bold underline opacity-75 hover:opacity-100 pt-1"
                      style={{ color: palette.textSecondary }}
                    >
                      View Full Product Page, Bundles &amp; Related Items →
                    </a>
                  )}
                </>
              )}
            </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. SLIDE-OVER SHOPPING BAG DRAWER (Leads cleanly into Standard Web Checkout)
// ---------------------------------------------------------------------------

export function StorefrontShoppingBagDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  theme,
  businessName,
}: {
  isOpen: boolean;
  onClose: () => void;
  cart: StorefrontCartItem[];
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onProceedToCheckout: () => void;
  theme: StorefrontThemeTokens;
  businessName: string;
}) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);

  const subtotalNaira = useMemo(() => {
    return cart.reduce((sum, item) => {
      const unit = item.variant ? item.variant.priceNaira : item.product.basePriceNaira;
      return sum + unit * item.quantity;
    }, 0);
  }, [cart]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full overflow-y-auto shadow-2xl flex flex-col justify-between p-6"
        style={{
          backgroundColor: palette.cardSurfaceBg,
          color: palette.textPrimary,
        }}
      >
        <div>
          <div
            className="flex items-center justify-between pb-4 mb-5 border-b"
            style={{ borderColor: palette.borderSubtle }}
          >
            <div>
              <h2 className="text-lg font-extrabold" style={headingFont}>
                Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
              </h2>
              <p className="text-xs" style={{ color: palette.textMuted }}>
                {businessName} · Free 15-minute stock lock at checkout
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-75 cursor-pointer"
              style={{ backgroundColor: palette.sectionAltBg }}
            >
              ✕
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div
                className="w-14 h-14 mx-auto rounded-full flex items-center justify-center"
                style={{ backgroundColor: palette.sectionAltBg }}
              >
                <svg className="w-6 h-6 opacity-50" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <p className="text-base font-bold">Your shopping bag is empty</p>
              <p className="text-xs max-w-xs mx-auto" style={{ color: palette.textMuted }}>
                Browse the catalog and add items to your bag to proceed to checkout.
              </p>
              <StorefrontButton theme={theme} variant="solid" size="sm" onClick={onClose}>
                Continue Shopping
              </StorefrontButton>
            </div>
          ) : (
            <div className="space-y-3.5">
              {cart.map((item, idx) => {
                const unit = item.variant ? item.variant.priceNaira : item.product.basePriceNaira;
                return (
                  <div
                    key={`${item.product.id}-${item.variant?.id ?? "base"}-${idx}`}
                    className="flex items-center gap-3.5 p-3 rounded-xl border"
                    style={{
                      backgroundColor: palette.sectionAltBg,
                      borderColor: palette.borderSubtle,
                    }}
                  >
                    <img
                      src={
                        resolveStorefrontImageUrl(item.product.primaryImageUrl) ||
                        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80"
                      }
                      alt={item.product.name}
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold truncate">{item.product.name}</h4>
                      <p className="text-[11px]" style={{ color: palette.textMuted }}>
                        {item.variant ? item.variant.name : item.product.skuCode}
                        {item.selectedColor ? ` · ${item.selectedColor}` : ""}
                      </p>
                      <p className="text-xs font-extrabold mt-1">
                        ₦{(unit * item.quantity).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, -1)}
                        className="w-7 h-7 rounded-md border text-xs font-bold flex items-center justify-center cursor-pointer"
                        style={{ borderColor: palette.borderSubtle }}
                      >
                        −
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, 1)}
                        className="w-7 h-7 rounded-md border text-xs font-bold flex items-center justify-center cursor-pointer"
                        style={{ borderColor: palette.borderSubtle }}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        title="Remove item"
                        className="ml-1 text-xs opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div
            className="pt-5 mt-6 border-t space-y-4"
            style={{ borderColor: palette.borderSubtle }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: palette.textMuted }}>
                Subtotal
              </span>
              <span className="text-lg font-black">₦{subtotalNaira.toLocaleString()}</span>
            </div>
            <p className="text-[11px]" style={{ color: palette.textMuted }}>
              Shipping fee and discount codes are calculated at checkout.
            </p>
            <StorefrontButton
              theme={theme}
              variant="solid"
              size="lg"
              fullWidth
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
            >
              Proceed to Checkout →
            </StorefrontButton>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-xs font-semibold text-center hover:underline cursor-pointer"
              style={{ color: palette.textSecondary }}
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. FULL STANDARD E-COMMERCE WEB CHECKOUT PAGE
//    Supports Card Checkout (Visa / Mastercard / Verve) + Instant Bank Transfer
//    + Discount Codes + Shipping Zone Selection + Instant On-Site Order Receipt
// ---------------------------------------------------------------------------

export function StorefrontStandardCheckoutPage({
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onContinueShopping,
  shippingZones,
  discounts,
  products = [],
  marketing,
  onAddToCart,
  theme,
  vendorSlug,
  businessName,
  apiBaseUrl = "",
  onOrderCompleted,
}: {
  cart: StorefrontCartItem[];
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onContinueShopping: () => void;
  shippingZones: StorefrontShippingZone[];
  discounts: StorefrontDiscount[];
  products?: StorefrontProduct[];
  marketing?: PublicStorefrontMarketingConfig;
  onAddToCart?: (item: StorefrontCartItem) => void;
  theme: StorefrontThemeTokens;
  vendorSlug: string;
  businessName: string;
  apiBaseUrl?: string;
  onOrderCompleted?: () => void;
}) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    shippingZones[0]?.id ?? ""
  );
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<StorefrontDiscount | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Customer & Shipping Form
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerState, setBuyerState] = useState("Lagos");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("Lagos");
  const [deliveryLandmark, setDeliveryLandmark] = useState("");

  // Optional: Ship to a different location/recipient
  const [shipToDifferentAddress, setShipToDifferentAddress] = useState(false);
  const [altRecipientName, setAltRecipientName] = useState("");
  const [altRecipientPhone, setAltRecipientPhone] = useState("");
  const [altState, setAltState] = useState("Lagos");
  const [altCity, setAltCity] = useState("");
  const [altAddress, setAltAddress] = useState("");
  const [altLandmark, setAltLandmark] = useState("");

  // Payment Method ("CARD" | "BANK_TRANSFER")
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "BANK_TRANSFER">("CARD");
  const [cardNumber, setCardNumber] = useState("5399 •••• •••• 8821");
  const [cardExpiry, setCardExpiry] = useState("09/28");
  const [cardCvv, setCardCvv] = useState("842");

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdReceipt, setCreatedReceipt] = useState<StorefrontOrderReceipt | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  const NIGERIAN_STATES = [
    "Lagos", "Abuja (FCT)", "Rivers", "Oyo", "Kano", "Ogun", "Enugu", "Anambra",
    "Delta", "Kaduna", "Edo", "Ondo", "Osun", "Kwara", "Akwa Ibom", "Cross River",
    "Imo", "Abia", "Ekiti", "Plateau", "Borno", "Benue", "Kogi", "Niger",
    "Sokoto", "Katsina", "Bauchi", "Adamawa", "Bayelsa", "Ebonyi", "Gombe",
    "Jigawa", "Kebbi", "Nasarawa", "Taraba", "Yobe", "Zamfara",
  ];

  // Validate delivery state against the vendor's active shipping zones
  const targetShippingState = (shipToDifferentAddress ? altState : buyerState).trim();
  const matchedZonesForState = useMemo(() => {
    if (!shippingZones || shippingZones.length === 0) return [];
    const needle = targetShippingState.toLowerCase();
    const stateCore = needle.replace(/\s*\(fct\)/i, "").trim();
    return shippingZones.filter((z) => {
      const zn = z.name.toLowerCase();
      if (
        zn.includes("nationwide") ||
        zn.includes("all states") ||
        zn.includes("interstate") ||
        zn.includes("outside lagos") ||
        zn.includes("other states") ||
        zn.includes("nigeria") ||
        zn.includes("standard delivery")
      ) {
        return true;
      }
      if (stateCore && zn.includes(stateCore)) return true;
      if (stateCore === "abuja" && zn.includes("fct")) return true;
      return false;
    });
  }, [shippingZones, targetShippingState]);

  const isLocationCovered =
    shippingZones.length === 0 || matchedZonesForState.length > 0;

  const activeZone =
    matchedZonesForState.find((z) => z.id === selectedZoneId) ??
    matchedZonesForState[0] ??
    shippingZones.find((z) => z.id === selectedZoneId) ??
    shippingZones[0];

  const subtotalNaira = useMemo(() => {
    return cart.reduce((sum, item) => {
      const unit = item.variant ? item.variant.priceNaira : item.product.basePriceNaira;
      return sum + unit * item.quantity;
    }, 0);
  }, [cart]);

  const discountNaira = useMemo(() => {
    if (!appliedDiscount) return 0;
    if (appliedDiscount.type === "PERCENTAGE") {
      const pct = Number(appliedDiscount.value) / 10000;
      return Math.round(subtotalNaira * pct);
    }
    return Math.min(subtotalNaira, Math.round(Number(appliedDiscount.value) / 100));
  }, [appliedDiscount, subtotalNaira]);

  // Automatic CartFlows-style Funnel Savings (Combos, Auto Quantity Rules, Upsells)
  const funnelDiscount = useMemo(() => {
    if (!marketing || cart.length === 0 || subtotalNaira <= 0) {
      return { amountNaira: 0, label: null as string | null };
    }
    let bestAmount = 0;
    let bestLabel: string | null = null;
    const cartSkuSet = new Set(cart.map((c) => c.product.skuCode.toUpperCase()));

    for (const combo of marketing.combos || []) {
      if (!combo.active || combo.productSkus.length < 2) continue;
      if (!combo.productSkus.every((s) => cartSkuSet.has(s.toUpperCase()))) continue;
      const setUpper = new Set(combo.productSkus.map((s) => s.toUpperCase()));
      const bundleSub = cart
        .filter((c) => setUpper.has(c.product.skuCode.toUpperCase()))
        .reduce((s, c) => s + (c.variant ? c.variant.priceNaira : c.product.basePriceNaira), 0);
      const disc = Math.round((bundleSub * combo.discountPercent) / 100);
      if (disc > bestAmount) {
        bestAmount = disc;
        bestLabel = `Bundle: ${combo.title} (${combo.discountPercent}% off)`;
      }
    }

    for (const rule of marketing.quantityDiscounts || []) {
      if (!rule.active) continue;
      const matching = rule.category
        ? cart.filter(
            (c) => (c.product.category || "").toLowerCase() === rule.category!.toLowerCase()
          )
        : cart;
      const units = matching.reduce((s, c) => s + c.quantity, 0);
      if (units < rule.minQuantity) continue;
      const sub = matching.reduce(
        (s, c) => s + (c.variant ? c.variant.priceNaira : c.product.basePriceNaira) * c.quantity,
        0
      );
      const disc = Math.round((sub * rule.discountPercent) / 100);
      if (disc > bestAmount) {
        bestAmount = disc;
        bestLabel = `${rule.name} (${rule.discountPercent}% auto discount)`;
      }
    }

    if (cart.length >= 2) {
      for (const upsell of marketing.upsells || []) {
        if (!upsell.active || upsell.offerDiscountPercent <= 0) continue;
        const target = cart.find(
          (c) => c.product.skuCode.toUpperCase() === upsell.upsellProductSku.toUpperCase()
        );
        if (!target) continue;
        const triggerOk =
          upsell.triggerProductSkus.length === 0 ||
          upsell.triggerProductSkus.some((t) => cartSkuSet.has(t.toUpperCase()));
        if (!triggerOk) continue;
        const unit = target.variant ? target.variant.priceNaira : target.product.basePriceNaira;
        const disc = Math.round((unit * upsell.offerDiscountPercent) / 100);
        if (disc > bestAmount) {
          bestAmount = disc;
          bestLabel = `Add-On: ${upsell.title} (${upsell.offerDiscountPercent}% off)`;
        }
      }
    }

    return { amountNaira: Math.min(subtotalNaira, bestAmount), label: bestLabel };
  }, [cart, marketing, subtotalNaira]);

  const checkoutOrderBumps = useMemo(() => {
    if (!marketing?.upsells || products.length === 0) return [];
    const cartSkuSet = new Set(cart.map((c) => c.product.skuCode.toUpperCase()));
    return marketing.upsells
      .filter(
        (u) =>
          u.active &&
          !cartSkuSet.has(u.upsellProductSku.toUpperCase()) &&
          (u.triggerProductSkus.length === 0 ||
            u.triggerProductSkus.some((t) => cartSkuSet.has(t.toUpperCase())))
      )
      .map((u) => ({
        upsell: u,
        product: products.find(
          (p) => p.skuCode.toUpperCase() === u.upsellProductSku.toUpperCase()
        ),
      }))
      .filter((x): x is { upsell: NonNullable<typeof x.upsell>; product: StorefrontProduct } =>
        Boolean(x.product && x.product.availableStock > 0)
      )
      .slice(0, 2);
  }, [cart, marketing?.upsells, products]);

  const combinedDiscountNaira = Math.min(subtotalNaira, discountNaira + funnelDiscount.amountNaira);
  const shippingFeeNaira = activeZone ? activeZone.feeNaira : 0;
  const totalNaira = Math.max(0, subtotalNaira - combinedDiscountNaira) + shippingFeeNaira;

  const handleApplyPromo = () => {
    setPromoError(null);
    const clean = promoCodeInput.trim().toUpperCase();
    if (!clean) return;
    const found = discounts.find((d) => d.isActive && d.code.toUpperCase() === clean);
    if (!found) {
      setPromoError(`Promo code "${clean}" is not valid or has expired.`);
      return;
    }
    setAppliedDiscount(found);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (!buyerName.trim() || !buyerPhone.trim()) {
      setCheckoutError("Please complete your full name and phone number.");
      return;
    }
    const finalStreet = shipToDifferentAddress ? altAddress.trim() : deliveryAddress.trim();
    const finalCity = shipToDifferentAddress ? altCity.trim() : deliveryCity.trim();
    const finalState = shipToDifferentAddress ? altState.trim() : buyerState.trim();
    const finalLandmark = shipToDifferentAddress ? altLandmark.trim() : deliveryLandmark.trim();

    if (!finalStreet) {
      setCheckoutError(
        shipToDifferentAddress
          ? "Please enter the alternate delivery street address."
          : "Please enter your delivery street address."
      );
      return;
    }
    if (shipToDifferentAddress && !altRecipientName.trim()) {
      setCheckoutError("Please enter the recipient's name for the alternate delivery address.");
      return;
    }
    if (!isLocationCovered) {
      const supportedList = shippingZones.map((z) => z.name).join(", ");
      setCheckoutError(
        `Sorry, ${businessName} does not currently ship to ${finalState}. Supported delivery areas: ${supportedList}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = `${apiBaseUrl}/api/v1/public/storefront/${encodeURIComponent(
        vendorSlug
      )}/checkout`;
      const formattedAddress = [
        shipToDifferentAddress && altRecipientName.trim()
          ? `Recipient: ${altRecipientName.trim()}${altRecipientPhone.trim() ? ` (${altRecipientPhone.trim()})` : ""}`
          : "",
        finalStreet,
        finalCity,
        finalState,
      ]
        .filter(Boolean)
        .join(", ");

      const sid =
        typeof window !== "undefined"
          ? window.localStorage.getItem("caterlog_shopper_sid") || undefined
          : undefined;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sid ? { "x-shopper-sid": sid } : {}),
        },
        body: JSON.stringify({
          sessionId: sid,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          shippingZoneId: activeZone?.id,
          shippingZoneName: activeZone?.name,
          discountCode: appliedDiscount?.code,
          utmCampaign:
            typeof window !== "undefined"
              ? window.sessionStorage.getItem(`caterlog_utm_active_${vendorSlug}`) || undefined
              : undefined,
          deliveryAddress: formattedAddress,
          deliveryLandmark: finalLandmark || undefined,
          alternatePhone:
            shipToDifferentAddress && altRecipientPhone.trim()
              ? altRecipientPhone.trim()
              : undefined,
          items: cart.map((it) => ({
            productId: it.product.id,
            productSku: it.product.skuCode,
            variantId: it.variant?.id,
            variantSku: it.variant?.sku,
            quantity: it.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Could not place order.");
      }

      let finalReceipt: StorefrontOrderReceipt = data.receipt;

      // If buyer selected Card checkout, complete slug-scoped payment verification immediately
      if (paymentMethod === "CARD" && finalReceipt && !finalReceipt.isPaid) {
        try {
          const payRes = await fetch(
            `${apiBaseUrl}/api/v1/public/storefront/${encodeURIComponent(
              vendorSlug
            )}/orders/${encodeURIComponent(finalReceipt.shortCode)}/pay`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                amountNaira: finalReceipt.totalAmountNaira,
                payerName: buyerName.trim(),
              }),
            }
          );
          if (payRes.ok) {
            const payData = await payRes.json();
            if (payData?.receipt) {
              finalReceipt = payData.receipt;
            }
          }
        } catch {
          // Fallback to pending receipt if live gateway requires transfer
        }
      }

      setCreatedReceipt(finalReceipt);
      onClearCart();
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        const bc = new BroadcastChannel("caterlog_realtime_sync");
        bc.postMessage({
          type: "ORDER_CREATED",
          slug: vendorSlug,
          shortCode: finalReceipt?.shortCode,
        });
        bc.close();
      }
      onOrderCompleted?.();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyBankTransfer = async () => {
    if (!createdReceipt) return;
    setVerifyingPayment(true);
    try {
      await fetch(`${apiBaseUrl}/api/v1/simulate/monnify-transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderShortCode: createdReceipt.shortCode,
          amountNaira: createdReceipt.totalAmountNaira,
          payerName: createdReceipt.customerName,
        }),
      });
      const refreshed = await fetch(
        `${apiBaseUrl}/api/v1/public/orders/${encodeURIComponent(createdReceipt.shortCode)}`
      );
      if (refreshed.ok) {
        const refreshedData = await refreshed.json();
        if (refreshedData?.receipt) {
          setCreatedReceipt(refreshedData.receipt);
          if (typeof window !== "undefined" && "BroadcastChannel" in window) {
            const bc = new BroadcastChannel("caterlog_realtime_sync");
            bc.postMessage({ type: "ORDER_PAID", shortCode: refreshedData.receipt.shortCode });
            bc.close();
          }
          onOrderCompleted?.();
        }
      }
    } finally {
      setVerifyingPayment(false);
    }
  };

  // ---------------------------------------------------------------------------
  // STATE A: ORDER CONFIRMED / VIRTUAL ACCOUNT PAYMENT SCREEN
  // ---------------------------------------------------------------------------
  if (createdReceipt) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-12">
        <div
          className={`p-6 sm:p-10 border ${cardRadius} shadow-lg space-y-6`}
          style={{
            backgroundColor: palette.cardSurfaceBg,
            borderColor: palette.borderSubtle,
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b" style={{ borderColor: palette.borderSubtle }}>
            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider mb-2 ${
                  createdReceipt.isPaid
                    ? "bg-emerald-500/15 text-emerald-700"
                    : "bg-amber-500/15 text-amber-700"
                }`}
              >
                {createdReceipt.isPaid
                  ? "✓ Payment Confirmed · Order Processing"
                  : "⏳ Awaiting Bank Transfer · Stock Reserved"}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold" style={headingFont}>
                Order #{createdReceipt.shortCode}
              </h1>
              <p className="text-xs mt-1" style={{ color: palette.textMuted }}>
                Thank you, {createdReceipt.customerName}! Your order with {businessName} is registered.
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-wider" style={{ color: palette.textMuted }}>
                Total Amount
              </p>
              <p className="text-2xl sm:text-3xl font-black" style={{ color: theme.accentColor }}>
                {createdReceipt.totalAmountFormatted}
              </p>
            </div>
          </div>

          {/* Bank Transfer Virtual Account Instructions if not yet paid */}
          {!createdReceipt.isPaid && (
            <div
              className="p-6 rounded-2xl border space-y-4"
              style={{
                backgroundColor: palette.sectionAltBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: palette.textMuted }}>
                    Transfer Exact Amount To Dedicated Virtual Account
                  </p>
                  <p className="text-sm font-bold mt-1">{createdReceipt.bankName}</p>
                  <p className="text-xs" style={{ color: palette.textSecondary }}>
                    Account Name: <span className="font-semibold">{createdReceipt.accountName}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="text-2xl sm:text-3xl font-mono font-black tracking-wider"
                    style={{ color: theme.accentColor }}
                  >
                    {createdReceipt.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== "undefined" && navigator.clipboard) {
                        void navigator.clipboard.writeText(createdReceipt.accountNumber);
                        setCopiedAccount(true);
                        setTimeout(() => setCopiedAccount(false), 2000);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    {copiedAccount ? "✓ Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <StorefrontButton
                theme={theme}
                variant="solid"
                size="lg"
                fullWidth
                disabled={verifyingPayment}
                onClick={handleVerifyBankTransfer}
              >
                {verifyingPayment
                  ? "Verifying Transfer..."
                  : "I Have Sent the Transfer — Confirm Payment Now"}
              </StorefrontButton>
            </div>
          )}

          {/* Delivery & Order Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div
              className="p-4 rounded-xl border space-y-1.5"
              style={{
                backgroundColor: palette.sectionAltBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <h3 className="font-extrabold uppercase tracking-wider mb-2">
                Shipping Details
              </h3>
              <p>
                <span style={{ color: palette.textMuted }}>Recipient:</span>{" "}
                <span className="font-semibold">{createdReceipt.customerName}</span>
              </p>
              <p>
                <span style={{ color: palette.textMuted }}>Phone:</span>{" "}
                <span className="font-semibold">{createdReceipt.customerPhone}</span>
              </p>
              <p>
                <span style={{ color: palette.textMuted }}>Address:</span>{" "}
                <span className="font-semibold">{createdReceipt.deliveryAddress || "Standard Delivery"}</span>
              </p>
              {createdReceipt.deliveryLandmark && (
                <p>
                  <span style={{ color: palette.textMuted }}>Landmark:</span>{" "}
                  <span className="font-semibold">{createdReceipt.deliveryLandmark}</span>
                </p>
              )}
              <p>
                <span style={{ color: palette.textMuted }}>Delivery Zone:</span>{" "}
                <span className="font-semibold">{createdReceipt.shippingZoneName}</span>
              </p>
            </div>

            <div
              className="p-4 rounded-xl border space-y-1.5"
              style={{
                backgroundColor: palette.sectionAltBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <h3 className="font-extrabold uppercase tracking-wider mb-2">
                Payment Breakdown
              </h3>
              <div className="flex justify-between">
                <span style={{ color: palette.textMuted }}>Items Subtotal</span>
                <span className="font-semibold">{createdReceipt.subtotalFormatted}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: palette.textMuted }}>Shipping Fee</span>
                <span className="font-semibold">{createdReceipt.shippingFeeFormatted}</span>
              </div>
              {createdReceipt.discountCode && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount ({createdReceipt.discountCode})</span>
                  <span className="font-semibold">−{createdReceipt.discountAmountFormatted}</span>
                </div>
              )}
              <div
                className="flex justify-between pt-2 border-t text-sm font-black"
                style={{ borderColor: palette.borderSubtle }}
              >
                <span>Total Paid</span>
                <span>{createdReceipt.amountPaidFormatted}</span>
              </div>
              <p className="text-[11px] pt-1 text-emerald-600 font-semibold">
                {createdReceipt.paymentStamp}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t" style={{ borderColor: palette.borderSubtle }}>
            <StorefrontButton
              theme={theme}
              variant="outline"
              size="md"
              onClick={() => {
                setCreatedReceipt(null);
                onContinueShopping();
              }}
            >
              ← Continue Shopping
            </StorefrontButton>

            <a
              href={`/track/${encodeURIComponent(createdReceipt.shortCode)}`}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.accentColor }}
            >
              View Full Live Courier Tracker (#{createdReceipt.shortCode}) →
            </a>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // STATE B: EMPTY CART ON CHECKOUT PAGE
  // ---------------------------------------------------------------------------
  if (cart.length === 0) {
    return (
      <section className="max-w-2xl mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold" style={headingFont}>
          Your Checkout Bag is Empty
        </h1>
        <p className="text-xs sm:text-sm" style={{ color: palette.textMuted }}>
          Add one or more products from the catalog to proceed to checkout.
        </p>
        <StorefrontButton theme={theme} variant="solid" size="lg" onClick={onContinueShopping}>
          Return to Catalog
        </StorefrontButton>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // STATE C: STANDARD TWO-COLUMN E-COMMERCE CHECKOUT FORM
  // ---------------------------------------------------------------------------
  return (
    <section className="max-w-7xl mx-auto px-3.5 @sm:px-6 @lg:px-8 py-8 @sm:py-12 @lg:py-14">
      <div className="mb-6 @sm:mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onContinueShopping}
            className="text-xs font-semibold hover:underline mb-1.5 inline-flex items-center gap-1 cursor-pointer"
            style={{ color: palette.textSecondary }}
          >
            ← Back to Shopping
          </button>
          <h1 className="text-2xl @sm:text-3xl @lg:text-4xl font-extrabold tracking-tight" style={headingFont}>
            Secure Checkout
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] @sm:text-xs font-bold bg-emerald-500/10 text-emerald-700">
          🔒 256-Bit Encrypted · Instant Stock Lock
        </span>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 @lg:grid-cols-12 gap-6 @lg:gap-8 items-start">
        {/* LEFT COLUMN (7 Cols): Contact, Shipping Address, Delivery Method & Payment Method */}
        <div className="@lg:col-span-7 space-y-5 @sm:space-y-6">
          {/* 1. Contact Information */}
          <div
            className={`p-4 @sm:p-6 border ${cardRadius} space-y-4`}
            style={{
              backgroundColor: palette.cardSurfaceBg,
              borderColor: palette.borderSubtle,
            }}
          >
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              1. Contact Information
            </h2>
            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-4">
              <div className="@sm:col-span-2">
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Chidinma Okafor"
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  Phone Number (For Rider Delivery) *
                </label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="e.g. 0803 123 4567"
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
            </div>
          </div>

          {/* 2. Shipping Address & Delivery Zone */}
          <div
            className={`p-4 @sm:p-6 border ${cardRadius} space-y-4`}
            style={{
              backgroundColor: palette.cardSurfaceBg,
              borderColor: palette.borderSubtle,
            }}
          >
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              2. Delivery Address & Shipping Method
            </h2>
            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-4">
              <div className="@sm:col-span-2">
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  Your Street Address *
                </label>
                <input
                  type="text"
                  required={!shipToDifferentAddress}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House number, street name, estate..."
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  State *
                </label>
                <select
                  value={buyerState}
                  onChange={(e) => {
                    setBuyerState(e.target.value);
                    setCheckoutError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st} className="text-gray-900">
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  City / Area *
                </label>
                <input
                  type="text"
                  required={!shipToDifferentAddress}
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  placeholder="e.g. Lekki, Ikeja, Wuse..."
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
              <div className="@sm:col-span-2">
                <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                  Nearest Landmark / Bus Stop
                </label>
                <input
                  type="text"
                  value={deliveryLandmark}
                  onChange={(e) => setDeliveryLandmark(e.target.value)}
                  placeholder="e.g. Opposite Ebeano Supermarket"
                  className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                  style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                />
              </div>
            </div>

            {/* Ship to a Different Location Toggle */}
            <div className="pt-2 border-t" style={{ borderColor: palette.borderSubtle }}>
              <label className="flex items-center gap-2.5 cursor-pointer select-none py-1">
                <input
                  type="checkbox"
                  checked={shipToDifferentAddress}
                  onChange={(e) => {
                    setShipToDifferentAddress(e.target.checked);
                    setCheckoutError(null);
                  }}
                  className="w-4 h-4 rounded border-gray-300 accent-emerald-600 cursor-pointer"
                />
                <span className="text-xs font-bold" style={{ color: palette.textPrimary }}>
                  Ship to a different address / recipient?
                </span>
              </label>

              {shipToDifferentAddress && (
                <div
                  className="mt-3 p-4 rounded-xl border grid grid-cols-1 @sm:grid-cols-2 gap-3.5"
                  style={{
                    borderColor: palette.borderSubtle,
                    backgroundColor: palette.sectionAltBg,
                  }}
                >
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Recipient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={altRecipientName}
                      onChange={(e) => setAltRecipientName(e.target.value)}
                      placeholder="e.g. Tunde Balogun"
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Recipient Phone Number
                    </label>
                    <input
                      type="tel"
                      value={altRecipientPhone}
                      onChange={(e) => setAltRecipientPhone(e.target.value)}
                      placeholder="e.g. 0809 555 0192"
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                  <div className="@sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Delivery Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={altAddress}
                      onChange={(e) => setAltAddress(e.target.value)}
                      placeholder="Recipient house number, street, estate..."
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Delivery State *
                    </label>
                    <select
                      value={altState}
                      onChange={(e) => {
                        setAltState(e.target.value);
                        setCheckoutError(null);
                      }}
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    >
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st} value={st} className="text-gray-900">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Delivery City / Area *
                    </label>
                    <input
                      type="text"
                      required
                      value={altCity}
                      onChange={(e) => setAltCity(e.target.value)}
                      placeholder="e.g. Gwarinpa, Victoria Island..."
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                  <div className="@sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1" style={{ color: palette.textSecondary }}>
                      Delivery Landmark
                    </label>
                    <input
                      type="text"
                      value={altLandmark}
                      onChange={(e) => setAltLandmark(e.target.value)}
                      placeholder="Nearest junction or estate gate..."
                      className="w-full px-3.5 py-2.5 text-xs @sm:text-sm rounded-xl border bg-transparent focus:outline-none"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Shipping Coverage Validation Warning */}
            {!isLocationCovered && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed">
                <p className="font-bold">
                  ⚠️ Delivery Unavailable for {targetShippingState}
                </p>
                <p className="mt-1">
                  {businessName} does not currently ship to <strong>{targetShippingState}</strong>.
                  Supported delivery areas:{" "}
                  <strong>{shippingZones.map((z) => z.name).join(", ")}</strong>. Please choose a
                  covered state or ship to an address within the vendor&apos;s coverage.
                </p>
              </div>
            )}

            {/* Shipping Zone Radio Cards */}
            <div className="pt-2">
              <label className="block text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: palette.textMuted }}>
                Select Delivery Zone
              </label>
              <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2.5">
                {shippingZones.map((zone) => {
                  const isSelected = activeZone?.id === zone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedZoneId(zone.id)}
                      className="p-3.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer"
                      style={{
                        borderColor: isSelected ? theme.accentColor : palette.borderSubtle,
                        backgroundColor: isSelected ? `${theme.accentColor}10` : palette.sectionAltBg,
                      }}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold truncate">{zone.name}</p>
                        <p className="text-[11px]" style={{ color: palette.textMuted }}>
                          Doorway Courier Delivery
                        </p>
                      </div>
                      <span className="text-xs font-extrabold shrink-0" style={{ color: theme.accentColor }}>
                        {zone.feeFormatted}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Payment Method Selection */}
          <div
            className={`p-4 @sm:p-6 border ${cardRadius} space-y-4`}
            style={{
              backgroundColor: palette.cardSurfaceBg,
              borderColor: palette.borderSubtle,
            }}
          >
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              3. Payment Method
            </h2>

            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("CARD")}
                className="p-4 rounded-xl border text-left transition-all cursor-pointer"
                style={{
                  borderColor: paymentMethod === "CARD" ? theme.accentColor : palette.borderSubtle,
                  backgroundColor:
                    paymentMethod === "CARD" ? `${theme.accentColor}10` : palette.sectionAltBg,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-extrabold">Debit / Credit Card</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-xs bg-emerald-500/15 text-emerald-700">
                    Instant
                  </span>
                </div>
                <p className="text-[11px]" style={{ color: palette.textMuted }}>
                  Visa · Mastercard · Verve
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("BANK_TRANSFER")}
                className="p-4 rounded-xl border text-left transition-all cursor-pointer"
                style={{
                  borderColor:
                    paymentMethod === "BANK_TRANSFER" ? theme.accentColor : palette.borderSubtle,
                  backgroundColor:
                    paymentMethod === "BANK_TRANSFER"
                      ? `${theme.accentColor}10`
                      : palette.sectionAltBg,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-extrabold">Bank Transfer</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-xs bg-blue-500/15 text-blue-700">
                    Virtual Account
                  </span>
                </div>
                <p className="text-[11px]" style={{ color: palette.textMuted }}>
                  Dedicated 10-digit NUBAN account
                </p>
              </button>
            </div>

            {paymentMethod === "CARD" && (
              <div
                className="p-4 rounded-xl border space-y-3 mt-3"
                style={{
                  backgroundColor: palette.sectionAltBg,
                  borderColor: palette.borderSubtle,
                }}
              >
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: palette.textMuted }}>
                    Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="0000 0000 0000 0000"
                    className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border bg-transparent"
                    style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: palette.textMuted }}>
                      Expiry Date
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border bg-transparent"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: palette.textMuted }}>
                      CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border bg-transparent"
                      style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (5 Cols): Order Summary, Promo Code & Place Order Button */}
        <div
          className={`@lg:col-span-5 p-4 @sm:p-6 border ${cardRadius} space-y-5 @lg:sticky @lg:top-24`}
          style={{
            backgroundColor: palette.cardSurfaceBg,
            borderColor: palette.borderSubtle,
          }}
        >
          <h2 className="text-sm font-extrabold uppercase tracking-wider">
            Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} Items)
          </h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cart.map((item, idx) => {
              const unit = item.variant ? item.variant.priceNaira : item.product.basePriceNaira;
              return (
                <div
                  key={`chk-${item.product.id}-${idx}`}
                  className="flex items-center gap-3 pb-3 border-b"
                  style={{ borderColor: palette.borderSubtle }}
                >
                  <img
                    src={
                      resolveStorefrontImageUrl(item.product.primaryImageUrl) ||
                      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80"
                    }
                    alt={item.product.name}
                    className="w-14 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold truncate">{item.product.name}</h4>
                    <p className="text-[11px]" style={{ color: palette.textMuted }}>
                      {item.variant ? item.variant.name : item.product.skuCode} · Qty {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-extrabold">
                      ₦{(unit * item.quantity).toLocaleString()}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, -1)}
                        className="w-5 h-5 rounded border text-[10px] font-bold cursor-pointer"
                        style={{ borderColor: palette.borderSubtle }}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, 1)}
                        className="w-5 h-5 rounded border text-[10px] font-bold cursor-pointer"
                        style={{ borderColor: palette.borderSubtle }}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        className="text-[10px] ml-1 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Discount Code Box */}
          <div>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                placeholder="Promo / Discount Code"
                className="flex-1 px-3.5 py-2 text-xs rounded-xl border bg-transparent focus:outline-none"
                style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
              />
              <StorefrontButton
                theme={theme}
                variant="outline"
                size="sm"
                onClick={handleApplyPromo}
              >
                Apply
              </StorefrontButton>
            </div>
            {promoError && <p className="text-[11px] text-red-500 mt-1">{promoError}</p>}
            {appliedDiscount && (
              <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                ✓ Discount {appliedDiscount.code} ({appliedDiscount.label}) applied!
              </p>
            )}
          </div>

          {/* Totals Breakdown */}
          <div
            className="p-4 rounded-xl border space-y-2 text-xs"
            style={{
              backgroundColor: palette.sectionAltBg,
              borderColor: palette.borderSubtle,
            }}
          >
            <div className="flex justify-between">
              <span style={{ color: palette.textMuted }}>Subtotal</span>
              <span className="font-semibold">₦{subtotalNaira.toLocaleString()}</span>
            </div>
            {discountNaira > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({appliedDiscount?.code})</span>
                <span className="font-semibold">−₦{discountNaira.toLocaleString()}</span>
              </div>
            )}
            {funnelDiscount.amountNaira > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>{funnelDiscount.label || "Automatic Funnel Savings"}</span>
                <span className="font-semibold">−₦{funnelDiscount.amountNaira.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span style={{ color: palette.textMuted }}>
                Shipping ({activeZone?.name ?? "Standard"})
              </span>
              <span className="font-semibold">₦{shippingFeeNaira.toLocaleString()}</span>
            </div>
            <div
              className="flex justify-between pt-2.5 border-t text-base font-black"
              style={{ borderColor: palette.borderSubtle }}
            >
              <span>Total</span>
              <span style={{ color: theme.accentColor }}>₦{totalNaira.toLocaleString()}</span>
            </div>
          </div>

          {/* CartFlows Checkout Order Bumps */}
          {checkoutOrderBumps.length > 0 && onAddToCart && (
            <div className="space-y-2">
              {checkoutOrderBumps.map(({ upsell, product }) => {
                const offerPrice = Math.round(
                  product.basePriceNaira * (1 - (upsell.offerDiscountPercent || 0) / 100)
                );
                return (
                  <div
                    key={upsell.id}
                    className="p-3.5 rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50/50 flex items-center gap-3"
                  >
                    <img
                      src={resolveStorefrontImageUrl(product.primaryImageUrl)}
                      alt={product.name}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="font-extrabold text-emerald-800 text-[10px] uppercase">
                        ⚡ {upsell.badgeText || "One-Time Order Bump"}
                      </div>
                      <div className="font-bold truncate">{upsell.title}</div>
                      <div>
                        {upsell.offerDiscountPercent > 0 && (
                          <span className="line-through opacity-50 mr-1.5">
                            ₦{product.basePriceNaira.toLocaleString()}
                          </span>
                        )}
                        <strong style={{ color: theme.accentColor }}>
                          ₦{offerPrice.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart({
                          product,
                          quantity: 1,
                        })
                      }
                      className="px-3 py-2 rounded-lg text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      + Add
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {checkoutError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-semibold">
              {checkoutError}
            </div>
          )}

          <StorefrontButton
            type="submit"
            theme={theme}
            variant="solid"
            size="lg"
            fullWidth
            disabled={submitting}
            className="py-4 text-sm font-extrabold shadow-md"
          >
            {submitting
              ? "Processing Secure Order..."
              : paymentMethod === "CARD"
                ? `Pay ₦${totalNaira.toLocaleString()} with Card →`
                : `Generate Virtual Account (₦${totalNaira.toLocaleString()}) →`}
          </StorefrontButton>

          <p className="text-[11px] text-center" style={{ color: palette.textMuted }}>
            Protected by Monnify Escrow · Automatic stock lock & instant receipt
          </p>
        </div>
      </form>
    </section>
  );
}
