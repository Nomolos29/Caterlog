"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  sanitizeProducts,
  sanitizeResellerMirrors,
} from "@/lib/api-guards";
import { confirmAction, notify } from "@/components/utility/feedback-provider";
import { useAsyncMutation } from "@/hooks/use-async";
import { isResellerRole, isVendorRole, type ProductItem } from "@/lib/types";
import {
  deriveResellingList,
  deriveSellingExceptions,
  exportProductsCsv,
  parseProductsCsv,
  type ProductSaveInput,
  type ProductsTab,
  type ProductsViewProps,
  type ResellingItem,
} from "@/lib/products/products-helpers";

export function useProductsState({
  products: rawProducts,
  bookingCatalogRules,
  suppliers = [],
  resellerMirrors: rawResellerMirrors = [],
  workspaceRole = "growth",
  onStateChange,
  initialTab = "my-inventory",
  initialEditResellSku = null,
  onConsumeEditResellSku,
  onAddProduct,
  onUpdateProduct,
  onUpdateStock,
  onDeleteProduct,
}: Pick<
  ProductsViewProps,
  | "products"
  | "bookingCatalogRules"
  | "suppliers"
  | "resellerMirrors"
  | "workspaceRole"
  | "onStateChange"
  | "initialTab"
  | "initialEditResellSku"
  | "onConsumeEditResellSku"
  | "onAddProduct"
  | "onUpdateProduct"
  | "onUpdateStock"
  | "onDeleteProduct"
>) {
  const products = useMemo(() => sanitizeProducts(rawProducts), [rawProducts]);
  const resellerMirrors = useMemo(
    () => sanitizeResellerMirrors(rawResellerMirrors),
    [rawResellerMirrors],
  );

  const isVendor = isVendorRole(workspaceRole);
  const isReseller = isResellerRole(workspaceRole);

  const [activeTab, setActiveTab] = useState<ProductsTab>(
    initialTab as ProductsTab,
  );
  const [resellingList, setResellingList] = useState<ResellingItem[]>([]);

  // Modals & Editor state
  const [showPromotionsModal, setShowPromotionsModal] = useState(false);
  const [showFlyerModal, setShowFlyerModal] = useState(false);
  const [flyerTargetProduct, setFlyerTargetProduct] =
    useState<ProductItem | null>(null);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null,
  );
  const [showAddForm, setShowAddForm] = useState(false);

  // Wholesale Catalog & Category Rules State
  const [allCatalogBookable, setAllCatalogBookable] = useState(
    bookingCatalogRules?.allCatalogBookable ?? false,
  );
  const [selectedBookableCategories, setSelectedBookableCategories] = useState<
    string[]
  >(bookingCatalogRules?.selectedBookableCategories ?? []);
  const [bookableProductOverrides, setBookableProductOverrides] = useState<
    Record<string, { isBookable: boolean; moq: number; depositPercent: number }>
  >({});

  // Reselling Price Editor state
  const [editingResellItem, setEditingResellItem] =
    useState<ResellingItem | null>(null);
  const [editingResellPrice, setEditingResellPrice] = useState("");

  // Catalog bulk selection
  const [selectedCatalogSkus, setSelectedCatalogSkus] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    if (bookingCatalogRules) {
      setAllCatalogBookable(bookingCatalogRules.allCatalogBookable);
      setSelectedBookableCategories(
        bookingCatalogRules.selectedBookableCategories ?? [],
      );
    }
  }, [bookingCatalogRules]);

  useEffect(() => {
    if (isVendor && activeTab === "reselling") {
      setActiveTab("my-inventory");
    } else if (isReseller && activeTab === "my-inventory") {
      setActiveTab("reselling");
    }
  }, [isVendor, isReseller, activeTab]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    setResellingList(deriveResellingList(resellerMirrors, suppliers, products));
  }, [resellerMirrors, suppliers, products]);

  useEffect(() => {
    if (!initialEditResellSku || resellingList.length === 0) return;
    const upperTarget = initialEditResellSku.toUpperCase();
    const match =
      resellingList.find(
        (item) =>
          item.sku.toUpperCase() === upperTarget ||
          item.catalogSku?.toUpperCase() === upperTarget,
      ) ?? resellingList[0];
    if (match) {
      setActiveTab("reselling");
      setEditingResellItem(match);
      setEditingResellPrice(String(match.sellingPrice));
      onConsumeEditResellSku?.();
    }
  }, [initialEditResellSku, resellingList, onConsumeEditResellSku]);

  // Mutations
  const importCsvMutation = useAsyncMutation(
    async (file: File) => {
      const text = await file.text();
      const rows = parseProductsCsv(text);
      for (const item of rows) {
        await onAddProduct(item);
      }
      if (rows.length > 0) {
        notify.success(`Imported ${rows.length} product(s) from CSV!`);
      }
      return rows.length;
    },
    { fallbackErrorMessage: "Failed to import CSV catalog." },
  );

  const toggleAllBookableMutation = useAsyncMutation(
    async () => {
      const next = !allCatalogBookable;
      setAllCatalogBookable(next);
      const res = await api.updateBookingCatalogRules({
        allCatalogBookable: next,
      });
      onStateChange?.(res.state);
      return next;
    },
    { fallbackErrorMessage: "Could not update wholesale catalog rule." },
  );

  const toggleCategoryBookableMutation = useAsyncMutation(
    async (cat: string) => {
      const next = selectedBookableCategories.includes(cat)
        ? selectedBookableCategories.filter((c) => c !== cat)
        : [...selectedBookableCategories, cat];
      setSelectedBookableCategories(next);
      const res = await api.updateBookingCatalogRules({
        selectedBookableCategories: next,
      });
      onStateChange?.(res.state);
      return next;
    },
    { fallbackErrorMessage: "Could not update category bookability." },
  );

  const toggleProductBookableMutation = useAsyncMutation(
    async (skuCode: string) => {
      const prod = products.find((p) => p.skuCode === skuCode);
      const current =
        bookableProductOverrides[skuCode]?.isBookable ??
        prod?.customFields?.isBookable === "true";
      const nextBookable = !current;
      setBookableProductOverrides((prev) => ({
        ...prev,
        [skuCode]: {
          isBookable: nextBookable,
          moq: prev[skuCode]?.moq || 10,
          depositPercent: prev[skuCode]?.depositPercent || 30,
        },
      }));
      if (prod && onUpdateProduct) {
        await onUpdateProduct(skuCode, {
          customFields: {
            ...(prod.customFields ?? {}),
            isBookable: nextBookable ? "true" : "false",
          },
        });
      }
      return nextBookable;
    },
    { fallbackErrorMessage: "Could not update product bookability." },
  );

  const saveResellPriceMutation = useAsyncMutation(
    async () => {
      if (!editingResellItem) return false;
      const nextPrice = Number(editingResellPrice);
      if (!Number.isFinite(nextPrice) || nextPrice <= 0) return false;
      if (editingResellItem.catalogSku && onUpdateProduct) {
        await onUpdateProduct(editingResellItem.catalogSku, {
          priceNaira: nextPrice,
        });
      }
      setResellingList((prev) =>
        prev.map((item) =>
          item.id === editingResellItem.id
            ? { ...item, sellingPrice: nextPrice }
            : item,
        ),
      );
      setEditingResellItem(null);
      notify.success("Reselling price updated!");
      return true;
    },
    { fallbackErrorMessage: "Failed to save reselling price." },
  );

  const bulkDeleteMutation = useAsyncMutation(
    async () => {
      const skus = Array.from(selectedCatalogSkus);
      if (skus.length === 0) return false;
      const confirmed = await confirmAction({
        title: `Delete ${skus.length} selected product${skus.length === 1 ? "" : "s"}?`,
        message:
          "Selected products will be permanently removed from your storefront and catalog. Already-paid orders remain unaffected.",
        confirmLabel: `Delete (${skus.length})`,
        cancelLabel: "Keep Products",
        tone: "danger",
      });
      if (!confirmed) return false;
      for (const skuCode of skus) {
        if (onDeleteProduct) await onDeleteProduct(skuCode);
      }
      setSelectedCatalogSkus(new Set());
      notify.success(`Deleted ${skus.length} product(s).`);
      return true;
    },
    { fallbackErrorMessage: "Failed to delete selected products." },
  );

  const saveEditorProduct = useCallback(
    async (data: ProductSaveInput): Promise<boolean> => {
      try {
        if (editingProduct && onUpdateProduct) {
          const ok = await onUpdateProduct(editingProduct.skuCode, {
            name: data.name,
            description: data.description,
            category: data.category,
            priceNaira: data.priceNaira,
            stockTotal: data.stockTotal,
            primaryImageUrl: data.primaryImageUrl,
            variants: data.variants,
            customFields: data.customFields,
          });
          if (ok) {
            notify.success(`"${data.name}" updated and saved to PostgreSQL.`);
          } else {
            notify.error(`Failed to update "${data.name}". Please try again.`);
          }
          return ok;
        }
        if (editingProduct) {
          await onUpdateStock(editingProduct.skuCode, data.stockTotal);
          notify.success(`Stock updated for "${data.name}".`);
          return true;
        }
        const ok = await onAddProduct({
          name: data.name,
          skuCode: data.skuCode,
          description: data.description,
          category: data.category,
          priceNaira: data.priceNaira,
          stockTotal: data.stockTotal,
          primaryImageUrl: data.primaryImageUrl,
          variants: data.variants,
          customFields: data.customFields,
        });
        if (ok) {
          notify.success(
            `"${data.name}" created and synced to your Storefront & PostgreSQL!`,
          );
        } else {
          notify.error(
            `Could not create "${data.name}". Please check your inputs and retry.`,
          );
        }
        return ok;
      } catch (err) {
        notify.error(
          err instanceof Error ? err.message : "Failed to save product.",
        );
        return false;
      }
    },
    [editingProduct, onUpdateProduct, onUpdateStock, onAddProduct],
  );

  // Derived collections
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort();
  }, [products]);

  const ownInventoryCount = useMemo(
    () => products.filter((p) => !p.customFields?.supplierSku).length,
    [products],
  );

  const sellingExceptions = useMemo(
    () => deriveSellingExceptions(products, resellingList),
    [products, resellingList],
  );

  // Simple helpers
  const openEditorForNew = useCallback(() => {
    setEditingProduct(null);
    setEditorModalOpen(true);
  }, []);

  const openEditorForProduct = useCallback((product: ProductItem) => {
    setEditingProduct(product);
    setEditorModalOpen(true);
  }, []);

  const closeEditor = useCallback(() => {
    setEditorModalOpen(false);
    setEditingProduct(null);
  }, []);

  const openFlyerForProduct = useCallback((product: ProductItem | null) => {
    setFlyerTargetProduct(product);
    setShowFlyerModal(true);
  }, []);

  const openEditResellPrice = useCallback((item: ResellingItem) => {
    setEditingResellItem(item);
    setEditingResellPrice(String(item.sellingPrice));
  }, []);

  const toggleListingPause = useCallback((sku: string) => {
    setResellingList((prev) =>
      prev.map((item) =>
        item.sku === sku
          ? {
              ...item,
              status: item.status === "Synced" ? "Paused" : "Synced",
            }
          : item,
      ),
    );
  }, []);

  const toggleSelectCatalogSku = useCallback((skuCode: string) => {
    setSelectedCatalogSkus((prev) => {
      const next = new Set(prev);
      if (next.has(skuCode)) next.delete(skuCode);
      else next.add(skuCode);
      return next;
    });
  }, []);

  const clearCatalogSelection = useCallback(() => {
    setSelectedCatalogSkus(new Set());
  }, []);

  const exportCsv = useCallback(() => {
    exportProductsCsv(products);
  }, [products]);

  return {
    products,
    suppliers,
    isVendor,
    isReseller,
    activeTab,
    setActiveTab,
    resellingList,
    sellingExceptions,
    allCategories,
    ownInventoryCount,

    // Modals & Editor
    showPromotionsModal,
    setShowPromotionsModal,
    showFlyerModal,
    setShowFlyerModal,
    flyerTargetProduct,
    openFlyerForProduct,
    editorModalOpen,
    editingProduct,
    openEditorForNew,
    openEditorForProduct,
    closeEditor,
    saveEditorProduct,
    showAddForm,
    setShowAddForm,

    // Wholesale bookability
    allCatalogBookable,
    selectedBookableCategories,
    bookableProductOverrides,
    toggleAllBookable: toggleAllBookableMutation.run,
    toggleCategoryBookable: toggleCategoryBookableMutation.run,
    toggleProductBookable: toggleProductBookableMutation.run,

    // Reselling price editor
    editingResellItem,
    setEditingResellItem,
    editingResellPrice,
    setEditingResellPrice,
    savingResellPrice: saveResellPriceMutation.loading,
    openEditResellPrice,
    saveResellPrice: saveResellPriceMutation.run,
    toggleListingPause,

    // Bulk selection & CSV
    selectedCatalogSkus,
    setSelectedCatalogSkus,
    toggleSelectCatalogSku,
    clearCatalogSelection,
    bulkDeleting: bulkDeleteMutation.loading,
    bulkDeleteSelected: bulkDeleteMutation.run,
    importingCsv: importCsvMutation.loading,
    importCsvFile: importCsvMutation.run,
    exportCsv,
  };
}

export type ProductsState = ReturnType<typeof useProductsState>;
