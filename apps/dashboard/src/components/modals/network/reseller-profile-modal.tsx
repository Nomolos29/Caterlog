"use client";

import React from "react";
import { buildStorefrontUrl } from "@/lib/api";
import type { ResellerMirror } from "@/lib/types";
import { Button, ModalShell, StatusBadge } from "../../utility";

export interface ResellerProfileModalProps {
  reseller: ResellerMirror | null;
  onClose: () => void;
}

export function ResellerProfileModal({
  reseller,
  onClose,
}: ResellerProfileModalProps) {
  if (!reseller) return null;

  const initial = (reseller.supplierName || reseller.supplierSlug || "R")
    .slice(0, 1)
    .toUpperCase();

  return (
    <ModalShell
      open={Boolean(reseller)}
      onClose={onClose}
      size="md"
      icon={<span className="font-black text-base">{initial}</span>}
      badge="Connected Reseller Partner"
      title={reseller.supplierName || reseller.supplierSlug || reseller.supplierId}
      subtitle={`@${reseller.supplierSlug || reseller.supplierId}`}
      footer={
        <>
          {reseller.supplierSlug && (
            <Button
              variant="solid"
              size="md"
              url={buildStorefrontUrl(reseller.supplierSlug)}
              external
            >
              Visit Reseller Storefront ↗
            </Button>
          )}
          <Button variant="default" size="md" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-5 text-xs">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">
              Mirrored
            </div>
            <div className="text-sm font-black text-slate-900 mt-0.5">
              {reseller.mirroredProductSkus.length} SKUs
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">
              Markup
            </div>
            <div className="text-sm font-black text-emerald-700 mt-0.5">
              +{(reseller.defaultMarkupBps / 100).toFixed(0)}%
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center">
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
              Status
            </div>
            <StatusBadge label={reseller.status} tone="success" />
          </div>
        </div>

        {reseller.mirroredProductSkus.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Mirrored SKUs
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {reseller.mirroredProductSkus.map((sku) => (
                <span
                  key={sku}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[11px] font-semibold"
                >
                  {sku}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default ResellerProfileModal;
