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
  const [format, setFormat] = useState<
    "STORY_9_16" | "SQUARE_1_1" | "STORE_LINK_CARD" | "QR_TABLE_TENT"
  >("STORY_9_16");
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
    format !== "QR_TABLE_TENT" && format !== "STORE_LINK_CARD" && activeProduct
      ? `${fullStoreUrl.replace(/\/+$/, "")}/product/${encodeURIComponent(activeProduct.skuCode)}`
      : fullStoreUrl;
  const realQrSrc = buildRealQrImageUrl(qrTargetUrl, 320);

  const topFourProducts = products.slice(0, 4);
  const storeAccent =
    themeStyle === "GOLD"
      ? "#B45309"
      : themeStyle === "DAYLIGHT"
        ? "#0F172A"
        : vendor.storefrontConfig?.theme?.accentColor || "#556B45";
  const storeHeroHeadline =
    vendor.storefrontConfig?.copy?.heroTitle || "Elevate Your Everyday";
  const storeHeroSub =
    vendor.storefrontConfig?.copy?.heroDescription ||
    `Timeless quality & curated essentials from ${vendor.businessName}.`;
  const storeHeroImg =
    vendor.storefrontConfig?.copy?.heroImageUrl ||
    topFourProducts[0]?.primaryImageUrl ||
    "";

  const renderFlyerPngBlob = async (): Promise<Blob | null> => {
    const isStory = format === "STORY_9_16";
    const isStoreCard = format === "STORE_LINK_CARD";
    const width = 1080;
    const height = isStoreCard ? 1520 : isStory ? 1920 : 1080;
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

    if (format === "STORE_LINK_CARD") {
      // Exact shared storelink.jpg studio showcase layout
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#FFFFFF");
      bgGrad.addColorStop(0.55, "#F8FAFC");
      bgGrad.addColorStop(1, "#F1F5F9");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle corner dot grids
      ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 6; c++) {
          ctx.beginPath();
          ctx.arc(48 + c * 22, 48 + r * 22, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(width - 170 + c * 22, height - 340 + r * 22, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Centered store mark
      ctx.fillStyle = storeAccent;
      drawRoundedRect(width / 2 - 34, 54, 68, 68, 18);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 34px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(vendor.businessName.charAt(0).toUpperCase(), width / 2, 100);

      // Bold centered display title + accent underline + subtitle
      ctx.fillStyle = "#111827";
      ctx.font = "900 62px system-ui, -apple-system, sans-serif";
      ctx.fillText(vendor.businessName.toUpperCase().slice(0, 22), width / 2, 198);
      ctx.fillStyle = storeAccent;
      drawRoundedRect(width / 2 - 44, 222, 88, 6, 3);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.font = "600 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(`Official Online Storefront • ${storeUrl}`, width / 2, 272);

      // Elevated browser/tablet showcase card
      const fx = 68;
      const fy = 316;
      const fw = width - 136;
      const fh = 1010;
      ctx.save();
      ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
      ctx.shadowBlur = 48;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = "#FFFFFF";
      drawRoundedRect(fx, fy, fw, fh, 28);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 2;
      drawRoundedRect(fx, fy, fw, fh, 28);
      ctx.stroke();

      // Announcement strip
      ctx.save();
      drawRoundedRect(fx, fy, fw, fh, 28);
      ctx.clip();

      ctx.fillStyle = "#111827";
      ctx.fillRect(fx, fy, fw, 42);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "700 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `VERIFIED ONLINE STORE · ${(vendor.baseCity || "LAGOS").toUpperCase()} · INSTANT CHECKOUT`,
        width / 2,
        fy + 27
      );

      // Navbar
      ctx.fillStyle = "#111827";
      ctx.font = "900 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(vendor.businessName.toUpperCase().slice(0, 18), fx + 34, fy + 86);
      ctx.fillStyle = "#64748B";
      ctx.font = "700 15px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SHOP     COLLECTIONS     BEST SELLERS     CONTACT", width / 2 + 20, fy + 85);

      // Split Hero section
      const hy = fy + 112;
      const hh = 360;
      ctx.fillStyle = "#F3F4F3";
      ctx.fillRect(fx + 28, hy, fw - 56, hh);

      ctx.textAlign = "left";
      ctx.fillStyle = "#64748B";
      ctx.font = "800 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("NEW COLLECTION", fx + 62, hy + 68);

      ctx.fillStyle = "#111827";
      ctx.font = "900 44px system-ui, -apple-system, sans-serif";
      const hWords = storeHeroHeadline.split(/\s+/);
      const hLine1 = hWords.slice(0, Math.ceil(hWords.length / 2)).join(" ");
      const hLine2 = hWords.slice(Math.ceil(hWords.length / 2)).join(" ");
      ctx.fillText(hLine1.slice(0, 20), fx + 62, hy + 126);
      if (hLine2) {
        ctx.fillStyle = storeAccent;
        ctx.fillText(hLine2.slice(0, 20), fx + 62, hy + 178);
      }

      ctx.fillStyle = "#64748B";
      ctx.font = "500 19px system-ui, -apple-system, sans-serif";
      ctx.fillText(storeHeroSub.slice(0, 42), fx + 62, hy + 224);

      ctx.fillStyle = storeAccent;
      drawRoundedRect(fx + 62, hy + 258, 174, 48, 8);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SHOP NOW", fx + 62 + 87, hy + 288);

      // Hero photo on right
      const heroImgEl = await loadImageCrossOrigin(resolveImageUrl(storeHeroImg));
      if (heroImgEl && heroImgEl.naturalWidth > 0) {
        ctx.drawImage(heroImgEl, fx + fw / 2 + 12, hy + 18, fw / 2 - 58, hh - 36);
      }

      // 4-item Trust Strip
      const ty = hy + hh + 34;
      const trustLabels = ["FAST DELIVERY", "PREMIUM QUALITY", "VERIFIED STORE", "SECURE CHECKOUT"];
      trustLabels.forEach((lbl, idx) => {
        const tx = fx + 36 + idx * ((fw - 72) / 4) + (fw - 72) / 8;
        ctx.fillStyle = "#111827";
        ctx.font = "800 14px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(lbl, tx, ty);
      });

      // BEST SELLERS title + 4 cards
      ctx.fillStyle = "#111827";
      ctx.font = "900 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BEST SELLERS", width / 2, ty + 54);

      const gridY = ty + 82;
      const cardGap = 18;
      const cardW = (fw - 72 - cardGap * 3) / 4;
      for (let i = 0; i < Math.min(4, topFourProducts.length); i++) {
        const prod = topFourProducts[i]!;
        const cx = fx + 36 + i * (cardW + cardGap);
        ctx.fillStyle = "#F4F5F6";
        drawRoundedRect(cx, gridY, cardW, 210, 12);
        ctx.fill();

        const pImg = await loadImageCrossOrigin(resolveImageUrl(prod.primaryImageUrl));
        if (pImg && pImg.naturalWidth > 0) {
          ctx.save();
          drawRoundedRect(cx, gridY, cardW, 210, 12);
          ctx.clip();
          ctx.drawImage(pImg, cx, gridY, cardW, 210);
          ctx.restore();
        }

        ctx.fillStyle = "#111827";
        ctx.font = "800 15px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(prod.name.toUpperCase().slice(0, 16), cx + cardW / 2, gridY + 240);
        ctx.fillStyle = "#64748B";
        ctx.font = "700 16px system-ui, -apple-system, sans-serif";
        ctx.fillText(prod.basePriceFormatted, cx + cardW / 2, gridY + 268);

        ctx.fillStyle = storeAccent;
        drawRoundedRect(cx + 16, gridY + 284, cardW - 32, 34, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 12px system-ui, -apple-system, sans-serif";
        ctx.fillText("ADD TO CART", cx + cardW / 2, gridY + 306);
      }

      ctx.restore();

      // Bottom CTA footer
      ctx.fillStyle = "#111827";
      ctx.font = "800 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`SHOP LIVE → ${storeUrl}`, width / 2, height - 76);
      ctx.textAlign = "left";
    } else if (format === "QR_TABLE_TENT") {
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
                    id: "STORE_LINK_CARD" as const,
                    title: "🔗 Storefront Link Showcase Card",
                    desc: "Editorial storefront mockup with your Hero, Theme & Top 4 Best Sellers",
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

            {format !== "QR_TABLE_TENT" && format !== "STORE_LINK_CARD" && (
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
              {format === "STORE_LINK_CARD" ? (
                <div className="bg-gradient-to-b from-white via-slate-50 to-slate-100 text-slate-900 p-4 space-y-3">
                  {/* Top Editorial Centered Brand Header (matches shared storelink.jpg) */}
                  <div className="text-center space-y-1">
                    <div
                      className="w-7 h-7 rounded-lg text-white font-black text-xs flex items-center justify-center mx-auto shadow-xs"
                      style={{ backgroundColor: storeAccent }}
                    >
                      {vendor.businessName.charAt(0).toUpperCase()}
                    </div>
                    <h3 className="text-base font-black tracking-wide uppercase text-slate-900 leading-tight">
                      {vendor.businessName}
                    </h3>
                    <div
                      className="w-8 h-0.5 rounded-full mx-auto"
                      style={{ backgroundColor: storeAccent }}
                    />
                    <p className="text-[9px] font-semibold text-slate-500">
                      Official Online Storefront • {storeUrl}
                    </p>
                  </div>

                  {/* Elevated Browser / Tablet Storefront Frame */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.2)] overflow-hidden">
                    <div className="bg-slate-900 text-white text-[7px] font-bold tracking-widest uppercase text-center py-1 px-2 truncate">
                      VERIFIED ONLINE STORE · {vendor.baseCity || "LAGOS"} · INSTANT CHECKOUT
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 text-[7px]">
                      <span className="font-black tracking-wider uppercase truncate max-w-[90px]">
                        {vendor.businessName}
                      </span>
                      <div className="flex items-center gap-2 text-slate-400 font-bold">
                        <span className="text-slate-900">SHOP</span>
                        <span>COLLECTIONS</span>
                        <span>BEST SELLERS</span>
                      </div>
                      <span>🛍️</span>
                    </div>

                    {/* Split Hero */}
                    <div className="bg-[#F3F4F3] p-3 grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6 space-y-1">
                        <div className="text-[7px] font-extrabold tracking-widest uppercase text-slate-500">
                          NEW COLLECTION
                        </div>
                        <div className="text-xs font-black leading-tight text-slate-900">
                          {storeHeroHeadline}
                        </div>
                        <p className="text-[8px] text-slate-500 line-clamp-2 leading-snug">
                          {storeHeroSub}
                        </p>
                        <span
                          className="inline-block text-[7px] font-extrabold uppercase tracking-wider text-white px-2.5 py-1 rounded"
                          style={{ backgroundColor: storeAccent }}
                        >
                          SHOP NOW
                        </span>
                      </div>
                      <div className="col-span-6 aspect-[4/3] rounded-lg overflow-hidden bg-slate-200">
                        {storeHeroImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveImageUrl(storeHeroImg)}
                            alt={vendor.businessName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl">
                            🛍️
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4-Item Trust Strip */}
                    <div className="grid grid-cols-4 gap-1 px-2.5 py-1.5 border-y border-slate-100 text-center text-[6.5px] font-bold text-slate-600">
                      <div>📦 FAST DELIVERY</div>
                      <div>★ TOP QUALITY</div>
                      <div>✓ VERIFIED</div>
                      <div>🔒 SECURE PAY</div>
                    </div>

                    {/* Best Sellers 4-Column Grid */}
                    <div className="p-2.5 space-y-1.5">
                      <div className="text-center text-[8px] font-black tracking-widest uppercase text-slate-800">
                        BEST SELLERS
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {topFourProducts.map((p) => (
                          <div key={p.id} className="flex flex-col items-center text-center gap-1">
                            <div className="w-full aspect-square rounded-md overflow-hidden bg-slate-100 border border-slate-200/70">
                              {p.primaryImageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={resolveImageUrl(p.primaryImageUrl)}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs">
                                  🛍️
                                </div>
                              )}
                            </div>
                            <div className="text-[7px] font-extrabold uppercase truncate w-full text-slate-900">
                              {p.name}
                            </div>
                            <div className="text-[7px] font-bold text-slate-500">
                              {p.basePriceFormatted}
                            </div>
                            <span
                              className="w-full text-[6.5px] font-extrabold text-white py-0.5 rounded"
                              style={{ backgroundColor: storeAccent }}
                            >
                              ADD TO CART
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : format === "QR_TABLE_TENT" ? (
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
