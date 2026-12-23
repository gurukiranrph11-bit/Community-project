"use client";

import { useLanguage } from "@/components/LanguageProvider";
import {
  computeMarketVolatility,
  type VolatilityLevel,
} from "@/lib/volatility";

interface MarketVolatilityBadgeProps {
  minPrice: number | null | undefined;
  maxPrice: number | null | undefined;
  modalPrice: number | null | undefined;
}

const LEVEL_STYLES: Record<VolatilityLevel, { pill: string; dot: string }> = {
  low: {
    pill: "border-emerald-300 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
  },
  medium: {
    pill: "border-amber-300 bg-amber-50 text-amber-900",
    dot: "bg-amber-500",
  },
  high: {
    pill: "border-red-300 bg-red-50 text-red-800",
    dot: "bg-red-500",
  },
};

export function MarketVolatilityBadge({
  minPrice,
  maxPrice,
  modalPrice,
}: MarketVolatilityBadgeProps) {
  const { t } = useLanguage();
  const volatility = computeMarketVolatility(minPrice, maxPrice, modalPrice);
  if (!volatility) return null;

  const levelLabel =
    volatility.level === "low"
      ? t.results.volatilityLow
      : volatility.level === "medium"
        ? t.results.volatilityMedium
        : t.results.volatilityHigh;

  const tooltip = t.results.volatilityTooltip(volatility.spreadPct);
  const styles = LEVEL_STYLES[volatility.level];

  return (
    <span
      title={tooltip}
      aria-label={`${t.results.volatilityLabel}: ${levelLabel}. ${tooltip}`}
      className={`inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold tabular-nums sm:text-[11px] ${styles.pill}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
      />
      <span>
        {t.results.volatilityLabel}: {levelLabel}
      </span>
      <span className="font-semibold opacity-80">
        ({Math.round(volatility.spreadPct)}%)
      </span>
    </span>
  );
}
