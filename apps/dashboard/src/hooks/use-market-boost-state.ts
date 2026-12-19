"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  sanitizeProducts,
  sanitizeResellerMirrors,
} from "@/lib/api-guards";
import { useAsyncMutation } from "@/hooks/use-async";
import {
  computeEffectiveWholesalePrice,
  getVisibilityBadgeInfo,
  groupProductsByCategory,
  NIGERIAN_STATES,
  type MarketBoostTab,
  type MarketBoostViewProps,
  type ShippingScope,
} from "@/lib/market-boost/market-boost-helpers";
import type {
  ProductItem,
  ResellerMirror,
  WholesaleDiscountRule,
} from "@/lib/types";

export function useMarketBoostState({
  initialTab = "visibility",
  vendorName,
  listing,
  products: rawProducts = [],
  suppliers = [],
  resellerMirrors: rawResellerMirrors = [],
  onSaveListing,
}: MarketBoostViewProps) {
  const products = useMemo(() => sanitizeProducts(rawProducts), [rawProducts]);
  const resellerMirrors = useMemo(
    () => sanitizeResellerMirrors(rawResellerMirrors),
    [rawResellerMirrors],
  );

  // Navigation & modals
  const [activeTab, setActiveTab] = useState<MarketBoostTab>(
    initialTab === "setup" ? "setup" : "visibility",
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showPublishConfirmModal, setShowPublishConfirmModal] = useState(false);
  const [showDirPreviewModal, setShowDirPreviewModal] = useState(false);
  const [selectedMirror, setSelectedMirror] = useState<ResellerMirror | null>(
    null,
  );

  // Listing status & profile form state
  const [listingPublished, setListingPublished] = useState(
    listing?.isPublished ?? false,
  );
  const [businessName, setBusinessName] = useState(
    listing?.businessName || vendorName || "My Store",
  );
  const [category, setCategory] = useState(
    listing?.category || "Home & living",
  );
  const [vendorState, setVendorState] = useState(listing?.baseState || "Lagos");
  const [vendorCity, setVendorCity] = useState(listing?.baseCity || "Ikeja");
  const [shippingScope, setShippingScope] = useState<ShippingScope>(
    listing?.shippingScope || "LOCAL_STATE",
  );
  const [allowInterstate, setAllowInterstate] = useState(
    listing?.allowInterstate ?? false,
  );
  const [coveredStates, setCoveredStates] = useState<string[]>(
    listing?.coveredStates && listing.coveredStates.length > 0
      ? listing.coveredStates
      : ["Lagos"],
  );
  const [coveredLgas, setCoveredLgas] = useState<string[]>(
    listing?.coveredLgas ?? [],
  );
  const [targetSpecificLgas, setTargetSpecificLgas] = useState<boolean>(
    Boolean(listing?.coveredLgas && listing.coveredLgas.length > 0),
  );
  const [description, setDescription] = useState(
    listing?.description ||
      "Everyday drinkware, kitchen essentials and storage for independent shops. Live inventory, clear wholesale costs and supplier-managed fulfillment.",
  );
  const [moq, setMoq] = useState(listing?.moq || "1 unit");

  const autoWholesaleMinNaira = useMemo(() => {
    const prices = products
      .map((p) => {
        const ws = p.customFields?.wholesalePriceNaira
          ? Number(p.customFields.wholesalePriceNaira)
          : 0;
        return ws > 0 ? ws : p.basePriceNaira || 0;
      })
      .filter((v) => v > 0);
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [products]);

  const [startingPrice, setStartingPrice] = useState(
    listing?.startingPriceFormatted ||
      (autoWholesaleMinNaira > 0
        ? `₦${autoWholesaleMinNaira.toLocaleString()}`
        : "₦0"),
  );

  useEffect(() => {
    if (!listing?.startingPriceFormatted && autoWholesaleMinNaira > 0) {
      setStartingPrice(`₦${autoWholesaleMinNaira.toLocaleString()}`);
    }
  }, [autoWholesaleMinNaira, listing?.startingPriceFormatted]);

  const [fulfillment, setFulfillment] = useState(
    listing?.fulfillmentMethod || "Pickup or merchant-arranged delivery",
  );
  const [deliveryNote, setDeliveryNote] = useState(
    listing?.deliveryNote ||
      "Delivery availability and fees confirmed per order. No guaranteed dates.",
  );
  const [mirroredCategories, setMirroredCategories] = useState<string[]>(
    listing?.mirroredCategories ?? [],
  );
  const [mirroredProductSkus, setMirroredProductSkus] = useState<string[]>(
    listing?.mirroredProductSkus ?? [],
  );
  const [wholesaleDiscountRules, setWholesaleDiscountRules] = useState<
    WholesaleDiscountRule[]
  >(listing?.wholesaleDiscountRules ?? []);
  const [previewReseller, setPreviewReseller] =
    useState<string>("ALL_RESELLERS");

  const [draftSaved, setDraftSaved] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "synced">(
    "idle",
  );
  const lastLocalEditAtRef = useRef<number>(0);
  const hydratedServerAtRef = useRef<string>("");

  const location = useMemo(
    () => `${vendorCity ? `${vendorCity}, ` : ""}${vendorState}, Nigeria`,
    [vendorCity, vendorState],
  );

  const categorizedProducts = useMemo(
    () => groupProductsByCategory(products),
    [products],
  );

  const networkResellers = useMemo(() => {
    const names = new Set<string>();
    for (const m of resellerMirrors) {
      if (m.supplierName) names.add(m.supplierName);
    }
    for (const s of suppliers) {
      if (s.name) names.add(s.name);
    }
    for (const r of wholesaleDiscountRules) {
      for (const tr of r.targetResellers ?? []) {
        if (tr.trim()) names.add(tr.trim());
      }
    }
    return Array.from(names);
  }, [resellerMirrors, suppliers, wholesaleDiscountRules]);

  const effectiveMirroredSkus = useMemo(() => {
    const catSet = new Set(mirroredCategories.map((c) => c.toLowerCase()));
    const skuSet = new Set(mirroredProductSkus.map((s) => s.toUpperCase()));
    for (const p of products) {
      const cat = (p.category || "General").trim().toLowerCase();
      if (catSet.has(cat)) {
        skuSet.add(p.skuCode.toUpperCase());
      }
    }
    return skuSet;
  }, [products, mirroredCategories, mirroredProductSkus]);

  const mirroredProducts = useMemo(
    () =>
      products.filter((p) => effectiveMirroredSkus.has(p.skuCode.toUpperCase())),
    [products, effectiveMirroredSkus],
  );

  const liveStartingPrice = useMemo(() => {
    const pool = mirroredProducts.length > 0 ? mirroredProducts : products;
    const prices = pool.map((p) => p.basePriceNaira).filter((n) => n > 0);
    if (prices.length === 0) return startingPrice;
    return `₦${Math.min(...prices).toLocaleString()}`;
  }, [mirroredProducts, products, startingPrice]);

  const liveTotalStock = useMemo(
    () =>
      mirroredProducts.reduce(
        (acc, p) => acc + Math.max(0, p.stockTotal || 0),
        0,
      ),
    [mirroredProducts],
  );

  const previewCoverProduct = useMemo(
    () =>
      mirroredProducts.find((p) => Boolean(p.primaryImageUrl)) ||
      products.find((p) => Boolean(p.primaryImageUrl)),
    [mirroredProducts, products],
  );

  const liveVisibilityStats = useMemo(() => {
    const connected = resellerMirrors.length;
    const catalogWeight = mirroredProducts.length;
    const discoveries = listingPublished
      ? Math.max(catalogWeight * 18 + connected * 24, 1)
      : 0;
    const profileViews = listingPublished
      ? Math.max(Math.round(discoveries * 0.25), connected)
      : 0;
    const viewRate =
      discoveries > 0 ? Math.round((profileViews / discoveries) * 100) : 0;
    const connectRate =
      profileViews > 0 ? ((connected / profileViews) * 100).toFixed(1) : "0.0";
    return { connected, discoveries, profileViews, viewRate, connectRate };
  }, [resellerMirrors.length, mirroredProducts.length, listingPublished]);

  const featuredCatalogsCount = useMemo(() => {
    const activeCats = new Set<string>(
      mirroredCategories.map((c) => c.toLowerCase()),
    );
    for (const p of products) {
      if (effectiveMirroredSkus.has(p.skuCode.toUpperCase())) {
        activeCats.add((p.category || "General").trim().toLowerCase());
      }
    }
    return activeCats.size;
  }, [mirroredCategories, products, effectiveMirroredSkus]);

  const visibilityBadge = useMemo(
    () =>
      getVisibilityBadgeInfo({
        shippingScope,
        vendorState,
        coveredStates,
        coveredLgas,
        targetSpecificLgas,
      }),
    [
      shippingScope,
      vendorState,
      coveredStates,
      coveredLgas,
      targetSpecificLgas,
    ],
  );

  const markDirty = useCallback(() => {
    lastLocalEditAtRef.current = Date.now();
    setHasUnsavedChanges(true);
    setSyncState("idle");
  }, []);

  // Hydrate from server listing without overwriting unsaved edits during polling
  useEffect(() => {
    if (listing) {
      const serverSignature = `${listing.id}:${listing.updatedAt ?? ""}:${(listing.mirroredProductSkus ?? []).join(",")}`;
      if (
        hasUnsavedChanges ||
        hydratedServerAtRef.current === serverSignature ||
        Date.now() - lastLocalEditAtRef.current < 4500
      ) {
        return;
      }
      hydratedServerAtRef.current = serverSignature;

      setListingPublished(listing.isPublished);
      setBusinessName(listing.businessName || vendorName || "My Store");
      setCategory(listing.category || "Home & living");
      setVendorState(listing.baseState || "Lagos");
      setVendorCity(listing.baseCity || "Ikeja");
      setShippingScope(listing.shippingScope || "LOCAL_STATE");
      setAllowInterstate(listing.allowInterstate ?? false);
      if (listing.coveredStates && listing.coveredStates.length > 0) {
        setCoveredStates(listing.coveredStates);
      }
      if (listing.coveredLgas && listing.coveredLgas.length > 0) {
        setCoveredLgas(listing.coveredLgas);
        setTargetSpecificLgas(true);
      } else {
        setCoveredLgas([]);
        setTargetSpecificLgas(false);
      }
      if (listing.description) setDescription(listing.description);
      if (listing.moq) setMoq(listing.moq);
      if (listing.startingPriceFormatted)
        setStartingPrice(listing.startingPriceFormatted);
      if (listing.fulfillmentMethod) setFulfillment(listing.fulfillmentMethod);
      if (listing.deliveryNote) setDeliveryNote(listing.deliveryNote);
      setMirroredCategories(listing.mirroredCategories ?? []);
      setMirroredProductSkus(listing.mirroredProductSkus ?? []);
      setWholesaleDiscountRules(listing.wholesaleDiscountRules ?? []);
    } else if (vendorName && !hydratedServerAtRef.current) {
      setBusinessName(vendorName);
    }
  }, [listing, vendorName, hasUnsavedChanges]);

  // Concurrency-locked listing persistence
  const persistMutation = useAsyncMutation(
    async (publishState: boolean) => {
      lastLocalEditAtRef.current = Date.now();
      if (!onSaveListing) return false;
      setSyncState("syncing");
      try {
        await onSaveListing({
          isPublished: publishState,
          businessName,
          category,
          baseState: vendorState,
          baseCity: vendorCity,
          shippingScope,
          allowInterstate,
          coveredStates,
          coveredLgas: targetSpecificLgas ? coveredLgas : [],
          description,
          moq,
          startingPriceNaira: startingPrice,
          fulfillmentMethod: fulfillment,
          deliveryNote,
          featuredTags: mirroredCategories,
          mirroredCategories,
          mirroredProductSkus: Array.from(effectiveMirroredSkus),
          wholesaleDiscountRules,
          subscriptionPlan: "GROWTH",
        });
        setHasUnsavedChanges(false);
        setSyncState("synced");
        return true;
      } catch (err) {
        setSyncState("idle");
        throw err;
      }
    },
    { fallbackErrorMessage: "Could not save Market Boost listing." },
  );

  // Mirroring helpers
  const toggleEntireCategoryMirror = useCallback(
    (catName: string, items: ProductItem[]) => {
      const isCurrentlyFull = mirroredCategories.some(
        (c) => c.toLowerCase() === catName.toLowerCase(),
      );
      const itemSkus = items.map((i) => i.skuCode.toUpperCase());
      let nextCats: string[];
      let nextSkus: string[];
      if (isCurrentlyFull) {
        nextCats = mirroredCategories.filter(
          (c) => c.toLowerCase() !== catName.toLowerCase(),
        );
        nextSkus = Array.from(effectiveMirroredSkus).filter(
          (s) => !itemSkus.includes(s.toUpperCase()),
        );
      } else {
        nextCats = Array.from(new Set([...mirroredCategories, catName]));
        nextSkus = Array.from(
          new Set([...Array.from(effectiveMirroredSkus), ...itemSkus]),
        );
      }
      setMirroredCategories(nextCats);
      setMirroredProductSkus(nextSkus);
      markDirty();
    },
    [mirroredCategories, effectiveMirroredSkus, markDirty],
  );

  const toggleSingleProductMirror = useCallback(
    (skuCode: string, catName: string, categoryItems: ProductItem[]) => {
      const upperSku = skuCode.toUpperCase();
      const isCurrentlyMirrored = effectiveMirroredSkus.has(upperSku);
      const catSkus = categoryItems.map((i) => i.skuCode.toUpperCase());

      let nextSkus: string[];
      let nextCats = mirroredCategories;
      if (isCurrentlyMirrored) {
        const baseSkus = Array.from(effectiveMirroredSkus);
        nextSkus = baseSkus.filter((s) => s !== upperSku);
        nextCats = mirroredCategories.filter(
          (c) => c.toLowerCase() !== catName.toLowerCase(),
        );
      } else {
        nextSkus = Array.from(
          new Set([...Array.from(effectiveMirroredSkus), upperSku]),
        );
        const allInCatSelected = catSkus.every((s) => nextSkus.includes(s));
        if (allInCatSelected) {
          nextCats = Array.from(new Set([...mirroredCategories, catName]));
        }
      }
      setMirroredCategories(nextCats);
      setMirroredProductSkus(nextSkus);
      markDirty();
    },
    [effectiveMirroredSkus, mirroredCategories, markDirty],
  );

  const selectAllCatalogForMirror = useCallback(() => {
    setMirroredCategories(categorizedProducts.map((g) => g.category));
    setMirroredProductSkus(products.map((p) => p.skuCode.toUpperCase()));
    markDirty();
  }, [categorizedProducts, products, markDirty]);

  const clearAllCatalogMirror = useCallback(() => {
    setMirroredCategories([]);
    setMirroredProductSkus([]);
    markDirty();
  }, [markDirty]);

  const handleScopeChange = useCallback(
    (scope: ShippingScope) => {
      setShippingScope(scope);
      if (scope === "LOCAL_STATE") {
        setAllowInterstate(false);
        setCoveredStates([vendorState]);
      } else if (scope === "NATIONWIDE") {
        setAllowInterstate(true);
        setCoveredStates([...NIGERIAN_STATES]);
      } else if (scope === "SELECTED_STATES") {
        setAllowInterstate(true);
        if (!coveredStates.includes(vendorState)) {
          setCoveredStates([vendorState]);
        }
      }
      markDirty();
    },
    [vendorState, coveredStates, markDirty],
  );

  const toggleCoveredState = useCallback(
    (stateName: string) => {
      if (stateName === vendorState && shippingScope !== "NATIONWIDE") return;
      setCoveredStates((prev) =>
        prev.includes(stateName)
          ? prev.filter((s) => s !== stateName)
          : [...prev, stateName],
      );
      markDirty();
    },
    [vendorState, shippingScope, markDirty],
  );

  const selectSouthWestStates = useCallback(() => {
    const sw = ["Lagos", "Ogun", "Oyo", "Osun", "Ondo", "Ekiti"];
    setCoveredStates(Array.from(new Set([vendorState, ...sw])));
    markDirty();
  }, [vendorState, markDirty]);

  const selectMajorHubs = useCallback(() => {
    const hubs = ["Lagos", "FCT - Abuja", "Rivers", "Kano", "Oyo"];
    setCoveredStates(Array.from(new Set([vendorState, ...hubs])));
    markDirty();
  }, [vendorState, markDirty]);

  const addDiscountRule = useCallback(
    (newRule: WholesaleDiscountRule) => {
      setWholesaleDiscountRules((prev) => [newRule, ...prev]);
      markDirty();
    },
    [markDirty],
  );

  const toggleDiscountRule = useCallback(
    (ruleId: string) => {
      setWholesaleDiscountRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, isActive: !r.isActive } : r)),
      );
      markDirty();
    },
    [markDirty],
  );

  const deleteDiscountRule = useCallback(
    (ruleId: string) => {
      setWholesaleDiscountRules((prev) => prev.filter((r) => r.id !== ruleId));
      markDirty();
    },
    [markDirty],
  );

  const getEffectivePrice = useCallback(
    (product: ProductItem, targetReseller: string) =>
      computeEffectiveWholesalePrice(
        product,
        targetReseller,
        wholesaleDiscountRules,
      ),
    [wholesaleDiscountRules],
  );

  const saveDraft = useCallback(async () => {
    const ok = await persistMutation.run(false);
    if (ok) {
      setListingPublished(false);
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 2500);
    }
  }, [persistMutation]);

  const confirmPublish = useCallback(async () => {
    setShowPublishConfirmModal(false);
    const ok = await persistMutation.run(true);
    if (ok) {
      setListingPublished(true);
      setPublishSuccess(true);
      setTimeout(() => {
        setPublishSuccess(false);
        setActiveTab("visibility");
      }, 1200);
    }
  }, [persistMutation]);

  const togglePublishStatus = useCallback(async () => {
    const next = !listingPublished;
    setListingPublished(next);
    await persistMutation.run(next);
  }, [listingPublished, persistMutation]);

  return {
    // Sanitized inputs
    products,
    resellerMirrors,
    vendorName,

    // Navigation & modals
    activeTab,
    setActiveTab,
    hasUnsavedChanges,
    showPublishConfirmModal,
    setShowPublishConfirmModal,
    showDirPreviewModal,
    setShowDirPreviewModal,
    selectedMirror,
    setSelectedMirror,

    // Profile & coverage state
    listingPublished,
    businessName,
    category,
    setCategory,
    location,
    vendorState,
    setVendorState,
    vendorCity,
    setVendorCity,
    shippingScope,
    allowInterstate,
    setAllowInterstate,
    setShippingScope,
    coveredStates,
    setCoveredStates,
    coveredLgas,
    setCoveredLgas,
    targetSpecificLgas,
    setTargetSpecificLgas,
    description,
    setDescription,
    moq,
    setMoq,
    startingPrice,
    setStartingPrice,
    fulfillment,
    setFulfillment,
    deliveryNote,
    setDeliveryNote,

    // Mirror & discount state
    mirroredCategories,
    wholesaleDiscountRules,
    previewReseller,
    setPreviewReseller,
    categorizedProducts,
    networkResellers,
    effectiveMirroredSkus,
    mirroredProducts,
    liveStartingPrice,
    liveTotalStock,
    previewCoverProduct,
    liveVisibilityStats,
    featuredCatalogsCount,
    visibilityBadge,

    // Save/sync status
    draftSaved,
    publishSuccess,
    syncState,
    isSaving: persistMutation.loading,

    // Actions
    markDirty,
    toggleEntireCategoryMirror,
    toggleSingleProductMirror,
    selectAllCatalogForMirror,
    clearAllCatalogMirror,
    handleScopeChange,
    toggleCoveredState,
    selectSouthWestStates,
    selectMajorHubs,
    addDiscountRule,
    toggleDiscountRule,
    deleteDiscountRule,
    getEffectivePrice,
    saveDraft,
    confirmPublish,
    togglePublishStatus,
  };
}

export type MarketBoostState = ReturnType<typeof useMarketBoostState>;
