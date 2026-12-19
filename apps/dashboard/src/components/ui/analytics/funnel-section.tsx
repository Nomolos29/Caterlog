"use client";

import { ChannelAttributionBreakdown } from "./channel-attribution-breakdown";

export function FunnelSection({
  visible,
  funnelAndChannels,
  activeChannelFilter,
  setActiveChannelFilter,
  formatKoboToNaira,
}: {
  visible: boolean;
  funnelAndChannels: any;
  activeChannelFilter: string;
  setActiveChannelFilter: (channel: any) => void;
  formatKoboToNaira: (kobo: bigint) => string;
}) {
  return (
    <>
      {visible && (
        <section data-tour="analytics-pillar-2" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 2
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Sales Funnel &amp; Conversational Conversion — &ldquo;Where
                  Are Customers Dropping Off?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Origin channel attribution, 15-minute inventory lock conversion
                funnel, expired cart abandonment, and offline Co-Pilot rescues.
              </p>
            </div>
          </div>

          <ChannelAttributionBreakdown
            channels={funnelAndChannels.channels}
            activeChannelFilter={activeChannelFilter}
            onSelectChannel={(id) => setActiveChannelFilter((activeChannelFilter === id ? "ALL" : id) as any)}
            formatKoboToNaira={formatKoboToNaira}
          />

          {/* Chat-to-Checkout Conversion Funnel & Inactivity Co-Pilot Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 4-Stage Chat-to-Checkout Conversion Funnel */}
            <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Chat-to-Checkout Conversion &amp; 15-Min Reservation Lock
                    Funnel
                  </h3>
                  <p className="text-xs text-gray-500">
                    Tracks buyer progression from #CL-CODE / photo inquiry to
                    Monnify dynamic NUBAN settlement
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800">
                  {funnelAndChannels.funnel.lockToPaidPct}% Lock-to-Paid
                </span>
              </div>

              <div className="space-y-3 pt-1">
                {/* Stage 1 */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">
                      1. Product Inquiries &amp; #CL-CODE Triggers Received
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm">
                      {funnelAndChannels.funnel.totalInquiriesTriggered}{" "}
                      inquiries (100%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full bg-gray-700 rounded-full w-full" />
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Includes WhatsApp pHash status matches, IG story replies,
                    and #CL-CODE keyword DMs
                  </div>
                </div>

                {/* Stage 2 */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">
                      2. 15-Minute Inventory Reservation Locks Initiated
                      (RESERVED)
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm">
                      {funnelAndChannels.funnel.reservationsLocked} locks (
                      {funnelAndChannels.funnel.inquiryToLockPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className="h-full bg-gray-800 rounded-full"
                      style={{
                        width: `${funnelAndChannels.funnel.inquiryToLockPct}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Atomic stock hold + 10-digit Monnify Dynamic NUBAN issued to
                    buyer thread
                  </div>
                </div>

                {/* Stage 3 */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-950">
                      3. Verified Monnify Payments Completed (PAID)
                    </span>
                    <span className="font-extrabold text-emerald-800 text-sm">
                      {funnelAndChannels.funnel.verifiedMonnifyPaid} paid (
                      {funnelAndChannels.funnel.lockToPaidPct}% of locks)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-emerald-200/80 overflow-hidden">
                    <div
                      className="h-full bg-[#0d5c3a] rounded-full"
                      style={{
                        width: `${funnelAndChannels.funnel.lockToPaidPct}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    HMAC-SHA512 verified bank transfer reconciled &amp; waybill
                    generated
                  </div>
                </div>

                {/* Stage 4: Abandonment / Expired Lock Rate */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                      <span>⏱️</span>
                      <span>
                        Cart Abandonment / Expired 15-Minute Lock Rate:{" "}
                        {funnelAndChannels.funnel.expiredLockRate}%
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {funnelAndChannels.funnel.expiredLocksCount} orders timed
                      out after 15 minutes without payment. Inventory was
                      automatically released back to active catalog stock.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white text-gray-700 border border-gray-200 shrink-0">
                    Auto-Restocked ✓
                  </span>
                </div>
              </div>
            </div>

            {/* Inactivity Co-Pilot Performance Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    60s Idle Takeover Engine
                  </span>
                  <span className="text-lg">🤖</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Inactivity Co-Pilot Performance
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    Measures leads rescued and orders closed autonomously when
                    the store owner is offline or busy for &gt;60 seconds.
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                    <div className="text-[11px] text-gray-500">
                      Autonomous Revenue Closed
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
                      {formatKoboToNaira(
                        funnelAndChannels.copilot.copilotAutonomousRevenueKobo,
                      )}
                    </div>
                    <div className="text-[11px] text-gray-600 font-semibold mt-0.5">
                      {funnelAndChannels.copilot.autonomousSharePct}% of total
                      store GMV
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                      <div className="text-[10px] text-gray-500 uppercase font-bold">
                        Offline Inquiries
                      </div>
                      <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                        {funnelAndChannels.copilot.offlineInquiriesHandled}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Handled while idle
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                      <div className="text-[10px] text-gray-500 uppercase font-bold">
                        Leads Rescued
                      </div>
                      <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                        {funnelAndChannels.copilot.leadsSavedFromDropoff}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Saved from drop-off
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  Avg. Idle Takeover Latency
                </span>
                <span className="font-extrabold text-gray-900">
                  60.0s Zero-Drop
                </span>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
