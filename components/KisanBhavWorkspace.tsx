"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutGroup, motion } from "framer-motion";
import {
  Apple,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Database,
  Flame,
  Loader2,
  LogIn,
  MapPin,
  Minus,
  Plus,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
  Trophy,
  Truck,
  Wheat,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { PinnedScrollHero } from "@/components/PinnedScrollHero";
import type { SavedCalculation } from "@/lib/saved-calculations";
import {
  formatArrivalDate,
  formatINR,
  getCropDisplay,
  type CropIconKind,
} from "@/lib/i18n";
import {
  DEFAULT_HAMALI_PER_QTL,
  DEFAULT_QUANTITY_QTL,
  DEFAULT_RATE_PER_KM,
  MARKET_DISTANCES_KM,
  fetchCropRowsFromSupabase,
  fetchDistinctCommoditiesFromSupabase,
  getDistinctCommodities,
  getMaxArrivalDate,
  getVarietiesForCrop,
  rankMandisByNetProfit,
  type MandiPriceRow,
} from "@/lib/mandi-data";

interface KisanBhavWorkspaceProps {
  initialRows: MandiPriceRow[];
}

function getCropIcon(kind: CropIconKind) {
  switch (kind) {
    case "rice":
    case "paddy":
      return Wheat;
    case "tomato":
      return Apple;
    case "chilli":
      return Flame;
    default:
      return Sprout;
  }
}

export function KisanBhavWorkspace({ initialRows }: KisanBhavWorkspaceProps) {
  const { locale, t } = useLanguage();
  const { user, saveCalculation, registerLoadHandler } = useAuthAndSaved();

  const [rows, setRows] = useState<MandiPriceRow[]>(initialRows);
  const [commodities, setCommodities] = useState<string[]>(() =>
    getDistinctCommodities(initialRows)
  );
  const [globalMaxDate, setGlobalMaxDate] = useState<string | null>(() =>
    getMaxArrivalDate(initialRows)
  );
  const [marketDistances, setMarketDistances] = useState<
    Record<string, number>
  >(MARKET_DISTANCES_KM);
  const [selectedCrop, setSelectedCrop] = useState<string>(() => {
    const list = getDistinctCommodities(initialRows);
    return list.includes("Rice") ? "Rice" : (list[0] ?? "Rice");
  });
  const [selectedVariety, setSelectedVariety] = useState<string>("ALL");
  const [quantityQtl, setQuantityQtl] = useState<number>(DEFAULT_QUANTITY_QTL);
  const [ratePerKm, setRatePerKm] = useState<number>(DEFAULT_RATE_PER_KM);
  const [hamaliPerQtl, setHamaliPerQtl] = useState<number>(
    DEFAULT_HAMALI_PER_QTL
  );
  const [focusedMarket, setFocusedMarket] = useState<string | null>(null);
  const [isLoadingCrop, setIsLoadingCrop] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "guest-prompt" | "error"
  >("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  // On page load, query Supabase `mandi_prices` (paginated past 1,000 rows) for all distinct crops
  useEffect(() => {
    let active = true;

    const loadSupabaseCommodities = async () => {
      const result = await fetchDistinctCommoditiesFromSupabase();
      if (!active || !result) return;

      setCommodities(result.commodities);
      if (result.maxArrivalDate) {
        setGlobalMaxDate(result.maxArrivalDate);
      }
      if (result.distances) {
        setMarketDistances(result.distances);
      }

      const targetCrop = result.commodities.includes(selectedCrop)
        ? selectedCrop
        : result.commodities[0];

      if (targetCrop) {
        if (targetCrop !== selectedCrop) {
          setSelectedCrop(targetCrop);
          setSelectedVariety("ALL");
        }
        setIsLoadingCrop(true);
        const cropRows = await fetchCropRowsFromSupabase(targetCrop);
        if (!active) return;
        if (cropRows && cropRows.length > 0) {
          setRows((prev) => [
            ...prev.filter((r) => r.commodity !== targetCrop),
            ...cropRows,
          ]);
        }
        setIsLoadingCrop(false);
      }
    };

    loadSupabaseCommodities();
    return () => {
      active = false;
    };
    // Run once on mount to hydrate live Supabase commodities if configured
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const availableVarieties = useMemo(
    () => getVarietiesForCrop(rows, selectedCrop),
    [rows, selectedCrop]
  );

  const rankedMandis = useMemo(
    () =>
      rankMandisByNetProfit({
        rows,
        crop: selectedCrop,
        variety: selectedVariety,
        quantityQtl,
        ratePerKm,
        hamaliPerQtl,
        globalMaxDate,
        marketDistances,
      }),
    [
      rows,
      selectedCrop,
      selectedVariety,
      quantityQtl,
      ratePerKm,
      hamaliPerQtl,
      globalMaxDate,
      marketDistances,
    ]
  );

  const bestMandi = rankedMandis[0] ?? null;

  const extraGain = useMemo(() => {
    if (!bestMandi) {
      return { amount: 0, label: t.calculator.kpiBaselineNote };
    }
    const mandyaEntry = rankedMandis.find((m) => m.market === "Mandya APMC");
    if (mandyaEntry && bestMandi.market !== "Mandya APMC") {
      const diff = bestMandi.totalNet - mandyaEntry.totalNet;
      if (diff > 0) {
        return {
          amount: diff,
          label: t.calculator.extraVsMandya(formatINR(diff)),
        };
      }
    }
    if (rankedMandis.length >= 2) {
      const runnerUp = rankedMandis[1];
      const diff = bestMandi.totalNet - runnerUp.totalNet;
      if (diff > 0) {
        const runnerLabel = t.markets[runnerUp.market] ?? runnerUp.market;
        return {
          amount: diff,
          label: t.calculator.extraVsNext(formatINR(diff), runnerLabel),
        };
      }
    }
    return { amount: 0, label: t.calculator.kpiBaselineNote };
  }, [bestMandi, rankedMandis, t]);

  const maxModalPrice = useMemo(() => {
    let max = 1;
    for (const m of rankedMandis) {
      if (m.modalPrice > max) max = m.modalPrice;
      if (m.netPerQtl + m.deductionPerQtl > max) {
        max = m.netPerQtl + m.deductionPerQtl;
      }
    }
    return max;
  }, [rankedMandis]);

  const activeCropLatestDate = useMemo(() => {
    if (bestMandi) return bestMandi.arrivalDate;
    return globalMaxDate ?? "2026-12-03";
  }, [bestMandi, globalMaxDate]);

  const handleSelectCrop = async (commodity: string) => {
    setSelectedCrop(commodity);
    setSelectedVariety("ALL");
    setSaveStatus("idle");

    setIsLoadingCrop(true);
    const liveCropRows = await fetchCropRowsFromSupabase(commodity);
    if (liveCropRows && liveCropRows.length > 0) {
      setRows((prev) => [
        ...prev.filter((r) => r.commodity !== commodity),
        ...liveCropRows,
      ]);
    }
    setIsLoadingCrop(false);
  };

  const adjustQuantity = (delta: number) => {
    setQuantityQtl((prev) => Math.max(1, prev + delta));
    setSaveStatus("idle");
  };

  const handleLoadSavedCalculation = useCallback(
    async (calc: SavedCalculation) => {
      setSelectedCrop(calc.commodity);
      setSelectedVariety(calc.variety || "ALL");
      setQuantityQtl(Math.max(1, Math.round(calc.quantity_quintals)));
      setRatePerKm(Math.max(0, calc.transport_rate_per_km));
      setHamaliPerQtl(Math.max(0, calc.hamali_per_qtl));
      setFocusedMarket(calc.best_market);
      setSaveStatus("idle");

      const el = document.getElementById("calculator");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      setIsLoadingCrop(true);
      const liveCropRows = await fetchCropRowsFromSupabase(calc.commodity);
      if (liveCropRows && liveCropRows.length > 0) {
        setRows((prev) => [
          ...prev.filter((r) => r.commodity !== calc.commodity),
          ...liveCropRows,
        ]);
      }
      setIsLoadingCrop(false);
    },
    []
  );

  useEffect(() => {
    return registerLoadHandler(handleLoadSavedCalculation);
  }, [registerLoadHandler, handleLoadSavedCalculation]);

  const handleSaveCurrentCalculation = async () => {
    if (!bestMandi) return;
    if (!user) {
      setSaveStatus("guest-prompt");
      return;
    }

    setSaveStatus("saving");
    setSaveError(null);

    const { ok, error } = await saveCalculation({
      commodity: selectedCrop,
      variety: selectedVariety,
      quantity_quintals: quantityQtl,
      transport_rate_per_km: ratePerKm,
      hamali_per_qtl: hamaliPerQtl,
      best_market: bestMandi.market,
      net_profit_per_qtl: bestMandi.netPerQtl,
      total_net_profit: bestMandi.totalNet,
    });

    if (ok) {
      setSaveStatus("saved");
    } else {
      setSaveStatus("error");
      setSaveError(error);
    }
  };

  const handleJumpToCalculator = (marketName?: string) => {
    if (marketName) {
      setFocusedMarket(marketName);
    }
    const el = document.getElementById("calculator");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const latestCropFormatted = formatArrivalDate(activeCropLatestDate, locale);
  const selectedCropDisplay = getCropDisplay(selectedCrop, locale);

  return (
    <div className="flex flex-1 flex-col bg-[#F7F2EA] text-[#111827]">
      {/* 1. Mossline-style Pinned Scroll Fly-in Hero (#story, 360vh) */}
      <PinnedScrollHero
        bestMandi={bestMandi}
        rankedMandis={rankedMandis}
        onJumpToCalculator={handleJumpToCalculator}
      />

      {/* 2. Flagship Agri-Fintech Intelligence Dashboard (#calculator) */}
      <section
        id="calculator"
        className="relative z-20 -mt-[18vh] rounded-t-[36px] border-t-4 border-[#F59E0B] bg-[#F7F2EA] px-4 py-10 shadow-[0_-28px_70px_rgba(17,24,39,0.22)] md:px-10"
      >
        {/* Clean Centered Drag-Handle Pill */}
        <div className="mb-6 flex justify-center">
          <span
            aria-hidden="true"
            className="h-1.5 w-14 rounded-full bg-stone-300"
          />
        </div>

        <div className="mx-auto w-full max-w-7xl">
          {/* Editorial Section Header */}
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-900">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                <span>{t.calculator.liveTelemetryPill}</span>
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111827] md:text-3xl lg:text-4xl">
                {t.calculator.sectionTitle}
              </h2>
              <p className="mt-1 text-sm font-medium text-stone-600 sm:text-base">
                {t.calculator.sectionSubtitle}
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
              <span>{selectedCropDisplay.name}</span>
            </div>
          </div>

          {/* Top Executive KPI & Market Pulse Strip */}
          <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* KPI 1: Best Market */}
            <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
                <Award className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-500">
                  {t.calculator.kpiBestMarketLabel}
                </p>
                <p className="truncate text-base font-extrabold text-[#111827] sm:text-lg">
                  {bestMandi
                    ? t.markets[bestMandi.market] ?? bestMandi.market
                    : "—"}
                </p>
                <p className="text-xs font-bold text-amber-700 tabular-nums">
                  {bestMandi
                    ? `${formatINR(bestMandi.netPerQtl)}${t.results.perQtlUnit} ${t.results.netProfitShort}`
                    : "—"}
                </p>
              </div>
            </div>

            {/* KPI 2: Extra Gain Over Local Mandya APMC */}
            <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-700">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-500">
                  {t.calculator.kpiExtraGainLabel}
                </p>
                <p className="text-lg font-extrabold text-teal-700 tabular-nums sm:text-xl">
                  +{formatINR(extraGain.amount)}
                </p>
                <p className="truncate text-xs font-medium text-stone-600 tabular-nums">
                  {extraGain.label}
                </p>
              </div>
            </div>

            {/* KPI 3: Active Dataset & Markets */}
            <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-800">
                <Database className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-500">
                  {t.calculator.kpiMarketsLabel}
                </p>
                <p className="text-base font-extrabold text-[#111827] tabular-nums sm:text-lg">
                  {t.calculator.kpiMarketsCount(rankedMandis.length)}
                </p>
                <p className="truncate text-xs font-medium text-stone-600 tabular-nums">
                  {latestCropFormatted} • {t.results.freshnessNote}
                </p>
              </div>
            </div>
          </div>

          {/* 12-Column Agri-Fintech Workspace */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Sleek Left Control Dock (4 cols, sticky on desktop) */}
            <aside className="space-y-5 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-[0_16px_40px_rgba(17,24,39,0.06)] lg:sticky lg:top-24 lg:col-span-4">
              <div className="flex items-center justify-between border-b border-stone-200/80 pb-3.5">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#111827] sm:text-lg">
                  <SlidersHorizontal className="h-5 w-5 text-[#F59E0B]" />
                  <span>{t.controls.heading}</span>
                </h3>
                <div className="flex items-center gap-2">
                  {isLoadingCrop && (
                    <Loader2
                      aria-label={t.controls.loadingVarieties}
                      className="h-4 w-4 animate-spin text-[#0D9488]"
                    />
                  )}
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-[#111827] tabular-nums">
                    {commodities.length}
                  </span>
                </div>
              </div>

              {/* 16-Crop Selector (2-col grid, max-h-[260px]) */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-stone-600 sm:text-sm">
                  {t.controls.selectCropLabel}
                </span>
                {commodities.length > 0 ? (
                  <div className="grid max-h-[260px] grid-cols-2 gap-2.5 overflow-y-auto p-1">
                    {commodities.map((commodity) => {
                      const isActive = selectedCrop === commodity;
                      const display = getCropDisplay(commodity, locale);
                      const Icon = getCropIcon(display.iconKind);

                      const badgeClass = isActive
                        ? "bg-amber-500 text-white shadow-xs"
                        : display.iconKind === "tomato"
                          ? "bg-rose-500/15 text-rose-600"
                          : display.iconKind === "chilli"
                            ? "bg-amber-500/15 text-amber-700"
                            : "bg-teal-500/15 text-teal-700";

                      return (
                        <GlassShatterButton
                          key={commodity}
                          type="button"
                          onClick={() => handleSelectCrop(commodity)}
                          aria-pressed={isActive}
                          className={`flex min-h-[64px] cursor-pointer flex-col justify-between rounded-2xl p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                            isActive
                              ? "border-2 border-amber-500 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 font-bold text-amber-950 shadow-[0_8px_25px_rgba(245,158,11,0.28)]"
                              : "border border-stone-200 bg-white text-slate-800 hover:bg-amber-50/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${badgeClass}`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            {isActive && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-2xs">
                                <Check className="h-3 w-3" strokeWidth={3} />
                                <span>{t.controls.activeBadge}</span>
                              </span>
                            )}
                          </div>

                          <p className="mt-2 whitespace-normal break-words text-xs font-bold leading-snug sm:text-[13px]">
                            {display.name}
                          </p>
                        </GlassShatterButton>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-stone-200 bg-[#F7F2EA] p-3 text-xs font-medium text-stone-600">
                    {t.controls.loadingCrops}
                  </p>
                )}
              </div>

              {/* Dynamic Supabase Variety Selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="variety-select"
                  className="block text-xs font-semibold text-stone-600 sm:text-sm"
                >
                  {t.controls.varietyLabel}
                </label>
                <select
                  id="variety-select"
                  value={selectedVariety}
                  onChange={(e) => {
                    setSelectedVariety(e.target.value);
                    setSaveStatus("idle");
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 px-3.5 py-3 text-sm font-semibold text-[#111827] transition-colors focus:border-[#F59E0B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                >
                  <option value="ALL">{t.controls.allVarietiesOption}</option>
                  {availableVarieties.map((variety) => (
                    <option key={variety} value={variety}>
                      {t.varieties[variety] ?? variety}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity Stepper */}
              <div className="space-y-1.5">
                <label
                  htmlFor="quantity-input"
                  className="block text-xs font-semibold text-stone-600 sm:text-sm"
                >
                  {t.controls.quantityLabel}
                </label>
                <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-[#F7F2EA] p-1.5">
                  <GlassShatterButton
                    type="button"
                    onClick={() => adjustQuantity(-1)}
                    aria-label={t.controls.decreaseQtyAria}
                    className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  >
                    <Minus className="h-5 w-5" strokeWidth={2.5} />
                  </GlassShatterButton>

                  <div className="flex items-baseline justify-center gap-1.5 px-2">
                    <input
                      id="quantity-input"
                      type="number"
                      min={1}
                      max={10000}
                      value={quantityQtl}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        setQuantityQtl(Number.isNaN(val) || val < 1 ? 1 : val);
                        setSaveStatus("idle");
                      }}
                      className="w-16 bg-transparent text-center text-2xl font-extrabold text-[#111827] tabular-nums focus:outline-none"
                    />
                    <span className="text-xs font-semibold text-stone-600 sm:text-sm">
                      {t.controls.qtlUnit}
                    </span>
                  </div>

                  <GlassShatterButton
                    type="button"
                    onClick={() => adjustQuantity(1)}
                    aria-label={t.controls.increaseQtyAria}
                    className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  >
                    <Plus className="h-5 w-5" strokeWidth={2.5} />
                  </GlassShatterButton>
                </div>
              </div>

              {/* Inline Transport (₹/km, step=0.1) & Hamali (₹/Qtl) Panel in Soft Warm Stone */}
              <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-[#F7F2EA] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <Truck className="h-4 w-4 text-[#0D9488]" />
                  <span>{t.controls.transportTitle}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="rate-per-km"
                      className="mb-1 block text-[11px] font-semibold text-stone-600 sm:text-xs"
                    >
                      {t.controls.ratePerKmLabel}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
                        ₹
                      </span>
                      <input
                        id="rate-per-km"
                        type="number"
                        min={0}
                        step={0.1}
                        value={ratePerKm}
                        onChange={(e) => {
                          const val = Number.parseFloat(e.target.value);
                          setRatePerKm(Number.isNaN(val) || val < 0 ? 0 : val);
                          setSaveStatus("idle");
                        }}
                        className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-6 pr-10 text-sm font-bold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-stone-500">
                        {t.controls.perKmSuffix}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="hamali-per-qtl"
                      className="mb-1 block text-[11px] font-semibold text-stone-600 sm:text-xs"
                    >
                      {t.controls.hamaliLabel}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
                        ₹
                      </span>
                      <input
                        id="hamali-per-qtl"
                        type="number"
                        min={0}
                        step={1}
                        value={hamaliPerQtl}
                        onChange={(e) => {
                          const val = Number.parseFloat(e.target.value);
                          setHamaliPerQtl(
                            Number.isNaN(val) || val < 0 ? 0 : val
                          );
                          setSaveStatus("idle");
                        }}
                        className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-6 pr-10 text-sm font-bold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-stone-500">
                        {t.controls.perQtlSuffix}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] leading-snug text-stone-500">
                  {t.controls.defaultsHint}
                </p>
              </div>
            </aside>

            {/* Right Results Panel (8 cols): Winner Spotlight + Visual Comparison Chart + Cards */}
            <div className="space-y-5 lg:col-span-8">
              {bestMandi ? (
                <>
                  {/* Top Winner Spotlight Card (Warm Gold & Sunlit Ivory Executive Card) */}
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF7] to-teal-50/70 p-6 text-slate-900 shadow-xl md:p-8"
                  >
                    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center rounded-full border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-3.5 py-1 text-xs font-extrabold text-slate-950 shadow-sm">
                            {t.calculator.optimalMandiBadge}
                          </span>

                          {extraGain.amount > 0 && (
                            <span className="inline-flex items-center rounded-full border border-teal-500/30 bg-teal-500/15 px-3.5 py-1 text-xs font-bold text-teal-800 tabular-nums">
                              {t.calculator.extraProfitCallout(
                                formatINR(extraGain.amount)
                              )}
                            </span>
                          )}
                        </div>

                        <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                          {t.markets[bestMandi.market] ?? bestMandi.market}
                        </h3>

                        <p className="text-xs font-medium text-slate-600 tabular-nums sm:text-sm">
                          <span className="font-bold text-teal-700">
                            {formatINR(bestMandi.netPerQtl)}
                            {t.results.perQtlUnit}
                          </span>{" "}
                          {t.calculator.netRealisationLabel} •{" "}
                          {t.results.highestAfterDeductions}
                        </p>
                      </div>

                      <div className="shrink-0 rounded-2xl border border-amber-300 bg-white/90 px-6 py-4 text-left shadow-sm md:text-right">
                        <span className="block text-xs font-semibold text-slate-600">
                          {t.results.totalNetProfitLabel} ({quantityQtl}{" "}
                          {t.controls.qtlUnit})
                        </span>
                        <span className="mt-1 block text-3xl font-black text-amber-700 tabular-nums sm:text-4xl">
                          {formatINR(bestMandi.totalNet)}
                        </span>
                      </div>
                    </div>

                    {/* Save Calculation Action Row */}
                    <div className="mt-5 flex flex-col gap-3 border-t border-amber-200/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-3">
                        <GlassShatterButton
                          type="button"
                          disabled={saveStatus === "saving"}
                          onClick={handleSaveCurrentCalculation}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold shadow-md transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm ${
                            saveStatus === "saved"
                              ? "border-2 border-teal-400 bg-teal-50 text-teal-900"
                              : "border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950"
                          }`}
                        >
                          {saveStatus === "saving" ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>{t.saved.savingButton}</span>
                            </>
                          ) : saveStatus === "saved" ? (
                            <>
                              <BookmarkCheck className="h-4 w-4 text-teal-700" />
                              <span>{t.saved.savedBadge}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-4 w-4" />
                              <span>{t.saved.saveButton}</span>
                            </>
                          )}
                        </GlassShatterButton>

                        {saveStatus === "guest-prompt" && (
                          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs">
                            <span>{t.saved.guestPrompt}</span>
                            <Link
                              href="/login"
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 font-extrabold text-amber-950 transition-colors hover:bg-amber-200"
                            >
                              <LogIn className="h-3 w-3" />
                              <span>{t.saved.guestSignInLink}</span>
                            </Link>
                          </div>
                        )}

                        {saveStatus === "error" && saveError && (
                          <span className="text-xs font-semibold text-red-700">
                            {saveError}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>

                  {/* Visual Net-Profit vs. Logistics Comparison Chart */}
                  <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-sm md:p-6">
                    <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <h4 className="flex items-center gap-2 text-sm font-extrabold text-[#111827] sm:text-base">
                          <BarChart3 className="h-4 w-4 text-[#0D9488]" />
                          <span>{t.calculator.chartTitle}</span>
                        </h4>
                        <p className="text-xs text-stone-500">
                          {t.calculator.chartSubtitle}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-[11px] font-semibold text-stone-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                          <span>{t.calculator.profitLegend}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                          <span>{t.calculator.logisticsLegend}</span>
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {rankedMandis.map((mandi) => {
                        const marketLabel =
                          t.markets[mandi.market] ?? mandi.market;
                        const netWidth = Math.max(
                          4,
                          (Math.max(0, mandi.netPerQtl) / maxModalPrice) * 100
                        );
                        const costWidth = Math.max(
                          0,
                          Math.min(
                            100 - netWidth,
                            (mandi.deductionPerQtl / maxModalPrice) * 100
                          )
                        );
                        const isSelected = focusedMarket === mandi.market;

                        return (
                          <button
                            key={`chart-${mandi.market}`}
                            type="button"
                            onClick={() => setFocusedMarket(mandi.market)}
                            className={`group block w-full cursor-pointer rounded-xl px-2 py-1.5 text-left transition-colors ${
                              isSelected
                                ? "bg-[#F7F2EA]"
                                : "hover:bg-[#F7F2EA]/60"
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold tabular-nums ${
                                    mandi.rank === 1
                                      ? "bg-[#F59E0B] text-[#111827]"
                                      : "bg-stone-200 text-stone-700"
                                  }`}
                                >
                                  {mandi.rank}
                                </span>
                                <span className="truncate font-bold text-[#111827]">
                                  {marketLabel}
                                </span>
                                <span className="shrink-0 text-[11px] font-medium text-stone-500 tabular-nums">
                                  {mandi.distanceKm} {t.results.kmUnit}
                                </span>
                              </div>
                              <span className="shrink-0 font-extrabold text-[#0D9488] tabular-nums">
                                {formatINR(mandi.netPerQtl)}
                                {t.results.perQtlUnit}
                              </span>
                            </div>

                            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-stone-100">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${netWidth}%` }}
                                transition={{
                                  type: "spring",
                                  stiffness: 220,
                                  damping: 26,
                                }}
                                className="h-full bg-[#0D9488]"
                              />
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${costWidth}%` }}
                                transition={{
                                  type: "spring",
                                  stiffness: 220,
                                  damping: 26,
                                }}
                                className="h-full bg-[#F59E0B]"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ranked APMC Cards */}
                  <LayoutGroup>
                    <div className="space-y-4">
                      {rankedMandis.map((mandi) => {
                        const isFirst = mandi.rank === 1;
                        const isHotspotSelected = focusedMarket === mandi.market;
                        const marketTitle =
                          t.markets[mandi.market] ?? mandi.market;
                        const districtLabel =
                          t.districts[mandi.district] ?? mandi.district;
                        const varietyLabel =
                          t.varieties[mandi.variety] ?? mandi.variety;

                        return (
                          <motion.article
                            key={mandi.market}
                            layout
                            transition={{
                              layout: {
                                type: "spring",
                                stiffness: 360,
                                damping: 28,
                              },
                            }}
                            onClick={() => setFocusedMarket(mandi.market)}
                            className={`rounded-2xl border bg-white p-5 transition-all hover:shadow-md ${
                              isFirst
                                ? "border-amber-300/80 border-l-4 border-l-[#F59E0B] shadow-sm"
                                : isHotspotSelected
                                  ? "border-teal-500/70 border-l-4 border-l-[#0D9488] shadow-sm"
                                  : "border-stone-200/90 shadow-sm"
                            }`}
                          >
                            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                              {/* Left: Rank Ribbon, Market Name, Distance Badge */}
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs tabular-nums ${
                                      isFirst
                                        ? "bg-[#F59E0B] font-extrabold text-[#111827] shadow-2xs"
                                        : "bg-stone-100 font-bold text-stone-700"
                                    }`}
                                  >
                                    {isFirst && <Trophy className="h-3 w-3" />}
                                    <span>{t.results.rankBadge(mandi.rank)}</span>
                                  </span>

                                  <h4 className="text-base font-extrabold text-[#111827] sm:text-lg">
                                    {marketTitle}
                                  </h4>

                                  <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-[#F7F2EA] px-2.5 py-0.5 text-[11px] font-bold text-stone-700 tabular-nums">
                                    <MapPin className="h-3 w-3 text-[#F59E0B]" />
                                    <span>
                                      {mandi.distanceKm} {t.results.kmUnit}
                                    </span>
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums sm:text-sm">
                                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                                    {districtLabel} • {varietyLabel}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5 text-[#0D9488]" />
                                    <span>{t.results.arrivalDateLabel}</span>
                                    <strong className="font-semibold text-[#111827]">
                                      {formatArrivalDate(
                                        mandi.arrivalDate,
                                        locale
                                      )}
                                    </strong>
                                  </span>
                                </div>
                              </div>

                              {/* Clean 3-Column Metrics */}
                              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                                <div className="rounded-xl border border-stone-200/80 bg-[#F7F2EA]/65 px-3.5 py-2.5 tabular-nums">
                                  <p className="text-[11px] font-medium text-stone-500">
                                    {t.results.modalPriceLabel}
                                  </p>
                                  <p className="mt-0.5 text-sm font-bold text-[#111827] sm:text-base">
                                    {formatINR(mandi.modalPrice)}
                                    <span className="text-[11px] font-medium text-stone-500">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </p>
                                </div>

                                <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 tabular-nums">
                                  <p className="text-[11px] font-medium text-amber-900/80">
                                    {t.calculator.logisticsLabel}
                                  </p>
                                  <p className="mt-0.5 text-sm font-bold text-[#D97706] sm:text-base">
                                    -{formatINR(mandi.deductionPerQtl)}
                                    <span className="text-[11px] font-medium">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </p>
                                </div>

                                <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2.5 tabular-nums">
                                  <p className="text-[11px] font-bold text-teal-900">
                                    {t.results.netProfitShort}
                                  </p>
                                  <p className="mt-0.5 text-sm font-black text-[#0D9488] sm:text-base">
                                    {formatINR(mandi.netPerQtl)}
                                    <span className="text-[11px] font-semibold">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </p>
                                  <p className="text-[10px] font-bold text-stone-700">
                                    {formatINR(mandi.totalNet)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.article>
                        );
                      })}
                    </div>
                  </LayoutGroup>
                </>
              ) : (
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm font-medium text-stone-600">
                  {t.results.emptyState}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Warm Stone Footer */}
      <footer className="border-t border-stone-200 bg-[#EFE8DB]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-center text-xs text-stone-600 sm:flex-row sm:px-6 sm:text-left sm:text-sm lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/images/kisanbhav-logo.png"
              alt="KisanBhav logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-full border border-stone-300 object-cover shadow-2xs"
            />
            <p className="font-semibold text-[#111827]">{t.footer.builtFor}</p>
          </div>
          <p>{t.footer.sourceNote}</p>
        </div>
      </footer>
    </div>
  );
}
