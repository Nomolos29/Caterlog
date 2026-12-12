"use client";

import { useEffect, useMemo, useState } from "react";
import type { StorefrontCategoryNode, StorefrontProduct } from "./types";
import {
  resolveRadiusClass,
  resolveSurfacePalette,
  type FilterLayoutVariantId,
  type ProductCardVariantId,
  type SectionHeadingStyleId,
  type StorefrontThemeTokens,
} from "./presets";
import {
  extractProductSizes,
  extractProductSwatches,
  resolveStorefrontImageUrl,
  StorefrontSectionHeading,
} from "./primitives";
import { StorefrontProductCard } from "./product-card";

function getProductCategoryTokens(p: StorefrontProduct): Set<string> {
  const tokens = new Set<string>();
  if (p.category?.trim()) tokens.add(p.category.trim().toLowerCase());
  try {
    const ids = JSON.parse(p.customFields?.categoryIds || "[]");
    if (Array.isArray(ids)) ids.forEach((id) => tokens.add(String(id).trim().toLowerCase()));
  } catch {}
  try {
    const names = JSON.parse(p.customFields?.categoryNames || "[]");
    if (Array.isArray(names)) names.forEach((n) => tokens.add(String(n).trim().toLowerCase()));
  } catch {}
  return tokens;
}

export type CatalogSortOption = "newest" | "price-asc" | "price-desc" | "popular";

export interface StorefrontCatalogSectionProps {
  title?: string;
  subtitle?: string;
  products: StorefrontProduct[];
  categories?: StorefrontCategoryNode[];
  filterLayout: FilterLayoutVariantId;
  productCardVariant: ProductCardVariantId;
  headingStyle: SectionHeadingStyleId;
  theme: StorefrontThemeTokens;
  defaultColumns: 2 | 3 | 4;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showRecommendationsRow?: boolean;
  onAddToCart: (product: StorefrontProduct) => void;
  onBuyNow: (product: StorefrontProduct) => void;
  onQuickView: (product: StorefrontProduct) => void;
}

export function StorefrontCatalogSection({
  title,
  subtitle,
  products,
  categories = [],
  filterLayout,
  productCardVariant,
  headingStyle,
  theme,
  defaultColumns,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  showRecommendationsRow = false,
  onAddToCart,
  onBuyNow,
  onQuickView,
}: StorefrontCatalogSectionProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");

  const [sortBy, setSortBy] = useState<CatalogSortOption>("newest");
  const [columnsOverride, setColumnsOverride] = useState<2 | 3 | 4 | null>(null);
  const activeCols = columnsOverride ?? defaultColumns;
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  const [selectedColor, setSelectedColor] = useState<string>("ALL");
  const [selectedSize, setSelectedSize] = useState<string>("ALL");
  const [priceRange, setPriceRange] = useState<"ALL" | "UNDER_15K" | "15K_50K" | "OVER_50K">("ALL");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const [activePopover, setActivePopover] = useState<"color" | "price" | "size" | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Build WooCommerce-style hierarchical category tree from vendor categories (or fallback to product categories)
  const categoryTree = useMemo(() => {
    const productTokenSets = products.map((p) => getProductCategoryTokens(p));

    if (categories.length > 0) {
      const parents = categories.filter((c) => !c.parentId || !categories.some((p) => p.id === c.parentId));
      return parents.map((parent) => {
        const children = categories.filter((c) => c.parentId === parent.id);
        const childNodes = children.map((child) => {
          const idKey = child.id.toLowerCase();
          const nameKey = child.name.toLowerCase();
          const count = productTokenSets.filter((set) => set.has(idKey) || set.has(nameKey)).length;
          return { id: child.id, name: child.name, slug: child.slug, count };
        });
        const parentKeys = new Set<string>([
          parent.id.toLowerCase(),
          parent.name.toLowerCase(),
          ...children.flatMap((c) => [c.id.toLowerCase(), c.name.toLowerCase()]),
        ]);
        const count = productTokenSets.filter((set) => {
          for (const k of parentKeys) {
            if (set.has(k)) return true;
          }
          return false;
        }).length;
        return {
          id: parent.id,
          name: parent.name,
          slug: parent.slug,
          count,
          children: childNodes,
        };
      });
    }

    const counts = new Map<string, number>();
    for (const p of products) {
      const cat = (p.category || "").trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({
      id: name,
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      count,
      children: [] as Array<{ id: string; name: string; slug: string; count: number }>,
    }));
  }, [categories, products]);

  const categoriesWithCounts = useMemo(() => {
    return categoryTree.flatMap((p) => [
      { name: p.name, count: p.count },
      ...p.children.map((ch) => ({ name: ch.name, count: ch.count })),
    ]);
  }, [categoryTree]);

  const allColors = useMemo(() => {
    const map = new Map<string, { hex: string; count: number }>();
    products.forEach((p, idx) => {
      const seen = new Set<string>();
      for (const s of extractProductSwatches(p, idx)) {
        if (seen.has(s.label)) continue;
        seen.add(s.label);
        const prev = map.get(s.label);
        map.set(s.label, { hex: s.hex, count: (prev?.count ?? 0) + 1 });
      }
    });
    return Array.from(map.entries()).map(([label, meta]) => ({ label, hex: meta.hex, count: meta.count }));
  }, [products]);

  const allSizes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const seen = new Set<string>();
      for (const sz of extractProductSizes(p)) {
        if (seen.has(sz)) continue;
        seen.add(sz);
        counts.set(sz, (counts.get(sz) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .slice(0, 12)
      .map(([size, count]) => ({ size, count }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const minP = minPriceInput.trim() ? Number(minPriceInput) : null;
    const maxP = maxPriceInput.trim() ? Number(maxPriceInput) : null;

    // Resolve matching category keys (parent includes its children)
    const selectedCatLower = selectedCategory.trim().toLowerCase();
    const matchingCatKeys = new Set<string>();
    if (selectedCategory !== "ALL") {
      matchingCatKeys.add(selectedCatLower);
      const matchedParent = categoryTree.find(
        (n) => n.name.toLowerCase() === selectedCatLower || n.id.toLowerCase() === selectedCatLower
      );
      if (matchedParent) {
        matchingCatKeys.add(matchedParent.id.toLowerCase());
        matchingCatKeys.add(matchedParent.name.toLowerCase());
        matchedParent.children.forEach((ch) => {
          matchingCatKeys.add(ch.id.toLowerCase());
          matchingCatKeys.add(ch.name.toLowerCase());
        });
      } else {
        for (const p of categoryTree) {
          const ch = p.children.find(
            (c) => c.name.toLowerCase() === selectedCatLower || c.id.toLowerCase() === selectedCatLower
          );
          if (ch) {
            matchingCatKeys.add(ch.id.toLowerCase());
            matchingCatKeys.add(ch.name.toLowerCase());
          }
        }
      }
    }

    return products
      .filter((p) => {
        if (selectedCategory !== "ALL") {
          const tokens = getProductCategoryTokens(p);
          let hit = false;
          for (const key of matchingCatKeys) {
            if (tokens.has(key)) {
              hit = true;
              break;
            }
          }
          if (!hit) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const match =
            p.name.toLowerCase().includes(q) ||
            p.skuCode.toLowerCase().includes(q) ||
            (p.category || "").toLowerCase().includes(q) ||
            (p.description || "").toLowerCase().includes(q);
          if (!match) return false;
        }
        if (minP !== null && !Number.isNaN(minP) && p.basePriceNaira < minP) return false;
        if (maxP !== null && !Number.isNaN(maxP) && p.basePriceNaira > maxP) return false;
        if (priceRange === "UNDER_15K" && p.basePriceNaira >= 15000) return false;
        if (priceRange === "15K_50K" && (p.basePriceNaira < 15000 || p.basePriceNaira > 50000)) {
          return false;
        }
        if (priceRange === "OVER_50K" && p.basePriceNaira <= 50000) return false;

        if (selectedColor !== "ALL") {
          const prodColors = extractProductSwatches(p).map((s) => s.label.toLowerCase());
          if (!prodColors.includes(selectedColor.toLowerCase())) return false;
        }
        if (selectedSize !== "ALL") {
          const prodSizes = extractProductSizes(p);
          if (prodSizes.length > 0 && !prodSizes.includes(selectedSize.toUpperCase())) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.basePriceNaira - b.basePriceNaira;
        if (sortBy === "price-desc") return b.basePriceNaira - a.basePriceNaira;
        if (sortBy === "popular") return b.stockTotal - a.stockTotal;
        return 0;
      });
  }, [
    products,
    categoryTree,
    selectedCategory,
    searchQuery,
    priceRange,
    minPriceInput,
    maxPriceInput,
    selectedColor,
    selectedSize,
    sortBy,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, priceRange, minPriceInput, maxPriceInput, selectedColor, selectedSize, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const showingFrom = filteredProducts.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const showingTo = Math.min(currentPage * pageSize, filteredProducts.length);

  const gridColsClass =
    activeCols === 2
      ? "grid-cols-1 @sm:grid-cols-2"
      : activeCols === 3
        ? "grid-cols-2 @md:grid-cols-3"
        : "grid-cols-2 @md:grid-cols-3 @xl:grid-cols-4";

  const activeFilterCount =
    (selectedCategory !== "ALL" ? 1 : 0) +
    (selectedColor !== "ALL" ? 1 : 0) +
    (selectedSize !== "ALL" ? 1 : 0) +
    (priceRange !== "ALL" || minPriceInput.trim() || maxPriceInput.trim() ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const resetAllFilters = () => {
    onSelectCategory("ALL");
    setSelectedColor("ALL");
    setSelectedSize("ALL");
    setPriceRange("ALL");
    setMinPriceInput("");
    setMaxPriceInput("");
    onSearchChange("");
  };

  const featuredSidebarProducts = useMemo(() => products.slice(0, 4), [products]);

  const SidebarFilterPanels = () => (
    <div className="space-y-6">
      {/* 1. Outstock + Futurelife Hierarchical Product Categories Accordion */}
      <div className="pb-5 border-b" style={{ borderColor: palette.borderSubtle }}>
        <h3
          className="text-xs font-extrabold uppercase tracking-wider mb-3.5"
          style={{ color: palette.textPrimary }}
        >
          Product Categories
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectCategory("ALL")}
            className="w-full flex items-center justify-between py-1.5 text-xs transition-colors cursor-pointer"
            style={{
              color: selectedCategory === "ALL" ? theme.accentColor : palette.textSecondary,
              fontWeight: selectedCategory === "ALL" ? 700 : 500,
            }}
          >
            <span>All Products</span>
            <span className="text-[11px]" style={{ color: palette.textMuted }}>
              ({products.length})
            </span>
          </button>

          {categoryTree.map((parent) => {
            const isActive =
              selectedCategory.toLowerCase() === parent.name.toLowerCase() ||
              selectedCategory.toLowerCase() === parent.id.toLowerCase();
            const hasChildren = parent.children.length > 0;
            const isExpanded =
              expandedParents[parent.id] ??
              (hasChildren &&
                (isActive ||
                  parent.children.some(
                    (c) =>
                      selectedCategory.toLowerCase() === c.name.toLowerCase() ||
                      selectedCategory.toLowerCase() === c.id.toLowerCase()
                  )));

            return (
              <div key={parent.id} className="space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(parent.name)}
                    className="flex-1 flex items-center justify-between py-1.5 text-xs transition-colors cursor-pointer hover:opacity-80 text-left"
                    style={{
                      color: isActive ? theme.accentColor : palette.textSecondary,
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    <span className="truncate">{parent.name}</span>
                    <span className="text-[11px] ml-2" style={{ color: palette.textMuted }}>
                      ({parent.count})
                    </span>
                  </button>
                  {hasChildren && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedParents((prev) => ({ ...prev, [parent.id]: !isExpanded }))
                      }
                      className="w-5 h-5 flex items-center justify-center text-xs font-bold cursor-pointer"
                      style={{ color: palette.textMuted }}
                      aria-label={`Toggle ${parent.name} subcategories`}
                    >
                      {isExpanded ? "−" : "+"}
                    </button>
                  )}
                </div>

                {hasChildren && isExpanded && (
                  <div
                    className="pl-3 ml-1 border-l space-y-1 py-0.5"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    {parent.children.map((child) => {
                      const childActive =
                        selectedCategory.toLowerCase() === child.name.toLowerCase() ||
                        selectedCategory.toLowerCase() === child.id.toLowerCase();
                      return (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => onSelectCategory(child.name)}
                          className="w-full flex items-center justify-between py-1 text-[11px] transition-colors cursor-pointer hover:opacity-80 text-left"
                          style={{
                            color: childActive ? theme.accentColor : palette.textMuted,
                            fontWeight: childActive ? 700 : 500,
                          }}
                        >
                          <span className="truncate">{child.name}</span>
                          <span>({child.count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Outstock + Futurelife Filter By Price */}
      <div className="pb-5 border-b" style={{ borderColor: palette.borderSubtle }}>
        <div className="flex items-center justify-between mb-3">
          <h3
            className="text-xs font-extrabold uppercase tracking-wider"
            style={{ color: palette.textPrimary }}
          >
            Filter By Price
          </h3>
          {(minPriceInput || maxPriceInput || priceRange !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setMinPriceInput("");
                setMaxPriceInput("");
                setPriceRange("ALL");
              }}
              className="text-[10px] underline cursor-pointer"
              style={{ color: palette.textMuted }}
            >
              Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <input
            type="number"
            min={0}
            placeholder="Min ₦"
            value={minPriceInput}
            onChange={(e) => {
              setMinPriceInput(e.target.value);
              setPriceRange("ALL");
            }}
            className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border bg-transparent"
            style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₦"
            value={maxPriceInput}
            onChange={(e) => {
              setMaxPriceInput(e.target.value);
              setPriceRange("ALL");
            }}
            className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border bg-transparent"
            style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          {(
            [
              { id: "ALL", label: "All Prices" },
              { id: "UNDER_15K", label: "Under ₦15k" },
              { id: "15K_50K", label: "₦15k – ₦50k" },
              { id: "OVER_50K", label: "Over ₦50k" },
            ] as const
          ).map((tier) => {
            const isSelected = priceRange === tier.id && !minPriceInput && !maxPriceInput;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => {
                  setMinPriceInput("");
                  setMaxPriceInput("");
                  setPriceRange(tier.id);
                }}
                className="py-1.5 px-2 rounded-md border text-left cursor-pointer transition-colors"
                style={{
                  borderColor: isSelected ? theme.accentColor : palette.borderSubtle,
                  backgroundColor: isSelected ? `${theme.accentColor}12` : "transparent",
                  color: isSelected ? theme.accentColor : palette.textSecondary,
                  fontWeight: isSelected ? 700 : 500,
                }}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Outstock "Any Size" Pill Buttons */}
      {allSizes.length > 0 && (
        <div className="pb-5 border-b" style={{ borderColor: palette.borderSubtle }}>
          <div className="flex items-center justify-between mb-3">
            <h3
              className="text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.textPrimary }}
            >
              Any Size
            </h3>
            {selectedSize !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedSize("ALL")}
                className="text-[10px] underline cursor-pointer"
                style={{ color: palette.textMuted }}
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {allSizes.map(({ size, count }) => {
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(isSelected ? "ALL" : size)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer"
                  style={{
                    borderColor: isSelected ? theme.accentColor : palette.borderSubtle,
                    backgroundColor: isSelected ? theme.accentColor : "transparent",
                    color: isSelected ? "#FFFFFF" : palette.textSecondary,
                  }}
                >
                  {size} <span className="opacity-65">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Outstock + Futurelife "Choose Color" Swatches */}
      {allColors.length > 0 && (
        <div className="pb-5 border-b" style={{ borderColor: palette.borderSubtle }}>
          <div className="flex items-center justify-between mb-3">
            <h3
              className="text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.textPrimary }}
            >
              Choose Color
            </h3>
            {selectedColor !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedColor("ALL")}
                className="text-[10px] underline cursor-pointer"
                style={{ color: palette.textMuted }}
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {allColors.map((c) => {
              const isSelected = selectedColor === c.label;
              return (
                <button
                  key={c.label}
                  type="button"
                  title={`${c.label} (${c.count})`}
                  onClick={() => setSelectedColor(isSelected ? "ALL" : c.label)}
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                    isSelected ? "scale-115 ring-2 ring-offset-2" : "hover:scale-105"
                  }`}
                  style={{
                    backgroundColor: c.hex,
                    borderColor: "rgba(0,0,0,0.2)",
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Outstock "Featured Products" Mini Sidebar List */}
      {featuredSidebarProducts.length > 0 && (
        <div>
          <h3
            className="text-xs font-extrabold uppercase tracking-wider mb-3.5"
            style={{ color: palette.textPrimary }}
          >
            Featured Products
          </h3>
          <div className="space-y-3">
            {featuredSidebarProducts.map((fp) => (
              <button
                key={`feat-${fp.id}`}
                type="button"
                onClick={() => onQuickView(fp)}
                className="w-full flex items-center gap-3 text-left group cursor-pointer"
              >
                <div
                  className="w-14 h-14 rounded-lg overflow-hidden border shrink-0 bg-gray-100"
                  style={{ borderColor: palette.borderSubtle }}
                >
                  <img
                    src={
                      resolveStorefrontImageUrl(fp.primaryImageUrl) ||
                      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=70"
                    }
                    alt={fp.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-xs font-semibold truncate group-hover:underline"
                    style={{ color: palette.textPrimary }}
                  >
                    {fp.name}
                  </div>
                  <div
                    className="text-xs font-bold mt-0.5"
                    style={{ color: theme.accentColor }}
                  >
                    {fp.basePriceFormatted}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <section className="max-w-7xl mx-auto px-3.5 @sm:px-6 @lg:px-8 py-6 @sm:py-10 @lg:py-12">
      {title && (
        <StorefrontSectionHeading
          title={title}
          subtitle={subtitle}
          styleVariant={headingStyle}
          theme={theme}
        />
      )}

      {/* FILTER LAYOUT 1: centered-category-tabs */}
      {filterLayout === "centered-category-tabs" && (
        <div className="flex items-center @sm:justify-center gap-2 @sm:gap-3 mb-6 @sm:mb-8 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onSelectCategory("ALL")}
            className={`px-3.5 @sm:px-4 py-1.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              selectedCategory === "ALL" ? "shadow-xs" : "hover:opacity-75"
            }`}
            style={{
              backgroundColor: selectedCategory === "ALL" ? theme.accentColor : "transparent",
              color: selectedCategory === "ALL" ? "#FFFFFF" : palette.textSecondary,
              borderBottom:
                selectedCategory === "ALL" ? `2px solid ${theme.accentColor}` : "2px solid transparent",
            }}
          >
            All ({products.length})
          </button>
          {categoriesWithCounts.map((c) => {
            const isActive = selectedCategory.toLowerCase() === c.name.toLowerCase();
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => onSelectCategory(c.name)}
                className="px-3.5 @sm:px-4 py-1.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer"
                style={{
                  backgroundColor: isActive ? theme.accentColor : "transparent",
                  color: isActive ? "#FFFFFF" : palette.textSecondary,
                  borderBottom: isActive ? `2px solid ${theme.accentColor}` : "2px solid transparent",
                }}
              >
                {c.name} ({c.count})
              </button>
            );
          })}
        </div>
      )}

      {/* FILTER LAYOUT 2: horizontal-popover-bar */}
      {filterLayout === "horizontal-popover-bar" && (
        <div
          className="relative flex flex-wrap items-center justify-between gap-3 @sm:gap-4 pb-4 @sm:pb-5 mb-6 @sm:mb-8 border-b text-xs"
          style={{ borderColor: palette.borderSubtle }}
        >
          <div className="flex flex-wrap items-center gap-3 @sm:gap-6">
            <span className="font-medium hidden @sm:inline" style={{ color: palette.textMuted }}>
              Filter by
            </span>

            <select
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value)}
              className="font-bold bg-transparent focus:outline-none cursor-pointer"
              style={{ color: palette.textPrimary }}
            >
              <option value="ALL">Categories ({products.length})</option>
              {categoriesWithCounts.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePopover(activePopover === "color" ? null : "color")}
                className="inline-flex items-center gap-1 font-bold cursor-pointer"
                style={{ color: palette.textPrimary }}
              >
                <span>Color{selectedColor !== "ALL" ? `: ${selectedColor}` : ""}</span>
                <span>▾</span>
              </button>
              {activePopover === "color" && (
                <div
                  className="absolute left-0 top-7 z-30 w-44 p-3.5 rounded-xl shadow-xl border space-y-2"
                  style={{
                    backgroundColor: palette.cardSurfaceBg,
                    borderColor: palette.borderSubtle,
                  }}
                >
                  <p className="text-[11px] font-bold mb-1" style={{ color: palette.textPrimary }}>
                    Colors
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColor("ALL");
                      setActivePopover(null);
                    }}
                    className="w-full text-left text-xs py-1 hover:opacity-75 cursor-pointer flex items-center gap-2"
                    style={{ color: palette.textSecondary }}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-gray-400 inline-block" />
                    <span>All Colors</span>
                  </button>
                  {allColors.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c.label);
                        setActivePopover(null);
                      }}
                      className="w-full text-left text-xs py-1 hover:opacity-75 cursor-pointer flex items-center gap-2"
                      style={{
                        color:
                          selectedColor === c.label ? palette.textPrimary : palette.textSecondary,
                        fontWeight: selectedColor === c.label ? 700 : 400,
                      }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border inline-block"
                        style={{ backgroundColor: c.hex, borderColor: "rgba(0,0,0,0.2)" }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
              className="font-bold bg-transparent focus:outline-none cursor-pointer"
              style={{ color: palette.textPrimary }}
            >
              <option value="ALL">Price: All</option>
              <option value="UNDER_15K">Under ₦15,000</option>
              <option value="15K_50K">₦15,000 – ₦50,000</option>
              <option value="OVER_50K">Over ₦50,000</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[11px] font-semibold underline cursor-pointer"
                style={{ color: theme.accentColor }}
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 @sm:gap-4">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
              className="font-semibold bg-transparent focus:outline-none cursor-pointer"
              style={{ color: palette.textPrimary }}
            >
              <option value="newest">Default Sorting</option>
              <option value="popular">Highest Rated / Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <div className="hidden @md:flex items-center gap-1">
              {([2, 3, 4] as const).map((cols) => {
                const isSelected = activeCols === cols;
                return (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setColumnsOverride(cols)}
                    title={`${cols} Columns`}
                    className={`w-7 h-7 flex items-center justify-center border text-[10px] font-bold transition-colors cursor-pointer ${
                      isSelected ? "shadow-2xs" : "opacity-55 hover:opacity-100"
                    }`}
                    style={{
                      borderColor: isSelected ? palette.textPrimary : palette.borderSubtle,
                      color: palette.textPrimary,
                    }}
                  >
                    {"|".repeat(cols)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE/TABLET QUICK FILTER BAR FOR `sidebar-full` (< @lg) */}
      {filterLayout === "sidebar-full" && (
        <div className="@lg:hidden mb-5 space-y-3">
          {/* Quick horizontal category pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => onSelectCategory("ALL")}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  selectedCategory === "ALL" ? theme.accentColor : palette.cardSurfaceBg,
                color: selectedCategory === "ALL" ? "#FFFFFF" : palette.textSecondary,
                borderColor:
                  selectedCategory === "ALL" ? theme.accentColor : palette.borderSubtle,
              }}
            >
              All ({products.length})
            </button>
            {categoriesWithCounts.map((c) => {
              const isActive = selectedCategory.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => onSelectCategory(c.name)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? theme.accentColor : palette.cardSurfaceBg,
                    color: isActive ? "#FFFFFF" : palette.textSecondary,
                    borderColor: isActive ? theme.accentColor : palette.borderSubtle,
                  }}
                >
                  {c.name} ({c.count})
                </button>
              );
            })}
          </div>

          {/* Mobile Filter & Sort Toolbar */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
                color: palette.textPrimary,
              }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>{mobileFiltersOpen ? "Hide Filters" : "Filters"}</span>
              {activeFilterCount > 0 && (
                <span
                  className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[11px] font-semibold underline cursor-pointer"
                  style={{ color: theme.accentColor }}
                >
                  Clear
                </button>
              )}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                className="px-3 py-2 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer"
                style={{
                  backgroundColor: palette.cardSurfaceBg,
                  borderColor: palette.borderSubtle,
                  color: palette.textPrimary,
                }}
              >
                <option value="newest">Sort: Newest</option>
                <option value="popular">Sort: Popular</option>
                <option value="price-asc">Price: Low → High</option>
                <option value="price-desc">Price: High → Low</option>
              </select>
            </div>
          </div>

          {/* Expandable Mobile Filter Panel */}
          {mobileFiltersOpen && (
            <div className="pt-2">
              <SidebarFilterPanels />
            </div>
          )}
        </div>
      )}

      {/* MAIN CATALOG BODY */}
      <div className="grid grid-cols-1 @lg:grid-cols-12 gap-6 @lg:gap-8">
        {filterLayout === "sidebar-full" && sidebarVisible && (
          <aside className="hidden @lg:block @lg:col-span-3">
            <SidebarFilterPanels />
          </aside>
        )}

        <div
          className={
            filterLayout === "sidebar-full" && sidebarVisible
              ? "@lg:col-span-9"
              : "@lg:col-span-12"
          }
        >
          {filterLayout === "sidebar-full" && (
            <div
              className="hidden @lg:flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b text-xs"
              style={{ borderColor: palette.borderSubtle }}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarVisible((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  }}
                >
                  {sidebarVisible ? "◂ Hide Sidebar" : "▸ Show Sidebar"}
                </button>
                <p className="font-medium" style={{ color: palette.textSecondary }}>
                  Showing{" "}
                  <span className="font-bold" style={{ color: palette.textPrimary }}>
                    {showingFrom}–{showingTo}
                  </span>{" "}
                  of {filteredProducts.length} results
                  {selectedCategory !== "ALL" ? ` in "${selectedCategory}"` : ""}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold bg-transparent focus:outline-none cursor-pointer"
                  style={{
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  }}
                >
                  <option value="newest">Default Sorting</option>
                  <option value="popular">Highest Rated / Popular</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>

                {/* Outstock + Futurelife Grid / List Switcher */}
                <div
                  className="inline-flex items-center rounded-lg border overflow-hidden"
                  style={{ borderColor: palette.borderSubtle }}
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Grid View"
                    className="px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: viewMode === "grid" ? theme.accentColor : "transparent",
                      color: viewMode === "grid" ? "#FFFFFF" : palette.textMuted,
                    }}
                  >
                    ⊞
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="List View"
                    className="px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: viewMode === "list" ? theme.accentColor : "transparent",
                      color: viewMode === "list" ? "#FFFFFF" : palette.textMuted,
                    }}
                  >
                    ☰
                  </button>
                </div>
              </div>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div
              className={`py-14 @sm:py-16 px-4 @sm:px-6 text-center border ${cardRadius}`}
              style={{
                backgroundColor: palette.sectionAltBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <p className="text-sm @sm:text-base font-bold mb-1" style={{ color: palette.textPrimary }}>
                No matching products found
              </p>
              <p className="text-xs mb-4" style={{ color: palette.textMuted }}>
                Try clearing one of your active filters or searching for another item.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accentColor }}
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-4">
              {paginatedProducts.map((product) => (
                <div
                  key={product.id}
                  className={`flex flex-col @sm:flex-row gap-4 p-4 border ${cardRadius} transition-shadow hover:shadow-md`}
                  style={{
                    backgroundColor: palette.cardSurfaceBg,
                    borderColor: palette.borderSubtle,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onQuickView(product)}
                    className="w-full @sm:w-44 h-44 rounded-lg overflow-hidden shrink-0 bg-gray-100 cursor-pointer"
                  >
                    <img
                      src={
                        resolveStorefrontImageUrl(product.primaryImageUrl) ||
                        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80"
                      }
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      {product.category && (
                        <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: palette.textMuted }}>
                          {product.category}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="text-base font-bold text-left hover:underline cursor-pointer mt-0.5"
                        style={{ color: palette.textPrimary }}
                      >
                        {product.name}
                      </button>
                      <div className="text-base font-black mt-1" style={{ color: theme.accentColor }}>
                        {product.basePriceFormatted}
                      </div>
                      {product.description && (
                        <p className="text-xs mt-2 line-clamp-2" style={{ color: palette.textSecondary }}>
                          {product.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: theme.accentColor }}
                      >
                        + Add to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer"
                        style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`grid ${gridColsClass} gap-3.5 @sm:gap-5 @lg:gap-6`}>
              {paginatedProducts.map((product, idx) => (
                <StorefrontProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  variant={productCardVariant}
                  theme={theme}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
          )}

          {/* Outstock + Futurelife Pagination Bar */}
          {totalPages > 1 && (
            <div
              className="mt-8 pt-5 border-t flex flex-wrap items-center justify-between gap-3 text-xs"
              style={{ borderColor: palette.borderSubtle }}
            >
              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setCurrentPage(pg)}
                    className="w-8 h-8 rounded-md border font-bold transition-colors cursor-pointer"
                    style={{
                      borderColor: currentPage === pg ? theme.accentColor : palette.borderSubtle,
                      backgroundColor: currentPage === pg ? theme.accentColor : "transparent",
                      color: currentPage === pg ? "#FFFFFF" : palette.textSecondary,
                    }}
                  >
                    {pg}
                  </button>
                ))}
                {currentPage < totalPages && (
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 h-8 rounded-md border font-bold cursor-pointer"
                    style={{ borderColor: palette.borderSubtle, color: palette.textPrimary }}
                  >
                    ›
                  </button>
                )}
              </div>
              <span style={{ color: palette.textMuted }}>
                Showing {showingFrom}–{showingTo} of {filteredProducts.length} results
              </span>
            </div>
          )}
        </div>
      </div>

      {showRecommendationsRow && products.length > 2 && (
        <div className="mt-12 @sm:mt-16 pt-8 @sm:pt-10 border-t" style={{ borderColor: palette.borderSubtle }}>
          <StorefrontSectionHeading
            title="Explore our recommendations"
            styleVariant="left-with-link"
            theme={theme}
          />
          <div className="grid grid-cols-2 @md:grid-cols-3 gap-3.5 @sm:gap-6">
            {products.slice(0, 3).map((product, idx) => (
              <StorefrontProductCard
                key={`rec-${product.id}`}
                product={product}
                index={idx + 2}
                variant={productCardVariant}
                theme={theme}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
