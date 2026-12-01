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
    const height = isStory ? 1620 : 1080;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Background theme gradient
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

    // Header brand + headline
    ctx.fillStyle = fgColor;
    ctx.font = "bold 46px system-ui, -apple-system, sans-serif";
    ctx.fillText(vendor.businessName, 72, 110);
    ctx.fillStyle = "#00c068";
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      format === "QR_TABLE_TENT" ? "VERIFIED CATERLOG STOREFRONT" : customHeadline.toUpperCase(),
      72,
      160
    );

    const qrImg = await loadImageCrossOrigin(realQrSrc);

    if (format === "QR_TABLE_TENT") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(290, 260, 500, 500);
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
      // Product photo frame
      const imgSize = isStory ? 936 : 560;
      const imgX = (width - imgSize) / 2;
      const imgY = 210;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(imgX, imgY, imgSize, imgSize);
      const prodSrc = activeProduct?.primaryImageUrl
        ? resolveImageUrl(activeProduct.primaryImageUrl)
        : "";
      const prodImg = await loadImageCrossOrigin(prodSrc);
      if (prodImg) {
        ctx.drawImage(prodImg, imgX, imgY, imgSize, imgSize);
      }

      // Details & QR footer
      const footerY = imgY + imgSize + 64;
      ctx.fillStyle = fgColor;
      ctx.font = "bold 44px system-ui, -apple-system, sans-serif";
      ctx.fillText((activeProduct?.name || vendor.businessName).slice(0, 32), 72, footerY);

      ctx.fillStyle = "#00c068";
      ctx.font = "900 54px system-ui, -apple-system, sans-serif";
      ctx.fillText(activeProduct?.basePriceFormatted || "Shop Now", 72, footerY + 72);

      ctx.fillStyle = mutedColor;
      ctx.font = "600 26px monospace";
      ctx.fillText(storeUrl, 72, footerY + 130);

      if (qrImg) {
        const qrSize = 180;
        const qrX = width - qrSize - 72;
        const qrY = footerY - 30;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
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
                <div className="p-5 space-y-4">
                  {/* Top Brand Strip */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-emerald-500 text-white font-black text-xs flex items-center justify-center">
                        {vendor.businessName.charAt(0)}
                      </div>
                      <div>
                        <div className="text-xs font-extrabold leading-tight">
                          {vendor.businessName}
                        </div>
                        <div className="text-[10px] opacity-75">
                          ✓ Verified Store
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#00c068] text-slate-950">
                      {customHeadline}
                    </span>
                  </div>

                  {/* Product Photo */}
                  <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-white/15 shadow-md">
                    {activeProduct?.primaryImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveImageUrl(activeProduct.primaryImageUrl)}
                        alt={activeProduct.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">
                        🛍️
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/95 backdrop-blur-md text-gray-900 p-3 rounded-xl shadow-lg flex items-center justify-between">
                      <div className="min-w-0 pr-2">
                        <div className="text-[10px] font-mono font-bold text-emerald-700">
                          Reply &ldquo;{activeProduct?.skuCode || "CATALOG"}&rdquo;
                        </div>
                        <div className="text-xs font-extrabold truncate">
                          {activeProduct?.name || vendor.businessName}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {comparePrice &&
                          activeProduct &&
                          comparePrice > activeProduct.basePriceNaira && (
                            <div className="text-[10px] line-through text-gray-400">
                              ₦{comparePrice.toLocaleString()}
                            </div>
                          )}
                        <div className="text-sm font-black text-[#0d5c3a]">
                          {activeProduct?.basePriceFormatted || "Shop Now"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Call to Action + Mini QR */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                        Instant Checkout Link
                      </div>
                      <div className="text-xs font-mono font-bold truncate max-w-[190px]">
                        {storeUrl}
                      </div>
                      <div className="text-[10px] opacity-80">
                        WhatsApp: {vendor.whatsappPhone}
                      </div>
                    </div>
                    <div className="w-16 h-16 p-1 rounded-xl bg-white shrink-0 shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={realQrSrc}
                        alt={`Scannable QR code for ${qrTargetUrl}`}
                        className="w-full h-full object-contain"
                      />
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
