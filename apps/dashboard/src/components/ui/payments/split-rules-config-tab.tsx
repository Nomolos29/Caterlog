"use client";

import React from "react";
import type { PaymentsState } from "@/hooks/use-payments-state";
import { Button, StatusBadge, ViewTitleHeading } from "@/components/utility";

interface SplitRulesConfigTabProps {
  state: PaymentsState;
}

export function SplitRulesConfigTab({ state }: SplitRulesConfigTabProps) {
  const {
    settlementSplitRules,
    splitSupplierPct,
    setSplitSupplierPct,
    splitScope,
    setSplitScope,
    savingRule,
    configSaved,
    saveSplitRule,
    setActiveTab,
  } = state;

  const clampedSupplierPct = Math.max(10, Math.min(95, splitSupplierPct));
  const resellerPct = 100 - clampedSupplierPct;
  const sampleTotal = 20000;
  const sampleSupplier = Math.round((sampleTotal * clampedSupplierPct) / 100);
  const sampleResellerGross = sampleTotal - sampleSupplier;
  const sampleGatewayFee = Math.round(sampleTotal * 0.015);
  const sampleResellerNet = Math.max(0, sampleResellerGross - sampleGatewayFee);

  return (
    <div className="space-y-6 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rule Editor Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5 text-xs">
          <div className="flex items-center justify-between">
            <ViewTitleHeading
              size="sm"
              titleHeading="Default split ratio"
              description="Supplier cost settles first; remainder routes to your reseller subaccount"
            />
            <StatusBadge tone="success" label="Active Rule" />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">
              Applies to
            </label>
            <select
              value={splitScope}
              onChange={(e) => setSplitScope(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option value="All linked supplier products">
                All linked supplier products
              </option>
              <option value="Mirrored marketplace catalog">
                Mirrored marketplace catalog
              </option>
              <option value="Direct WhatsApp reseller orders">
                Direct WhatsApp reseller orders
              </option>
            </select>
          </div>

          <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-700">
                Supplier share
              </span>
              <span className="font-mono font-bold text-gray-900">
                {clampedSupplierPct}% ({clampedSupplierPct * 100} bps)
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={95}
              step={1}
              value={clampedSupplierPct}
              onChange={(e) => setSplitSupplierPct(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-gray-500">
              <span>
                Reseller margin share:{" "}
                <strong className="text-emerald-700">{resellerPct}%</strong> (
                {resellerPct * 100} bps)
              </span>
              <span>
                Platform fee: <strong>1.5%</strong>
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">Sample customer checkout</span>
              <span className="font-semibold text-gray-900">
                ₦{sampleTotal.toLocaleString()}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">
                Supplier receives ({clampedSupplierPct}%)
              </span>
              <span className="font-semibold text-gray-900">
                ₦{sampleSupplier.toLocaleString()}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">
                Reseller gross margin ({resellerPct}%)
              </span>
              <span className="font-semibold text-gray-900">
                ₦{sampleResellerGross.toLocaleString()}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">
                Gateway fee (1.5% · borne by reseller)
              </span>
              <span className="font-semibold text-rose-600">
                -₦{sampleGatewayFee.toLocaleString()}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-500">Reseller net allocation</span>
              <span className="font-bold text-emerald-700 text-sm">
                ₦{sampleResellerNet.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Configured Rules List & Info */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Configured split rules
            </h3>
            <span className="text-[11px] text-gray-500">
              {settlementSplitRules.length} rule
              {settlementSplitRules.length === 1 ? "" : "s"}
            </span>
          </div>

          {settlementSplitRules.length === 0 ? (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 text-gray-500">
              Using default 75% supplier / 25% reseller split. Save below to
              persist a custom rule.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {settlementSplitRules.map((rule) => (
                <div
                  key={rule.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-gray-900">
                      Rule #{rule.id.slice(0, 8)} ·{" "}
                      {(rule.supplierShareBps / 100).toFixed(0)}% /{" "}
                      {(rule.resellerShareBps / 100).toFixed(0)}%
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Supplier {rule.supplierShareBps} bps · Reseller{" "}
                      {rule.resellerShareBps} bps · Platform{" "}
                      {rule.platformFeeBps} bps
                    </div>
                  </div>
                  <StatusBadge tone="success" label="ACTIVE" />
                </div>
              ))}
            </div>
          )}

          <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <span>ℹ</span>
              <span>Split at payment, settle separately</span>
            </div>
            <p className="text-[11px] text-blue-800 leading-relaxed">
              Payment success does not mean bank settlement is complete.
              Recipient payouts settle independently to each verified Monnify
              subaccount.
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-white border-t border-gray-200 py-3 px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 z-30 shadow-lg text-xs">
        <span className="text-gray-400 text-[11px] text-center sm:text-left">
          Split rule changes apply to future checkout transactions only.
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {configSaved && (
            <span className="text-xs font-semibold text-emerald-700 mr-2">
              ✓ Split rule saved
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab("splits")}
          >
            Discard changes
          </Button>
          <Button
            variant="solid"
            size="sm"
            loading={savingRule}
            disabled={savingRule}
            onClick={() =>
              void saveSplitRule(clampedSupplierPct * 100, resellerPct * 100)
            }
          >
            Save split rule
          </Button>
        </div>
      </div>
    </div>
  );
}

export default SplitRulesConfigTab;
