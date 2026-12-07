"use client";

import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import type { ProductItem, VendorProfile } from "@/lib/types";
import { buildStorefrontUrl, getStorefrontHostDisplay, resolveImageUrl } from "@/lib/api";

interface SocialFlyerQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendor: VendorProfile;
  products: ProductItem[];
  initialProduct?: ProductItem | null;
}

/**
 * Generates a real, scannable ISO/IEC 18004 QR code URL that any phone camera
 * can scan directly to open the merchant's live storefront or product checkout.
 */
function buildRealQrImageUrl(targetUrl: string, sizePx = 300): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${sizePx}x${sizePx}&margin=8&data=${encodeURIComponent(targetUrl)}`;
}

function loadImageCrossOrigin(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function SocialFlyerQrModal({
  isOpen,
  onClose,
  vendor,
  products,
  initialProduct = null,
}: SocialFlyerQrModalProps) {
  const [format, setFormat] = useState<"STORY_9_16" | "SQUARE_1_1" | "QR_TABLE_TENT">(
    "STORY_9_16"
  );
  const [selectedSku, setSelectedSku] = useState<string>(
    initialProduct?.skuCode || products[0]?.skuCode || ""
  );
  const [customHeadline, setCustomHeadline] = useState("NEW ARRIVAL · LIMITED STOCK");
  const [themeStyle, setThemeStyle] = useState<"EMERALD" | "DAYLIGHT" | "GOLD">("EMERALD");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [exportingFlyer, setExportingFlyer] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const cardPreviewRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const activeProduct =
    products.find((p) => p.skuCode === selectedSku) || initialProduct || products[0];

  const storeUrl = `${getStorefrontHostDisplay()}/${vendor.slug}`;
  const fullStoreUrl = buildStorefrontUrl(vendor.slug);
  const qrTargetUrl =
    format !== "QR_TABLE_TENT" && activeProduct
      ? buildStorefrontUrl(vendor.slug, `sku=${encodeURIComponent(activeProduct.skuCode)}`)
      : fullStoreUrl;
  const realQrSrc = buildRealQrImageUrl(qrTargetUrl, 320);

  const renderFlyerPngBlob = async (): Promise<Blob | null> => {
    const isStory = format === "STORY_9_16";
    const width = 1080;
    const height = isStory ? 1920 : 1080;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const accentColor =
      themeStyle === "GOLD" ? "#F59E0B" : themeStyle === "DAYLIGHT" ? "#10B981" : "#00c068";

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const qrImg = await loadImageCrossOrigin(realQrSrc);

    if (format === "QR_TABLE_TENT") {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (themeStyle === "EMERALD") {
        grad.addColorStop(0, "#0d5c3a");
        grad.addColorStop(1, "#063520");
      } else if (themeStyle === "GOLD") {
        grad.addColorStop(0, "#FFFBEB");
        grad.addColorStop(1, "#FDE68A");
      } else {
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(1, "#F1F5F9");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const fgColor = themeStyle === "EMERALD" ? "#FFFFFF" : "#0F172A";
      const mutedColor = themeStyle === "EMERALD" ? "rgba(255,255,255,0.8)" : "#475569";

      ctx.fillStyle = fgColor;
      ctx.font = "bold 46px system-ui, -apple-system, sans-serif";
      ctx.fillText(vendor.businessName, 72, 110);
      ctx.fillStyle = accentColor;
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.fillText("VERIFIED CATERLOG STOREFRONT", 72, 160);

      ctx.fillStyle = "#FFFFFF";
      drawRoundedRect(290, 260, 500, 500, 32);
      ctx.fill();
      if (qrImg) ctx.drawImage(qrImg, 315, 285, 450, 450);
      ctx.fillStyle = fgColor;
      ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Scan to Shop & Checkout Instantly", width / 2, 840);
      ctx.fillStyle = mutedColor;
      ctx.font = "600 28px monospace";
      ctx.fillText(storeUrl, width / 2, 900);
      ctx.textAlign = "left";
    } else {
      // Full-bleed edge-to-edge product image background (center-crop cover)
      const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
      fallbackGrad.addColorStop(0, "#0f172a");
      fallbackGrad.addColorStop(1, "#063520");
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(0, 0, width, height);

      const prodSrc = activeProduct?.primaryImageUrl
        ? resolveImageUrl(activeProduct.primaryImageUrl)
        : "";
      const prodImg = await loadImageCrossOrigin(prodSrc);
      if (prodImg && prodImg.naturalWidth > 0 && prodImg.naturalHeight > 0) {
        const imgAspect = prodImg.naturalWidth / prodImg.naturalHeight;
        const canvasAspect = width / height;
        let sx = 0;
        let sy = 0;
        let sw = prodImg.naturalWidth;
        let sh = prodImg.naturalHeight;
        if (imgAspect > canvasAspect) {
          sw = prodImg.naturalHeight * canvasAspect;
          sx = (prodImg.naturalWidth - sw) / 2;
        } else {
          sh = prodImg.naturalWidth / canvasAspect;
          sy = (prodImg.naturalHeight - sh) / 2;
        }
        ctx.drawImage(prodImg, sx, sy, sw, sh, 0, 0, width, height);
      }

      // Top dark scrim for brand + headline legibility
      const topScrim = ctx.createLinearGradient(0, 0, 0, isStory ? 440 : 280);
      topScrim.addColorStop(0, "rgba(2, 6, 23, 0.78)");
      topScrim.addColorStop(0.65, "rgba(2, 6, 23, 0.35)");
      topScrim.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, width, isStory ? 440 : 280);

      // Bottom dark scrim for product details + price + QR legibility
      const bottomScrimStart = isStory ? height - 760 : height - 470;
      const bottomScrim = ctx.createLinearGradient(0, bottomScrimStart, 0, height);
      bottomScrim.addColorStop(0, "rgba(2, 6, 23, 0)");
      bottomScrim.addColorStop(0.35, "rgba(2, 6, 23, 0.62)");
      bottomScrim.addColorStop(0.75, "rgba(2, 6, 23, 0.88)");
      bottomScrim.addColorStop(1, "rgba(2, 6, 23, 0.96)");
      ctx.fillStyle = bottomScrim;
      ctx.fillRect(0, bottomScrimStart, width, height - bottomScrimStart);

      // Top overlaid brand pill + promo headline badge
      ctx.fillStyle = accentColor;
      drawRoundedRect(64, 68, 72, 72, 20);
      ctx.fill();
      ctx.fillStyle = "#020617";
      ctx.font = "900 38px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(vendor.businessName.charAt(0).toUpperCase(), 100, 118);
      ctx.textAlign = "left";

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 38px system-ui, -apple-system, sans-serif";
      ctx.fillText(vendor.businessName.slice(0, 26), 156, 104);
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      ctx.fillText("✓ Verified Caterlog Store", 156, 138);

      // Promo pill on top right
      const headlineText = customHeadline.toUpperCase().slice(0, 22);
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      const pillW = Math.min(420, ctx.measureText(headlineText).width + 48);
      const pillX = width - pillW - 64;
      ctx.fillStyle = accentColor;
      drawRoundedRect(pillX, 76, pillW, 52, 26);
      ctx.fill();
      ctx.fillStyle = "#020617";
      ctx.textAlign = "center";
      ctx.fillText(headlineText, pillX + pillW / 2, 110);
      ctx.textAlign = "left";

      // Bottom overlaid product details & QR code
      const qrSize = 200;
      const qrX = width - qrSize - 64;
      const qrY = height - qrSize - 76;

      // SKU pill
      const skuLabel = `REPLY "${activeProduct?.skuCode || "CATALOG"}" TO ORDER`;
      ctx.font = "800 22px monospace";
      const skuPillW = ctx.measureText(skuLabel).width + 36;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      drawRoundedRect(64, height - 395, skuPillW, 44, 22);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.fillText(skuLabel, 82, height - 365);

      // Product title
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 54px system-ui, -apple-system, sans-serif";
      ctx.fillText((activeProduct?.name || vendor.businessName).slice(0, 24), 64, height - 290);

      // Price (+ optional compare price)
      ctx.fillStyle = accentColor;
      ctx.font = "900 72px system-ui, -apple-system, sans-serif";
      ctx.fillText(activeProduct?.basePriceFormatted || "Shop Now", 64, height - 200);

      // Storefront URL + WhatsApp
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = "700 28px monospace";
      ctx.fillText(storeUrl, 64, height - 130);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      ctx.fillText(`WhatsApp: ${vendor.whatsappPhone}`, 64, height - 86);

      if (qrImg) {
        ctx.fillStyle = "#FFFFFF";
        drawRoundedRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 24);
        ctx.fill();
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      }
    }

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
  };

  const handleDownloadFlyerPng = async () => {
    setExportingFlyer(true);
    setShareFeedback(null);
    try {
      const blob = await renderFlyerPngBlob();
      if (!blob) throw new Error("Could not generate flyer image.");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${vendor.slug}-${activeProduct?.skuCode || "store"}-flyer.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setShareFeedback("✓ Flyer PNG downloaded — ready to post on WhatsApp Status or DM!");
    } catch {
      setShareFeedback("Could not export PNG. You can still copy the caption or print.");
    } finally {
      setExportingFlyer(false);
    }
  };

  const handleShareFlyerToWhatsApp = async () => {
    setExportingFlyer(true);
    setShareFeedback(null);
    try {
      const blob = await renderFlyerPngBlob();
      if (blob && typeof navigator !== "undefined" && navigator.share) {
        const file = new File(
          [blob],
          `${vendor.slug}-${activeProduct?.skuCode || "flyer"}.png`,
          { type: "image/png" }
        );
        const canShareFiles =
          typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({
            title: activeProduct?.name || vendor.businessName,
            text: shareCaption,
            files: [file],
          });
          setShareFeedback("✓ Flyer image & details shared!");
          return;
        }
      }
      // Desktop fallback: download the PNG flyer + copy caption + open WhatsApp with extra details
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${vendor.slug}-${activeProduct?.skuCode || "store"}-flyer.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareCaption).catch(() => {});
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(shareCaption)}`, "_blank", "noopener,noreferrer");
      setShareFeedback(
        "✓ Flyer PNG downloaded & WhatsApp opened with your product details — attach the downloaded PNG in your DM or Status!"
      );
    } finally {
      setExportingFlyer(false);
    }
  };

  const comparePrice = activeProduct?.customFields?.compareAtPriceNaira
    ? Number(activeProduct.customFields.compareAtPriceNaira)
    : null;

  const shareCaption = activeProduct
    ? `✨ *${activeProduct.name}* is now available at *${vendor.businessName}*!\n💰 Price: *${activeProduct.basePriceFormatted}*${
        comparePrice && comparePrice > activeProduct.basePriceNaira
          ? ` (Was ~₦${comparePrice.toLocaleString()}~)`
          : ""
      }\n📦 Stock: ${activeProduct.availableStock} units available\n\n👉 Order directly on our website or reply with *${activeProduct.skuCode}* on WhatsApp:\n${fullStoreUrl}`
    : `🛍️ Shop *${vendor.businessName}* online!\nBrowse our verified catalog with instant stock reservation and doorway delivery:\n${fullStoreUrl}`;

  const handleCopyCaption = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(shareCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-none sm:rounded-[28px] max-w-4xl w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] p-4 sm:p-8 shadow-[0_28px_80px_-12px_rgba(15,23,42,0.18)] border-0 sm:border border-slate-200/80 space-y-6 overflow-y-auto animate-popup-spring"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-100 pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Catlog Social Flyer &amp; QR Marketing Studio
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 mt-1">
              Instagram Story Flyer, WhatsApp Status Card &amp; Store QR Kit
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Generate branded product promo cards and printable QR table tents for your social channels and physical shop.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls (5 cols) */}
          <div className="lg:col-span-5 space-y-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1.5">
                1. Choose Flyer / Kit Format
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    id: "STORY_9_16" as const,
                    title: "📱 Instagram Story / WhatsApp Status (9:16)",
                    desc: "Vertical story card with product photo, price badge & store QR",
                  },
                  {
                    id: "SQUARE_1_1" as const,
                    title: "🖼️ Feed Post / WhatsApp Catalog Card (1:1)",
                    desc: "Square product showcase card with strike-through discount support",
                  },
                  {
                    id: "QR_TABLE_TENT" as const,
                    title: "🖨️ Printable Storefront QR Table Tent",
                    desc: "Countertop QR standee for walk-in shoppers to scan & order",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      format === opt.id
                        ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div className="font-extrabold text-gray-900">{opt.title}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {format !== "QR_TABLE_TENT" && (
              <>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    2. Featured Product
                  </label>
                  <select
                    value={selectedSku}
                    onChange={(e) => setSelectedSku(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.skuCode}>
                        {p.skuCode} — {p.name} ({p.basePriceFormatted})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    3. Promo Banner Headline
                  </label>
                  <input
                    type="text"
                    value={customHeadline}
                    onChange={(e) => setCustomHeadline(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 font-semibold"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Brand Palette Accent
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "EMERALD" as const, label: "Caterlog Emerald" },
                  { id: "DAYLIGHT" as const, label: "Clean Daylight" },
                  { id: "GOLD" as const, label: "Warm Boutique" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeStyle(t.id)}
                    className={`py-2 px-2.5 rounded-xl border font-bold text-[11px] cursor-pointer ${
                      themeStyle === t.id
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ready-to-post WhatsApp / Instagram Caption */}
            <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Ready-to-Paste Social Caption
                </span>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  {copiedCaption ? "✓ Copied" : "Copy Caption"}
                </button>
              </div>
              <p className="text-[11px] text-gray-600 whitespace-pre-line font-mono bg-white p-2.5 rounded-xl border border-gray-200/80 max-h-28 overflow-y-auto">
                {shareCaption}
              </p>
            </div>

            {shareFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-semibold">
                {shareFeedback}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={exportingFlyer}
                onClick={() => void handleDownloadFlyerPng()}
                className="py-2.5 px-4 rounded-xl border border-gray-300 hover:bg-gray-50 disabled:opacity-60 text-gray-800 font-bold cursor-pointer"
              >
                {exportingFlyer ? "Rendering PNG..." : "⬇️ Download Flyer PNG"}
              </button>
              <button
                type="button"
                disabled={exportingFlyer}
                onClick={() => void handleShareFlyerToWhatsApp()}
                className="py-2.5 px-4 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold text-center shadow-xs cursor-pointer"
              >
                💬 Share Flyer to WhatsApp ↗
              </button>
            </div>
          </div>

          {/* Right Live Visual Card Canvas (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-[#F8FAFC] rounded-3xl p-6 border border-slate-200/80">
            <div
              ref={cardPreviewRef}
              className={`w-full transition-all duration-300 overflow-hidden shadow-[0_24px_60px_-15px_rgba(13,92,58,0.22)] border ${
                format === "STORY_9_16"
                  ? "max-w-[330px] rounded-[32px]"
                  : "max-w-[390px] rounded-[28px]"
              } ${
                themeStyle === "EMERALD"
                  ? "bg-gradient-to-br from-[#0d5c3a] via-[#0b4b2f] to-[#063520] text-white border-emerald-800"
                  : themeStyle === "GOLD"
                    ? "bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/50 text-gray-900 border-amber-200"
                    : "bg-white text-gray-900 border-slate-200"
              }`}
            >
              {format === "QR_TABLE_TENT" ? (
                <div className="p-7 text-center space-y-5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
                    <span>✓ Verified Caterlog Storefront</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black tracking-tight">
                      {vendor.businessName}
                    </h3>
                    <p className="text-xs opacity-80 mt-1">
                      Scan with your phone camera to browse our live catalog &amp; checkout instantly
                    </p>
                  </div>
                  <div className="w-48 h-48 mx-auto p-3 rounded-3xl bg-white shadow-lg border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={realQrSrc}
                      alt={`Scannable QR code for ${storeUrl}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono font-bold opacity-90">
                      {storeUrl}
                    </div>
                    <div className="text-[11px] opacity-75">
                      WhatsApp Order Line: {vendor.whatsappPhone}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={`relative w-full overflow-hidden bg-slate-950 text-white ${
                    format === "STORY_9_16" ? "aspect-[9/16]" : "aspect-square"
                  }`}
                >
                  {/* Full-bleed edge-to-edge product image */}
                  {activeProduct?.primaryImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveImageUrl(activeProduct.primaryImageUrl)}
                      alt={activeProduct.name}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0d5c3a] via-[#0b4b2f] to-[#063520] flex items-center justify-center text-6xl">
                      🛍️
                    </div>
                  )}

                  {/* Top & bottom editorial gradient scrims so overlaid text pops cleanly */}
                  <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/95 via-black/70 to-transparent pointer-events-none" />

                  {/* Overlaid Top Brand Strip + Promo Pill */}
                  <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 shadow-sm ${
                          themeStyle === "GOLD"
                            ? "bg-amber-400 text-slate-950"
                            : "bg-[#00c068] text-slate-950"
                        }`}
                      >
                        {vendor.businessName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold leading-tight truncate drop-shadow-sm">
                          {vendor.businessName}
                        </div>
                        <div className="text-[10px] text-white/80">
                          ✓ Verified Store
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wider shrink-0 shadow-sm ${
                        themeStyle === "GOLD"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-[#00c068] text-slate-950"
                      }`}
                    >
                      {customHeadline}
                    </span>
                  </div>

                  {/* Overlaid Bottom Product Details, Price & Scannable QR */}
                  <div className="absolute inset-x-0 bottom-0 z-10 p-4 space-y-2.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-mono font-bold text-emerald-300">
                      Reply &ldquo;{activeProduct?.skuCode || "CATALOG"}&rdquo; to Order
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-base font-black leading-tight text-white drop-shadow-sm line-clamp-2">
                          {activeProduct?.name || vendor.businessName}
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`text-xl font-black tracking-tight drop-shadow-sm ${
                              themeStyle === "GOLD" ? "text-amber-400" : "text-[#00e67a]"
                            }`}
                          >
                            {activeProduct?.basePriceFormatted || "Shop Now"}
                          </span>
                          {comparePrice &&
                            activeProduct &&
                            comparePrice > activeProduct.basePriceNaira && (
                              <span className="text-[11px] line-through text-white/60">
                                ₦{comparePrice.toLocaleString()}
                              </span>
                            )}
                        </div>
                        <div className="text-[11px] font-mono font-bold text-white/90 truncate max-w-[195px]">
                          {storeUrl}
                        </div>
                        <div className="text-[10px] text-white/70">
                          WhatsApp: {vendor.whatsappPhone}
                        </div>
                      </div>

                      <div className="w-16 h-16 p-1 rounded-xl bg-white shrink-0 shadow-lg">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={realQrSrc}
                          alt={`Scannable QR code for ${qrTargetUrl}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
