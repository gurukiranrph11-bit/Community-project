"use client";

import { AlertTriangle, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatINR } from "@/lib/i18n";
import {
  classifyCropPerishability,
  type PriceTrend7d15d,
} from "@/lib/price-intelligence";

interface PriceTrendComparisonBarProps {
  crop: string;
  trend: PriceTrend7d15d | null;
}

export function PriceTrendComparisonBar({
  crop,
  trend,
}: PriceTrendComparisonBarProps) {
  const { t } = useLanguage();
  const perishability = classifyCropPerishability(crop);
  const isHighPerishability = perishability === "high";

  if (!trend && !isHighPerishability) return null;

  const directionStyle =
    trend?.direction === "higher"
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : trend?.direction === "lower"
        ? "border-amber-300 bg-amber-50 text-amber-900"
        : "border-stone-300 bg-stone-100 text-stone-700";

  const directionLabel =
    trend?.direction === "higher"
      ? t.results.trendHigher
      : trend?.direction === "lower"
        ? t.results.trendLower
        : t.results.trendSteady;

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-stone-200/80 bg-white/90 px-3.5 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      {trend && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
          <span className="font-bold text-stone-700">
            {t.results.trend7dVs15dLabel}:
          </span>
          <span className="whitespace-nowrap font-semibold text-stone-800">
            {t.results.trend7dAvgLabel}{" "}
            <strong className="font-extrabold text-[#111827]">
              {formatINR(trend.avg7d)}
            </strong>
            {t.results.perQtlUnit}
          </span>
          <span aria-hidden="true" className="text-stone-400">
            vs
          </span>
          <span className="whitespace-nowrap font-medium text-stone-600">
            {t.results.trend15dAvgLabel}{" "}
            <strong className="font-bold text-stone-800">
              {formatINR(trend.avg15d)}
            </strong>
            {t.results.perQtlUnit}
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-extrabold sm:text-[11px] ${directionStyle}`}
          >
            {trend.direction === "higher" ? (
              <TrendingUp className="h-3 w-3 shrink-0" />
            ) : trend.direction === "lower" ? (
              <TrendingDown className="h-3 w-3 shrink-0" />
            ) : (
              <Minus className="h-3 w-3 shrink-0" />
            )}
            <span>
              {directionLabel}{" "}
              {trend.diffPct >= 0 ? "+" : ""}
              {trend.diffPct.toFixed(1)}%
            </span>
          </span>
        </div>
      )}

      {isHighPerishability && (
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span className="leading-tight">
            {t.results.sellNowHighPerishability}
          </span>
        </span>
      )}
    </div>
  );
}
