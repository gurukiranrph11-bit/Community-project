"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import {
  Apple,
  Award,
  BarChart3,
  Calendar,
  Check,
  Database,
  Flame,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
  Trophy,
  Truck,
  Wheat,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { GpsPermissionModal } from "@/components/GpsPermissionModal";
import { useLanguage } from "@/components/LanguageProvider";
import { OriginDestinationPanel } from "@/components/OriginDestinationPanel";
import { PinnedScrollHero } from "@/components/PinnedScrollHero";
import { APMC_COORDINATES_MAP } from "@/data/apmcCoordinates";
import {
  DEFAULT_ORIGIN_DISTRICT,
  DEFAULT_ORIGIN_TALUK,
  KARNATAKA_DISTRICTS,
} from "@/data/karnatakaLocations";
import {
  computeFallbackDistances,
  fetchRoadDistancesFromOrigin,
  type OriginLocation,
} from "@/lib/distanceEngine";
import { upsertFarmerProfile } from "@/lib/farmer-profile";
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
  getDatasetCoverageCounts,
  getDistinctCommodities,
  getMaxArrivalDate,
  getTodayIsoIST,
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
  const {
    user,
    authLoading,
    farmerProfile,
    isLoadingProfile,
    setFarmerProfileState,
    saveCalculation,
    registerLoadHandler,
  } = useAuthAndSaved();

  const [rows, setRows] = useState<MandiPriceRow[]>(initialRows);
  const [commodities, setCommodities] = useState<string[]>(() =>
    getDistinctCommodities(initialRows)
  );
  const [globalMaxDate, setGlobalMaxDate] = useState<string | null>(() =>
    getMaxArrivalDate(initialRows)
  );
  const [coverageCounts, setCoverageCounts] = useState<{
    districtCount: number;
    marketCount: number;
  }>(() => getDatasetCoverageCounts(initialRows));
  const [origin, setOrigin] = useState<OriginLocation>({
    labelEn: `${DEFAULT_ORIGIN_TALUK.nameEn}, ${DEFAULT_ORIGIN_DISTRICT.nameEn}`,
    labelKn: `${DEFAULT_ORIGIN_TALUK.nameKn}, ${DEFAULT_ORIGIN_DISTRICT.nameKn}`,
    districtEn: DEFAULT_ORIGIN_DISTRICT.nameEn,
    districtKn: DEFAULT_ORIGIN_DISTRICT.nameKn,
    lat: DEFAULT_ORIGIN_TALUK.lat,
    lon: DEFAULT_ORIGIN_TALUK.lon,
    source: "manual",
  });
  const [hasManualOrigin, setHasManualOrigin] = useState<boolean>(false);
  const [isGpsModalOpen, setIsGpsModalOpen] = useState<boolean>(false);
  const [todayIso, setTodayIso] = useState<string>("");
  const [marketDistances, setMarketDistances] = useState<
    Record<string, number>
  >(() =>
    computeFallbackDistances(
      DEFAULT_ORIGIN_TALUK.lat,
      DEFAULT_ORIGIN_TALUK.lon,
      Object.keys({ ...MARKET_DISTANCES_KM, ...APMC_COORDINATES_MAP })
    )
  );
  const [customDistances, setCustomDistances] = useState<
    Record<string, number>
  >({});
  const [distanceEngine, setDistanceEngine] = useState<
    "osrm" | "haversine-fallback"
  >("haversine-fallback");
  const [isCalculatingDistances, setIsCalculatingDistances] =
    useState<boolean>(false);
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
      if (result.districtCount > 0 && result.marketCount > 0) {
        setCoverageCounts({
          districtCount: result.districtCount,
          marketCount: result.marketCount,
        });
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

  const knownMarketNames = useMemo(() => {
    const names = new Set<string>([
      ...Object.keys(MARKET_DISTANCES_KM),
      ...Object.keys(APMC_COORDINATES_MAP),
    ]);
    for (const r of rows) {
      if (r.market) names.add(r.market);
    }
    return Array.from(names);
  }, [rows]);

  // Recompute real OSRM road distances (with automatic Haversine × 1.25 fallback) whenever Origin changes
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function updateDistances() {
      setIsCalculatingDistances(true);
      const res = await fetchRoadDistancesFromOrigin(
        origin.lat,
        origin.lon,
        knownMarketNames,
        controller.signal
      );
      if (!active || controller.signal.aborted) return;
      setMarketDistances(res.distancesByMarket);
      setDistanceEngine(res.engine);
      setIsCalculatingDistances(false);
    }

    updateDistances();
    return () => {
      active = false;
      controller.abort();
    };
  }, [origin.lat, origin.lon, knownMarketNames]);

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
        customDistances,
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
      customDistances,
    ]
  );

  const bestMandi = rankedMandis[0] ?? null;

  const extraGain = useMemo(() => {
    if (!bestMandi) {
      return { amount: 0, label: t.calculator.kpiBaselineNote };
    }
    const nearestMandi = [...rankedMandis].sort(
      (a, b) => a.distanceKm - b.distanceKm
    )[0];
    if (nearestMandi && bestMandi.market !== nearestMandi.market) {
      const diff = bestMandi.totalNet - nearestMandi.totalNet;
      if (diff > 0) {
        const nearestLabel = t.markets[nearestMandi.market] ?? nearestMandi.market;
        return {
          amount: diff,
          label: t.calculator.extraVsNext(formatINR(diff), nearestLabel),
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

  // Defer client IST date lookup so Next.js prerendering never invokes new Date()
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setTodayIso(getTodayIsoIST());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Apply authenticated farmer's saved preferred_district / localStorage origin,
  // or trigger the post-login GPS permission modal when neither exists yet.
  useEffect(() => {
    if (authLoading || isLoadingProfile || !user) return;

    const resolvedKey = `kisanbhav_gps_prompt_resolved_${user.id}`;
    const savedOriginKey = `kisanbhav_saved_origin_${user.id}`;

    const raf = window.requestAnimationFrame(() => {
      const savedOriginRaw = window.localStorage.getItem(savedOriginKey);
      const hasResolvedFlag = window.localStorage.getItem(resolvedKey) === "true";

      window.sessionStorage.removeItem("kisanbhav_just_logged_in");

      if (!hasManualOrigin && savedOriginRaw) {
        try {
          const parsed = JSON.parse(savedOriginRaw) as OriginLocation;
          if (
            parsed &&
            typeof parsed.lat === "number" &&
            typeof parsed.lon === "number"
          ) {
            setOrigin(parsed);
            return;
          }
        } catch {
          // Ignore malformed localStorage cache
        }
      }

      if (!hasManualOrigin && farmerProfile?.preferred_district) {
        const match = KARNATAKA_DISTRICTS.find(
          (d) =>
            d.nameEn.toLowerCase() ===
            farmerProfile.preferred_district?.toLowerCase()
        );
        const taluk = match?.taluks[0];
        if (match && taluk) {
          setOrigin({
            labelEn: `${taluk.nameEn}, ${match.nameEn}`,
            labelKn: `${taluk.nameKn}, ${match.nameKn}`,
            districtEn: match.nameEn,
            districtKn: match.nameKn,
            lat: taluk.lat,
            lon: taluk.lon,
            source: "manual",
          });
          return;
        }
      }

      if (!farmerProfile?.preferred_district && !hasResolvedFlag && !savedOriginRaw) {
        setIsGpsModalOpen(true);
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, [authLoading, isLoadingProfile, user, farmerProfile, hasManualOrigin]);

  const persistResolvedOrigin = useCallback(
    (nextOrigin: OriginLocation) => {
      if (!user || typeof window === "undefined") return;
      window.localStorage.setItem(
        `kisanbhav_gps_prompt_resolved_${user.id}`,
        "true"
      );
      window.localStorage.setItem(
        `kisanbhav_saved_origin_${user.id}`,
        JSON.stringify(nextOrigin)
      );
    },
    [user]
  );

  const handleGpsModalClose = useCallback(() => {
    if (user && typeof window !== "undefined") {
      window.localStorage.setItem(
        `kisanbhav_gps_prompt_resolved_${user.id}`,
        "true"
      );
    }
    setIsGpsModalOpen(false);
  }, [user]);

  const handleGpsModalConfirm = useCallback(
    async ({
      origin: nextOrigin,
      districtNameEn,
    }: {
      origin: OriginLocation;
      districtNameEn: string;
    }) => {
      setHasManualOrigin(true);
      setOrigin(nextOrigin);
      setCustomDistances({});
      setSaveStatus("idle");
      persistResolvedOrigin(nextOrigin);
      setIsGpsModalOpen(false);

      // Refresh displayed mandi prices from Supabase after setting farmer origin
      const [summary, liveCropRows] = await Promise.all([
        fetchDistinctCommoditiesFromSupabase(),
        fetchCropRowsFromSupabase(selectedCrop),
      ]);
      if (summary) {
        setCommodities(summary.commodities);
        if (summary.maxArrivalDate) setGlobalMaxDate(summary.maxArrivalDate);
        if (summary.districtCount > 0 && summary.marketCount > 0) {
          setCoverageCounts({
            districtCount: summary.districtCount,
            marketCount: summary.marketCount,
          });
        }
      }
      if (liveCropRows && liveCropRows.length > 0) {
        setRows((prev) => [
          ...prev.filter((r) => r.commodity !== selectedCrop),
          ...liveCropRows,
        ]);
      }

      if (user) {
        const { data } = await upsertFarmerProfile({
          id: user.id,
          phone: user.phone ?? farmerProfile?.phone ?? null,
          email: user.email ?? farmerProfile?.email ?? null,
          full_name:
            farmerProfile?.full_name ??
            (user.user_metadata?.full_name as string | undefined) ??
            null,
          preferred_district: districtNameEn,
          preferred_commodities:
            farmerProfile?.preferred_commodities &&
            farmerProfile.preferred_commodities.length > 0
              ? farmerProfile.preferred_commodities
              : ["Rice", "Tomato", "Copra"],
          daily_alerts_enabled: farmerProfile?.daily_alerts_enabled ?? true,
          preferred_language: farmerProfile?.preferred_language ?? locale,
        });
        if (data) {
          setFarmerProfileState(data);
        }
      }
    },
    [
      farmerProfile,
      locale,
      persistResolvedOrigin,
      selectedCrop,
      setFarmerProfileState,
      user,
    ]
  );

  const latestSyncedDate = globalMaxDate ?? activeCropLatestDate;
  const isGlobalFreshToday = Boolean(todayIso && latestSyncedDate === todayIso);
  const latestCropFormatted = formatArrivalDate(activeCropLatestDate, locale);
  const selectedCropDisplay = getCropDisplay(selectedCrop, locale);

  return (
    <div className="flex flex-1 flex-col bg-[#F7F2EA] text-[#111827]">
      <GpsPermissionModal
        isOpen={isGpsModalOpen}
        onClose={handleGpsModalClose}
        onConfirmLocation={handleGpsModalConfirm}
      />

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

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isGlobalFreshToday
                      ? "animate-pulse bg-emerald-500"
                      : "bg-[#F59E0B]"
                  }`}
                />
                <span className="tabular-nums">
                  {t.results.syncStatusPill(
                    latestSyncedDate,
                    coverageCounts.districtCount,
                    coverageCounts.marketCount
                  )}
                </span>
              </div>

              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                <span>{selectedCropDisplay.name}</span>
              </div>
            </div>
          </div>

          {/* Top Executive KPI & Market Pulse Strip */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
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

          {/* All-Karnataka Origin ("From") -> Auto-Locked #1 Destination ("To") */}
          <OriginDestinationPanel
            origin={origin}
            onOriginChange={(nextOrigin) => {
              setHasManualOrigin(true);
              setOrigin(nextOrigin);
              setCustomDistances({});
              setSaveStatus("idle");
              persistResolvedOrigin(nextOrigin);
            }}
            distanceEngine={distanceEngine}
            isCalculatingDistances={isCalculatingDistances}
            rankedMandis={rankedMandis}
            quantityQtl={quantityQtl}
            ratePerKm={ratePerKm}
            hamaliPerQtl={hamaliPerQtl}
            extraGain={extraGain}
            saveStatus={saveStatus}
            saveError={saveError}
            onSaveCalculation={handleSaveCurrentCalculation}
            onSelectMarket={(mkt) => setFocusedMarket(mkt)}
            todayIso={todayIso}
          />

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
                        step={0.5}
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

            {/* Right Results Panel (8 cols): Visual Comparison Chart + Ranked APMC Cards */}
            <div className="space-y-5 lg:col-span-8">
              {bestMandi ? (
                <>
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

                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                                      mandi.arrivalDate === todayIso
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                        : "border-amber-300 bg-amber-50 text-amber-900"
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        mandi.arrivalDate === todayIso
                                          ? "bg-emerald-500"
                                          : "bg-amber-500"
                                      }`}
                                    />
                                    <span>
                                      {mandi.arrivalDate === todayIso
                                        ? t.results.updatedTodayBadge
                                        : t.results.ratesAsOfBadge(
                                            mandi.arrivalDate
                                          )}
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

                            {/* Editable Custom Distance Override */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-3 text-xs"
                            >
                              <label
                                htmlFor={`custom-dist-${mandi.market}`}
                                className="flex items-center gap-2 font-semibold text-stone-600"
                              >
                                <span>{t.routing.customDistanceLabel}:</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  id={`custom-dist-${mandi.market}`}
                                  type="number"
                                  min={0}
                                  step={1}
                                  value={mandi.distanceKm}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    if (raw === "") {
                                      setCustomDistances((prev) => {
                                        const next = { ...prev };
                                        delete next[mandi.market];
                                        return next;
                                      });
                                      setSaveStatus("idle");
                                      return;
                                    }
                                    const parsed = Number.parseFloat(raw);
                                    if (!Number.isNaN(parsed) && parsed >= 0) {
                                      setCustomDistances((prev) => ({
                                        ...prev,
                                        [mandi.market]: parsed,
                                      }));
                                      setSaveStatus("idle");
                                    }
                                  }}
                                  className="w-20 rounded-lg border border-stone-300 bg-[#F7F2EA]/70 px-2.5 py-1 text-right text-xs font-extrabold text-slate-900 tabular-nums focus:border-amber-500 focus:bg-white focus:outline-none"
                                />
                                <span className="text-[11px] font-semibold text-stone-500">
                                  {t.results.kmUnit}
                                </span>
                                {mandi.isCustomDistance && (
                                  <button
                                    type="button"
                                    aria-label={t.routing.resetDistanceAria}
                                    onClick={() => {
                                      setCustomDistances((prev) => {
                                        const next = { ...prev };
                                        delete next[mandi.market];
                                        return next;
                                      });
                                      setSaveStatus("idle");
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 transition-colors hover:bg-amber-100"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                  </button>
                                )}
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
          {/* Subtle Dataset Attribution Strip */}
          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-stone-300/70 pt-5 text-center text-xs text-stone-600 sm:flex-row sm:text-left">
            <p className="font-semibold text-[#111827]">{t.footer.builtFor}</p>
            <p>{t.footer.sourceNote}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
