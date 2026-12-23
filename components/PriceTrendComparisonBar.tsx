"use client";

import { useId } from "react";
import {
  AlertTriangle,
  Clock,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatINR } from "@/lib/i18n";
import {
  classifyCropPerishability,
  getSellHoldRecommendation,
  type PriceTrend7d15d,
  type PriceTrendSeries,
} from "@/lib/price-intelligence";

interface PriceTrendComparisonBarProps {
  crop: string;
  trend: PriceTrend7d15d | null;
  series?: PriceTrendSeries | null;
  compact?: boolean;
}

function formatShortDate(isoDate: string, locale: "kn" | "en"): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10);
  const day = Number.parseInt(parts[2], 10);
  if (!year || !month || !day) return isoDate;
  try {
    return new Intl.DateTimeFormat(locale === "kn" ? "kn-IN" : "en-IN", {
      day: "numeric",
      month: "short",
    }).format(new Date(Date.UTC(year, month - 1, day)));
  } catch {
    return isoDate.slice(5);
  }
}

export function PriceTrendComparisonBar({
  crop,
  trend,
  series = null,
  compact = false,
}: PriceTrendComparisonBarProps) {
  const { locale, t } = useLanguage();
  const gradientId = useId().replace(/:/g, "");

  const perishability = classifyCropPerishability(crop);
  const activeDirection = series?.direction ?? trend?.direction ?? null;
  const activeAvg7d = series?.avg7d ?? trend?.avg7d ?? null;
  const activeAvg15d = series?.avg15d ?? trend?.avg15d ?? null;
  const activeDiffPct = series?.diffPct ?? trend?.diffPct ?? 0;

  const decision = getSellHoldRecommendation(perishability, activeDirection);

  const bannerConfig =
    decision === "sell-now-perishable"
      ? {
          container: "border-rose-300 bg-rose-50 text-rose-900",
          icon: AlertTriangle,
          iconColor: "text-rose-600",
          title: t.results.sellNowHighPerishability,
          subtitle: t.results.decisionReasonHighPerish,
        }
      : decision === "sell-now"
        ? {
            container: "border-emerald-300 bg-emerald-50 text-emerald-900",
            icon: TrendingUp,
            iconColor: "text-emerald-600",
            title: t.results.decisionSellNow,
            subtitle: t.results.decisionReasonHigher,
          }
        : decision === "hold-wait"
          ? {
              container: "border-amber-300 bg-amber-50 text-amber-950",
              icon: Clock,
              iconColor: "text-amber-700",
              title: t.results.decisionHoldWait,
              subtitle: t.results.decisionReasonLower,
            }
          : {
              container: "border-stone-300 bg-stone-100 text-stone-800",
              icon: Minus,
              iconColor: "text-stone-600",
              title: t.results.decisionStable,
              subtitle: t.results.decisionReasonSteady,
            };

  const BannerIcon = bannerConfig.icon;

  // Build responsive SVG coordinates for 7d vs 15d trend chart
  const points = series?.points ?? [];
  const chartWidth = 360;
  const chartHeight = compact ? 76 : 98;
  const padX = 12;
  const padTop = 10;
  const padBottom = 10;
  const innerW = chartWidth - padX * 2;
  const innerH = chartHeight - padTop - padBottom;

  const allValues = [
    ...points.map((p) => p.modalPrice),
    ...(activeAvg7d ? [activeAvg7d] : []),
    ...(activeAvg15d ? [activeAvg15d] : []),
  ];
  const rawMin = allValues.length > 0 ? Math.min(...allValues) : 0;
  const rawMax = allValues.length > 0 ? Math.max(...allValues) : 0;
  const rangePad = rawMax === rawMin ? Math.max(50, rawMax * 0.05) : (rawMax - rawMin) * 0.14;
  const minVal = Math.max(0, rawMin - rangePad);
  const maxVal = rawMax + rangePad;
  const span = Math.max(1, maxVal - minVal);

  const toY = (val: number) => padTop + innerH - ((val - minVal) / span) * innerH;
  const toX = (idx: number) =>
    points.length <= 1 ? chartWidth / 2 : padX + (idx / (points.length - 1)) * innerW;

  const coords = points.map((p, idx) => ({
    x: toX(idx),
    y: toY(p.modalPrice),
    ...p,
  }));

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)},${(chartHeight - padBottom).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ") +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${(chartHeight - padBottom).toFixed(1)} Z`
      : "";

  const avg7Y = activeAvg7d !== null ? toY(activeAvg7d) : null;
  const avg15Y = activeAvg15d !== null ? toY(activeAvg15d) : null;

  const showPartialNote = series ? series.hasLessThan15Days : true;

  return (
    <div
      className={`min-w-0 max-w-full space-y-2 rounded-2xl border border-stone-200/85 bg-white/95 ${
        compact ? "mt-3 p-3" : "p-3.5"
      }`}
    >
      {/* 1) Always-visible colored bilingual Decision Banner */}
      <div
        className={`flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2 ${bannerConfig.container}`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <BannerIcon className={`h-4 w-4 shrink-0 ${bannerConfig.iconColor}`} />
          <span className="text-xs font-extrabold leading-tight sm:text-[13px]">
            {bannerConfig.title}
          </span>
        </div>
        <span className="text-[11px] font-medium leading-tight opacity-90 sm:text-right">
          {bannerConfig.subtitle}
        </span>
      </div>

      {/* 2) Compact 7d vs 15d Average Metrics Strip */}
      {(activeAvg7d !== null || activeAvg15d !== null) && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] tabular-nums sm:text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-bold text-stone-700">
              {t.results.trend7dVs15dLabel}
            </span>
            {activeAvg7d !== null && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-amber-900">
                <span className="h-0.5 w-3 rounded bg-amber-500" aria-hidden="true" />
                {t.results.trend7dAvgLabel}{" "}
                <strong className="font-extrabold">
                  {formatINR(activeAvg7d)}
                </strong>
                {t.results.perQtlUnit}
              </span>
            )}
            {activeAvg15d !== null && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-stone-600">
                <span className="h-0.5 w-3 rounded bg-slate-400" aria-hidden="true" />
                {t.results.trend15dAvgLabel}{" "}
                <strong className="font-bold text-stone-800">
                  {formatINR(activeAvg15d)}
                </strong>
                {t.results.perQtlUnit}
              </span>
            )}
          </div>

          {activeDirection && (
            <span
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                activeDirection === "higher"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : activeDirection === "lower"
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-stone-300 bg-stone-100 text-stone-700"
              }`}
            >
              {activeDirection === "higher" ? (
                <TrendingUp className="h-3 w-3 shrink-0" />
              ) : activeDirection === "lower" ? (
                <TrendingDown className="h-3 w-3 shrink-0" />
              ) : (
                <Minus className="h-3 w-3 shrink-0" />
              )}
              <span>
                {activeDiffPct >= 0 ? "+" : ""}
                {activeDiffPct.toFixed(1)}%
              </span>
            </span>
          )}
        </div>
      )}

      {/* 3) Lightweight Responsive SVG 7d vs 15d Line Chart */}
      {coords.length > 0 && (
        <div className="rounded-xl border border-stone-200/70 bg-[#FAF7F0]/65 px-2.5 pt-2 pb-1.5">
          <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-stone-500 tabular-nums">
            <span className="whitespace-nowrap">
              {formatINR(rawMax)}{t.results.perQtlUnit}
            </span>
            <span className="whitespace-nowrap">
              {formatINR(rawMin)}{t.results.perQtlUnit}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={`${t.results.trend7dVs15dLabel}: ${coords.length} data points`}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0D9488" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* 15d average reference line */}
            {avg15Y !== null && (
              <line
                x1={padX}
                y1={avg15Y}
                x2={chartWidth - padX}
                y2={avg15Y}
                stroke="#94A3B8"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
            )}

            {/* 7d average reference line */}
            {avg7Y !== null && (
              <line
                x1={padX}
                y1={avg7Y}
                x2={chartWidth - padX}
                y2={avg7Y}
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeDasharray="5 3"
              />
            )}

            {/* Soft area fill */}
            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

            {/* Main modal price trend line */}
            {coords.length >= 2 && (
              <polyline
                fill="none"
                stroke="#0D9488"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {/* Daily price dots */}
            {coords.map((c, idx) => {
              const isLast = idx === coords.length - 1;
              return (
                <g key={`${c.date}-${idx}`}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isLast ? 4 : 2.6}
                    fill={isLast ? "#0D9488" : "#FFFFFF"}
                    stroke="#0D9488"
                    strokeWidth={isLast ? 2 : 1.75}
                  />
                  <title>{`${c.date}: ${formatINR(c.modalPrice)}${t.results.perQtlUnit}`}</title>
                </g>
              );
            })}
          </svg>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-stone-500 tabular-nums">
            <span className="whitespace-nowrap">
              {formatShortDate(coords[0].date, locale)}
            </span>
            {showPartialNote && (
              <span className="truncate font-semibold text-amber-800">
                {t.results.partialHistoryNote} ({coords.length})
              </span>
            )}
            <span className="whitespace-nowrap">
              {formatShortDate(coords[coords.length - 1].date, locale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
