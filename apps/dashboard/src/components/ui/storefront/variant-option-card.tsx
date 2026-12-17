"use client";

export interface VariantOptionCardProps {
  selected: boolean;
  title: string;
  subtitle: string;
  badge?: string;
  onClick: () => void;
}

export function VariantOptionCard({
  selected,
  title,
  subtitle,
  badge,
  onClick,
}: VariantOptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
        selected
          ? "border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600"
          : "border-gray-200 hover:border-gray-300 bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-gray-900">{title}</span>
        {badge && (
          <span
            className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold ${
              selected ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600"
            }`}
          >
            {badge}
          </span>
        )}
      </div>
      <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{subtitle}</p>
    </button>
  );
}
