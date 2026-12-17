"use client";

import React, { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { notify } from "@/components/utility/feedback-provider";
import { Button } from "@/components/utility";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import {
  buildHierarchicalCategories,
  type VendorCategoryNode,
} from "@/lib/products/sku-helpers";
import type { ProductItem } from "@/lib/types";

export type { VendorCategoryNode };

interface ProductCategoriesTabProps {
  products: ProductItem[];
  onCategoriesChanged?: (categories: VendorCategoryNode[]) => void;
}

export function ProductCategoriesTab({
  products,
  onCategoriesChanged,
}: ProductCategoriesTabProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");

  const categoriesQuery = useAsyncQuery<VendorCategoryNode[]>([], {
    fetcher: async () => {
      const res = await api.getVendorCategories();
      const list = Array.isArray(res.categories) ? res.categories : [];
      onCategoriesChanged?.(list);
      return list;
    },
    onError: (err) => {
      notify.error(err.message || "Could not load categories.");
    },
  });

  const categories = categoriesQuery.data ?? [];

  const saveCategoryMutation = useAsyncMutation(
    async () => {
      if (!name.trim()) return false;
      await api.saveVendorCategory({
        id: editingId,
        name: name.trim(),
        slug: slug.trim() || undefined,
        parentId: parentId || null,
        description: description.trim() || undefined,
      });
      notify.success(editingId ? "Category updated!" : "Category created!");
      setEditingId(undefined);
      setName("");
      setSlug("");
      setParentId("");
      setDescription("");
      await categoriesQuery.refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not save category." },
  );

  const deleteCategoryMutation = useAsyncMutation(
    async (cat: VendorCategoryNode) => {
      await api.deleteVendorCategory(cat.id);
      notify.success(`Deleted "${cat.name}".`);
      await categoriesQuery.refetch();
      return true;
    },
    { fallbackErrorMessage: "Could not delete category." },
  );

  const productCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of categories) {
      let count = 0;
      for (const p of products) {
        const cfIds = (p.customFields?.categoryIds || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const cfNames = (p.customFields?.categoryNames || "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (
          cfIds.includes(cat.id) ||
          cfNames.includes(cat.name.toLowerCase()) ||
          (p.category || "").toLowerCase() === cat.name.toLowerCase()
        ) {
          count += 1;
        }
      }
      map.set(cat.id, count);
    }
    return map;
  }, [categories, products]);

  const hierarchicalRows = useMemo(
    () => buildHierarchicalCategories(categories, search),
    [categories, search],
  );

  const busy = saveCategoryMutation.loading || deleteCategoryMutation.loading;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Add / Edit Category */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void saveCategoryMutation.run();
        }}
        className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Category" : "Add New Category"}
            </h3>
            <p className="text-[11px] text-slate-500">
              Create parent &amp; child categories so shoppers can browse your
              store cleanly.
            </p>
          </div>
          {editingId && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setEditingId(undefined);
                setName("");
                setSlug("");
                setParentId("");
                setDescription("");
              }}
            >
              Cancel
            </Button>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Category Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Men, Shoes, Sneakers, Accessories"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Slug (URL-friendly, auto if blank)
          </label>
          <input
            type="text"
            placeholder="e.g. mens-sneakers"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600 font-mono"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Parent Category
          </label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-600"
          >
            <option value="">None (Top-Level Parent Category)</option>
            {hierarchicalRows
              .filter(({ cat }) => cat.id !== editingId)
              .map(({ cat, depth }) => (
                <option key={cat.id} value={cat.id}>
                  {"— ".repeat(depth)}
                  {cat.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Description (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Shown on your storefront category header..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <Button
          type="submit"
          variant="solid"
          fullWidth
          loading={saveCategoryMutation.loading}
          disabled={busy || !name.trim()}
        >
          {editingId ? "Update Category" : "+ Add Category"}
        </Button>
      </form>

      {/* Right: Hierarchical Category Tree Table */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Store Categories ({categories.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Assign multiple categories to any product in the Product Editor.
              Reflected live on your Storefront Shop sidebar.
            </p>
          </div>
          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 w-52"
          />
        </div>

        {categoriesQuery.loading && categories.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading categories…
          </div>
        ) : hierarchicalRows.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-dashed border-slate-200 space-y-1.5">
            <div className="text-2xl">🗂️</div>
            <div className="text-xs font-bold text-slate-900">
              No Categories Created Yet
            </div>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
              Add your own parent and child categories on the left (e.g. Women →
              Bags, Shoes, Dresses) so shoppers can filter your store exactly
              how you sell.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-y border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Slug</th>
                  <th className="py-2.5 px-3 text-center">Products</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hierarchicalRows.map(({ cat, depth }) => (
                  <tr key={cat.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      <span className="text-slate-300 mr-1">
                        {"— ".repeat(depth)}
                      </span>
                      {cat.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                      {cat.slug}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[10px]">
                        {productCounts.get(cat.id) ?? 0}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setEditingId(cat.id);
                          setName(cat.name);
                          setSlug(cat.slug);
                          setParentId(cat.parentId || "");
                          setDescription(cat.description || "");
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        onClick={() => void deleteCategoryMutation.run(cat)}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductCategoriesTab;
