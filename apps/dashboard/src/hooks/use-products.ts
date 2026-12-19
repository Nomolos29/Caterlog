"use client";

import { useCallback, useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { VendorCategoryNode } from "@/lib/products/sku-helpers";
import type { VendorState } from "@/lib/types";

export interface UseProductsOptions {
  /** Automatically fetch vendor categories via `useAsyncQuery` (default: false). */
  fetchCategoriesOnMount?: boolean;
  /** Optional dependency list to re-trigger the categories query. */
  categoriesDeps?: React.DependencyList;
  /** Called whenever the categories query succeeds. */
  onCategoriesLoaded?: (categories: VendorCategoryNode[]) => void;
  /** Called whenever a product/discount mutation returns a fresh `VendorState`. */
  onStateChange?: (nextState: VendorState) => void;
  /** Default error toast behavior for mutations (default: true). */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Centralized product catalog, categories, discounts, flash sales, and WhatsApp sync hook.
 * Wraps all 12 product/catalog API operations on top of `useAsyncQuery` & `useAsyncMutation`.
 */
export function useProducts(options: UseProductsOptions = {}) {
  const {
    fetchCategoriesOnMount = false,
    categoriesDeps = [],
    onCategoriesLoaded,
    onStateChange,
    notifyOnError = true,
    onError,
  } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onCategoriesLoadedRef = useRef(onCategoriesLoaded);
  onCategoriesLoadedRef.current = onCategoriesLoaded;

  // Categories query
  const categoriesQuery = useAsyncQuery<VendorCategoryNode[]>(
    [fetchCategoriesOnMount, ...categoriesDeps],
    {
      enabled: fetchCategoriesOnMount,
      fetcher: async () => {
        const res = await api.getVendorCategories();
        return Array.isArray(res.categories)
          ? (res.categories as VendorCategoryNode[])
          : [];
      },
      onSuccess: (list) => {
        onCategoriesLoadedRef.current?.(list);
      },
      onError,
    },
  );

  const fetchVendorCategories = useCallback(async () => {
    return api.getVendorCategories();
  }, []);

  const fetchProductCartImpact = useCallback(async (sku: string) => {
    return api.getProductCartImpact(sku);
  }, []);

  // Product CRUD mutations
  const addProductMutation = useAsyncMutation(
    async (input: Parameters<typeof api.addProduct>[0]) => {
      const next = await api.addProduct(input);
      onStateChangeRef.current?.(next);
      return next;
    },
    { notifyOnError, onError, fallbackErrorMessage: "Could not add product." },
  );

  const updateProductMutation = useAsyncMutation(
    async (
      sku: string,
      input: Parameters<typeof api.updateProduct>[1],
    ) => {
      const next = await api.updateProduct(sku, input);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not update product.",
    },
  );

  const updateStockMutation = useAsyncMutation(
    async (sku: string, stock: number) => {
      const next = await api.updateStock(sku, stock);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not update stock.",
    },
  );

  const deleteProductMutation = useAsyncMutation(
    async (sku: string) => {
      const next = await api.deleteProduct(sku);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not delete product.",
    },
  );

  // Category CRUD mutations
  const saveVendorCategoryMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveVendorCategory>[0]) =>
      api.saveVendorCategory(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not save category.",
    },
  );

  const deleteVendorCategoryMutation = useAsyncMutation(
    async (id: string) => api.deleteVendorCategory(id),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not delete category.",
    },
  );

  // Flash sale & Discount mutations
  const applyFlashSaleMutation = useAsyncMutation(
    async (input: Parameters<typeof api.applyFlashSale>[0]) => {
      const res = await api.applyFlashSale(input);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to update flash sale.",
    },
  );

  const addDiscountMutation = useAsyncMutation(
    async (input: Parameters<typeof api.addDiscount>[0]) => {
      const next = await api.addDiscount(input);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to save promo code.",
    },
  );

  const deleteDiscountMutation = useAsyncMutation(
    async (code: string) => {
      const next = await api.deleteDiscount(code);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not deactivate coupon.",
    },
  );

  // WhatsApp Catalog Sync
  const syncWhatsAppCatalogMutation = useAsyncMutation(
    async (force: boolean = true) => {
      const res = await api.syncWhatsAppCatalog(force);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not sync WhatsApp catalog.",
    },
  );

  return {
    categories: categoriesQuery.data ?? [],
    categoriesLoading: categoriesQuery.loading,
    refetchCategories: categoriesQuery.refetch,
    fetchVendorCategories,
    fetchProductCartImpact,
    addProductMutation,
    updateProductMutation,
    updateStockMutation,
    deleteProductMutation,
    saveVendorCategoryMutation,
    deleteVendorCategoryMutation,
    applyFlashSaleMutation,
    addDiscountMutation,
    deleteDiscountMutation,
    syncWhatsAppCatalogMutation,
  };
}
