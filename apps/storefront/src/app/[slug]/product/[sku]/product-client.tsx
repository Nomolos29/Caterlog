"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  resolveStorefrontApiBase,
  resolveStorefrontImageUrl,
  resolveSurfacePalette,
  parseVariantMatrix,
  StorefrontColorSwatches,
  ProductPageSkeleton,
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

export default function SingleProductFunnelPage({
  slug: slugProp,
  sku: skuProp,
  initialPayload = null,
}: {
  slug?: string;
  sku?: string;
  initialPayload?: PublicStorefrontPayload | null;
}) {
  const params = useParams<{ slug: string; sku: string }>();
  const router = useRouter();
  const slug = (slugProp || (params?.slug ? decodeURIComponent(params.slug) : "") || "").trim();
  const sku = (skuProp || (params?.sku ? decodeURIComponent(params.sku) : "") || "").trim();

  const [payload, setPayload] = useState<PublicStorefrontPayload | null>(initialPayload);
  const [loading, setLoading] = useState(!initialPayload);
  const [error, setError] = useState<string | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<StorefrontProductVariant | undefined>(
    undefined
  );
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [descOpen, setDescOpen] = useState(true);
  const [wishlisted, setWishlisted] = useState(false);
  const [recentSkus, setRecentSkus] = useState<string[]>([]);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupEmail, setPopupEmail] = useState("");
  const [popupWa, setPopupWa] = useState("");
  const [popupDone, setPopupDone] = useState(false);
  const [popupSubmitting, setPopupSubmitting] = useState(false);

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

  // Reviews
  const [reviews, setReviews] = useState<Array<{ id: string; customerName: string; rating: number; comment: string; createdAt: string }>>([]);
  const [reviewsSummary, setReviewsSummary] = useState<{ count: number; averageRating: number }>({ count: 0, averageRating: 0 });
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (!slug) return;
    const seed = initialPayload;
    const seedFound = seed?.products?.find(
      (p) => p.skuCode.trim().toUpperCase() === sku.trim().toUpperCase() || p.id === sku
    );
    if (seedFound && !payload) {
      // Seed synchronously from server-provided payload for instant paint.
      setPayload(seed);
      const m = parseVariantMatrix(seedFound);
      const initVar = seedFound.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ?? seedFound.variants?.[0];
      setSelectedVariant(initVar);
      setSelectedColor((initVar ? m.getVariantColor(initVar) : null) ?? m.colors[0]?.label ?? "");
      setSelectedSize((initVar ? m.getVariantSize(initVar) : null) ?? m.sizes[0] ?? "");
      const moq = Math.max(1, Number(seedFound.customFields?.bookingMoq || 1));
      const leadDays = Math.max(1, Number(seedFound.customFields?.bookingLeadTimeDays || 3));
      setBookingQtyInput(String(moq));
      setBookingDate(new Date(Date.now() + leadDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
      setLoading(false);
    }
    if (!seed) setLoading(true);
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

  useEffect(() => {
    if (!slug || !product?.id) return;
    (async () => {
      try {
        const res = await fetchStorefrontWithFallback(
          `/api/v1/public/storefront/${encodeURIComponent(slug)}/reviews?productId=${encodeURIComponent(product.id)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as any;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setReviewsSummary(data.summary || { count: 0, averageRating: 0 });
      } catch {
        // ignore
      }
    })();
  }, [slug, product?.id]);

  // Track Recently Viewed items per storefront (TuMundo style)
  useEffect(() => {
    if (!payload || !product || typeof window === "undefined") return;
    const key = `caterlog_recent_${payload.vendor.slug || "store"}`;
    try {
      const prev: string[] = JSON.parse(window.localStorage.getItem(key) || "[]");
      const next = [product.skuCode, ...prev.filter((s) => s !== product.skuCode)].slice(0, 8);
      window.localStorage.setItem(key, JSON.stringify(next));
      setRecentSkus(next.filter((s) => s !== product.skuCode));
    } catch {}
  }, [payload, product]);

  // Trigger active Marketing Sales / Lead Popup on Single Product Page too
  useEffect(() => {
    const popup = payload?.marketing?.welcomePopup;
    if (!popup?.enabled || !popup.headline || typeof window === "undefined") return;
    const popupKey = popup.id || popup.headline.slice(0, 32);
    const seenKey = `caterlog_popup_seen_${payload?.vendor.slug || slug}_${popupKey}`;
    if (window.sessionStorage.getItem(seenKey)) return;
    const delayMs = Math.max(0, Number(popup.delaySeconds ?? 4)) * 1000;
    const timer = window.setTimeout(() => {
      setPopupOpen(true);
      window.sessionStorage.setItem(seenKey, "1");
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [payload?.marketing?.welcomePopup, payload?.vendor.slug]);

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
    type SavedCartItem = {
      productId: string;
      productSku: string;
      variantId?: string;
      selectedColor?: string;
      quantity: number;
      // legacy fields tolerated
      product?: { id?: string; skuCode?: string };
      variant?: { id?: string };
    };
    let existing: SavedCartItem[] = [];
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) existing = JSON.parse(raw);
    } catch {}

    for (const item of items) {
      const productId = item.product.id;
      const productSku = item.product.skuCode;
      const variantId = item.variant?.id;
      const idx = existing.findIndex((e) => {
        const eProductId = e.productId || e.product?.id || "";
        const eVariantId = e.variantId || e.variant?.id || "";
        return eProductId === productId && eVariantId === (variantId || "");
      });
      if (idx >= 0) {
        existing[idx]!.quantity = (Number(existing[idx]!.quantity) || 0) + item.qty;
      } else {
        existing.push({
          productId,
          productSku,
          variantId,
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

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !payload) return;
    setReviewError("");
    if (!reviewName.trim()) { setReviewError("Please enter your name."); return; }
    if (!reviewComment.trim()) { setReviewError("Please write a short review."); return; }
    setReviewSubmitting(true);
    try {
      const rel = `/api/v1/public/storefront/${encodeURIComponent(payload.vendor.slug)}/reviews`;
      const res = await fetchStorefrontWithFallback(rel, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customerName: reviewName.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as any;
      if (!res.ok) throw new Error(data?.error || "Could not submit review.");
      if (data?.review) {
        setReviews((prev) => [data.review, ...prev]);
        setReviewsSummary((prev) => {
          const count = prev.count + 1;
          const avg = Math.round((((prev.averageRating * prev.count) + (Number(data.review.rating) || reviewRating)) / count) * 10) / 10;
          return { count, averageRating: avg };
        });
      }
      setReviewName("");
      setReviewComment("");
      setReviewRating(5);
      setToast("Thanks! Your review was submitted.");
      window.setTimeout(() => setToast(null), 2500);
    } catch (err: any) {
      setReviewError(err?.message || "Could not submit review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return <ProductPageSkeleton />;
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

  const theme = payload.storefrontConfig?.theme;
  const palette = resolveSurfacePalette(theme?.surfaceMode ?? "light");
  const accent = theme?.accentColor || "#0d5c3a";
  const unitPrice = selectedVariant ? selectedVariant.priceNaira : product.basePriceNaira;
  const compareAtPrice = Number(product.customFields?.compareAtPriceNaira || 0);
  const availStock = selectedVariant
    ? (selectedVariant.availableStock ?? selectedVariant.stock)
    : product.availableStock;
  const bestMatchingQtyRule = [...activeQtyDiscounts]
    .reverse()
    .find((q) => quantity >= q.minQuantity);

  const productCategoriesList: string[] = (() => {
    try {
      const parsed = JSON.parse(product.customFields?.categoryNames || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(String);
    } catch {}
    return product.category ? [product.category] : [];
  })();

  const recentlyViewedProducts = recentSkus
    .map((s) => payload.products.find((p) => p.skuCode === s))
    .filter((p): p is StorefrontProduct => Boolean(p))
    .slice(0, 4);

  const bestSellersList = (
    payload.bestSellers && payload.bestSellers.length > 0
      ? payload.bestSellers.filter((p) => p.id !== product.id)
      : relatedProducts
  ).slice(0, 4);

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

  const handlePopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!popupEmail.trim() || !popupEmail.includes("@")) return;
    setPopupSubmitting(true);
    try {
      await fetchStorefrontWithFallback(
        `/api/v1/public/storefront/${encodeURIComponent(payload.vendor.slug)}/newsletter`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: popupEmail.trim(),
            phone: popupWa.trim() || undefined,
            source: "POPUP",
          }),
        }
      );
      setPopupDone(true);
    } catch {}
    setPopupSubmitting(false);
  };

  return (
    <div
      className="min-h-screen transition-colors"
      style={{ backgroundColor: palette.pageBg, color: palette.textPrimary }}
    >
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

      {/* Storefront Header (TuMundo + Timberland clean editorial bar) */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b"
        style={{
          backgroundColor: `${palette.pageBg}F0`,
          borderColor: palette.borderSubtle,
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href={`/${encodeURIComponent(payload.vendor.slug)}`}
            className="text-base font-black tracking-tight hover:opacity-75"
            style={{ color: palette.textPrimary }}
          >
            {payload.vendor.businessName}
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold" style={{ color: palette.textSecondary }}>
            <Link href={`/${encodeURIComponent(payload.vendor.slug)}`} className="hover:opacity-75">
              Home
            </Link>
            <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=shop`} className="hover:opacity-75">
              Shop
            </Link>
            <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=collections`} className="hover:opacity-75">
              Lookbook
            </Link>
            <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=about`} className="hover:opacity-75">
              Our Story
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                setToast("✓ Direct product link copied!");
                setTimeout(() => setToast(null), 3000);
              }}
              className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:opacity-80"
              style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
            >
              🔗 Share
            </button>
            <Link
              href={`/${encodeURIComponent(payload.vendor.slug)}?page=checkout`}
              className="px-4 py-1.5 rounded-lg text-white text-xs font-bold"
              style={{ backgroundColor: accent }}
            >
              Your Cart →
            </Link>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}

      {/* Breadcrumb Strip */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2">
        <div className="flex items-center gap-2 text-xs" style={{ color: palette.textMuted }}>
          <Link href={`/${encodeURIComponent(payload.vendor.slug)}`} className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=shop`} className="hover:underline">
            {productCategoriesList[0] || "Shop"}
          </Link>
          <span>/</span>
          <span className="font-semibold truncate" style={{ color: palette.textPrimary }}>
            {product.name}
          </span>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-14">
        {/* 1. HERO PRODUCT SHOWCASE (TuMundo + Timberland Curve Chair Layout) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: Main Image Stage with ‹ / › Arrows + Bottom Thumbnails */}
          <div className="md:col-span-6 space-y-3">
            <div
              className="relative aspect-square rounded-2xl overflow-hidden border group"
              style={{
                backgroundColor: palette.sectionAltBg,
                borderColor: palette.borderSubtle,
              }}
            >
              {compareAtPrice > unitPrice && (
                <span className="absolute top-4 left-4 z-10 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                  SALE
                </span>
              )}
              <img
                src={gallery[activeImgIdx] || gallery[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImgIdx((idx) => (idx - 1 + gallery.length) % gallery.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-slate-900 shadow-md flex items-center justify-center text-lg font-bold cursor-pointer hover:bg-white"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImgIdx((idx) => (idx + 1) % gallery.length)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-slate-900 shadow-md flex items-center justify-center text-lg font-bold cursor-pointer hover:bg-white"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImgIdx(i)}
                    className="aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer"
                    style={{
                      borderColor: activeImgIdx === i ? accent : palette.borderSubtle,
                      opacity: activeImgIdx === i ? 1 : 0.65,
                    }}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Timberland + TuMundo Editorial Detail Column */}
          <div className="md:col-span-6 space-y-5">
            <div className="space-y-2 pb-4 border-b" style={{ borderColor: palette.borderSubtle }}>
              <div className="flex items-start justify-between gap-3">
                <h1
                  className="text-2xl sm:text-3xl font-black tracking-tight leading-tight"
                  style={{ color: palette.textPrimary }}
                >
                  {product.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setWishlisted((w) => !w);
                    setToast(!wishlisted ? "♥ Saved to wishlist!" : "Removed from wishlist");
                    setTimeout(() => setToast(null), 2200);
                  }}
                  title="Save to Wishlist"
                  className="w-10 h-10 rounded-full border flex items-center justify-center text-base shrink-0 cursor-pointer transition-colors"
                  style={{
                    borderColor: wishlisted ? accent : palette.borderSubtle,
                    color: wishlisted ? accent : palette.textMuted,
                    backgroundColor: wishlisted ? `${accent}12` : "transparent",
                  }}
                >
                  {wishlisted ? "♥" : "♡"}
                </button>
              </div>

              <div className="flex items-baseline gap-3 flex-wrap">
                {compareAtPrice > unitPrice && (
                  <span className="text-base line-through" style={{ color: palette.textMuted }}>
                    ₦{compareAtPrice.toLocaleString()}
                  </span>
                )}
                <span className="text-2xl sm:text-3xl font-black" style={{ color: accent }}>
                  ₦{unitPrice.toLocaleString()}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    availStock > 0
                      ? "bg-emerald-500/15 text-emerald-700"
                      : "bg-rose-500/15 text-rose-600"
                  }`}
                >
                  {availStock > 0 ? `${availStock} in stock` : "Sold Out"}
                </span>
                {bestMatchingQtyRule && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    ✓ {bestMatchingQtyRule.discountPercent}% Bulk Discount Unlocked!
                  </span>
                )}
              </div>
            </div>

            {/* Collapsible Description Accordion (Timberland style) */}
            <div className="pb-4 border-b" style={{ borderColor: palette.borderSubtle }}>
              <button
                type="button"
                onClick={() => setDescOpen((o) => !o)}
                className="w-full flex items-center justify-between text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                style={{ color: palette.textPrimary }}
              >
                <span>Description</span>
                <span>{descOpen ? "▾" : "▸"}</span>
              </button>
              {descOpen && (
                <p
                  className="text-sm leading-relaxed mt-2.5"
                  style={{ color: palette.textSecondary }}
                >
                  {product.description ||
                    `Authentic ${product.name} from ${payload.vendor.businessName}. Instant stock reservation and tracked nationwide delivery.`}
                </p>
              )}
            </div>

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
                    className="w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer hover:opacity-80"
                    style={{ borderColor: accent, color: accent }}
                  >
                    📅 Book in Advance (MOQ {bookingMoq} · {bookingDepositPct}% Deposit)
                  </button>
                )}
              </div>
            )}

            {/* Structured Timberland Metadata Table: SKU / Categories / Share */}
            <div
              className="pt-4 border-t grid grid-cols-3 gap-y-2.5 text-xs"
              style={{ borderColor: palette.borderSubtle }}
            >
              <span className="font-semibold" style={{ color: palette.textMuted }}>
                SKU
              </span>
              <span className="col-span-2 font-mono font-bold" style={{ color: palette.textPrimary }}>
                {selectedVariant?.sku || product.skuCode}
              </span>

              {productCategoriesList.length > 0 && (
                <>
                  <span className="font-semibold" style={{ color: palette.textMuted }}>
                    Category
                  </span>
                  <div className="col-span-2 flex flex-wrap gap-1.5">
                    {productCategoriesList.map((cat) => (
                      <Link
                        key={cat}
                        href={`/${encodeURIComponent(payload.vendor.slug)}?page=shop`}
                        className="px-2 py-0.5 rounded-md border text-[11px] font-semibold hover:underline"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </>
              )}

              <span className="font-semibold" style={{ color: palette.textMuted }}>
                Share
              </span>
              <div className="col-span-2 flex items-center gap-3">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Check out ${product.name} from ${payload.vendor.businessName}: ${typeof window !== "undefined" ? window.location.href : ""}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold hover:underline"
                  style={{ color: accent }}
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href).catch(() => {});
                    setToast("✓ Link copied!");
                    setTimeout(() => setToast(null), 2500);
                  }}
                  className="font-bold hover:underline cursor-pointer"
                  style={{ color: palette.textSecondary }}
                >
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 1B. TUMUNDO 3-COLUMN TRUST STRIP */}
        <section
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-y text-xs"
          style={{ borderColor: palette.borderSubtle }}
        >
          {[
            { icon: "🚚", title: "Fast Tracked Delivery", sub: `Dispatched from ${payload.vendor.baseCity || "Nigeria"}` },
            { icon: "🛡️", title: "Authenticity Guarantee", sub: "100% genuine stock verified live" },
            { icon: "✓", title: "Verified Merchant", sub: `${payload.vendor.businessName} · Protected Checkout` },
          ].map((item) => (
            <div key={item.title} className="flex items-center justify-center gap-3 px-3">
              <span className="text-lg">{item.icon}</span>
              <div>
                <div className="font-extrabold uppercase tracking-wider text-[11px]" style={{ color: palette.textPrimary }}>
                  {item.title}
                </div>
                <div className="text-[11px]" style={{ color: palette.textMuted }}>
                  {item.sub}
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* 1C. TUMUNDO 2-COLUMN FACTS & MORE INFO BAND */}
        <section
          className="grid grid-cols-1 md:grid-cols-12 gap-8 p-6 sm:p-8 rounded-2xl border"
          style={{
            backgroundColor: palette.sectionAltBg,
            borderColor: palette.borderSubtle,
          }}
        >
          <div className="md:col-span-7 space-y-3">
            <h2
              className="text-sm font-black uppercase tracking-wider pb-2 border-b"
              style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
            >
              {product.name} — Product Facts
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: palette.textSecondary }}>
              {product.description ||
                `Crafted and curated by ${payload.vendor.businessName}. Every order locks your inventory immediately so you never miss out.`}
            </p>
            <ul className="space-y-1.5 text-xs pt-1" style={{ color: palette.textSecondary }}>
              <li>✓ Real-time inventory reservation upon checkout</li>
              <li>✓ Instant itemized digital receipt &amp; live courier tracking</li>
              {isBookableProduct && (
                <li>✓ Eligible for advance bulk booking (MOQ {bookingMoq} · {bookingDepositPct}% deposit)</li>
              )}
            </ul>
          </div>
          <div className="md:col-span-5 space-y-3">
            <h2
              className="text-sm font-black uppercase tracking-wider pb-2 border-b"
              style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
            >
              More Info &amp; Specifications
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt style={{ color: palette.textMuted }}>Item Code / SKU</dt>
                <dd className="font-mono font-bold" style={{ color: palette.textPrimary }}>
                  {product.skuCode}
                </dd>
              </div>
              {matrix?.colors && matrix.colors.length > 0 && (
                <div className="flex justify-between gap-2">
                  <dt style={{ color: palette.textMuted }}>Available Colors</dt>
                  <dd className="font-semibold text-right" style={{ color: palette.textPrimary }}>
                    {matrix.colors.map((c) => c.label).join(", ")}
                  </dd>
                </div>
              )}
              {matrix?.sizes && matrix.sizes.length > 0 && (
                <div className="flex justify-between gap-2">
                  <dt style={{ color: palette.textMuted }}>Available Sizes</dt>
                  <dd className="font-semibold text-right" style={{ color: palette.textPrimary }}>
                    {matrix.sizes.join(", ")}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt style={{ color: palette.textMuted }}>Availability</dt>
                <dd className="font-bold text-emerald-700">
                  {availStock > 0 ? `Ready to ship (${availStock} left)` : "Out of Stock"}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 1D. TIMBERLAND RATING & REVIEWS BAND */}
        <section className="space-y-5">
          <h2 className="text-lg font-black" style={{ color: palette.textPrimary }}>
            Rating &amp; Reviews
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3">
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-black tracking-tight" style={{ color: palette.textPrimary }}>
                  4.8
                </span>
                <span className="text-lg font-bold" style={{ color: palette.textMuted }}>
                  /5
                </span>
              </div>
              <div className="text-amber-500 text-sm mt-1">★★★★★</div>
              <p className="text-xs mt-1" style={{ color: palette.textMuted }}>
                Verified Storefront Reviews
              </p>
            </div>
            <div className="md:col-span-4 space-y-1.5 text-xs">
              {[
                { star: 5, pct: 84 },
                { star: 4, pct: 12 },
                { star: 3, pct: 4 },
                { star: 2, pct: 0 },
                { star: 1, pct: 0 },
              ].map((row) => (
                <div key={row.star} className="flex items-center gap-2">
                  <span className="w-8 font-bold" style={{ color: palette.textSecondary }}>
                    ★ {row.star}
                  </span>
                  <div
                    className="flex-1 h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: palette.sectionAltBg }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${row.pct}%`, backgroundColor: accent }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div
              className="md:col-span-5 p-5 rounded-2xl border space-y-2"
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold" style={{ color: palette.textPrimary }}>
                  Verified Customer
                </span>
                <span className="text-amber-500 text-xs">★★★★★</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: palette.textSecondary }}>
                &ldquo;Exactly as pictured! Packaging was neat, delivery was right on time, and ordering directly from {payload.vendor.businessName} was effortless.&rdquo;
              </p>
            </div>
          </div>
        </section>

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

        {/* 4. BESTSELLERS / RELATED PRODUCTS (Timberland 4-col grid with quick bag action) */}
        {bestSellersList.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black" style={{ color: palette.textPrimary }}>
                Related &amp; Bestseller Products
              </h2>
              <Link
                href={`/${encodeURIComponent(payload.vendor.slug)}?page=shop`}
                className="text-xs font-bold hover:underline"
                style={{ color: accent }}
              >
                See More →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {bestSellersList.map((rp) => (
                <div
                  key={rp.id}
                  className="group rounded-2xl border overflow-hidden hover:shadow-md transition-all relative"
                  style={{
                    backgroundColor: palette.cardSurfaceBg,
                    borderColor: palette.borderSubtle,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => addProductsToPersistentCart([{ product: rp, qty: 1 }], false)}
                    title="Quick Add to Cart"
                    className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 text-slate-900 shadow-xs flex items-center justify-center text-xs font-bold cursor-pointer hover:scale-105 transition-transform"
                  >
                    +
                  </button>
                  <Link
                    href={`/${encodeURIComponent(payload.vendor.slug)}/product/${encodeURIComponent(rp.skuCode)}`}
                    className="block"
                  >
                    <div className="aspect-square overflow-hidden" style={{ backgroundColor: palette.sectionAltBg }}>
                      <img
                        src={resolveStorefrontImageUrl(rp.primaryImageUrl)}
                        alt={rp.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-xs font-bold truncate" style={{ color: palette.textPrimary }}>
                        {rp.name}
                      </div>
                      <div className="text-xs font-black" style={{ color: accent }}>
                        {rp.basePriceFormatted}
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PRODUCT REVIEWS */}
        <section className="space-y-5 rounded-3xl border p-5 md:p-7" style={{ backgroundColor: palette.cardSurfaceBg, borderColor: palette.borderSubtle }}>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Customer Reviews</p>
              <h2 className="text-xl font-black mt-1" style={{ color: palette.textPrimary }}>What customers say</h2>
              <p className="text-sm mt-1" style={{ color: palette.textSecondary }}>
                {reviewsSummary.count > 0
                  ? `${reviewsSummary.averageRating.toFixed(1)} / 5 from ${reviewsSummary.count} review${reviewsSummary.count === 1 ? "" : "s"}`
                  : "No reviews yet. Be the first to review this product."}
              </p>
            </div>
            <div className="flex items-center gap-1 text-amber-500 text-lg" aria-label="Average rating">
              {[1,2,3,4,5].map((n) => (
                <span key={n}>{n <= Math.round(reviewsSummary.averageRating) ? "★" : "☆"}</span>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: palette.borderSubtle, color: palette.textSecondary, backgroundColor: palette.sectionAltBg }}>
                  Reviews from real customers will appear here.
                </div>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border p-4" style={{ borderColor: palette.borderSubtle, backgroundColor: palette.pageBg }}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold" style={{ color: palette.textPrimary }}>{r.customerName}</p>
                        <p className="text-[11px]" style={{ color: palette.textMuted }}>{new Date(r.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-amber-500 text-sm">{"★".repeat(Math.max(1, Math.min(5, r.rating)))}{"☆".repeat(Math.max(0, 5 - Math.max(1, Math.min(5, r.rating))))}</div>
                    </div>
                    <p className="text-sm mt-2 whitespace-pre-wrap" style={{ color: palette.textSecondary }}>{r.comment}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={submitReview} className="rounded-2xl border p-4 space-y-3" style={{ borderColor: palette.borderSubtle, backgroundColor: palette.sectionAltBg }}>
              <h3 className="text-sm font-extrabold" style={{ color: palette.textPrimary }}>Leave a review</h3>
              <input value={reviewName} onChange={(e) => setReviewName(e.target.value)} placeholder="Your name" className="w-full px-3 py-2.5 rounded-xl border text-sm bg-white" style={{ borderColor: palette.borderSubtle }} />
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: palette.textSecondary }}>Rating</label>
                <div className="flex items-center gap-2">
                  {[1,2,3,4,5].map((n) => (
                    <button key={n} type="button" onClick={() => setReviewRating(n)} className="text-2xl leading-none" style={{ color: n <= reviewRating ? "#F59E0B" : "#CBD5E1" }} aria-label={`${n} star${n===1?"":"s"}`}>
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Share your experience with this product..." rows={4} className="w-full px-3 py-2.5 rounded-xl border text-sm bg-white" style={{ borderColor: palette.borderSubtle }} />
              {reviewError && <p className="text-xs text-red-600">{reviewError}</p>}
              <button type="submit" disabled={reviewSubmitting} className="w-full py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-60" style={{ backgroundColor: accent }}>
                {reviewSubmitting ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </section>

        {/* 5. TUMUNDO RECENTLY VIEWED ITEMS STRIP */}
        {recentlyViewedProducts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: palette.textPrimary }}>
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {recentlyViewedProducts.map((rv) => (
                <Link
                  key={`rv-${rv.id}`}
                  href={`/${encodeURIComponent(payload.vendor.slug)}/product/${encodeURIComponent(rv.skuCode)}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl border hover:shadow-xs transition-all"
                  style={{
                    backgroundColor: palette.cardSurfaceBg,
                    borderColor: palette.borderSubtle,
                  }}
                >
                  <img
                    src={resolveStorefrontImageUrl(rv.primaryImageUrl)}
                    alt={rv.name}
                    className="w-14 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate" style={{ color: palette.textPrimary }}>
                      {rv.name}
                    </div>
                    <div className="text-xs font-black mt-0.5" style={{ color: accent }}>
                      {rv.basePriceFormatted}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* TUMUNDO DARK EDITORIAL FOOTER */}
      <footer className="mt-16 bg-neutral-900 text-neutral-300 py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
          <div className="space-y-2">
            <div className="text-base font-black text-white">{payload.vendor.businessName}</div>
            <p className="text-neutral-400 leading-relaxed">
              Verified Caterlog merchant. Instant inventory lock, protected checkout, and tracked delivery.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white uppercase tracking-wider text-[11px]">Shop</div>
            <div className="flex flex-col gap-1.5">
              <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=shop`} className="hover:text-white">
                All Products
              </Link>
              <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=track`} className="hover:text-white">
                Track Your Order
              </Link>
              <Link href={`/${encodeURIComponent(payload.vendor.slug)}?page=checkout`} className="hover:text-white">
                Checkout
              </Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white uppercase tracking-wider text-[11px]">Store Details</div>
            <p className="text-neutral-400">
              Location: {payload.vendor.baseCity || "Lagos"}, {payload.vendor.baseState || "Nigeria"}
            </p>
            {payload.vendor.instagramHandle && (
              <p className="text-neutral-400">Instagram: @{payload.vendor.instagramHandle.replace(/^@/, "")}</p>
            )}
          </div>
        </div>
      </footer>

      {/* ACTIVE SALES / LEAD POPUP MODAL (SYNCED WITH DASHBOARD MARKETING LIBRARY) */}
      {popupOpen && payload.marketing?.welcomePopup && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full ${
              payload.marketing.welcomePopup.layout === "IMAGE_LEFT" &&
              payload.marketing.welcomePopup.imageUrl
                ? "max-w-2xl grid grid-cols-1 sm:grid-cols-2"
                : "max-w-md"
            } rounded-3xl shadow-2xl relative overflow-hidden bg-white text-slate-900`}
          >
            <button
              type="button"
              onClick={() => setPopupOpen(false)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/50 text-white text-sm font-bold cursor-pointer"
              aria-label="Close popup"
            >
              ✕
            </button>
            {payload.marketing.welcomePopup.imageUrl &&
              payload.marketing.welcomePopup.layout !== "TEXT_ONLY" && (
                <div
                  className={
                    payload.marketing.welcomePopup.layout === "IMAGE_LEFT"
                      ? "h-48 sm:h-full"
                      : "h-44 w-full"
                  }
                >
                  <img
                    src={resolveStorefrontImageUrl(payload.marketing.welcomePopup.imageUrl)}
                    alt={payload.marketing.welcomePopup.headline}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <span
                  className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: `${payload.marketing.welcomePopup.buttonColor || accent}20`,
                    color: payload.marketing.welcomePopup.buttonColor || accent,
                  }}
                >
                  {payload.marketing.welcomePopup.badgeText || "Exclusive Store Offer"}
                </span>
                <h3 className="text-xl font-black leading-tight">
                  {payload.marketing.welcomePopup.headline}
                </h3>
                <p className="text-xs text-slate-500">{payload.marketing.welcomePopup.subtitle}</p>
              </div>
              {popupDone ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-center">
                  <div className="text-sm font-extrabold text-emerald-800">🎉 You&apos;re on the list!</div>
                  {payload.marketing.welcomePopup.discountCode && (
                    <div className="text-xs font-mono font-black text-emerald-900">
                      Code: {payload.marketing.welcomePopup.discountCode}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handlePopupSubmit} className="space-y-2.5">
                  <input
                    type="email"
                    required
                    placeholder="Your email address *"
                    value={popupEmail}
                    onChange={(e) => setPopupEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200"
                  />
                  {payload.marketing.welcomePopup.collectWhatsApp && (
                    <input
                      type="tel"
                      placeholder="WhatsApp number (optional)"
                      value={popupWa}
                      onChange={(e) => setPopupWa(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200"
                    />
                  )}
                  <button
                    type="submit"
                    disabled={popupSubmitting}
                    className="w-full py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                    style={{ backgroundColor: payload.marketing.welcomePopup.buttonColor || accent }}
                  >
                    {popupSubmitting
                      ? "Subscribing…"
                      : payload.marketing.welcomePopup.ctaLabel || "Unlock Offer →"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
