"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Loader2,
  LogIn,
  Minus,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { updateTargetAlerts } from "@/lib/farmer-profile";
import { formatINR, getCropDisplay } from "@/lib/i18n";
import {
  classifyCropPerishability,
  getSellHoldRecommendation,
  sanitizeTargetAlerts,
  type PriceTrend7d15d,
  type PriceTrendSeries,
} from "@/lib/price-intelligence";

interface PriceTrendComparisonBarProps {
  crop: string;
  marketName?: string;
  currentPrice?: number;
  trend: PriceTrend7d15d | null;
  series?: PriceTrendSeries | null;
  compact?: boolean;
  hideTargetAlert?: boolean;
}

export interface TargetPriceAlertCardProps {
  crop: string;
  variant?: "embedded" | "card";
}

export function TargetPriceAlertCard({
  crop,
  variant = "embedded",
}: TargetPriceAlertCardProps) {
  const { locale, t } = useLanguage();
  const { user, farmerProfile, setFarmerProfileState } = useAuthAndSaved();
  const perishability = classifyCropPerishability(crop);

  const savedTargetForCrop = useMemo(() => {
    const existing = sanitizeTargetAlerts(farmerProfile?.target_alerts);
    const match = existing.find(
      (item) => item.crop.toLowerCase() === crop.trim().toLowerCase()
    );
    return match ? String(match.target_price_per_qtl) : "";
  }, [farmerProfile?.target_alerts, crop]);

  const [targetInput, setTargetInput] = useState<string | null>(null);
  const effectiveTargetInput = targetInput ?? savedTargetForCrop;
  const [alertStatus, setAlertStatus] = useState<
    "idle" | "saving" | "saved" | "guest" | "error"
  >("idle");
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);

  const handleSaveTargetAlert = async () => {
    if (!user) {
      setAlertStatus("guest");
      setAlertFeedback(
        locale === "kn"
          ? "ಗುರಿ ಬೆಲೆ ಅಲರ್ಟ್ ಉಳಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ."
          : "Sign in to save your target price alert."
      );
      return;
    }

    const raw = effectiveTargetInput.trim();
    const parsed = Number.parseFloat(raw);
    if (!raw || !Number.isFinite(parsed) || parsed <= 0) {
      setAlertStatus("error");
      setAlertFeedback(t.dailyEmailAlertsCard.invalidTargetPriceError);
      return;
    }

    setAlertStatus("saving");
    setAlertFeedback(null);

    const existing = sanitizeTargetAlerts(farmerProfile?.target_alerts);
    const cropKey = crop.trim().toLowerCase();
    const rounded = Math.round(parsed * 100) / 100;
    const withoutCurrent = existing.filter(
      (item) => item.crop.toLowerCase() !== cropKey
    );
    const nextTargets = [
      { crop, target_price_per_qtl: rounded },
      ...withoutCurrent,
    ].slice(0, 3);

    const { data, error } = await updateTargetAlerts(user.id, nextTargets);
    if (error) {
      setAlertStatus("error");
      setAlertFeedback(error);
      return;
    }
    if (data) {
      setFarmerProfileState(data);
    }
    setTargetInput(String(rounded));
    setAlertStatus("saved");
    setAlertFeedback(
      locale === "kn"
        ? `ಅಲರ್ಟ್ ಉಳಿಸಲಾಗಿದೆ: ${formatINR(rounded)}${t.results.perQtlUnit}`
        : `Alert saved for ${formatINR(rounded)}/Qtl`
    );
  };

  return (
    <div
      className={
        variant === "card"
          ? "min-w-0 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.06)] sm:p-5"
          : "min-w-0 rounded-xl border-2 border-stone-200 bg-[#FAF7F0] p-4"
      }
    >
      <div className="mb-2.5 flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-700">
          <Bell className="h-4 w-4" />
        </span>
        <h5 className="text-sm font-extrabold text-slate-900">
          Target Price Trigger Alert{" "}
          <span className="font-medium text-stone-400">|</span>{" "}
          <span className="font-kannada">ಗುರಿ ಬೆಲೆ ಅಲರ್ಟ್</span>
        </h5>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
        <label
          htmlFor={`inline-target-price-${crop}`}
          className="shrink-0 text-xs font-bold text-stone-700 sm:text-sm"
        >
          {locale === "kn" ? "ಗುರಿ ಬೆಲೆ:" : "Set Target Price:"}
        </label>

        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-stone-500">
            ₹
          </span>
          <input
            id={`inline-target-price-${crop}`}
            type="number"
            inputMode="decimal"
            min={1}
            step="any"
            value={effectiveTargetInput}
            onChange={(e) => {
              setTargetInput(e.target.value);
              setAlertStatus("idle");
              setAlertFeedback(null);
            }}
            placeholder={t.dailyEmailAlertsCard.targetPricePlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-7 pr-14 text-sm font-bold text-slate-900 tabular-nums placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-500">
            / Qtl
          </span>
        </div>

        <button
          type="button"
          disabled={alertStatus === "saving"}
          onClick={() => void handleSaveTargetAlert()}
          className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#16a34a] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#15803d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto lg:w-full xl:w-auto"
        >
          {alertStatus === "saving" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : alertStatus === "saved" ? (
            <Check className="h-4 w-4" />
          ) : (
            <Bell className="h-4 w-4" />
          )}
          <span className="whitespace-nowrap">
            {locale === "kn" ? "ಅಲರ್ಟ್ ಸೆಟ್ ಮಾಡಿ" : "Set Alert"}
          </span>
        </button>
      </div>

      {perishability === "high" && (
        <p className="mt-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          {locale === "kn"
            ? "ಬೇಗನೆ ಹಾಳಾಗುವ ಬೆಳೆ — ಗುರಿ ಬೆಲೆ ಸಿಗದಿದ್ದರೆ ಹೆಚ್ಚು ದಿನ ಕಾಯಬೇಡಿ."
            : "Perishable crop warning: Avoid waiting past shelf life if target isn't reached."}
        </p>
      )}

      {alertFeedback && (
        <div
          role="status"
          className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            alertStatus === "saved"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : alertStatus === "guest"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{alertFeedback}</span>
          {alertStatus === "guest" && (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-md bg-amber-200 px-2.5 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-300"
            >
              <LogIn className="h-3 w-3" />
              <span>{t.saved.guestSignInLink}</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

interface ChartDatum {
  date: string;
  shortDate: string;
  trend7d: number | null;
  trend15d: number;
}

const emptySubscribe = () => () => {};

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

function CustomPriceTooltip({
  active,
  payload,
  label,
  perQtlUnit,
  trend7Label,
  trend15Label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number | null }>;
  label?: string;
  perQtlUnit: string;
  trend7Label: string;
  trend15Label: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const entry7 = payload.find((p) => p.dataKey === "trend7d");
  const entry15 = payload.find((p) => p.dataKey === "trend15d");

  return (
    <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lg">
      {label && (
        <p className="mb-1 font-bold text-slate-900">{label}</p>
      )}
      {typeof entry7?.value === "number" && (
        <p className="flex items-center gap-1.5 font-bold text-emerald-700 tabular-nums">
          <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
          <span>
            {trend7Label}: {formatINR(entry7.value)}
            {perQtlUnit}
          </span>
        </p>
      )}
      {typeof entry15?.value === "number" && (
        <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-sky-700 tabular-nums">
          <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
          <span>
            {trend15Label}: {formatINR(entry15.value)}
            {perQtlUnit}
          </span>
        </p>
      )}
    </div>
  );
}

export function PriceTrendComparisonBar({
  crop,
  marketName,
  currentPrice,
  trend,
  series = null,
  compact = false,
  hideTargetAlert = false,
}: PriceTrendComparisonBarProps) {
  const { locale, t } = useLanguage();
  const gradientId = `kisanbhav-7d-${useId().replace(/:/g, "")}`;
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const perishability = classifyCropPerishability(crop);
  const activeDirection = series?.direction ?? trend?.direction ?? null;
  const activeAvg7d = series?.avg7d ?? trend?.avg7d ?? null;
  const activeAvg15d = series?.avg15d ?? trend?.avg15d ?? null;
  const latestPointPrice =
    series && series.points.length > 0
      ? series.latestPrice ?? series.points[series.points.length - 1].modalPrice
      : null;
  // Current Price MUST match the exact last plotted modal_price point on the chart
  // so Current Price, 7-Day Avg, 15-Day Avg, and the graph stay mathematically consistent.
  const resolvedCurrentPrice =
    latestPointPrice !== null &&
    Number.isFinite(latestPointPrice) &&
    latestPointPrice > 0
      ? latestPointPrice
      : typeof currentPrice === "number" &&
          Number.isFinite(currentPrice) &&
          currentPrice > 0
        ? currentPrice
        : activeAvg7d;

  const decision = getSellHoldRecommendation(perishability, activeDirection);

  const perishabilityBadgeLabel =
    perishability === "high"
      ? locale === "kn"
        ? "ಹೆಚ್ಚು ಬಾಳಿಕೆ ಅಪಾಯ"
        : "High Perishability"
      : perishability === "medium"
        ? locale === "kn"
          ? "ಮಧ್ಯಮ ಬಾಳಿಕೆ"
          : "Medium"
        : locale === "kn"
          ? "ಕಡಿಮೆ (ಸಂಗ್ರಹ ಯೋಗ್ಯ)"
          : "Low";

  const bannerConfig =
    decision === "sell-now-perishable"
      ? {
          container: "border-emerald-500 bg-emerald-50 text-emerald-950",
          iconWrap: "bg-emerald-600 text-white",
          icon: AlertTriangle,
          title: t.results.sellNowHighPerishability,
          subtitle: t.results.decisionReasonHighPerish,
        }
      : decision === "sell-now"
        ? {
            container: "border-emerald-500 bg-emerald-50 text-emerald-950",
            iconWrap: "bg-emerald-600 text-white",
            icon: TrendingUp,
            title: t.results.sellNowHighPerishability,
            subtitle: t.results.decisionReasonHigher,
          }
        : decision === "hold-wait"
          ? {
              container: "border-amber-500 bg-amber-50 text-amber-950",
              iconWrap: "bg-amber-500 text-slate-950",
              icon: Clock,
              title: t.results.decisionHoldWait,
              subtitle: t.results.decisionReasonLower,
            }
          : {
              container: "border-sky-500 bg-sky-50 text-sky-950",
              iconWrap: "bg-sky-600 text-white",
              icon: Minus,
              title: t.results.decisionStable,
              subtitle: t.results.decisionReasonSteady,
            };

  const BannerIcon = bannerConfig.icon;

  // Build crisp Recharts dataset (no fake points — uses real series points & 15d average baseline)
  const chartData = useMemo<ChartDatum[]>(() => {
    const pts = series?.points ?? [];
    if (pts.length === 0) return [];
    const baseline15d = activeAvg15d ?? pts[0].modalPrice;
    const sevenDayStartIdx = Math.max(0, pts.length - 7);

    return pts.map((pt, idx) => ({
      date: pt.date,
      shortDate: formatShortDate(pt.date, locale),
      trend7d: idx >= sevenDayStartIdx || pts.length <= 7 ? pt.modalPrice : null,
      trend15d: baseline15d,
    }));
  }, [series, activeAvg15d, locale]);

  const yDomain = useMemo<[number, number]>(() => {
    const vals: number[] = [];
    for (const d of chartData) {
      if (typeof d.trend7d === "number") vals.push(d.trend7d);
      if (typeof d.trend15d === "number") vals.push(d.trend15d);
    }
    if (vals.length === 0) return [0, 100];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = max === min ? Math.max(100, Math.round(max * 0.08)) : Math.round((max - min) * 0.18);
    return [Math.max(0, min - pad), max + pad];
  }, [chartData]);

  const cropEn = getCropDisplay(crop, "en").name.split("•")[0]?.trim() || crop;
  const cropKn = getCropDisplay(crop, "kn").name.split("•")[0]?.trim() || crop;
  const marketEn = marketName
    ? (t.markets[marketName] ? marketName : marketName)
    : "";
  const marketKn = marketName ? (t.markets[marketName] ?? marketName) : "";

  const showPartialNote = series ? series.hasLessThan15Days : true;

  return (
    <div
      className={`min-w-0 max-w-full rounded-2xl border border-stone-200 bg-white shadow-sm ${
        compact ? "mt-3 space-y-2.5 p-3.5" : "space-y-4 p-4 sm:p-5"
      }`}
    >
      {/* a) Title Row: Crop + APMC Market (English | Kannada) + Amber Perishability Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h4
            className={`truncate font-extrabold text-slate-900 ${
              compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
            }`}
          >
            {cropEn} <span className="font-medium text-stone-400">|</span>{" "}
            <span className="font-kannada">{cropKn}</span>
            {marketName && (
              <span className="font-semibold text-stone-600">
                {" "}
                —{" "}
                {series?.scope === "crop"
                  ? locale === "kn"
                    ? "ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆಗಳು"
                    : "All Markets Avg"
                  : locale === "kn"
                    ? marketKn
                    : marketEn}
              </span>
            )}
          </h4>
          {series && (
            <p className="mt-0.5 text-[11px] font-medium text-stone-500">
              {series.variety === "ALL"
                ? locale === "kn"
                  ? "ಎಲ್ಲಾ ತಳಿಗಳ ಸರಾಸರಿ ಮಾದರಿ ಬೆಲೆ"
                  : "All Varieties avg modal price"
                : `${t.varieties[series.variety] ?? series.variety} • ${
                    locale === "kn" ? "ಮಾದರಿ ಬೆಲೆ" : "modal price"
                  }`}
              {series.anchorDate ? ` • ${series.anchorDate}` : ""}
            </p>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
          <span>{perishabilityBadgeLabel}</span>
        </span>
      </div>

      {/* b) Prominent Recommendation Banner */}
      <div
        role="status"
        className={`flex min-w-0 items-start gap-3 rounded-xl border-2 p-4 sm:items-center sm:gap-4 ${bannerConfig.container}`}
      >
        <div
          className={`flex shrink-0 items-center justify-center rounded-xl shadow-sm ${
            compact ? "h-9 w-9" : "h-11 w-11 sm:h-12 sm:w-12"
          } ${bannerConfig.iconWrap}`}
        >
          <BannerIcon
            className={compact ? "h-4 w-4" : "h-5 w-5 sm:h-6 sm:w-6"}
            strokeWidth={2.5}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`font-extrabold leading-tight tracking-tight ${
              compact
                ? "text-sm sm:text-base"
                : "text-base sm:text-lg md:text-xl"
            }`}
          >
            {bannerConfig.title}
          </p>
          <p
            className={`mt-0.5 font-medium leading-snug opacity-90 ${
              compact ? "text-[11px] sm:text-xs" : "text-xs sm:text-sm"
            }`}
          >
            {bannerConfig.subtitle}
          </p>
        </div>
      </div>

      {/* c) 3 Clean Stat Boxes (Current Price, 7-Day Avg, 15-Day Avg) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="min-w-0 rounded-xl border border-stone-200 bg-[#FAF7F0] px-2.5 py-2.5 text-center tabular-nums sm:px-3.5 sm:text-left">
          <p className="truncate text-[10px] font-semibold text-stone-600 sm:text-xs">
            {locale === "kn" ? "ಈಗಿನ ಬೆಲೆ" : "Current Price"}
          </p>
          <p className="mt-0.5 whitespace-nowrap text-xs font-extrabold text-slate-900 sm:text-base">
            {resolvedCurrentPrice !== null
              ? `${formatINR(resolvedCurrentPrice)}`
              : "—"}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-2.5 text-center tabular-nums sm:px-3.5 sm:text-left">
          <p className="truncate text-[10px] font-semibold text-emerald-900 sm:text-xs">
            {locale === "kn" ? "7 ದಿನದ ಸರಾಸರಿ" : "7-Day Avg"}
          </p>
          <p className="mt-0.5 whitespace-nowrap text-xs font-extrabold text-emerald-800 sm:text-base">
            {activeAvg7d !== null ? `${formatINR(activeAvg7d)}` : "—"}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-sky-200 bg-sky-50/70 px-2.5 py-2.5 text-center tabular-nums sm:px-3.5 sm:text-left">
          <p className="truncate text-[10px] font-semibold text-sky-900 sm:text-xs">
            {locale === "kn" ? "15 ದಿನದ ಸರಾಸರಿ" : "15-Day Avg"}
          </p>
          <p className="mt-0.5 whitespace-nowrap text-xs font-extrabold text-sky-800 sm:text-base">
            {activeAvg15d !== null ? `${formatINR(activeAvg15d)}` : "—"}
          </p>
        </div>
      </div>

      {/* d) Crisp Recharts Area/Line Trend Graph */}
      {chartData.length > 0 && (
        <div className="min-w-0 rounded-xl border border-stone-200/80 bg-white px-2 pt-3 pb-2 sm:px-3">
          <div className={compact ? "h-[160px] w-full" : "h-[210px] w-full"}>
            {isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 2 }}
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#16a34a"
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor="#16a34a"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="#e5e7eb"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="shortDate"
                    axisLine={false}
                    tickLine={false}
                    minTickGap={26}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                  />
                  <YAxis
                    domain={yDomain}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                    tickFormatter={(v: number) =>
                      `₹${Math.round(v).toLocaleString("en-IN")}`
                    }
                  />
                  <Tooltip
                    content={
                      <CustomPriceTooltip
                        perQtlUnit={t.results.perQtlUnit}
                        trend7Label={locale === "kn" ? "7 ದಿನ" : "7-Day Trend"}
                        trend15Label={
                          locale === "kn" ? "15 ದಿನ" : "15-Day Trend"
                        }
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="trend7d"
                    stroke="#16a34a"
                    strokeWidth={2.5}
                    fill={`url(#${gradientId})`}
                    dot={{ r: 3, fill: "#16a34a", strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "#16a34a", stroke: "#ffffff", strokeWidth: 2 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="trend15d"
                    stroke="#0284c7"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={{ r: 4, fill: "#0284c7" }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-lg bg-stone-100" />
            )}
          </div>

          {/* Clean Legend Below Chart */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-0.5 w-4 rounded-full bg-[#16a34a]" aria-hidden="true" />
              <span>{locale === "kn" ? "7-ದಿನಗಳ ಪ್ರವೃತ್ತಿ" : "7-Day Trend"}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="h-0 w-4 border-t-2 border-dashed border-[#0284c7]"
                aria-hidden="true"
              />
              <span>
                {locale === "kn" ? "15-ದಿನಗಳ ಪ್ರವೃತ್ತಿ" : "15-Day Trend"}
              </span>
            </span>
          </div>

          {showPartialNote && (
            <p className="mt-1.5 text-center text-[11px] font-medium text-amber-800">
              {t.results.partialHistoryNote} ({chartData.length})
            </p>
          )}
        </div>
      )}

      {/* 2) Always-Visible Inline Target Price Trigger Alert Card (Directly Below Chart Legend) */}
      {!compact && !hideTargetAlert && <TargetPriceAlertCard crop={crop} />}
    </div>
  );
}
