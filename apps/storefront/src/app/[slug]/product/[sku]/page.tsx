"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  resolveStorefrontApiBase,
  resolveStorefrontImageUrl,
  parseVariantMatrix,
  StorefrontColorSwatches,
  type PublicStorefrontPayload,
  type StorefrontProduct,
  type StorefrontProductVariant,
} from "@caterlog/storefront-blocks";

async function fetchStorefrontWithFallback(relPath: string, init?: RequestInit): Promise<Response> {
  const apiHost = resolveStorefrontApiBase();
  const directUrl = `${apiHost}${relPath}`;
  try {
    const res = await fetch(directUrl, init);
    if (res.status === 404 && apiHost) {
      return await fetch(relPath, init);
    }
    return res;
  } catch {
    return await fetch(relPath, init);
  }
}

export default function SingleProductFunnelPage() {
  const params = useParams<{ slug: string; sku: string }>();
  const router = useRouter();
  const slug = params?.slug ? decodeURIComponent(params.slug) : "";
  const sku = params?.sku ? decodeURIComponent(params.sku) : "";

  const [payload, setPayload] = useState<PublicStorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<StorefrontProductVariant | undefined>(
    undefined
  );
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  // Payment-validated Advance Booking state
  const [bookingMode, setBookingMode] = useState(false);
  const [bookingQtyInput, setBookingQtyInput] = useState("10");
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingOrg, setBookingOrg] = useState("");
  const [bookingDate, setBookingDate] = useState("");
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
    if (!slug) return;
    setLoading(true);
    fetchStorefrontWithFallback(`/api/v1/public/storefront/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Storefront could not be loaded.");
        return (await res.json()) as PublicStorefrontPayload;
      })
      .then((data) => {
        setPayload(data);
        const found = data.products.find(
          (p) =>
            p.skuCode.trim().toUpperCase() === sku.trim().toUpperCase() ||
            p.id === sku
        );
        if (found) {
          const m = parseVariantMatrix(found);
          const initVar =
            found.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ?? found.variants?.[0];
          setSelectedVariant(initVar);
          setSelectedColor((initVar ? m.getVariantColor(initVar) : null) ?? m.colors[0]?.label ?? "");
          setSelectedSize((initVar ? m.getVariantSize(initVar) : null) ?? m.sizes[0] ?? "");
          const moq = Math.max(1, Number(found.customFields?.bookingMoq || 1));
          const leadDays = Math.max(1, Number(found.customFields?.bookingLeadTimeDays || 3));
          setBookingQtyInput(String(moq));
          setBookingDate(
            new Date(Date.now() + leadDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
          );
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Product not found."))
      .finally(() => setLoading(false));
  }, [slug, sku]);

  const product = useMemo(() => {
    if (!payload) return null;
    return (
      payload.products.find(
        (p) => p.skuCode.trim().toUpperCase() === sku.trim().toUpperCase() || p.id === sku
      ) ?? null
    );
  }, [payload, sku]);

  const matrix = useMemo(() => (product ? parseVariantMatrix(product) : null), [product]);

  const handleSelectColor = (colorLabel: string) => {
    setSelectedColor(colorLabel);
    if (!product?.variants?.length || !matrix) return;
    const matches = product.variants.filter(
      (v) => matrix.getVariantColor(v)?.toLowerCase() === colorLabel.toLowerCase()
    );
    if (matches.length > 0) {
      const exact = selectedSize
        ? matches.find(
            (v) =>
              matrix.getVariantSize(v)?.toLowerCase() === selectedSize.toLowerCase() &&
              (v.availableStock ?? v.stock) > 0
          )
        : undefined;
      const chosen = exact ?? matches.find((v) => (v.availableStock ?? v.stock) > 0) ?? matches[0]!;
      setSelectedVariant(chosen);
      const sz = matrix.getVariantSize(chosen);
      if (sz) setSelectedSize(sz);
    }
  };

  const handleSelectSize = (sizeLabel: string) => {
    setSelectedSize(sizeLabel);
    if (!product?.variants?.length || !matrix) return;
    const matches = product.variants.filter(
      (v) => matrix.getVariantSize(v)?.toLowerCase() === sizeLabel.toLowerCase()
    );
    if (matches.length > 0) {
      const exact = selectedColor
        ? matches.find(
            (v) =>
              matrix.getVariantColor(v)?.toLowerCase() === selectedColor.toLowerCase() &&
              (v.availableStock ?? v.stock) > 0
          )
        : undefined;
      const chosen = exact ?? matches.find((v) => (v.availableStock ?? v.stock) > 0) ?? matches[0]!;
      setSelectedVariant(chosen);
      const col = matrix.getVariantColor(chosen);
      if (col) setSelectedColor(col);
    }
  };

  const gallery = useMemo(() => {
    if (!product) return [];
    if (product.customFields?.galleryUrls) {
      try {
        const parsed = JSON.parse(product.customFields.galleryUrls);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((u) => resolveStorefrontImageUrl(String(u))).filter(Boolean);
        }
      } catch {}
    }
    return [
      resolveStorefrontImageUrl(product.primaryImageUrl) ||
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80",
    ];
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!payload || !product) return [];
    const sameCat = payload.products.filter(
      (p) =>
        p.id !== product.id &&
        p.category &&
        product.category &&
        p.category.toLowerCase() === product.category.toLowerCase()
    );
    const others = payload.products.filter(
      (p) => p.id !== product.id && !sameCat.some((s) => s.id === p.id)
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [payload, product]);

  const matchingCombos = useMemo(() => {
    if (!payload?.marketing?.combos || !product) return [];
    return payload.marketing.combos.filter(
      (c) =>
        c.active &&
        c.productSkus.some((s) => s.toUpperCase() === product.skuCode.toUpperCase())
    );
  }, [payload, product]);

  const matchingUpsells = useMemo(() => {
    if (!payload?.marketing?.upsells || !product) return [];
    return payload.marketing.upsells.filter(
      (u) =>
        u.active &&
        u.upsellProductSku.toUpperCase() !== product.skuCode.toUpperCase() &&
        (u.triggerProductSkus.length === 0 ||
          u.triggerProductSkus.some((s) => s.toUpperCase() === product.skuCode.toUpperCase()))
    );
  }, [payload, product]);

  const activeQtyDiscounts = useMemo(() => {
    if (!payload?.marketing?.quantityDiscounts || !product) return [];
    return payload.marketing.quantityDiscounts
      .filter(
        (q) =>
          q.active &&
          (!q.category ||
            q.category.toLowerCase() === (product.category || "").toLowerCase())
      )
      .sort((a, b) => a.minQuantity - b.minQuantity);
  }, [payload, product]);

  const addProductsToPersistentCart = (
    items: Array<{ product: StorefrontProduct; variant?: StorefrontProductVariant; color?: string; qty: number }>,
    redirectToCheckout = false
  ) => {
    if (!payload || typeof window === "undefined") return;
    const key = `caterlog_cart_${payload.vendor.slug || "store"}`;
    let existing: Array<{
      product: StorefrontProduct;
      variant?: StorefrontProductVariant;
      selectedColor?: string;
      quantity: number;
    }> = [];
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) existing = JSON.parse(raw);
    } catch {}

    for (const item of items) {
      const idx = existing.findIndex(
        (e) =>
          e.product.id === item.product.id &&
          (e.variant?.id || "") === (item.variant?.id || "")
      );
      if (idx >= 0) {
        existing[idx]!.quantity += item.qty;
      } else {
        existing.push({
          product: item.product,
          variant: item.variant,
          selectedColor: item.color,
          quantity: item.qty,
        });
      }
    }
    window.localStorage.setItem(key, JSON.stringify(existing));
    setToast("✓ Added to your shopping bag!");
    setTimeout(() => setToast(null), 3500);
    if (redirectToCheckout) {
      router.push(`/${encodeURIComponent(payload.vendor.slug)}?page=checkout`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-semibold text-slate-500">
        Loading product…
      </div>
    );
  }

  if (error || !payload || !product) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
          <div className="text-3xl">📦</div>
          <h1 className="text-lg font-black text-slate-900">Product Not Found</h1>
          <p className="text-xs text-slate-500">
            {error || "This product may have been removed or renamed."}
          </p>
          <Link
            href={`/${encodeURIComponent(slug)}`}
            className="inline-block px-5 py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold"
          >
            Browse Full Store →
          </Link>
        </div>
      </div>
    );
  }

  const accent = payload.storefrontConfig?.theme?.accentColor || "#0d5c3a";
  const unitPrice = selectedVariant ? selectedVariant.priceNaira : product.basePriceNaira;
  const availStock = selectedVariant
    ? (selectedVariant.availableStock ?? selectedVariant.stock)
    : product.availableStock;
  const bestMatchingQtyRule = [...activeQtyDiscounts]
    .reverse()
    .find((q) => quantity >= q.minQuantity);

  const planOrRoleUpper = String(
    payload.vendor.subscriptionPlanId || payload.vendor.role || "GROWTH"
  ).toUpperCase();
  const isBookableProduct =
    planOrRoleUpper !== "RESELLER" &&
    planOrRoleUpper !== "FREE" &&
    product.customFields?.isBookable === "true";
  const bookingMoq = Math.max(1, Number(product.customFields?.bookingMoq || 1));
  const bookingLeadDays = Math.max(1, Number(product.customFields?.bookingLeadTimeDays || 3));
  const bookingDepositPct = Math.min(
    100,
    Math.max(10, Number(product.customFields?.bookingDepositPercent || 50))
  );
  const bookingQty = Number(bookingQtyInput.replace(/\D/g, "")) || 0;
  const earliestDeliveryDate = new Date(Date.now() + bookingLeadDays * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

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
      const res = await fetchStorefrontWithFallback(
        `/api/v1/public/storefront/${encodeURIComponent(payload.vendor.slug)}/bookings`,
        {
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
              [selectedVariant ? `Variant: ${selectedVariant.name}` : "", bookingNotes.trim()]
                .filter(Boolean)
                .join(" · ") || "Advance Storefront Booking",
          }),
        }
      );
      const data = (await res.json()) as {
        error?: string;
        booking?: { reference?: string; targetDeliveryDate?: string };
        depositAmountNaira?: number;
        totalAmountNaira?: number;
        depositPercent?: number;
      };
      if (!res.ok) throw new Error(data.error || "Could not submit booking request.");
      const computedTotal = unitPrice * bookingQty;
      setBookingAwaitingPayment({
        bookingCode: data.booking?.reference || "BK-PENDING",
        depositAmountNaira:
          data.depositAmountNaira ?? Math.round((computedTotal * bookingDepositPct) / 100),
        totalAmountNaira: data.totalAmountNaira ?? computedTotal,
        depositPercent: data.depositPercent ?? bookingDepositPct,
        targetDeliveryDate:
          data.booking?.targetDeliveryDate || bookingDate || earliestDeliveryDate,
      });
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Could not submit booking.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handlePayBookingDeposit = async () => {
    if (!bookingAwaitingPayment) return;
    setBookingSubmitting(true);
    setBookingError("");
    try {
      const res = await fetchStorefrontWithFallback(
        `/api/v1/public/storefront/${encodeURIComponent(payload.vendor.slug)}/bookings/${encodeURIComponent(bookingAwaitingPayment.bookingCode)}/pay`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentMethod: bookingPaymentMethod,
            depositAmountNaira: bookingAwaitingPayment.depositAmountNaira,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not validate deposit payment.");
      setBookingSuccess(bookingAwaitingPayment);
      setBookingAwaitingPayment(null);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Payment validation failed.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Live Marketing Announcement Bar */}
      {payload.marketing?.announcementBar?.enabled && payload.marketing.announcementBar.text && (
        <div
          className="w-full px-4 py-2 text-center text-xs font-bold"
          style={{
            backgroundColor: payload.marketing.announcementBar.bgColor || accent,
            color: payload.marketing.announcementBar.textColor || "#ffffff",
          }}
        >
          {payload.marketing.announcementBar.text}
        </div>
      )}

      {/* Storefront Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href={`/${encodeURIComponent(payload.vendor.slug)}`}
            className="text-sm font-black tracking-tight text-slate-900 hover:opacity-75"
          >
            ← {payload.vendor.businessName}
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                setToast("✓ Direct product link copied!");
                setTimeout(() => setToast(null), 3000);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              🔗 Share Product
            </button>
            <Link
              href={`/${encodeURIComponent(payload.vendor.slug)}?page=checkout`}
              className="px-3.5 py-1.5 rounded-xl text-white text-xs font-bold"
              style={{ backgroundColor: accent }}
            >
              Go to Checkout →
            </Link>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
        {/* 1. HERO PRODUCT SHOWCASE */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          <div className="md:col-span-6 space-y-3">
            <div className="aspect-square rounded-3xl overflow-hidden bg-slate-100 border border-slate-100">
              <img
                src={gallery[activeImgIdx] || gallery[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImgIdx(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                      activeImgIdx === i ? "border-slate-900" : "border-transparent opacity-60"
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-6 flex flex-col justify-center space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider">
                  {product.category || "Featured"} · {product.skuCode}
                </span>
                <span
                  className={`text-xs font-bold ${
                    availStock > 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {availStock > 0 ? `${availStock} in stock` : "Sold Out"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black" style={{ color: accent }}>
                  ₦{unitPrice.toLocaleString()}
                </span>
                {bestMatchingQtyRule && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    ✓ {bestMatchingQtyRule.discountPercent}% Bulk Discount Unlocked!
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {product.description ||
                `Authentic ${product.name} from ${payload.vendor.businessName}. Instant stock reservation and tracked nationwide delivery.`}
            </p>

            {/* Automatic Quantity Discount Tiers */}
            {activeQtyDiscounts.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                  🏷️ Buy More, Save Automatically
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeQtyDiscounts.map((rule) => (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => setQuantity(Math.min(Math.max(1, availStock), rule.minQuantity))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        quantity >= rule.minQuantity
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      Buy {rule.minQuantity}+ → {rule.discountPercent}% Off
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color & Size Matrix Selectors */}
            {matrix?.useStructuredSelectors ? (
              <div className="space-y-3">
                {matrix.hasColorAxis && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Color: <span className="text-slate-900">{selectedColor}</span>
                    </div>
                    <StorefrontColorSwatches
                      swatches={matrix.colors}
                      selectedColor={selectedColor}
                      onSelectColor={handleSelectColor}
                      size="md"
                    />
                  </div>
                )}
                {matrix.hasSizeAxis && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Size: <span className="text-slate-900">{selectedSize}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matrix.sizes.map((sz) => {
                        const isSelected = selectedSize.toLowerCase() === sz.toLowerCase();
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => handleSelectSize(sz)}
                            className="min-w-[44px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                            style={{
                              borderColor: isSelected ? accent : "#e2e8f0",
                              backgroundColor: isSelected ? accent : "#ffffff",
                              color: isSelected ? "#ffffff" : "#0f172a",
                            }}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              product.variants &&
              product.variants.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Select Option
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const selected = selectedVariant?.id === v.id;
                      const vAvail = (v.availableStock ?? v.stock) > 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={!vAvail}
                          onClick={() => setSelectedVariant(v)}
                          className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-35"
                          style={{
                            borderColor: selected ? accent : "#e2e8f0",
                            backgroundColor: selected ? accent : "#ffffff",
                            color: selected ? "#ffffff" : "#0f172a",
                          }}
                        >
                          {v.name} · ₦{v.priceNaira.toLocaleString()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            )}

            {/* Quantity + Primary CTAs or Advance Booking */}
            {bookingMode ? (
              bookingSuccess ? (
                <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50 space-y-2 text-xs">
                  <div className="font-extrabold text-emerald-800">
                    ✓ Deposit Paid &amp; Booking Validated ({bookingSuccess.bookingCode})
                  </div>
                  <p className="text-slate-700">
                    Reserved <strong>{bookingQty}× {product.name}</strong> for{" "}
                    <strong>{bookingSuccess.targetDeliveryDate}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingMode(false);
                      setBookingSuccess(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : bookingAwaitingPayment ? (
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                  <div className="font-extrabold text-slate-900">
                    💳 Pay {bookingAwaitingPayment.depositPercent}% Deposit (₦
                    {bookingAwaitingPayment.depositAmountNaira.toLocaleString()}) to Validate Booking
                  </div>
                  {bookingError && <div className="text-rose-600 font-bold">{bookingError}</div>}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBookingPaymentMethod("CARD")}
                      className="py-2 rounded-xl border font-bold cursor-pointer"
                      style={{
                        borderColor: bookingPaymentMethod === "CARD" ? accent : "#e2e8f0",
                        backgroundColor: bookingPaymentMethod === "CARD" ? accent : "#fff",
                        color: bookingPaymentMethod === "CARD" ? "#fff" : "#0f172a",
                      }}
                    >
                      💳 Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingPaymentMethod("BANK_TRANSFER")}
                      className="py-2 rounded-xl border font-bold cursor-pointer"
                      style={{
                        borderColor: bookingPaymentMethod === "BANK_TRANSFER" ? accent : "#e2e8f0",
                        backgroundColor: bookingPaymentMethod === "BANK_TRANSFER" ? accent : "#fff",
                        color: bookingPaymentMethod === "BANK_TRANSFER" ? "#fff" : "#0f172a",
                      }}
                    >
                      🏦 Bank Transfer
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={bookingSubmitting}
                    onClick={handlePayBookingDeposit}
                    className="w-full py-2.5 rounded-xl text-white font-extrabold cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    {bookingSubmitting
                      ? "Validating…"
                      : `Pay ₦${bookingAwaitingPayment.depositAmountNaira.toLocaleString()} & Confirm Booking →`}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitBooking}
                  noValidate
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold">
                      📅 Book in Advance (MOQ {bookingMoq} · {bookingDepositPct}% Deposit)
                    </span>
                    <button
                      type="button"
                      onClick={() => setBookingMode(false)}
                      className="text-slate-500 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  {bookingError && <div className="text-rose-600 font-bold">{bookingError}</div>}
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Full Name *"
                      value={bookingName}
                      onChange={(e) => setBookingName(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="WhatsApp Phone *"
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={bookingQtyInput}
                        onChange={(e) => {
                          setBookingQtyInput(e.target.value.replace(/\D/g, ""));
                          setBookingError("");
                        }}
                        placeholder={`Qty (Min ${bookingMoq})`}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                      {bookingQtyInput !== "" && bookingQty < bookingMoq && (
                        <p className="text-[10px] font-bold text-rose-600 mt-1">
                          Min {bookingMoq} units required
                        </p>
                      )}
                    </div>
                    <input
                      type="date"
                      min={earliestDeliveryDate}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Business / Organization (Optional)"
                    value={bookingOrg}
                    onChange={(e) => setBookingOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Notes (colors, packaging...)"
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="w-full py-2.5 rounded-xl text-white font-extrabold cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    {bookingSubmitting ? "Reserving…" : "Proceed to Deposit Payment →"}
                  </button>
                </form>
              )
            ) : (
              <div className="space-y-2.5 pt-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-3.5 py-2.5 text-sm font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-4 py-2.5 text-sm font-black">{quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(Math.max(1, availStock), q + 1))
                      }
                      className="px-3.5 py-2.5 text-sm font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={availStock <= 0}
                    onClick={() =>
                      addProductsToPersistentCart(
                        [{ product, variant: selectedVariant, color: selectedColor, qty: quantity }],
                        false
                      )
                    }
                    className="flex-1 min-w-[140px] py-3 px-5 rounded-xl border-2 text-xs font-extrabold cursor-pointer disabled:opacity-40"
                    style={{ borderColor: accent, color: accent }}
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    disabled={availStock <= 0}
                    onClick={() =>
                      addProductsToPersistentCart(
                        [{ product, variant: selectedVariant, color: selectedColor, qty: quantity }],
                        true
                      )
                    }
                    className="flex-1 min-w-[140px] py-3 px-5 rounded-xl text-white text-xs font-extrabold shadow-md cursor-pointer disabled:opacity-40"
                    style={{ backgroundColor: accent }}
                  >
                    Buy It Now →
                  </button>
                </div>

                {isBookableProduct && (
                  <button
                    type="button"
                    onClick={() => {
                      setBookingQtyInput(String(Math.max(bookingMoq, quantity)));
                      setBookingMode(true);
                    }}
                    className="w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer hover:bg-slate-50"
                    style={{ borderColor: accent, color: accent }}
                  >
                    📅 Book in Advance (MOQ {bookingMoq} · {bookingDepositPct}% Deposit)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 2. FREQUENTLY BOUGHT TOGETHER (PRODUCT COMBOS) */}
        {matchingCombos.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-black text-slate-900">
              🔥 Frequently Bought Together — Bundle &amp; Save
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {matchingCombos.map((combo) => {
                const comboProducts = combo.productSkus
                  .map((s) =>
                    payload.products.find((p) => p.skuCode.toUpperCase() === s.toUpperCase())
                  )
                  .filter((p): p is StorefrontProduct => Boolean(p));
                if (comboProducts.length < 2) return null;
                const combinedTotal = comboProducts.reduce((s, p) => s + p.basePriceNaira, 0);
                const discountedTotal = Math.round(
                  combinedTotal * (1 - combo.discountPercent / 100)
                );
                return (
                  <div
                    key={combo.id}
                    className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{combo.title}</h3>
                        {combo.description && (
                          <p className="text-xs text-slate-500">{combo.description}</p>
                        )}
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold shrink-0">
                        Save {combo.discountPercent}%
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {comboProducts.map((cp, idx) => (
                        <React.Fragment key={cp.id}>
                          {idx > 0 && <span className="text-lg font-black text-slate-400">+</span>}
                          <Link
                            href={`/${encodeURIComponent(payload.vendor.slug)}/product/${encodeURIComponent(cp.skuCode)}`}
                            className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 hover:border-slate-400"
                          >
                            <img
                              src={resolveStorefrontImageUrl(cp.primaryImageUrl)}
                              alt={cp.name}
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                            <div className="text-xs pr-2">
                              <div className="font-bold text-slate-900 max-w-[120px] truncate">
                                {cp.name}
                              </div>
                              <div className="text-[11px] text-slate-500">{cp.basePriceFormatted}</div>
                            </div>
                          </Link>
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <div className="text-xs">
                        <span className="line-through text-slate-400 mr-2">
                          ₦{combinedTotal.toLocaleString()}
                        </span>
                        <strong className="text-base font-black" style={{ color: accent }}>
                          ₦{discountedTotal.toLocaleString()}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addProductsToPersistentCart(
                            comboProducts.map((cp) => ({ product: cp, qty: 1 })),
                            true
                          )
                        }
                        className="px-4 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        Add Bundle to Bag →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. SPECIAL UPSELL / ADD-ON OFFERS */}
        {matchingUpsells.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-black text-slate-900">⚡ Recommended Add-Ons For You</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchingUpsells.map((u) => {
                const upProd = payload.products.find(
                  (p) => p.skuCode.toUpperCase() === u.upsellProductSku.toUpperCase()
                );
                if (!upProd) return null;
                const offerPrice = Math.round(
                  upProd.basePriceNaira * (1 - (u.offerDiscountPercent || 0) / 100)
                );
                return (
                  <div
                    key={u.id}
                    className="p-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 flex items-center gap-3.5"
                  >
                    <img
                      src={resolveStorefrontImageUrl(upProd.primaryImageUrl)}
                      alt={upProd.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[9px] font-extrabold uppercase">
                        {u.badgeText || "Special Add-On"}
                      </span>
                      <div className="text-xs font-black text-slate-900 truncate">{u.title}</div>
                      <div className="text-xs">
                        {u.offerDiscountPercent > 0 && (
                          <span className="line-through text-slate-400 mr-1.5">
                            ₦{upProd.basePriceNaira.toLocaleString()}
                          </span>
                        )}
                        <strong style={{ color: accent }}>₦{offerPrice.toLocaleString()}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => addProductsToPersistentCart([{ product: upProd, qty: 1 }], false)}
                        className="mt-1 px-3 py-1 rounded-lg text-white text-[11px] font-bold cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        + Add to Order
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. MORE IN THIS CATEGORY */}
        {relatedProducts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-black text-slate-900">
              More in {product.category || payload.vendor.businessName}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/${encodeURIComponent(payload.vendor.slug)}/product/${encodeURIComponent(rp.skuCode)}`}
                  className="group rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition-all bg-white"
                >
                  <div className="aspect-square bg-slate-100 overflow-hidden">
                    <img
                      src={resolveStorefrontImageUrl(rp.primaryImageUrl)}
                      alt={rp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="text-xs font-bold text-slate-900 truncate">{rp.name}</div>
                    <div className="text-xs font-black" style={{ color: accent }}>
                      {rp.basePriceFormatted}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
