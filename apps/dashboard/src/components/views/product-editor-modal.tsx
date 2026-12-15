"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { api, resolveImageUrl } from "@/lib/api";
import { confirmAction } from "../utility/feedback-provider";
import type { ProductItem } from "@/lib/types";

interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  priceNaira: number;
  stock: number;
}

interface CustomFieldItem {
  id: string;
  name: string;
  value: string;
}

export const PRESET_CATEGORIES: string[] = [];

export function resolveStructuredSkuPrefix(
  name: string,
  category?: string,
): string {
  const n = (name || "").toUpperCase();
  const c = (category || "").toUpperCase();
  const combined = `${n} ${c}`;

  if (/\b(BAG|TOTE|HANDBAG|PURSE|BACKPACK|CLUTCH|WALLET|POUCH)\b/.test(n))
    return "BAG";
  if (
    /\b(HEEL|SHOE|BOOT|SNEAKER|SLIDE|SANDAL|LOAFER|MULE|SLIPPER|FOOTWEAR)\b/.test(
      n,
    )
  )
    return "SHOE";
  if (/\b(FLASK|BOTTLE|TUMBLER|MUG|THERMOS)\b/.test(n)) return "FLASK";
  if (/\b(WIG|FRONTAL|CLOSURE|BRAID|BUNDLE|HAIR EXTENSION)\b/.test(combined))
    return "HAIR";
  if (
    /\b(PERFUME|OUD|SCENT|FRAGRANCE|COLOGNE|DIFFUSER|BODY MIST)\b/.test(
      combined,
    )
  )
    return "SCNT";
  if (
    /\b(WATCH|NECKLACE|BRACELET|EARRING|RING|JEWELRY|SUNGLASS|EYEGLASS|CHAIN)\b/.test(
      combined,
    )
  )
    return "JEWL";
  if (
    /\b(PHONE|IPHONE|SAMSUNG|LAPTOP|MACBOOK|EARBUD|AIRPOD|POWERBANK|CHARGER|TABLET|GADGET)\b/.test(
      combined,
    )
  )
    return "TECH";
  if (
    /\b(TV|FRIDGE|FREEZER|FAN|IRON|SPEAKER|INVERTER|GENERATOR|APPLIANCE|MICROWAVE)\b/.test(
      combined,
    )
  )
    return "ELEC";
  if (
    /\b(POT|PAN|BLENDER|KETTLE|PLATE|CUTLERY|KITCHEN|COOKWARE|UTENSIL)\b/.test(
      combined,
    )
  )
    return "KITCH";
  if (
    /\b(FOOD|LUNCH|CAKE|SNACK|RICE|MEAL|CHOPS|PASTRY|HONEY|SPICE|GROCER|CATERING)\b/.test(
      combined,
    )
  )
    return "FOOD";
  if (
    /\b(COSMETIC|CREAM|LOTION|SERUM|SOAP|BUTTER|MAKEUP|BEAUTY|SKINCARE|GLOW|CLEANSER)\b/.test(
      combined,
    )
  )
    return "GLOW";
  if (
    /\b(DRESS|SHIRT|GOWN|HOODIE|TOP|PANTS|TROUSER|SUIT|JACKET|WEAR|CLOTH|ABAYA|ANKARA|KAFTAN|SKIRT|JEAN|APPAREL)\b/.test(
      combined,
    )
  )
    return "WEAR";
  if (
    /\b(BED|SHEET|DUVET|PILLOW|CURTAIN|RUG|LAMP|CHAIR|TABLE|DECOR|FURNITURE)\b/.test(
      combined,
    )
  )
    return "HOME";
  if (
    /\b(VITAMIN|SUPPLEMENT|GYM|TEA|HERB|FITNESS|WELLNESS|HEALTH)\b/.test(
      combined,
    )
  )
    return "HLTH";
  if (/\b(BABY|KID|TOY|DIAPER|STROLLER|INFANT)\b/.test(combined)) return "KIDS";
  if (/\b(BOOK|JOURNAL|PLANNER|PEN|STATIONERY|CRAFT)\b/.test(combined))
    return "BOOK";
  if (/\b(CAR|AUTO|TIRE|BATTERY|TOOL|HELMET)\b/.test(combined)) return "AUTO";

  if (/SHOES|BAGS|FOOTWEAR/.test(c)) return "SHOE";
  if (/FASHION|APPAREL/.test(c)) return "WEAR";
  if (/BEAUTY|SKINCARE|COSMETIC/.test(c)) return "GLOW";

  const catToken = c.replace(/[^A-Z0-9]/g, "").slice(0, 4);
  if (
    catToken.length >= 3 &&
    catToken !== "GENE" &&
    catToken !== "CUST" &&
    catToken !== "OTHE"
  ) {
    return catToken;
  }

  const firstWord =
    n
      .trim()
      .split(/\s+/)[0]
      ?.replace(/[^A-Z0-9]/g, "") ?? "";
  if (firstWord.length >= 3) {
    return firstWord.slice(0, 4);
  }
  return "ITEM";
}

export function buildStructuredSku(
  name: string,
  category?: string,
  existingProducts: Array<{ skuCode: string }> = [],
): string {
  const prefix = resolveStructuredSkuPrefix(name, category);
  const existingUpper = new Set(
    existingProducts.map((p) => p.skuCode.toUpperCase()),
  );

  let maxIndex = 0;
  const prefixRegex = new RegExp(`^${prefix}-(\\d+)$`, "i");
  for (const prod of existingProducts) {
    const m = prod.skuCode.trim().match(prefixRegex);
    if (m?.[1]) {
      const num = parseInt(m[1], 10);
      if (Number.isFinite(num) && num > maxIndex) {
        maxIndex = num;
      }
    }
  }

  let index = maxIndex + 1;
  let candidate = `${prefix}-${String(index).padStart(2, "0")}`;
  while (existingUpper.has(candidate)) {
    index++;
    candidate = `${prefix}-${String(index).padStart(2, "0")}`;
  }
  return candidate;
}

export function buildStructuredVariantSku(
  parentSku: string,
  variantName: string,
  index: number,
  usedSkus: Set<string> = new Set(),
): string {
  const cleanParent = parentSku.trim().toUpperCase();
  const raw = (variantName || "").toUpperCase();

  const colorMap: Array<[RegExp, string]> = [
    [/\bBLACK\b/, "BLK"],
    [/\bGOLD\b/, "GLD"],
    [/\bSILVER\b/, "SLV"],
    [/\bWHITE\b/, "WHT"],
    [/\bGREEN\b/, "GRN"],
    [/\bBLUE\b/, "BLU"],
    [/\bPINK\b/, "PNK"],
    [/\bBROWN\b/, "BRN"],
    [/\bPURPLE\b/, "PRP"],
    [/\bYELLOW\b/, "YLW"],
    [/\bORANGE\b/, "ORG"],
    [/\bRED\b/, "RED"],
    [/\bTAN\b/, "TAN"],
    [/\bNAVY\b/, "NVY"],
    [/\bNUDE\b/, "NUD"],
  ];

  const sizeMatch = raw.match(
    /\b(\d{1,4}(?:ML|L|KG|G|IN|CM)?|XXXL|XXL|XL|XS|SM|MD|LG)\b/,
  );
  let colorCode = "";
  for (const [regex, abbr] of colorMap) {
    if (regex.test(raw)) {
      colorCode = abbr;
      break;
    }
  }

  let suffix = "";
  if (sizeMatch && colorCode) {
    suffix = `${sizeMatch[1]}${colorCode}`;
  } else if (sizeMatch) {
    const rest = raw
      .replace(sizeMatch[0], "")
      .replace(/\b(SIZE|COLOR|COLOUR|VOLUME|LENGTH)\b/g, "")
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3);
    suffix = `${sizeMatch[1]}${rest}`;
  } else if (colorCode) {
    suffix = colorCode;
  } else {
    suffix =
      raw
        .replace(/\b(SIZE|COLOR|COLOUR|VARIANT)\b/g, "")
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6) || `V${index + 1}`;
  }

  let candidate = `${cleanParent}-${suffix}`;
  let counter = 2;
  while (usedSkus.has(candidate)) {
    candidate = `${cleanParent}-${suffix}${counter}`;
    counter++;
  }
  usedSkus.add(candidate);
  return candidate;
}

interface ProductEditorModalProps {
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
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState(product?.name || "");
  const [sku, setSku] = useState(
    product?.skuCode || buildStructuredSku("", "", existingProducts),
  );
  const [autoGenerateSku, setAutoGenerateSku] = useState(!product);
  const [category, setCategory] = useState(product?.category || "");
  const [vendorCategories, setVendorCategories] = useState<
    Array<{ id: string; name: string; slug: string; parentId: string | null }>
  >([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [quickCatName, setQuickCatName] = useState("");
  const [quickCatParentId, setQuickCatParentId] = useState("");
  const [addingQuickCat, setAddingQuickCat] = useState(false);
  const [description, setDescription] = useState(product?.description || "");

  useEffect(() => {
    if (!isOpen) return;
    api
      .getVendorCategories()
      .then((res) => {
        const list = Array.isArray(res.categories) ? res.categories : [];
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
      })
      .catch(() => {});
  }, [isOpen, product]);

  // Custom Fields (Key-Value attributes like Color, Size, Brand, Material)
  const [customFields, setCustomFields] = useState<CustomFieldItem[]>([]);

  // Pricing & Margins + Strike-Through Compare-At & Product Type (Physical vs Digital)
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

  // Wholesale & Advance Booking Settings (Product-Level)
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

  const BOOKING_TIER_OPTIONS = [
    { id: "ALL", label: "All Subscription Tiers" },
    { id: "starter", label: "Solo Brand / Starter" },
    { id: "reseller", label: "Dropshipper / Reseller" },
    { id: "growth", label: "Growth Vendor" },
    { id: "pro", label: "Pro / Concierge" },
  ] as const;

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

  // Images (Accepted: JPG, PNG, WEBP, GIF — max 5MB)
  const [images, setImages] = useState<string[]>(
    product?.primaryImageUrl ? [product.primaryImageUrl] : [],
  );
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [showAddImage, setShowAddImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ACCEPTED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageUploadError(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const rejected: string[] = [];
    for (const file of files) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        rejected.push(`${file.name} (exceeds 5MB)`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result;
        if (typeof dataUrl === "string") {
          const img = new Image();
          img.onload = () => {
            const maxDim = 960;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              const compressed = canvas.toDataURL("image/jpeg", 0.82);
              setImages((prev) => [...prev, compressed]);
            } else {
              setImages((prev) => [...prev, dataUrl]);
            }
          };
          img.onerror = () => setImages((prev) => [...prev, dataUrl]);
          img.src = dataUrl;
        }
      };
      reader.readAsDataURL(file);
    }

    if (rejected.length > 0) {
      setImageUploadError(
        `Skipped: ${rejected.join(", ")}. Accepted formats: JPG, PNG, WEBP, GIF (max 5MB each).`,
      );
    }
    e.target.value = "";
  };

  const handleSetCoverImage = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    setImages((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      return [target, ...prev.filter((_, i) => i !== idx)];
    });
  };

  // Variants Matrix
  const [hasVariants, setHasVariants] = useState(
    Boolean(product?.variants && product.variants.length > 0),
  );
  const [variants, setVariants] = useState<ProductVariant[]>(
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

  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState(sellingPrice);
  const [newVariantStock, setNewVariantStock] = useState(10);

  // Structured Color & Size Matrix Builder
  const [matrixColors, setMatrixColors] = useState<string[]>([]);
  const [matrixSizes, setMatrixSizes] = useState<string[]>([]);
  const [customColorInput, setCustomColorInput] = useState("");
  const [customSizeInput, setCustomSizeInput] = useState("");
  const [matrixDefaultStock, setMatrixDefaultStock] = useState(10);

  const PRESET_COLORS: Array<{ label: string; hex: string }> = [
    { label: "Black", hex: "#18181B" },
    { label: "White", hex: "#F9FAFB" },
    { label: "Navy", hex: "#1E3A8A" },
    { label: "Red", hex: "#DC2626" },
    { label: "Gold", hex: "#D4AF37" },
    { label: "Emerald", hex: "#059669" },
    { label: "Brown", hex: "#7C523E" },
    { label: "Beige", hex: "#E5D8C5" },
    { label: "Pink", hex: "#EC4899" },
    { label: "Grey", hex: "#6B7280" },
    { label: "Burgundy", hex: "#5B2333" },
    { label: "Blue", hex: "#2563EB" },
  ];
  const PRESET_SIZES = [
    "XS",
    "S",
    "M",
    "L",
    "XL",
    "XXL",
    "38",
    "39",
    "40",
    "41",
    "42",
    "43",
    "44",
    "45",
  ];

  const toggleMatrixColor = (label: string) => {
    setMatrixColors((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label],
    );
  };

  const toggleMatrixSize = (label: string) => {
    setMatrixSizes((prev) =>
      prev.includes(label) ? prev.filter((s) => s !== label) : [...prev, label],
    );
  };

  const handleGenerateMatrix = () => {
    const colorsToUse = [
      ...matrixColors,
      ...customColorInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    const sizesToUse = [
      ...matrixSizes,
      ...customSizeInput
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    ];
    const uniqueColors = Array.from(new Set(colorsToUse));
    const uniqueSizes = Array.from(new Set(sizesToUse));
    if (uniqueColors.length === 0 && uniqueSizes.length === 0) return;

    const combos: string[] = [];
    if (uniqueColors.length > 0 && uniqueSizes.length > 0) {
      for (const c of uniqueColors) {
        for (const s of uniqueSizes) {
          combos.push(`${c} / ${s}`);
        }
      }
    } else if (uniqueColors.length > 0) {
      combos.push(...uniqueColors);
    } else {
      combos.push(...uniqueSizes);
    }

    const existingNames = new Set(
      variants.map((v) => v.name.trim().toLowerCase()),
    );
    const usedSkus = new Set(variants.map((v) => v.sku.toUpperCase()));
    const additions: ProductVariant[] = [];
    combos.forEach((comboName, idx) => {
      if (existingNames.has(comboName.toLowerCase())) return;
      existingNames.add(comboName.toLowerCase());
      additions.push({
        id: `v-${Date.now()}-${idx}`,
        name: comboName,
        sku: buildStructuredVariantSku(
          sku,
          comboName,
          variants.length + additions.length,
          usedSkus,
        ),
        priceNaira: Number(sellingPrice) || 0,
        stock: Math.max(0, Number(matrixDefaultStock) || 0),
      });
    });

    if (additions.length > 0) {
      setVariants((prev) => [...prev, ...additions]);
    }
    setCustomColorInput("");
    setCustomSizeInput("");
  };

  const handleUpdateVariantField = (
    id: string,
    field: "priceNaira" | "stock",
    value: number,
  ) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === id ? { ...v, [field]: Math.max(0, value) } : v,
      ),
    );
  };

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
          } catch {}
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
              ([name]) =>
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
                ].includes(name),
            )
            .map(([name, value], i) => ({
              id: `cf-${i}-${Date.now()}`,
              name,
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
  }, [product, isOpen]);

  // Live structured SKU auto-generation when creating or auto-syncing a product
  useEffect(() => {
    if (!isOpen || !autoGenerateSku) return;
    const effectiveCat = category.trim() || "General";
    const otherProducts = product
      ? existingProducts.filter(
          (p) => p.skuCode.toUpperCase() !== product.skuCode.toUpperCase(),
        )
      : existingProducts;
    const nextSku = buildStructuredSku(name, effectiveCat, otherProducts);
    setSku(nextSku);
  }, [name, category, autoGenerateSku, isOpen, existingProducts, product]);

  // Keep variant SKUs structured (`<PARENT_SKU>-<VARIANT_TOKEN>`) whenever parent SKU changes
  useEffect(() => {
    if (!sku || variants.length === 0) return;
    const used = new Set<string>();
    setVariants((prev) =>
      prev.map((v, idx) => ({
        ...v,
        sku: buildStructuredVariantSku(sku, v.name, idx, used),
      })),
    );
  }, [sku]);

  // Computed Margins
  const grossProfit = sellingPrice - wholesaleCost;
  const marginPercent = Math.round((grossProfit / (sellingPrice || 1)) * 100);

  if (!isOpen) return null;

  const handleAddImage = () => {
    if (newImageUrl.trim()) {
      setImages([...images, newImageUrl.trim()]);
      setNewImageUrl("");
      setShowAddImage(false);
    }
  };

  const handleAddVariant = () => {
    if (!newVariantName.trim()) return;
    const used = new Set(variants.map((v) => v.sku.toUpperCase()));
    const newV: ProductVariant = {
      id: `v-${Date.now()}`,
      name: newVariantName.trim(),
      sku: buildStructuredVariantSku(
        sku,
        newVariantName.trim(),
        variants.length,
        used,
      ),
      priceNaira: Number(newVariantPrice) || sellingPrice,
      stock: Number(newVariantStock) || 0,
    };
    setVariants([...variants, newV]);
    setNewVariantName("");
  };

  const handleRemoveVariant = (id: string) => {
    setVariants(variants.filter((v) => v.id !== id));
  };

  const handleAddCustomField = () => {
    setCustomFields([
      ...customFields,
      { id: `cf-${Date.now()}`, name: "", value: "" },
    ]);
  };

  const handleUpdateCustomField = (id: string, name: string, value: string) => {
    setCustomFields(
      customFields.map((cf) => (cf.id === id ? { ...cf, name, value } : cf)),
    );
  };

  const handleRemoveCustomField = (id: string) => {
    setCustomFields(customFields.filter((cf) => cf.id !== id));
  };

  const handleSave = async () => {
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
      customFieldsRecord["bookingAllowedTiers"] = bookingAllowedTiers.includes(
        "ALL",
      )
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
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-slate-900/25 backdrop-blur-md overflow-hidden animate-backdrop-fade">
      <div className="bg-white rounded-none sm:rounded-[28px] max-w-3xl w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] p-4 sm:p-8 shadow-2xl border-0 sm:border border-gray-100 space-y-6 overflow-y-auto animate-popup-spring">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
                {isEditing ? "Edit Product SKU" : "Create New Product"}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isPublished
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {isPublished ? "Active · Listed" : "Draft · Unpublished"}
              </span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 mt-1">
              {isEditing ? product?.name : "Add New Product & Variants"}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Set retail margins, variant attributes, and sync to WhatsApp
              Catalog.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Section 1: Multi-Photo Gallery */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
            Product Image Gallery (WhatsApp Catalog Sync)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <div
                key={idx}
                className={`relative group rounded-2xl overflow-hidden border aspect-square bg-gray-50 flex items-center justify-center ${
                  idx === 0
                    ? "border-emerald-600 ring-2 ring-emerald-500/30"
                    : "border-gray-200"
                }`}
              >
                <img
                  src={img}
                  alt={`Product ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {idx === 0 ? (
                  <span className="absolute top-2 left-2 bg-[#0d5c3a] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                    ★ Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetCoverImage(idx)}
                    className="absolute bottom-2 left-2 right-2 bg-slate-900/80 hover:bg-[#0d5c3a] text-white text-[10px] font-bold py-1 px-2 rounded-lg transition-colors cursor-pointer shadow-xs text-center"
                    title="Use this image as the main storefront cover"
                  >
                    Set as Cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setImages(images.filter((_, i) => i !== idx))}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                  title="Remove image"
                >
                  ✕
                </button>
              </div>
            ))}

            {/* Add Photo Buttons (Supports selecting multiple images at once) */}
            <input
              type="file"
              multiple
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleImageFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-2xl border-2 border-dashed border-emerald-300 hover:border-emerald-600 hover:bg-emerald-50/50 aspect-square flex flex-col items-center justify-center text-emerald-700 transition-all cursor-pointer p-4 text-center group"
            >
              <span className="text-xl font-bold group-hover:scale-110 transition-transform">
                📷
              </span>
              <span className="text-[11px] font-bold mt-1">Upload Photos</span>
              <span className="text-[9px] text-gray-400 mt-0.5">
                Select multiple · JPG, PNG, WEBP, GIF
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddImage(true)}
              className="rounded-2xl border-2 border-dashed border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/30 aspect-square flex flex-col items-center justify-center text-gray-400 hover:text-emerald-700 transition-all cursor-pointer p-4 text-center"
            >
              <span className="text-xl font-bold">🔗</span>
              <span className="text-[11px] font-semibold mt-1">Add URL</span>
            </button>
          </div>

          {imageUploadError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-center justify-between gap-2">
              <span>⚠️ {imageUploadError}</span>
              <button
                type="button"
                onClick={() => setImageUploadError(null)}
                className="text-rose-500 hover:text-rose-800 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {showAddImage && (
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                placeholder="Paste original product image URL (https://...)"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleAddImage}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
              >
                Attach
              </button>
              <button
                onClick={() => setShowAddImage(false)}
                className="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
                SKU Identifier *
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  {autoGenerateSku ? "Auto-Structured" : "Custom"}
                </span>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setAutoGenerateSku((prev) => !prev)}
                    className="text-[10px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {autoGenerateSku ? "Customize" : "Auto-Generate"}
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              value={sku}
              readOnly={autoGenerateSku || isEditing}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              className={`w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold focus:outline-none ${
                autoGenerateSku || isEditing
                  ? "bg-emerald-50/40 border-emerald-200 text-emerald-950"
                  : "bg-white border-gray-200 text-gray-900 focus:border-emerald-500"
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Product Categories (Select all that apply)
            </label>
            <div className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
              {vendorCategories.length === 0 ? (
                <p className="text-[11px] text-gray-400">
                  No categories yet — add your first category below or in
                  Products → Categories.
                </p>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {(() => {
                    const ordered: Array<{
                      id: string;
                      name: string;
                      depth: number;
                    }> = [];
                    const byParent = new Map<
                      string | null,
                      typeof vendorCategories
                    >();
                    for (const c of vendorCategories) {
                      const pKey =
                        c.parentId &&
                        vendorCategories.some((p) => p.id === c.parentId)
                          ? c.parentId
                          : null;
                      const list = byParent.get(pKey) ?? [];
                      list.push(c);
                      byParent.set(pKey, list);
                    }
                    const walk = (p: string | null, d: number) => {
                      for (const item of (byParent.get(p) ?? []).sort((a, b) =>
                        a.name.localeCompare(b.name),
                      )) {
                        ordered.push({
                          id: item.id,
                          name: item.name,
                          depth: d,
                        });
                        walk(item.id, d + 1);
                      }
                    };
                    walk(null, 0);
                    return ordered.map((cat) => {
                      const checked = selectedCategoryIds.includes(cat.id);
                      return (
                        <label
                          key={cat.id}
                          className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer hover:text-emerald-700"
                          style={{ paddingLeft: `${cat.depth * 14}px` }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? selectedCategoryIds.filter(
                                    (id) => id !== cat.id,
                                  )
                                : [...selectedCategoryIds, cat.id];
                              setSelectedCategoryIds(next);
                              const first = vendorCategories.find(
                                (vc) => vc.id === next[0],
                              );
                              if (first) setCategory(first.name);
                            }}
                            className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span
                            className={
                              cat.depth === 0 ? "font-bold" : "font-medium"
                            }
                          >
                            {cat.name}
                          </span>
                        </label>
                      );
                    });
                  })()}
                </div>
              )}

              {/* Inline Quick Add Category */}
              <div className="pt-2 border-t border-gray-100 flex flex-wrap gap-1.5">
                <input
                  type="text"
                  placeholder="Quick add category..."
                  value={quickCatName}
                  onChange={(e) => setQuickCatName(e.target.value)}
                  className="flex-1 min-w-[110px] px-2.5 py-1.5 text-[11px] rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:border-emerald-500"
                />
                {vendorCategories.length > 0 && (
                  <select
                    value={quickCatParentId}
                    onChange={(e) => setQuickCatParentId(e.target.value)}
                    className="px-2 py-1.5 text-[11px] rounded-lg border border-gray-200 bg-white max-w-[110px]"
                  >
                    <option value="">Parent: None</option>
                    {vendorCategories.map((vc) => (
                      <option key={vc.id} value={vc.id}>
                        Under: {vc.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={addingQuickCat || !quickCatName.trim()}
                  onClick={async () => {
                    if (!quickCatName.trim()) return;
                    setAddingQuickCat(true);
                    try {
                      const res = (await api.saveVendorCategory({
                        name: quickCatName.trim(),
                        parentId: quickCatParentId || null,
                      })) as {
                        category?: { id: string; name: string };
                        categories?: Array<{
                          id: string;
                          name: string;
                          slug: string;
                          parentId: string | null;
                        }>;
                      };
                      if (Array.isArray(res.categories))
                        setVendorCategories(res.categories);
                      if (res.category?.id) {
                        setSelectedCategoryIds((prev) =>
                          prev.includes(res.category!.id)
                            ? prev
                            : [...prev, res.category!.id],
                        );
                        setCategory(res.category.name);
                      }
                      setQuickCatName("");
                      setQuickCatParentId("");
                    } finally {
                      setAddingQuickCat(false);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0d5c3a] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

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
                <span>Custom Attributes & Specifications</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Add custom fields (e.g. Color, Material, Size, Brand, Gender,
                Warranty) for buyers and your AI Co-Pilot.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddCustomField}
              className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-xl transition-colors cursor-pointer"
            >
              + Add Custom Field
            </button>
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
                <div
                  key={cf.id}
                  className="flex items-center gap-2 animate-in fade-in"
                >
                  <input
                    type="text"
                    placeholder="Field name (e.g. Color, Brand, Material)"
                    value={cf.name}
                    onChange={(e) =>
                      handleUpdateCustomField(cf.id, e.target.value, cf.value)
                    }
                    className="w-1/3 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. Burgundy, Nike, Genuine Leather)"
                    value={cf.value}
                    onChange={(e) =>
                      handleUpdateCustomField(cf.id, cf.name, e.target.value)
                    }
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomField(cf.id)}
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
              Pricing, Cost & Profit Margins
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

        {/* Section 4: Variants Matrix (Matching Product Details & Edit.png) */}
        <div className="space-y-4 border-t border-gray-100 pt-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-gray-900">
                Variants & Options Matrix
              </div>
              <div className="text-[11px] text-gray-500">
                Allow customers to choose size, color, or capacity.
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasVariants}
                onChange={(e) => setHasVariants(e.target.checked)}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span className="text-xs font-semibold text-gray-700">
                Enable Variants
              </span>
            </label>
          </div>

          {!hasVariants && (
            <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1">
                  Available Stock Quantity (Units) *
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockTotal}
                  onChange={(e) =>
                    setStockTotal(Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="e.g. 25"
                  className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-bold text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Synced directly with live inventory reservations &amp;
                  storefront checkout.
                </p>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1">
                  Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  value={lowStockThreshold}
                  onChange={(e) =>
                    setLowStockThreshold(
                      Math.max(0, Number(e.target.value) || 0),
                    )
                  }
                  className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {hasVariants && (
            <div className="space-y-4">
              {/* Structured Color & Size Variation Matrix Builder */}
              <div className="bg-emerald-50/40 border border-emerald-200/70 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-gray-900">
                      🎨 Color &amp; Size Matrix Generator
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Select colors and/or sizes to automatically generate
                      structured combinations with live swatches on your
                      storefront.
                    </p>
                  </div>
                </div>

                {/* Color chips */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
                    Colors ({matrixColors.length} selected)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.map((c) => {
                      const active = matrixColors.includes(c.label);
                      return (
                        <button
                          key={c.label}
                          type="button"
                          onClick={() => toggleMatrixColor(c.label)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                            active
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-2xs"
                              : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={customColorInput}
                    onChange={(e) => setCustomColorInput(e.target.value)}
                    placeholder="Or type custom colors separated by commas (e.g. Wine, Champagne, Olive)"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-[11px] text-gray-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Size chips */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
                    Sizes ({matrixSizes.length} selected)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_SIZES.map((sz) => {
                      const active = matrixSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleMatrixSize(sz)}
                          className={`min-w-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            active
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    placeholder="Or type custom sizes/volumes separated by commas (e.g. 250ML, 500ML, 128GB)"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-[11px] text-gray-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-semibold text-gray-600">
                      Default stock per variant:
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={matrixDefaultStock}
                      onChange={(e) =>
                        setMatrixDefaultStock(
                          Math.max(0, Number(e.target.value) || 0),
                        )
                      }
                      className="w-20 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold text-gray-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateMatrix}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-1.5 rounded-lg cursor-pointer shadow-2xs"
                  >
                    ✨ Generate Variations
                  </button>
                </div>
              </div>

              {/* Variants Table with inline Price & Stock editing */}
              <div className="border border-gray-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-[10px] font-bold uppercase text-gray-400 border-b border-gray-200">
                    <tr>
                      <th className="py-2.5 px-4">Variant Name</th>
                      <th className="py-2.5 px-4">SKU</th>
                      <th className="py-2.5 px-4">Retail Price (NGN)</th>
                      <th className="py-2.5 px-4">Available Stock</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {variants.map((v) => (
                      <tr key={v.id} className="hover:bg-gray-50/60">
                        <td className="py-2.5 px-4 font-semibold text-gray-900">
                          {v.name}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500">
                          {v.sku}
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            min={0}
                            value={v.priceNaira}
                            onChange={(e) =>
                              handleUpdateVariantField(
                                v.id,
                                "priceNaira",
                                Number(e.target.value) || 0,
                              )
                            }
                            className="w-28 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold text-gray-900 focus:outline-none focus:border-emerald-500"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            min={0}
                            value={v.stock}
                            onChange={(e) =>
                              handleUpdateVariantField(
                                v.id,
                                "stock",
                                Number(e.target.value) || 0,
                              )
                            }
                            className={`w-20 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:border-emerald-500 ${
                              v.stock <= lowStockThreshold
                                ? "text-rose-600"
                                : "text-gray-900"
                            }`}
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(v.id)}
                            className="text-gray-400 hover:text-rose-600 font-bold px-1.5 cursor-pointer"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Add Variant Inline Bar */}
              <div className="flex flex-col sm:flex-row gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs">
                <input
                  type="text"
                  placeholder="Variant name (e.g. 500ml / Navy Blue)"
                  value={newVariantName}
                  onChange={(e) => setNewVariantName(e.target.value)}
                  className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  placeholder="Price (NGN)"
                  value={newVariantPrice}
                  onChange={(e) => setNewVariantPrice(Number(e.target.value))}
                  className="w-28 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  placeholder="Stock"
                  value={newVariantStock}
                  onChange={(e) => setNewVariantStock(Number(e.target.value))}
                  className="w-20 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleAddVariant}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-1.5 rounded-lg cursor-pointer active:scale-95 transition-all shadow-2xs"
                >
                  + Add Variant
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Section 5: Wholesale & Advance Booking Rules (Product-Level) */}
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
            <div className="space-y-4 pt-2 border-t border-gray-200/60 animate-in fade-in">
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

              {/* Eligible Subscription Tiers for Booking */}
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

        {/* Action Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 pt-5">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span>Publish live to WhatsApp & payment links</span>
          </label>

          <div className="flex items-center gap-2">
            {isEditing && onDelete && (
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  if (!product) return;
                  let warningBanner: string | undefined;
                  try {
                    const impact = await api.getProductCartImpact(
                      product.skuCode,
                    );
                    if (impact.activeCartCount > 0) {
                      warningBanner = `This item is currently in ${impact.activeCartCount} customer cart${impact.activeCartCount === 1 ? "" : "s"} (${impact.totalUnitsHeld} unit${impact.totalUnitsHeld === 1 ? "" : "s"}) across storefronts & socials. Deleting it will immediately remove it from those carts and reject any unpaid checkout for this item.`;
                    }
                  } catch {
                    // Non-fatal
                  }
                  const confirmed = await confirmAction({
                    title: `Delete "${product.name}"?`,
                    itemSubtitle: `SKU: ${product.skuCode}`,
                    imageUrl:
                      resolveImageUrl(product.primaryImageUrl) || undefined,
                    message:
                      "This product will be permanently removed from your Caterlog store, reseller storefronts, and linked catalogs. Already-paid orders will remain intact.",
                    warningBanner,
                    confirmLabel: "Delete Product",
                    cancelLabel: "Keep Product",
                    tone: "danger",
                  });
                  if (!confirmed) return;
                  setDeleting(true);
                  try {
                    await onDelete(product.skuCode);
                    onClose();
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-3.5 py-2.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-all cursor-pointer active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
              >
                <span>🗑️</span>
                <span>{deleting ? "Deleting..." : "Delete Product"}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-300 hover:border-gray-500 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl transition-all cursor-pointer active:scale-95"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-semibold text-xs py-2.5 px-6 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
            >
              {isEditing ? "Save Product Changes" : "Create Product"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
