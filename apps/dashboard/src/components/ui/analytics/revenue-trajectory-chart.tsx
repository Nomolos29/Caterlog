"use client";

type DigestCategory = "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST";

export function RevenueTrajectoryChart({
  chartData,
  timeRange,
  activeChannelFilter,
  funnelAndChannels,
  chartType,
  setChartType,
  hoveredBucketIdx,
  setHoveredBucketIdx,
  onOpenDigest,
}: {
  chartData: any;
  timeRange: string;
  activeChannelFilter: string;
  funnelAndChannels: any;
  chartType: "AREA" | "BAR";
  setChartType: (v: "AREA" | "BAR") => void;
  hoveredBucketIdx: number | null;
  setHoveredBucketIdx: (v: number | null) => void;
  onOpenDigest: (category: DigestCategory) => void;
}) {
  return (
            <div className="lg:col-span-8 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-gray-900">
                      Revenue &amp; Net Profit Trajectory
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200">
                      {timeRange} ·{" "}
                      {activeChannelFilter === "ALL"
                        ? "All Channels"
                        : funnelAndChannels.channels.find(
                            (c: any) => c.id === activeChannelFilter,
                          )?.shortLabel}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Hover or tap any data point to inspect period GMV, net
                    profit, and paid order count
                  </p>
                </div>

                {/* Area vs Bar Chart Switcher */}
                <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl text-xs font-bold self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setChartType("AREA")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      chartType === "AREA"
                        ? "bg-white text-[#0d5c3a] shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    📈 Area Curve
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType("BAR")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      chartType === "BAR"
                        ? "bg-white text-[#0d5c3a] shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    📊 Bar Volume
                  </button>
                </div>
              </div>

              {/* Active Hover Readout Pill */}
              {(() => {
                const activePt =
                  hoveredBucketIdx !== null &&
                  chartData.series[hoveredBucketIdx]
                    ? chartData.series[hoveredBucketIdx]!
                    : chartData.series[chartData.series.length - 1]!;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200/70 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0d5c3a]" />
                      <span className="font-bold text-gray-900">
                        Period: {activePt.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <span className="text-gray-500">Gross GMV: </span>
                        <strong className="text-gray-900">
                          ₦{activePt.revenueNaira.toLocaleString()}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500">Net Profit: </span>
                        <strong className="text-[#0d5c3a]">
                          ₦{activePt.netProfitNaira.toLocaleString()}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500">Orders: </span>
                        <strong className="text-gray-900">
                          {activePt.ordersCount} paid
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* SVG Canvas */}
              {(() => {
                const pts = chartData.series.map((s: any, idx: number) => {
                  const x =
                    Math.round(
                      (idx / Math.max(1, chartData.series.length - 1)) * 520,
                    ) + 30;
                  const yRev = Math.round(
                    165 - (s.revenueNaira / chartData.maxRevenue) * 130,
                  );
                  const yProf = Math.round(
                    165 - (s.netProfitNaira / chartData.maxRevenue) * 130,
                  );
                  return { ...s, idx, x, yRev, yProf };
                });

                const revLine = pts
                  .map((p: any, i: number) => `${i === 0 ? "M" : "L"} ${p.x} ${p.yRev}`)
                  .join(" ");
                const revArea = `${revLine} L ${pts[pts.length - 1]?.x ?? 550} 175 L ${pts[0]?.x ?? 30} 175 Z`;
                const profLine = pts
                  .map((p: any, i: number) => `${i === 0 ? "M" : "L"} ${p.x} ${p.yProf}`)
                  .join(" ");

                return (
                  <div className="space-y-2">
                    <div className="h-52 w-full">
                      <svg
                        viewBox="0 0 580 185"
                        className="w-full h-full overflow-visible"
                        onMouseLeave={() => setHoveredBucketIdx(null)}
                      >
                        <defs>
                          <linearGradient
                            id="analyticsAreaGrad"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#0d5c3a"
                              stopOpacity="0.28"
                            />
                            <stop
                              offset="100%"
                              stopColor="#00c068"
                              stopOpacity="0.02"
                            />
                          </linearGradient>
                        </defs>

                        {/* Horizontal Grid Lines */}
                        {[35, 80, 125, 170].map((gy, gIdx) => (
                          <g key={gy}>
                            <line
                              x1="24"
                              y1={gy}
                              x2="560"
                              y2={gy}
                              stroke="#E2E8F0"
                              strokeDasharray="4 4"
                            />
                            <text
                              x="0"
                              y={gy + 3}
                              fontSize="9"
                              fill="#94A3B8"
                              fontFamily="monospace"
                            >
                              {gIdx === 0
                                ? `₦${Math.round(chartData.maxRevenue / 1000)}k`
                                : gIdx === 1
                                  ? `₦${Math.round((chartData.maxRevenue * 0.66) / 1000)}k`
                                  : gIdx === 2
                                    ? `₦${Math.round((chartData.maxRevenue * 0.33) / 1000)}k`
                                    : "₦0"}
                            </text>
                          </g>
                        ))}

                        {chartType === "AREA" ? (
                          <>
                            <path d={revArea} fill="url(#analyticsAreaGrad)" />
                            <path
                              d={revLine}
                              fill="none"
                              stroke="#0d5c3a"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d={profLine}
                              fill="none"
                              stroke="#00c068"
                              strokeWidth="2.5"
                              strokeDasharray="5 4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {pts.map((p: any) => {
                              const isHovered = hoveredBucketIdx === p.idx;
                              return (
                                <g
                                  key={p.idx}
                                  className="cursor-pointer"
                                  onMouseEnter={() =>
                                    setHoveredBucketIdx(p.idx)
                                  }
                                  onClick={() => setHoveredBucketIdx(p.idx)}
                                >
                                  {isHovered && (
                                    <line
                                      x1={p.x}
                                      y1="25"
                                      x2={p.x}
                                      y2="175"
                                      stroke="#0d5c3a"
                                      strokeWidth="1.5"
                                      strokeDasharray="3 3"
                                    />
                                  )}
                                  <circle
                                    cx={p.x}
                                    cy={p.yRev}
                                    r={isHovered ? "6.5" : "4.5"}
                                    fill="#ffffff"
                                    stroke="#0d5c3a"
                                    strokeWidth="3"
                                  />
                                  <circle
                                    cx={p.x}
                                    cy={p.yProf}
                                    r={isHovered ? "5" : "3.5"}
                                    fill="#00c068"
                                    stroke="#ffffff"
                                    strokeWidth="1.5"
                                  />
                                </g>
                              );
                            })}
                          </>
                        ) : (
                          <>
                            {pts.map((p: any) => {
                              const barWidth = Math.max(
                                14,
                                Math.round(360 / pts.length),
                              );
                              const revHeight = Math.max(6, 172 - p.yRev);
                              const profHeight = Math.max(4, 172 - p.yProf);
                              const isHovered = hoveredBucketIdx === p.idx;
                              return (
                                <g
                                  key={p.idx}
                                  className="cursor-pointer"
                                  onMouseEnter={() =>
                                    setHoveredBucketIdx(p.idx)
                                  }
                                  onClick={() => setHoveredBucketIdx(p.idx)}
                                >
                                  <rect
                                    x={p.x - barWidth / 2}
                                    y={p.yRev}
                                    width={barWidth}
                                    height={revHeight}
                                    rx="5"
                                    fill={isHovered ? "#0b4b2f" : "#0d5c3a"}
                                  />
                                  <rect
                                    x={p.x - barWidth / 2 + 3}
                                    y={p.yProf}
                                    width={Math.max(6, barWidth - 6)}
                                    height={profHeight}
                                    rx="3"
                                    fill="#00c068"
                                  />
                                </g>
                              );
                            })}
                          </>
                        )}
                      </svg>
                    </div>

                    {/* X-Axis Labels */}
                    <div className="flex justify-between text-[11px] font-bold text-gray-400 px-4">
                      {pts.map((p: any) => (
                        <button
                          key={p.idx}
                          type="button"
                          onMouseEnter={() => setHoveredBucketIdx(p.idx)}
                          onClick={() => setHoveredBucketIdx(p.idx)}
                          className={`cursor-pointer transition-colors ${
                            hoveredBucketIdx === p.idx
                              ? "text-[#0d5c3a] font-extrabold"
                              : ""
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Chart Legend & Drill-Down Link */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                    <span className="w-3 h-3 rounded-xs bg-[#0d5c3a]" />
                    <span>Gross GMV (Paid)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                    <span className="w-3 h-3 rounded-xs bg-[#00c068]" />
                    <span>Net Realized Profit</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDigest("PROFITABILITY")}
                  className="font-bold text-[#0d5c3a] hover:underline cursor-pointer"
                >
                  Open Cash-Flow &amp; Profit Digest ↗
                </button>
              </div>
            </div>

  );
}
