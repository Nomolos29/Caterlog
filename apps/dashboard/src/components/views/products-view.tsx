"use client";

import React, { useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import { PlusIcon } from "@/components/icons";
import {
  Button,
  StatusBadge,
  TabBar,
  ViewTitleHeading,
  type TabItem,
} from "@/components/utility";
import { useProductsState } from "@/hooks/use-products-state";
import type {
  ProductsTab,
  ProductsViewProps,
} from "@/lib/products/products-helpers";

const TabFallback = () => (
  <div className="p-8 text-center text-xs font-semibold text-gray-400">
    Loading section…
  </div>
);

const ProductCatalogGrid = dynamic(
  () => import("@/components/ui/products/product-catalog-grid"),
  { ssr: false, loading: TabFallback },
);

const QuickAddProductForm = dynamic(
  () => import("@/components/ui/products/quick-add-product-form"),
  { ssr: false },
);

const ProductCategoriesTab = dynamic(
  () => import("@/components/ui/products/product-categories-tab"),
  { ssr: false, loading: TabFallback },
);

const WholesaleCatalogRulesTab = dynamic(
  () => import("@/components/ui/products/wholesale-catalog-rules-tab"),
  { ssr: false, loading: TabFallback },
);

const ResellingCatalogTab = dynamic(
  () => import("@/components/ui/products/reselling-catalog-tab"),
  { ssr: false, loading: TabFallback },
);

const PriceStockExceptionsTab = dynamic(
  () => import("@/components/ui/products/price-stock-exceptions-tab"),
  { ssr: false, loading: TabFallback },
);

const MirrorWizardTab = dynamic(
  () => import("@/components/ui/products/mirror-wizard-tab"),
  { ssr: false, loading: TabFallback },
);

const ProductEditorModal = dynamic(
  () => import("@/components/modals/products/product-editor-modal"),
  { ssr: false },
);

const EditResellPriceModal = dynamic(
  () => import("@/components/modals/products/edit-resell-price-modal"),
  { ssr: false },
);

const PromotionsStudioModal = dynamic(
  () =>
    import("@/components/modals/promotions-studio-modal").then(
      (mod) => mod.PromotionsStudioModal,
    ),
  { ssr: false },
);

const SocialFlyerQrModal = dynamic(
  () =>
    import("@/components/modals/social-flyer-qr-modal").then(
      (mod) => mod.SocialFlyerQrModal,
    ),
  { ssr: false },
);

export function ProductsView({
  products,
  discounts = [],
  vendor,
  bookingCatalogRules,
  suppliers = [],
  resellerMirrors = [],
  workspaceRole = "growth",
  onStateChange,
  initialTab = "my-inventory",
  initialEditResellSku = null,
  onConsumeEditResellSku,
  onAddProduct,
  onUpdateProduct,
  onUpdateStock,
  onDeleteProduct,
  onNavigateToNetwork,
  onNavigateToBookings,
}: ProductsViewProps) {
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  const state = useProductsState({
    products,
    bookingCatalogRules,
    suppliers,
    resellerMirrors,
    workspaceRole,
    onStateChange,
    initialTab,
    initialEditResellSku,
    onConsumeEditResellSku,
    onAddProduct,
    onUpdateProduct,
    onUpdateStock,
    onDeleteProduct,
  });

  const {
    products: safeProducts,
    isVendor,
    isReseller,
    activeTab,
    setActiveTab,
    resellingList,
    sellingExceptions,
    ownInventoryCount,
    showPromotionsModal,
    setShowPromotionsModal,
    showFlyerModal,
    setShowFlyerModal,
    flyerTargetProduct,
    openFlyerForProduct,
    editorModalOpen,
    editingProduct,
    openEditorForNew,
    closeEditor,
    saveEditorProduct,
    showAddForm,
    setShowAddForm,
    editingResellItem,
    setEditingResellItem,
    editingResellPrice,
    setEditingResellPrice,
    savingResellPrice,
    saveResellPrice,
    importingCsv,
    importCsvFile,
    exportCsv,
  } = state;

  const tabs = useMemo<TabItem<ProductsTab>[]>(() => {
    const list: TabItem<ProductsTab>[] = [
      { id: "all", label: "All products", badge: safeProducts.length },
      { id: "my-inventory", label: "My inventory", badge: ownInventoryCount },
      { id: "categories", label: "Categories" },
    ];
    if (isVendor) {
      list.push({ id: "wholesale", label: "Wholesale & Pre-Orders" });
    } else {
      list.push({
        id: "reselling",
        label: "Reselling",
        badge: resellingList.length,
      });
    }
    list.push({
      id: "exceptions",
      label: "Selling exceptions",
      badge: sellingExceptions.length,
    });
    return list;
  }, [
    safeProducts.length,
    ownInventoryCount,
    isVendor,
    resellingList.length,
    sellingExceptions.length,
  ]);

  if (activeTab === "mirror-wizard") {
    return (
      <MirrorWizardTab
        onBack={() => setActiveTab("my-inventory")}
        onNavigateToNetwork={onNavigateToNetwork}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-16">
      {/* Contextual Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[52px]">
        {activeTab === "categories" ? (
          <ViewTitleHeading
            size="lg"
            titleHeading="Product Categories"
            description="Organize your catalog with parent & child categories (WooCommerce-style). Assign multiple categories to any product."
          />
        ) : activeTab === "wholesale" ? (
          <div>
            <div className="text-xs text-gray-500 mb-1">
              Products / Wholesale &amp; Advance Booking Rules
            </div>
            <ViewTitleHeading
              size="lg"
              titleHeading="Wholesale & Pre-Order Rules"
              description="Set minimum order quantities (MOQ), required escrow deposits, and open categories for wholesale network reservations."
            />
          </div>
        ) : activeTab === "reselling" ? (
          <ViewTitleHeading
            size="lg"
            titleHeading="Reselling"
            description="Your retail prices, wholesale supplier inventory, and live margin tracking."
          />
        ) : activeTab === "exceptions" ? (
          <div>
            <div className="text-xs text-gray-500 mb-1">
              Products / Reselling / Selling exceptions
            </div>
            <ViewTitleHeading
              size="lg"
              titleHeading="Selling exceptions"
              description="Resolve stock and margin changes that affect linked listings, checkout and automated selling."
            />
          </div>
        ) : (
          <ViewTitleHeading
            size="lg"
            titleHeading="Products"
            description="Manage your digital inventory and live WhatsApp catalog."
          />
        )}

        {/* Contextual Header Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {activeTab === "categories" ? (
            <Button
              variant="default"
              size="sm"
              onClick={() => setActiveTab("my-inventory")}
            >
              ← Back to Products
            </Button>
          ) : activeTab === "reselling" ? (
            <>
              <StatusBadge
                tone="emerald"
                dot
                pulse
                label="Real-Time Sync Active"
              />
              <Button
                variant="solid"
                size="sm"
                onClick={() => {
                  if (onNavigateToNetwork)
                    onNavigateToNetwork("find-suppliers");
                  else setActiveTab("mirror-wizard");
                }}
              >
                Find more products →
              </Button>
            </>
          ) : activeTab === "wholesale" ? (
            <>
              {onNavigateToBookings && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={onNavigateToBookings}
                >
                  📦 View Bookings Pipeline →
                </Button>
              )}
              {!isReseller && (
                <Button
                  variant="solid"
                  size="sm"
                  leftIcon={<PlusIcon className="w-4 h-4" />}
                  onClick={openEditorForNew}
                >
                  Add Product
                </Button>
              )}
            </>
          ) : activeTab !== "exceptions" ? (
            <>
              <input
                type="file"
                ref={csvFileInputRef}
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void importCsvFile(file);
                    e.target.value = "";
                  }
                }}
              />
              <Button
                variant="default"
                size="sm"
                loading={importingCsv}
                disabled={importingCsv}
                onClick={() => csvFileInputRef.current?.click()}
              >
                ↑ Import CSV
              </Button>
              <Button variant="default" size="sm" onClick={exportCsv}>
                ↓ Export CSV
              </Button>
              <Button
                variant="highlight"
                size="sm"
                onClick={() => openFlyerForProduct(safeProducts[0] ?? null)}
              >
                🎨 Flyer &amp; QR Kit
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowPromotionsModal(true)}
                className="bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900"
              >
                ⚡ Flash Sales &amp; Promos
              </Button>
              {!isReseller && (
                <Button
                  variant="solid"
                  size="sm"
                  leftIcon={<PlusIcon className="w-4 h-4" />}
                  onClick={openEditorForNew}
                >
                  Add Product &amp; Variants
                </Button>
              )}
            </>
          ) : null}
        </div>
      </div>

      {/* Shared Tab Strip */}
      {activeTab !== "categories" && (
        <TabBar
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          variant="underline"
        />
      )}

      {/* Quick Add Form (optional inline) */}
      {(activeTab === "all" || activeTab === "my-inventory") && showAddForm && (
        <QuickAddProductForm
          products={safeProducts}
          onAddProduct={onAddProduct}
          onCreated={() => setShowAddForm(false)}
        />
      )}

      {/* Lazy-Loaded Tab Views */}
      {(activeTab === "all" || activeTab === "my-inventory") && (
        <ProductCatalogGrid
          mode={activeTab}
          state={state}
          onDeleteProduct={onDeleteProduct}
          onNavigateToNetwork={onNavigateToNetwork}
        />
      )}

      {activeTab === "categories" && (
        <ProductCategoriesTab products={safeProducts} />
      )}

      {activeTab === "wholesale" && <WholesaleCatalogRulesTab state={state} />}

      {activeTab === "reselling" && (
        <ResellingCatalogTab
          state={state}
          onNavigateToNetwork={onNavigateToNetwork}
        />
      )}

      {activeTab === "exceptions" && <PriceStockExceptionsTab state={state} />}

      {/* Single Shared Lazy-Loaded Modals */}
      {editorModalOpen && (
        <ProductEditorModal
          isOpen={editorModalOpen}
          product={editingProduct}
          existingProducts={safeProducts}
          onClose={closeEditor}
          onDelete={onDeleteProduct}
          onSave={saveEditorProduct}
        />
      )}

      {editingResellItem && (
        <EditResellPriceModal
          item={editingResellItem}
          priceInput={editingResellPrice}
          onPriceChange={setEditingResellPrice}
          saving={savingResellPrice}
          onClose={() => setEditingResellItem(null)}
          onSubmit={() => void saveResellPrice()}
        />
      )}

      {showPromotionsModal && (
        <PromotionsStudioModal
          isOpen={showPromotionsModal}
          onClose={() => setShowPromotionsModal(false)}
          products={safeProducts}
          discounts={discounts}
          onStateChange={onStateChange}
        />
      )}

      {showFlyerModal && vendor && (
        <SocialFlyerQrModal
          isOpen={showFlyerModal}
          onClose={() => setShowFlyerModal(false)}
          vendor={vendor}
          products={safeProducts}
          initialProduct={flyerTargetProduct}
        />
      )}
    </div>
  );
}
