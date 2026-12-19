"use client";

export function TrustSection({
  visible,
  trustAndNetwork,
  trustTier,
  workspaceRole,
  formatKoboToNaira,
}: {
  visible: boolean;
  trustAndNetwork: any;
  trustTier: any;
  workspaceRole: any;
  formatKoboToNaira: (kobo: bigint) => string;
}) {
  return (
    <>
      {visible && (
        <section data-tour="analytics-pillar-4" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 4
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Trust Score &amp; Dropshipping Network — &ldquo;How Close Am I
                  to Instant Payouts?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Track SLA compliance and dispute rates (&lt;2%) toward Level 2
                (0-Second Instant Split Settlement), plus Market Boost reseller
                performance.
              </p>
            </div>
          </div>

          {/* Caterlog Trust Score Progress Bar Card */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">
                    Caterlog Trust Score &amp; Instant Payout Progression
                  </h3>
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                    {trustAndNetwork.currentLevel === "LEVEL_2_INSTANT"
                      ? "Level 2 Unlocked (0-Sec Instant Split)"
                      : "Level 1 Active (Dispatch Release)"}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {trustAndNetwork.ordersRemainingToLevel2 > 0
                    ? `Complete ${trustAndNetwork.ordersRemainingToLevel2} more clean orders with <2% disputes to unlock Level 2 (0-Second Instant Split Settlement).`
                    : "You have unlocked Level 2 (0-Second Instant Split Settlement on Checkout)!"}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-emerald-700">
                  {trustAndNetwork.cleanOrdersCompleted} /{" "}
                  {trustAndNetwork.level2Target}
                </div>
                <div className="text-[11px] text-gray-500">
                  Clean Orders Completed
                </div>
              </div>
            </div>

            {/* Milestone Progress Bar */}
            <div className="space-y-2">
              <div className="w-full h-3.5 rounded-full bg-gray-100 overflow-hidden p-0.5 border border-gray-200">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-[#0d5c3a] rounded-full transition-all duration-500"
                  style={{ width: `${trustAndNetwork.progressToLevel2Pct}%` }}
                />
              </div>
              <div className="grid grid-cols-3 text-[11px] font-bold text-gray-600 pt-1">
                <div>
                  <span className="text-emerald-700">
                    ✓ Tier 0: Escrow Hold
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Payout on DELIVERED webhook
                  </div>
                </div>
                <div className="text-center">
                  <span className="text-emerald-700">
                    ✓ Level 1: Dispatch Release (10 Orders)
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Payout on Rider Waybill Dispatch
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-gray-900">
                    ⚡ Level 2: 0-Sec Instant Split (25 Orders)
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Direct Monnify Subaccount Settlement
                  </div>
                </div>
              </div>
            </div>

            {/* 3 SLA Qualification Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Fulfillment SLA Compliance
                  </div>
                  <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {trustAndNetwork.onTimeDispatchPct}% On-Time
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Target: &ge;95.0% within 24h
                  </div>
                </div>
                <span className="text-xl">🚚</span>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Dispute &amp; Refund Rate
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                    {trustAndNetwork.disputeRatePct}% Disputes
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Strictly &lt;2.0% threshold ✓
                  </div>
                </div>
                <span className="text-xl">🛡️</span>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Active Reseller Reps
                  </div>
                  <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {trustAndNetwork.activeSalesRepsCount} Mirroring Reps
                  </div>
                  <div className="text-[11px] text-gray-500 font-medium">
                    Market Boost Network
                  </div>
                </div>
                <span className="text-xl">🤝</span>
              </div>
            </div>
          </div>

          {/* Reseller Network Performance & Geofenced State/LGA Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top-Performing Resellers by GMV */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Top-Performing Resellers Mirroring Your Catalog
                  </h3>
                  <p className="text-xs text-gray-500">
                    Ranked by settled GMV and automated Monnify subaccount split
                    commissions
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {trustAndNetwork.topResellers.map((rep: any, idx: number) => (
                  <div
                    key={rep.id}
                    className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-gray-100 text-gray-800 font-extrabold text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-gray-900 truncate">
                          {rep.name}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate">
                          {rep.handle} · {rep.territory}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-xs text-gray-900">
                        {formatKoboToNaira(rep.gmvKobo)} GMV
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold">
                        {rep.ordersClosed} orders · Split:{" "}
                        {formatKoboToNaira(rep.resellerCommissionKobo)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Geofenced Delivery State / LGA Breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Geofenced State &amp; LGA Delivery Breakdown
                </h3>
                <p className="text-xs text-gray-500">
                  Regional order concentration across your enabled Nigerian
                  States and LGAs
                </p>
              </div>

              <div className="space-y-3">
                {trustAndNetwork.geofencedTerritories.map((t: any) => (
                  <div key={t.state} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-gray-900">
                          {t.state}
                        </span>
                        <span className="text-[11px] text-gray-500 ml-1.5">
                          ({t.lgas})
                        </span>
                      </div>
                      <span className="font-extrabold text-gray-900">
                        {formatKoboToNaira(t.gmvKobo)} ({t.sharePct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0d5c3a] rounded-full"
                        style={{ width: `${t.sharePct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>{t.activeReps} active sales reps in territory</span>
                      <span>{t.orders} fulfilled orders</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
