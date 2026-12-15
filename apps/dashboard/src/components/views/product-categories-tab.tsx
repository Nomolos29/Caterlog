"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { notify } from "../utility/feedback-provider";
import type { ProductItem } from "@/lib/types";

export interface VendorCategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description?: string;
  createdAt: string;
}

interface ProductCategoriesTabProps {
  products: ProductItem[];
  onCategoriesChanged?: (categories: VendorCategoryNode[]) => void;
}

export function ProductCategoriesTab({
  products,
  onCategoriesChanged,
}: ProductCategoriesTabProps) {
  const [categories, setCategories] = useState<VendorCategoryNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.getVendorCategories();
      const list = Array.isArray(res.categories) ? res.categories : [];
      setCategories(list);
      onCategoriesChanged?.(list);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not load categories.",
      );
    } finally {
      setLoading(false);
    }
  }, [onCategoriesChanged]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  // Count how many products belong to each category (checking both customFields.categoryIds and primary category name)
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

  // Build ordered hierarchical list: Parent -> indented Children
  const hierarchicalRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out: Array<{ cat: VendorCategoryNode; depth: number }> = [];
    const byParent = new Map<string | null, VendorCategoryNode[]>();
    for (const c of categories) {
      const key =
        c.parentId && categories.some((p) => p.id === c.parentId)
          ? c.parentId
          : null;
      const list = byParent.get(key) ?? [];
      list.push(c);
      byParent.set(key, list);
    }
    const visit = (parent: string | null, depth: number) => {
      const children = (byParent.get(parent) ?? []).sort((a, b) =>
        a.name.localeCompare(b.name),
      );
      for (const child of children) {
        if (
          !q ||
          child.name.toLowerCase().includes(q) ||
          child.slug.toLowerCase().includes(q)
        ) {
          out.push({ cat: child, depth });
        }
        visit(child.id, depth + 1);
      }
    };
    visit(null, 0);
    return out;
  }, [categories, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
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
      await loadCategories();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not save category.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Add / Edit Category (WooCommerce-style) */}
      <form
        onSubmit={handleSave}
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
            <button
              type="button"
              onClick={() => {
                setEditingId(undefined);
                setName("");
                setSlug("");
                setParentId("");
                setDescription("");
              }}
              className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
            >
              Cancel
            </button>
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

        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
        >
          {busy
            ? "Saving..."
            : editingId
              ? "Update Category"
              : "+ Add Category"}
        </button>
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

        {loading ? (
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
                    <td className="py-2.5 px-3 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setName(cat.name);
                          setSlug(cat.slug);
                          setParentId(cat.parentId || "");
                          setDescription(cat.description || "");
                        }}
                        className="text-emerald-700 font-bold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteVendorCategory(cat.id);
                          notify.success(`Deleted "${cat.name}".`);
                          await loadCategories();
                        }}
                        className="text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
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
