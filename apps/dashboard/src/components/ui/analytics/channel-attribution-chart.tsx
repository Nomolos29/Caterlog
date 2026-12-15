"use client";

export function ChannelAttributionChart({
  chartData,
  activeChannelFilter,
  setActiveChannelFilter,
  formatKoboToNaira,
}: {
  chartData: any;
  activeChannelFilter: string;
  setActiveChannelFilter: (channel: any) => void;
  formatKoboToNaira: (kobo: bigint) => string;
}) {
  return (
            <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">
                    Channel Share Donut
                  </h3>
                  <p className="text-xs text-gray-500">
                    Click any slice or channel to filter dashboard
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200">
                  5 Channels
                </span>
              </div>

              {/* SVG Donut Chart */}
              <div className="flex items-center justify-center py-2">
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg viewBox="0 0 42 42" className="w-full h-full -rotate-90">
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9155"
                      fill="transparent"
                      stroke="#F1F5F9"
                      strokeWidth="5.5"
                    />
                    {chartData.donutSegments.map((seg: any) => {
                      const isActive =
                        activeChannelFilter === "ALL" ||
                        activeChannelFilter === seg.id;
                      return (
                        <circle
                          key={seg.id}
                          cx="21"
                          cy="21"
                          r="15.9155"
                          fill="transparent"
                          stroke={seg.color}
                          strokeWidth={
                            activeChannelFilter === seg.id ? "6.8" : "5.5"
                          }
                          strokeDasharray={`${seg.pct} ${100 - seg.pct}`}
                          strokeDashoffset={-seg.startPct}
                          strokeOpacity={isActive ? 1 : 0.28}
                          className="cursor-pointer transition-all duration-300"
                          onClick={() =>
                            setActiveChannelFilter(
                              activeChannelFilter === seg.id ? "ALL" : seg.id,
                            )
                          }
                        >
                          <title>{`${seg.label}: ${formatKoboToNaira(seg.baseRevenueKobo)} (${seg.sharePercent}%)`}</title>
                        </circle>
                      );
                    })}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                    <span className="text-[10px] font-bold uppercase text-gray-400">
                      {activeChannelFilter === "ALL"
                        ? "Total GMV"
                        : chartData.donutSegments.find(
                            (d: any) => d.id === activeChannelFilter,
                          )?.shortLabel}
                    </span>
                    <span className="text-sm font-black text-gray-900 mt-0.5">
                      ₦
                      {Math.round(
                        chartData.activeGmvNaira / 1000,
                      ).toLocaleString()}
                      k
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {chartData.activeOrderCount} orders
                    </span>
                  </div>
                </div>
              </div>

              {/* Channel Legend Rows */}
              <div className="space-y-1.5 text-xs">
                {chartData.donutSegments.map((seg: any) => {
                  const selected = activeChannelFilter === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() =>
                        setActiveChannelFilter(selected ? "ALL" : seg.id)
                      }
                      className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
                        selected
                          ? "bg-emerald-50 border border-emerald-300 font-bold"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate text-gray-800">
                          {seg.shortLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-gray-900">
                          {formatKoboToNaira(seg.baseRevenueKobo)}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                          {seg.sharePercent}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
  );
}
