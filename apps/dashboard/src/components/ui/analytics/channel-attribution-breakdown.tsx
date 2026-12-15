"use client";

type Channel = {
  id: string;
  icon: string;
  shortLabel: string;
  badgeClass: string;
  sharePercent: number;
  baseRevenueKobo: bigint;
  baseOrders: number;
  convRate: string | number;
  barClass: string;
  topSku: string;
};

export function ChannelAttributionBreakdown({
  channels,
  activeChannelFilter,
  onSelectChannel,
  formatKoboToNaira,
}: {
  channels: Channel[];
  activeChannelFilter: string;
  onSelectChannel: (channelId: Channel["id"]) => void;
  formatKoboToNaira: (kobo: bigint) => string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {channels.map((ch) => {
        const isSelected = activeChannelFilter === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSelectChannel(ch.id)}
            className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 text-left ${
              isSelected
                ? "border-emerald-600 ring-2 ring-emerald-500/20 shadow-md"
                : "border-gray-200/80 hover:border-gray-300 shadow-2xs"
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${ch.badgeClass}`}>
                  <span>{ch.icon}</span>
                  <span>{ch.shortLabel}</span>
                </span>
                <span className="text-xs font-extrabold text-gray-900">{ch.sharePercent}%</span>
              </div>

              <div>
                <div className="text-lg font-extrabold text-gray-900">{formatKoboToNaira(ch.baseRevenueKobo)}</div>
                <div className="text-[11px] text-gray-500">
                  {ch.baseOrders} paid · {ch.convRate}% conv.
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className={`h-full ${ch.barClass} rounded-full`} style={{ width: `${Math.max(6, ch.sharePercent)}%` }} />
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100">
              <div className="text-[10px] font-bold uppercase text-gray-400">Top Mover</div>
              <div className="text-[11px] font-semibold text-gray-800 truncate">{ch.topSku}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
