"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import { confirmDeleteProductWithCartImpact } from "@/lib/products/products-helpers";
import {
  BOOKING_TIER_OPTIONS,
  buildStructuredSku,
  buildStructuredVariantSku,
  type CustomFieldDraft,
  type ProductVariantDraft,
  type VendorCategoryNode,
} from "@/lib/products/sku-helpers";
import type { ProductItem } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";
import { ProductMediaGalleryPicker } from "./product-media-gallery-picker";
import { StructuredSkuPreview } from "./structured-sku-preview";
import { ProductCategorySelector } from "./product-category-selector";
import { ProductVariantsTable } from "./product-variants-table";

export interface ProductEditorModalProps {
  product?: ProductItem | null;
  existingProducts?: ProductItem[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: any) => Promise<boolean> | void;
  onDelete?: (skuCode: string) => Promise<boolean> | void;
}

export function ProductEditorModal({
  product,
  existingProducts = [],
  isOpen,
  onClose,
  onSave,
  onDelete,
}: ProductEditorModalProps) {
  const isEditing = Boolean(product);

  const [name, setName] = useState(product?.name || "");
  const [sku, setSku] = useState(
    product?.skuCode || buildStructuredSku("", "", existingProducts),
  );
  const [autoGenerateSku, setAutoGenerateSku] = useState(!product);
  const [category, setCategory] = useState(product?.category || "");
  const [vendorCategories, setVendorCategories] = useState<
    VendorCategoryNode[]
  >([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [description, setDescription] = useState(product?.description || "");
  const [customFields, setCustomFields] = useState<CustomFieldDraft[]>([]);

  const [wholesaleCost, setWholesaleCost] = useState(
    product ? Math.round(product.basePriceNaira * 0.75) : 7500,
  );
  const [sellingPrice, setSellingPrice] = useState(
    product?.basePriceNaira || 10000,
  );
  const [compareAtPrice, setCompareAtPrice] = useState<string>(
    product?.customFields?.compareAtPriceNaira || "",
  );
  const [productType, setProductType] = useState<"PHYSICAL" | "DIGITAL">(
    product?.customFields?.productType === "DIGITAL" ? "DIGITAL" : "PHYSICAL",
  );
  const [digitalDownloadUrl, setDigitalDownloadUrl] = useState<string>(
    product?.customFields?.digitalDownloadUrl || "",
  );
  const [stockTotal, setStockTotal] = useState(product?.stockTotal || 10);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [isPublished, setIsPublished] = useState(true);

  const [isBookable, setIsBookable] = useState(
    product?.customFields?.isBookable === "true" || false,
  );
  const [bookingMoq, setBookingMoq] = useState(
    product?.customFields?.bookingMoq
      ? Number(product.customFields.bookingMoq)
      : 10,
  );
  const [bookingDepositPercent, setBookingDepositPercent] = useState(
    product?.customFields?.bookingDepositPercent
      ? Number(product.customFields.bookingDepositPercent)
      : 30,
  );
  const [bookingLeadTimeDays, setBookingLeadTimeDays] = useState(
    product?.customFields?.bookingLeadTimeDays
      ? Number(product.customFields.bookingLeadTimeDays)
      : 14,
  );
  const [bookingAllowedTiers, setBookingAllowedTiers] = useState<string[]>(
    () => {
      const raw = product?.customFields?.bookingAllowedTiers;
      if (!raw || raw === "ALL") return ["ALL"];
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    },
  );

  const [images, setImages] = useState<string[]>(
    product?.primaryImageUrl ? [product.primaryImageUrl] : [],
  );
  const [hasVariants, setHasVariants] = useState(
    Boolean(product?.variants && product.variants.length > 0),
  );
  const [variants, setVariants] = useState<ProductVariantDraft[]>(
    product?.variants
      ? product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          priceNaira: v.priceNaira ?? product.basePriceNaira,
          stock: v.stock,
        }))
      : [],
  );

  // Fetch vendor categories when modal opens (AbortController-safe)
  useAsyncQuery<VendorCategoryNode[]>([isOpen, product?.id], {
    enabled: isOpen,
    fetcher: async () => {
      const res = await api.getVendorCategories();
      return Array.isArray(res.categories) ? res.categories : [];
    },
    onSuccess: (list) => {
      setVendorCategories(list);
      if (product) {
        const cfIds = (product.customFields?.categoryIds || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (cfIds.length > 0) {
          setSelectedCategoryIds(
            cfIds.filter((id) => list.some((c) => c.id === id)),
          );
        } else if (product.category) {
          const matched = list.find(
            (c) => c.name.toLowerCase() === product.category.toLowerCase(),
          );
          setSelectedCategoryIds(matched ? [matched.id] : []);
        } else {
          setSelectedCategoryIds([]);
        }
      } else {
        setSelectedCategoryIds([]);
      }
    },
  });

  // Hydrate fields whenever modal opens with a product
  useEffect(() => {
    if (product) {
      setName(product.name);
      setSku(product.skuCode);
      setCategory(product.category || "");
      setDescription(product.description || "");
      setSellingPrice(product.basePriceNaira);
      setWholesaleCost(
        product.customFields?.wholesalePriceNaira
          ? Number(product.customFields.wholesalePriceNaira)
          : Math.round(product.basePriceNaira * 0.75),
      );
      setCompareAtPrice(product.customFields?.compareAtPriceNaira || "");
      setProductType(
        product.customFields?.productType === "DIGITAL"
          ? "DIGITAL"
          : "PHYSICAL",
      );
      setDigitalDownloadUrl(product.customFields?.digitalDownloadUrl || "");
      setStockTotal(product.stockTotal);
      const parsedGallery = (() => {
        if (product.customFields?.galleryUrls) {
          try {
            const arr = JSON.parse(product.customFields.galleryUrls);
            if (Array.isArray(arr) && arr.length > 0) return arr as string[];
          } catch {
            // ignore
          }
        }
        return product.primaryImageUrl ? [product.primaryImageUrl] : [];
      })();
      setImages(parsedGallery);
      if (product.variants && product.variants.length > 0) {
        setHasVariants(true);
        setVariants(
          product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku,
            priceNaira: v.priceNaira ?? product.basePriceNaira,
            stock: v.stock,
          })),
        );
      } else {
        setHasVariants(false);
        setVariants([]);
      }
      if (product.customFields) {
        setCustomFields(
          Object.entries(product.customFields)
            .filter(
              ([key]) =>
                ![
                  "isBookable",
                  "bookingMoq",
                  "bookingDepositPercent",
                  "bookingLeadTimeDays",
                  "galleryUrls",
                  "compareAtPriceNaira",
                  "flashSalePercent",
                  "flashSaleLabel",
                  "productType",
                  "digitalDownloadUrl",
                ].includes(key),
            )
            .map(([key, value], i) => ({
              id: `cf-${i}-${Date.now()}`,
              name: key,
              value,
            })),
        );
        setIsBookable(product.customFields.isBookable === "true");
        setBookingMoq(
          product.customFields.bookingMoq
            ? Number(product.customFields.bookingMoq)
            : 10,
        );
        setBookingDepositPercent(
          product.customFields.bookingDepositPercent
            ? Number(product.customFields.bookingDepositPercent)
            : 30,
        );
        setBookingLeadTimeDays(
          product.customFields.bookingLeadTimeDays
            ? Number(product.customFields.bookingLeadTimeDays)
            : 14,
        );
      } else {
        setCustomFields([]);
        setIsBookable(false);
        setBookingMoq(10);
        setBookingDepositPercent(30);
        setBookingLeadTimeDays(14);
      }
    } else if (isOpen) {
      setName("");
      setAutoGenerateSku(true);
      setSku(buildStructuredSku("", "", existingProducts));
      setCategory("");
      setSelectedCategoryIds([]);
      setDescription("");
      setSellingPrice(10000);
      setWholesaleCost(7500);
      setCompareAtPrice("");
      setProductType("PHYSICAL");
      setDigitalDownloadUrl("");
      setStockTotal(10);
      setHasVariants(false);
      setVariants([]);
      setCustomFields([]);
      setImages([]);
      setIsBookable(false);
      setBookingMoq(10);
      setBookingDepositPercent(30);
      setBookingLeadTimeDays(14);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, isOpen]);

  // Live structured SKU auto-generation
  useEffect(() => {
    if (!isOpen || !autoGenerateSku) return;
    const effectiveCat = category.trim() || "General";
    const otherProducts = product
      ? existingProducts.filter(
          (p) => p.skuCode.toUpperCase() !== product.skuCode.toUpperCase(),
        )
      : existingProducts;
    setSku(buildStructuredSku(name, effectiveCat, otherProducts));
  }, [name, category, autoGenerateSku, isOpen, existingProducts, product]);

  // Keep variant SKUs synced when parent SKU changes
  useEffect(() => {
    if (!sku || variants.length === 0) return;
    const used = new Set<string>();
    setVariants((prev) =>
      prev.map((v, idx) => ({
        ...v,
        sku: buildStructuredVariantSku(sku, v.name, idx, used),
      })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sku]);

  const toggleBookingTier = (tierId: string) => {
    if (tierId === "ALL") {
      setBookingAllowedTiers(["ALL"]);
      return;
    }
    setBookingAllowedTiers((prev) => {
      const withoutAll = prev.filter((t) => t !== "ALL");
      const next = withoutAll.includes(tierId)
        ? withoutAll.filter((t) => t !== tierId)
        : [...withoutAll, tierId];
      return next.length === 0 ? ["ALL"] : next;
    });
  };

  const saveMutation = useAsyncMutation(
    async () => {
      const selectedCats = vendorCategories.filter((c) =>
        selectedCategoryIds.includes(c.id),
      );
      const finalCategory =
        selectedCats[0]?.name || category.trim() || "Uncategorized";

      const customFieldsRecord: Record<string, string> = {};
      for (const cf of customFields) {
        if (cf.name.trim() && cf.value.trim()) {
          customFieldsRecord[cf.name.trim()] = cf.value.trim();
        }
      }
      if (selectedCats.length > 0) {
        customFieldsRecord["categoryIds"] = selectedCats
          .map((c) => c.id)
          .join(",");
        customFieldsRecord["categoryNames"] = selectedCats
          .map((c) => c.name)
          .join(",");
      }

      if (isBookable) {
        customFieldsRecord["isBookable"] = "true";
        customFieldsRecord["bookingMoq"] = String(bookingMoq);
        customFieldsRecord["bookingDepositPercent"] = String(
          bookingDepositPercent,
        );
        customFieldsRecord["bookingLeadTimeDays"] = String(bookingLeadTimeDays);
        customFieldsRecord["bookingAllowedTiers"] =
          bookingAllowedTiers.includes("ALL")
            ? "ALL"
            : bookingAllowedTiers.join(",");
      } else {
        customFieldsRecord["isBookable"] = "false";
      }

      if (wholesaleCost > 0) {
        customFieldsRecord["wholesalePriceNaira"] = String(wholesaleCost);
      }
      if (images.length > 0) {
        customFieldsRecord["galleryUrls"] = JSON.stringify(images);
      }
      if (Number(compareAtPrice) > sellingPrice) {
        customFieldsRecord["compareAtPriceNaira"] = String(
          Number(compareAtPrice),
        );
      }
      customFieldsRecord["productType"] = productType;
      if (productType === "DIGITAL" && digitalDownloadUrl.trim()) {
        customFieldsRecord["digitalDownloadUrl"] = digitalDownloadUrl.trim();
      }

      await onSave({
        skuCode: sku,
        name,
        category: finalCategory,
        description,
        priceNaira: sellingPrice,
        wholesaleCost,
        stockTotal: hasVariants
          ? variants.reduce((acc, v) => acc + v.stock, 0)
          : stockTotal,
        primaryImageUrl: images[0],
        variants: hasVariants ? variants : [],
        customFields:
          Object.keys(customFieldsRecord).length > 0
            ? customFieldsRecord
            : undefined,
        isPublished,
      });
      onClose();
    },
    { fallbackErrorMessage: "Failed to save product." },
  );

  const deleteMutation = useAsyncMutation(
    async () => {
      if (!product || !onDelete) return;
      const confirmed = await confirmDeleteProductWithCartImpact(product);
      if (!confirmed) return;
      await onDelete(product.skuCode);
      onClose();
    },
    { fallbackErrorMessage: "Failed to delete product." },
  );

  const grossProfit = sellingPrice - wholesaleCost;
  const marginPercent = Math.round((grossProfit / (sellingPrice || 1)) * 100);

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge={isEditing ? "Edit Product SKU" : "Create New Product"}
      title={isEditing ? product?.name || "Edit Product" : "Add New Product & Variants"}
      subtitle="Set retail margins, variant attributes, and sync to WhatsApp Catalog."
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span>Publish live to WhatsApp &amp; payment links</span>
          </label>

          <div className="flex items-center gap-2">
            {isEditing && onDelete && (
              <Button
                variant="danger-outline"
                size="sm"
                loading={deleteMutation.loading}
                disabled={deleteMutation.loading}
                onClick={() => void deleteMutation.run()}
              >
                🗑️ Delete Product
              </Button>
            )}
            <Button variant="default" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="solid"
              size="sm"
              loading={saveMutation.loading}
              disabled={saveMutation.loading}
              onClick={() => void saveMutation.run()}
            >
              {isEditing ? "Save Product Changes" : "Create Product"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Section 1: Multi-Photo Gallery */}
        <ProductMediaGalleryPicker images={images} onChange={setImages} />

        {/* Section 2: Basic Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Product Title *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
            />
          </div>

          <StructuredSkuPreview
            sku={sku}
            autoGenerateSku={autoGenerateSku}
            isEditing={isEditing}
            onSkuChange={setSku}
            onToggleAutoGenerate={() => setAutoGenerateSku((prev) => !prev)}
          />

          <ProductCategorySelector
            vendorCategories={vendorCategories}
            selectedCategoryIds={selectedCategoryIds}
            onVendorCategoriesChange={setVendorCategories}
            onSelectedCategoryIdsChange={setSelectedCategoryIds}
            onPrimaryCategoryNameChange={setCategory}
          />

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Product Description (Sent by Co-Pilot upon inquiry)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 leading-relaxed"
            />
          </div>
        </div>

        {/* Section 2.5: Custom Attributes & Specifications */}
        <div className="bg-gray-50/60 border border-gray-200/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                <span>🏷️</span>
                <span>Custom Attributes &amp; Specifications</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Add custom fields (e.g. Color, Material, Size, Brand, Gender,
                Warranty) for buyers and your AI Co-Pilot.
              </p>
            </div>
            <Button
              variant="highlight"
              size="xs"
              onClick={() =>
                setCustomFields((prev) => [
                  ...prev,
                  { id: `cf-${Date.now()}`, name: "", value: "" },
                ])
              }
            >
              + Add Custom Field
            </Button>
          </div>

          {customFields.length === 0 ? (
            <div className="text-center py-4 border border-dashed border-gray-200 rounded-xl text-xs text-gray-400">
              No custom fields added yet. Tap{" "}
              <strong>+ Add Custom Field</strong> to add attributes like Color,
              Size, or Material.
            </div>
          ) : (
            <div className="space-y-2">
              {customFields.map((cf) => (
                <div key={cf.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Field name (e.g. Color, Brand, Material)"
                    value={cf.name}
                    onChange={(e) =>
                      setCustomFields((prev) =>
                        prev.map((item) =>
                          item.id === cf.id
                            ? { ...item, name: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="w-1/3 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. Burgundy, Nike, Genuine Leather)"
                    value={cf.value}
                    onChange={(e) =>
                      setCustomFields((prev) =>
                        prev.map((item) =>
                          item.id === cf.id
                            ? { ...item, value: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCustomFields((prev) =>
                        prev.filter((item) => item.id !== cf.id),
                      )
                    }
                    className="text-gray-400 hover:text-rose-600 p-2 text-sm cursor-pointer"
                    title="Remove Field"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Pricing & Margin Calculator */}
        <div className="bg-gray-50 border border-gray-200/70 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Pricing, Cost &amp; Profit Margins
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-500">
                Gross Margin:
              </span>
              <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                {marginPercent}% (₦{grossProfit.toLocaleString()} profit/unit)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                Wholesale Cost (NGN)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs font-bold">
                  ₦
                </span>
                <input
                  type="number"
                  value={wholesaleCost}
                  onChange={(e) =>
                    setWholesaleCost(Number(e.target.value) || 0)
                  }
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                Selling Retail Price (NGN) *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs font-bold">
                  ₦
                </span>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-900 font-bold focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                Strike-Through Original (₦)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs font-bold">
                  ₦
                </span>
                <input
                  type="number"
                  placeholder="Optional e.g. 15000"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                Product Fulfillment Type
              </label>
              <select
                value={productType}
                onChange={(e) =>
                  setProductType(e.target.value as "PHYSICAL" | "DIGITAL")
                }
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
              >
                <option value="PHYSICAL">📦 Physical Merchandise</option>
                <option value="DIGITAL">⚡ Digital / Instant Access</option>
              </select>
            </div>
          </div>

          {productType === "DIGITAL" && (
            <div className="pt-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
                Digital Delivery URL / Access Link (Sent automatically after
                payment)
              </label>
              <input
                type="url"
                placeholder="https://drive.google.com/... or digital access link"
                value={digitalDownloadUrl}
                onChange={(e) => setDigitalDownloadUrl(e.target.value)}
                className="w-full bg-white border border-emerald-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          )}
        </div>

        {/* Section 4: Variants Matrix */}
        <ProductVariantsTable
          parentSku={sku}
          sellingPrice={sellingPrice}
          hasVariants={hasVariants}
          onHasVariantsChange={setHasVariants}
          stockTotal={stockTotal}
          onStockTotalChange={setStockTotal}
          lowStockThreshold={lowStockThreshold}
          onLowStockThresholdChange={setLowStockThreshold}
          variants={variants}
          onVariantsChange={setVariants}
        />

        {/* Section 5: Wholesale & Advance Booking Rules */}
        <div className="bg-gray-50/70 border border-gray-200/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                <span>📦</span>
                <span>Wholesale &amp; Advance Booking Rules</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5 max-w-lg">
                Allow bulk wholesale buyers and reseller networks to reserve
                inventory in advance with an upfront escrow deposit.
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isBookable}
                onChange={(e) => setIsBookable(e.target.checked)}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-gray-800">
                {isBookable ? "✓ Bookable" : "Not Bookable"}
              </span>
            </label>
          </div>

          {isBookable && (
            <div className="space-y-4 pt-2 border-t border-gray-200/60">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Minimum Order Quantity (MOQ)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      value={bookingMoq}
                      onChange={(e) =>
                        setBookingMoq(Number(e.target.value) || 1)
                      }
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-bold focus:outline-none focus:border-emerald-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] text-gray-400">
                      units min.
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Required Escrow Deposit %
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={bookingDepositPercent}
                      onChange={(e) =>
                        setBookingDepositPercent(Number(e.target.value) || 30)
                      }
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-bold focus:outline-none focus:border-emerald-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] text-gray-400">
                      % escrow
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Lead Time (Days to Dispatch)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      value={bookingLeadTimeDays}
                      onChange={(e) =>
                        setBookingLeadTimeDays(Number(e.target.value) || 14)
                      }
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-bold focus:outline-none focus:border-emerald-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] text-gray-400">
                      days
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-gray-700">
                  Eligible Subscription Tiers Allowed to Book
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {BOOKING_TIER_OPTIONS.map((tier) => {
                    const active = bookingAllowedTiers.includes(tier.id);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => toggleBookingTier(tier.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          active
                            ? "bg-[#0d5c3a] text-white border-[#0d5c3a] shadow-2xs"
                            : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {active ? "✓ " : ""}
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-gray-500">
                  Only merchants on the selected subscription tier(s) can place
                  advance bookings for this product, and must pay the required
                  deposit upfront.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

export default ProductEditorModal;
