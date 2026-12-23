"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  Check,
  Database,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  TrendingUp,
  Trophy,
  Truck,
  X,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { GpsPermissionModal } from "@/components/GpsPermissionModal";
import { useLanguage } from "@/components/LanguageProvider";
import { MarketVolatilityBadge } from "@/components/MarketVolatilityBadge";
import { PriceTrendComparisonBar } from "@/components/PriceTrendComparisonBar";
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
  findNearestKarnatakaDistrict,
  formatLocalityToKannada,
  resolveOriginFromCoordinates,
  reverseGeocodeNominatim,
  type OriginLocation,
} from "@/lib/distanceEngine";
import {
  MAX_ALERT_CROPS_COUNT,
  sanitizeAlertCrops,
  updateAlertCrops,
  updateLastSearchedCrop,
  upsertFarmerProfile,
} from "@/lib/farmer-profile";
import {
  build7d15dTrendSeries,
  classifyCropPerishability,
  compute7dVs15dTrend,
  sanitizeTargetAlerts,
  type TargetAlertItem,
} from "@/lib/price-intelligence";
import type { SavedCalculation } from "@/lib/saved-calculations";
import { getSupabaseClient } from "@/lib/supabase";
import { getCropImage } from "@/lib/cropImages";
import {
  formatArrivalDate,
  formatINR,
  getCropDisplay,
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
    isVoicePlaying,
    setIsVoicePlaying,
    isVoiceLoading,
    setIsVoiceLoading,
    registerVoiceHandler,
  } = useAuthAndSaved();

  const [rows, setRows] = useState<MandiPriceRow[]>(initialRows);
  const [commodities, setCommodities] = useState<string[]>(() =>
    getDistinctCommodities(initialRows)
  );
  const [supabaseDistricts, setSupabaseDistricts] = useState<string[]>(() =>
    Array.from(
      new Set(initialRows.map((r) => r.district).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b))
  );
  const [selectedResultDistrict, setSelectedResultDistrict] =
    useState<string>("ALL");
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
  const [supabaseDistances, setSupabaseDistances] = useState<
    Record<string, number>
  >({});
  const [supabaseMarketDistricts, setSupabaseMarketDistricts] = useState<
    Record<string, string>
  >({});
  const [supabaseMarketCoords, setSupabaseMarketCoords] = useState<
    Record<string, { lat: number; lon: number }>
  >({});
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
  const [selectedDestinationMarket, setSelectedDestinationMarket] = useState<
    string | null
  >(null);
  const [isLoadingCrop, setIsLoadingCrop] = useState<boolean>(false);
  const [cropSearchQuery, setCropSearchQuery] = useState<string>("");
  const [gpsLocalityStatus, setGpsLocalityStatus] = useState<
    "idle" | "refining" | "resolved" | "saved" | "fallback"
  >("idle");
  const gpsRefineRequestIdRef = useRef(0);
  const autoLoadedUserRef = useRef<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "guest-prompt" | "error"
  >("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isUpdatingEmailAlerts, setIsUpdatingEmailAlerts] = useState(false);
  const [isAlertCropsPickerOpen, setIsAlertCropsPickerOpen] = useState(false);
  const [alertCropSearchQuery, setAlertCropSearchQuery] = useState("");
  const [draftAlertCrops, setDraftAlertCrops] = useState<string[]>([]);
  const [draftTargetPrices, setDraftTargetPrices] = useState<Record<string, string>>({});
  const [isConfirmingAlertCrops, setIsConfirmingAlertCrops] = useState(false);
  const [alertCropsStatus, setAlertCropsStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [alertCropsMessage, setAlertCropsMessage] = useState<string | null>(null);
  const [confirmToastMessage, setConfirmToastMessage] = useState<string | null>(null);
  const [maxCropsWarningVisible, setMaxCropsWarningVisible] = useState(false);
  const [showPickerGuideNotice, setShowPickerGuideNotice] = useState(false);
  const lastPersistedCropRef = useRef<string | null>(null);
  const [testEmailStatus, setTestEmailStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [testEmailMessage, setTestEmailMessage] = useState<string | null>(null);

  const isDailyEmailAlertsEnabled =
    farmerProfile?.daily_email_alerts ??
    farmerProfile?.daily_alerts_enabled ??
    true;

  const activeAlertCrops = useMemo(
    () => sanitizeAlertCrops(farmerProfile?.alert_crops) ?? [],
    [farmerProfile?.alert_crops]
  );

  const selectedCropTrend = useMemo(
    () => compute7dVs15dTrend(rows, selectedCrop, globalMaxDate),
    [rows, selectedCrop, globalMaxDate]
  );

  const selectedCropTrendSeries = useMemo(
    () =>
      build7d15dTrendSeries(rows, selectedCrop, {
        globalMaxDate,
      }),
    [rows, selectedCrop, globalMaxDate]
  );

  const effectiveLastSearchedCrop = useMemo(
    () => farmerProfile?.last_searched_crop?.trim() || selectedCrop,
    [farmerProfile?.last_searched_crop, selectedCrop]
  );

  const alertTargetSummaryLabel = useMemo(() => {
    const targets =
      activeAlertCrops.length > 0
        ? activeAlertCrops
        : [effectiveLastSearchedCrop];
    return targets
      .map((crop) => getCropDisplay(crop, locale).name.split("•")[0]?.trim() || crop)
      .join(", ");
  }, [activeAlertCrops, effectiveLastSearchedCrop, locale]);

  const filteredAlertCommodities = useMemo(() => {
    const q = alertCropSearchQuery.trim().toLowerCase();
    if (!q) return commodities;
    return commodities.filter((commodity) => {
      const knLabel = getCropDisplay(commodity, "kn").name.toLowerCase();
      const enLabel = getCropDisplay(commodity, "en").name.toLowerCase();
      return (
        commodity.toLowerCase().includes(q) ||
        knLabel.includes(q) ||
        enLabel.includes(q)
      );
    });
  }, [commodities, alertCropSearchQuery]);

  const persistLastSearchedCrop = useCallback(
    (commodity: string) => {
      const cleaned = commodity.trim();
      if (!user || !cleaned) return;
      if (lastPersistedCropRef.current === cleaned) return;
      lastPersistedCropRef.current = cleaned;

      if (farmerProfile) {
        setFarmerProfileState({
          ...farmerProfile,
          last_searched_crop: cleaned,
        });
      }

      void updateLastSearchedCrop(user.id, cleaned).then(({ error }) => {
        if (error) {
          lastPersistedCropRef.current = null;
        }
      });
    },
    [farmerProfile, setFarmerProfileState, user]
  );

  // Non-blocking debounced tracking when a signed-in user searches a crop directly
  useEffect(() => {
    const q = cropSearchQuery.trim().toLowerCase();
    if (!user || q.length < 2) return;

    const timer = window.setTimeout(() => {
      const exactMatch = commodities.find((commodity) => {
        const knName = getCropDisplay(commodity, "kn").name.toLowerCase();
        const enName = getCropDisplay(commodity, "en").name.toLowerCase();
        return (
          commodity.toLowerCase() === q ||
          knName === q ||
          enName === q ||
          knName.split("•")[0]?.trim() === q
        );
      });
      if (exactMatch) {
        persistLastSearchedCrop(exactMatch);
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [commodities, cropSearchQuery, persistLastSearchedCrop, user]);

  // Allow closing the right-side alert crop picker with Escape
  useEffect(() => {
    if (!isAlertCropsPickerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAlertCropsPickerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAlertCropsPickerOpen]);

  // Auto-dismiss the bilingual helper notice after ~5 seconds while visible
  useEffect(() => {
    if (!isAlertCropsPickerOpen || !showPickerGuideNotice) return;
    const timer = window.setTimeout(() => {
      setShowPickerGuideNotice(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isAlertCropsPickerOpen, showPickerGuideNotice]);

  // On page load, query Supabase `mandi_prices` (paginated past 1,000 rows) for all distinct crops
  useEffect(() => {
    let active = true;

    const loadSupabaseCommodities = async () => {
      const result = await fetchDistinctCommoditiesFromSupabase();
      if (!active || !result) return;

      setCommodities(result.commodities);
      setSupabaseDistricts(result.districts);
      setSupabaseDistances(result.distances);
      setSupabaseMarketDistricts(result.marketDistricts);
      setSupabaseMarketCoords(result.marketCoords);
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

  const marketDistrictMap = useMemo(() => {
    const map: Record<string, string> = { ...supabaseMarketDistricts };
    for (const r of rows) {
      if (r.market && r.district && !map[r.market]) {
        map[r.market] = r.district;
      }
    }
    return map;
  }, [rows, supabaseMarketDistricts]);

  const knownMarketNames = useMemo(() => {
    const names = new Set<string>([
      ...Object.keys(MARKET_DISTANCES_KM),
      ...Object.keys(APMC_COORDINATES_MAP),
      ...Object.keys(supabaseMarketCoords),
      ...Object.keys(supabaseMarketDistricts),
    ]);
    for (const r of rows) {
      if (r.market) names.add(r.market);
    }
    return Array.from(names);
  }, [rows, supabaseMarketCoords, supabaseMarketDistricts]);

  // Recompute real OSRM road distances (with automatic Haversine × 1.25 fallback) whenever Origin or Karnataka markets update
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function updateDistances() {
      setIsCalculatingDistances(true);
      const res = await fetchRoadDistancesFromOrigin(
        origin.lat,
        origin.lon,
        knownMarketNames,
        controller.signal,
        {
          marketDistricts: marketDistrictMap,
          dynamicCoords: supabaseMarketCoords,
          exactOriginMarketDistances: supabaseDistances,
          originDistrict: origin.districtEn,
        }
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
  }, [
    origin.lat,
    origin.lon,
    origin.districtEn,
    knownMarketNames,
    marketDistrictMap,
    supabaseMarketCoords,
    supabaseDistances,
  ]);

  const filteredCommodities = useMemo(() => {
    const q = cropSearchQuery.trim().toLowerCase();
    if (!q) return commodities;
    return commodities.filter((commodity) => {
      if (commodity.toLowerCase().includes(q)) return true;
      const knLabel = getCropDisplay(commodity, "kn").name.toLowerCase();
      const enLabel = getCropDisplay(commodity, "en").name.toLowerCase();
      return knLabel.includes(q) || enLabel.includes(q);
    });
  }, [commodities, cropSearchQuery]);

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

  const marketTrendSeriesMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof build7d15dTrendSeries>> = {};
    for (const mandi of rankedMandis) {
      map[mandi.market] = build7d15dTrendSeries(rows, mandi.commodity, {
        market: mandi.market,
        globalMaxDate,
      });
    }
    return map;
  }, [rows, rankedMandis, globalMaxDate]);

  const availableResultDistricts = useMemo(() => {
    const set = new Set<string>();
    for (const m of rankedMandis) {
      if (m.district) set.add(m.district);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rankedMandis]);

  const visibleRankedMandis = useMemo(() => {
    if (selectedResultDistrict === "ALL") return rankedMandis;
    return rankedMandis.filter(
      (m) => m.district.toLowerCase() === selectedResultDistrict.toLowerCase()
    );
  }, [rankedMandis, selectedResultDistrict]);

  const bestMandi = rankedMandis[0] ?? null;

  const activeDestinationMandi = useMemo(
    () =>
      (selectedDestinationMarket
        ? rankedMandis.find((m) => m.market === selectedDestinationMarket)
        : null) ?? bestMandi,
    [bestMandi, rankedMandis, selectedDestinationMarket]
  );

  const [authPromptReason, setAuthPromptReason] = useState<
    "gps" | "voice" | null
  >(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackSessionRef = useRef(0);
  const prefetchControllerRef = useRef<AbortController | null>(null);
  const audioBlobCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightFetchRef = useRef<Map<string, Promise<string | null>>>(
    new Map()
  );

  const stopSpeech = useCallback(() => {
    playbackSessionRef.current += 1;
    if (prefetchControllerRef.current) {
      prefetchControllerRef.current.abort();
      prefetchControllerRef.current = null;
    }
    const activeAudio = audioRef.current;
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
      audioRef.current = null;
    }
    setIsVoiceLoading(false);
    setIsVoicePlaying(false);
  }, [setIsVoiceLoading, setIsVoicePlaying]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      stopSpeech();
    });
    return () => {
      window.cancelAnimationFrame(frameId);
      stopSpeech();
    };
  }, [locale, activeDestinationMandi?.market, stopSpeech]);

  useEffect(() => {
    const cache = audioBlobCacheRef.current;
    return () => {
      for (const objUrl of cache.values()) {
        URL.revokeObjectURL(objUrl);
      }
      cache.clear();
    };
  }, []);

  const fetchChunkBlobUrl = useCallback(
    (url: string, signal?: AbortSignal): Promise<string | null> => {
      const cached = audioBlobCacheRef.current.get(url);
      if (cached) {
        return Promise.resolve(cached);
      }

      const pending = inFlightFetchRef.current.get(url);
      if (pending) {
        return pending;
      }

      const requestPromise = (async () => {
        try {
          const response = await fetch(url, { signal });
          if (!response.ok) return null;
          const blob = await response.blob();
          if (blob.size === 0) return null;
          const objectUrl = URL.createObjectURL(blob);
          audioBlobCacheRef.current.set(url, objectUrl);
          return objectUrl;
        } catch {
          return null;
        } finally {
          inFlightFetchRef.current.delete(url);
        }
      })();

      inFlightFetchRef.current.set(url, requestPromise);
      return requestPromise;
    },
    []
  );

  const playChunksSequentially = useCallback(
    async (urls: string[], sessionId: number) => {
      for (let index = 0; index < urls.length; index += 1) {
        if (sessionId !== playbackSessionRef.current) return;

        const signal = prefetchControllerRef.current?.signal;
        if (index + 1 < urls.length) {
          void fetchChunkBlobUrl(urls[index + 1], signal);
        }

        const currentUrl = urls[index];
        if (!audioBlobCacheRef.current.has(currentUrl)) {
          setIsVoiceLoading(true);
        }

        const blobUrl = await fetchChunkBlobUrl(currentUrl, signal);
        if (sessionId !== playbackSessionRef.current) return;

        if (!blobUrl) {
          stopSpeech();
          return;
        }

        const finishedNormally = await new Promise<boolean>((resolve) => {
          const audio = new Audio(blobUrl);
          audioRef.current = audio;

          const finish = (ok: boolean) => {
            audio.onended = null;
            audio.onerror = null;
            if (audioRef.current === audio) {
              audioRef.current = null;
            }
            resolve(ok);
          };

          audio.onended = () => finish(true);
          audio.onerror = () => finish(false);

          setIsVoiceLoading(false);
          setIsVoicePlaying(true);

          audio.play().catch(() => finish(false));
        });

        if (!finishedNormally || sessionId !== playbackSessionRef.current) {
          if (sessionId === playbackSessionRef.current) {
            stopSpeech();
          }
          return;
        }
      }

      if (sessionId === playbackSessionRef.current) {
        setIsVoiceLoading(false);
        setIsVoicePlaying(false);
      }
    },
    [fetchChunkBlobUrl, setIsVoiceLoading, setIsVoicePlaying, stopSpeech]
  );

  const handleToggleVoiceReadout = useCallback(async () => {
    if (typeof window === "undefined") return;

    if (isVoicePlaying || isVoiceLoading) {
      stopSpeech();
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthPromptReason("voice");
      return;
    }

    // Show immediate loading feedback while verifying auth and fetching Chunk 1
    setIsVoiceLoading(true);

    const {
      data: { user: verifiedUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !verifiedUser) {
      setIsVoiceLoading(false);
      setAuthPromptReason("voice");
      return;
    }

    const bestMarketMandi = bestMandi ?? activeDestinationMandi;
    if (!bestMarketMandi) {
      setIsVoiceLoading(false);
      return;
    }

    const lowestMarketMandi =
      rankedMandis[rankedMandis.length - 1] ?? bestMarketMandi;

    stopSpeech();
    const sessionId = ++playbackSessionRef.current;
    const controller = new AbortController();
    prefetchControllerRef.current = controller;

    const fullName =
      (verifiedUser.user_metadata?.full_name as string | undefined) ||
      (verifiedUser.user_metadata?.name as string | undefined) ||
      verifiedUser.email?.split("@")[0] ||
      (locale === "kn" ? "ರೈತರೇ" : "Farmer");

    const formatMarketForLocale = (market: string, district: string) => {
      if (locale === "kn") {
        const rawKn =
          t.markets[market] ??
          (t.districts[district] ? `${t.districts[district]} ಎಪಿಎಂಸಿ` : market);
        return rawKn.replace(/\bAPMC\b/gi, "ಎಪಿಎಂಸಿ");
      }
      return t.markets[market] ?? market;
    };

    const cropLabelRaw = getCropDisplay(selectedCrop, locale).name;
    const cropName = cropLabelRaw.split("•")[0]?.trim() || selectedCrop;

    const totalCommodities = commodities.length || 1;
    const totalDistricts =
      coverageCounts.districtCount || supabaseDistricts.length || 31;
    const totalMarkets = coverageCounts.marketCount || rankedMandis.length || 1;

    const chunks = t.routing
      .voiceSummaryChunks({
        farmerName: fullName,
        totalCommodities,
        totalDistricts,
        totalMarkets,
        quantityQtl,
        cropName,
        bestMarketName: formatMarketForLocale(
          bestMarketMandi.market,
          bestMarketMandi.district
        ),
        bestDistanceKm: bestMarketMandi.distanceKm,
        bestNetProfit: String(Math.round(bestMarketMandi.totalNet)),
        bestTransportCost: String(Math.round(bestMarketMandi.transportTotal)),
        lowestMarketName: formatMarketForLocale(
          lowestMarketMandi.market,
          lowestMarketMandi.district
        ),
        lowestNetProfit: String(Math.round(lowestMarketMandi.totalNet)),
      })
      .filter((c) => c.trim().length > 0);

    const chunkUrls = chunks.map(
      (chunk) =>
        `/api/tts?lang=${encodeURIComponent(locale)}&text=${encodeURIComponent(
          chunk
        )}`
    );

    void playChunksSequentially(chunkUrls, sessionId);
  }, [
    activeDestinationMandi,
    bestMandi,
    commodities.length,
    coverageCounts.districtCount,
    coverageCounts.marketCount,
    isVoiceLoading,
    isVoicePlaying,
    locale,
    playChunksSequentially,
    quantityQtl,
    rankedMandis,
    selectedCrop,
    setIsVoiceLoading,
    stopSpeech,
    supabaseDistricts.length,
    t,
  ]);

  useEffect(() => {
    return registerVoiceHandler(() => {
      void handleToggleVoiceReadout();
    });
  }, [handleToggleVoiceReadout, registerVoiceHandler]);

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
    setSelectedResultDistrict("ALL");
    setSelectedDestinationMarket(null);
    setSaveStatus("idle");
    persistLastSearchedCrop(commodity);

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
    setSelectedDestinationMarket(null);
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
    const targetMandi = activeDestinationMandi;
    if (!targetMandi) return;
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
      best_market: targetMandi.market,
      net_profit_per_qtl: targetMandi.netPerQtl,
      total_net_profit: targetMandi.totalNet,
    });

    if (ok) {
      setSaveStatus("saved");
      if (user) {
        const currentPreferred = farmerProfile?.preferred_commodities ?? [];
        const mergedCommodities = currentPreferred.includes(selectedCrop)
          ? currentPreferred
          : [selectedCrop, ...currentPreferred];
        const { data: updatedProfile } = await upsertFarmerProfile({
          id: user.id,
          phone: user.phone ?? farmerProfile?.phone ?? null,
          email: user.email ?? farmerProfile?.email ?? null,
          full_name:
            farmerProfile?.full_name ??
            (user.user_metadata?.full_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            null,
          preferred_district:
            origin.districtEn || farmerProfile?.preferred_district || null,
          preferred_crop: selectedCrop,
          preferred_commodities: mergedCommodities,
          daily_email_alerts: isDailyEmailAlertsEnabled,
          daily_alerts_enabled: isDailyEmailAlertsEnabled,
          preferred_language: farmerProfile?.preferred_language ?? locale,
        });
        if (updatedProfile) {
          setFarmerProfileState(updatedProfile);
        }
      }
    } else {
      setSaveStatus("error");
      setSaveError(error);
    }
  };

  const handleToggleDailyEmailAlerts = async () => {
    if (!user || isUpdatingEmailAlerts) return;
    const nextEnabled = !isDailyEmailAlertsEnabled;
    setIsUpdatingEmailAlerts(true);
    setTestEmailStatus("idle");
    setTestEmailMessage(null);

    try {
      const currentPreferred = farmerProfile?.preferred_commodities ?? [];
      const mergedCommodities = currentPreferred.includes(selectedCrop)
        ? currentPreferred
        : [selectedCrop, ...currentPreferred];

      const { data } = await upsertFarmerProfile({
        id: user.id,
        phone: user.phone ?? farmerProfile?.phone ?? null,
        email: user.email ?? farmerProfile?.email ?? null,
        full_name:
          farmerProfile?.full_name ??
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          null,
        preferred_district:
          origin.districtEn || farmerProfile?.preferred_district || null,
        preferred_crop: selectedCrop,
        preferred_commodities: mergedCommodities,
        daily_email_alerts: nextEnabled,
        daily_alerts_enabled: nextEnabled,
        preferred_language: farmerProfile?.preferred_language ?? locale,
      });

      if (data) {
        setFarmerProfileState(data);
      }
    } finally {
      setIsUpdatingEmailAlerts(false);
    }
  };

  const handleSaveAlertCrops = async (nextCrops: string[] | null) => {
    if (!user || alertCropsStatus === "saving") return;
    const normalized = sanitizeAlertCrops(nextCrops);
    const previousProfile = farmerProfile;

    setAlertCropsStatus("saving");
    setAlertCropsMessage(null);

    if (farmerProfile) {
      setFarmerProfileState({
        ...farmerProfile,
        alert_crops: normalized,
      });
    }

    const { data, error } = await updateAlertCrops(user.id, normalized);
    if (error) {
      if (previousProfile) {
        setFarmerProfileState(previousProfile);
      }
      setAlertCropsStatus("error");
      setAlertCropsMessage(error);
      return;
    }

    if (data) {
      setFarmerProfileState(data);
    }
    setAlertCropsStatus("saved");
    setAlertCropsMessage(t.dailyEmailAlertsCard.savedCropsFeedback);
  };

  const handleToggleAlertCrop = (crop: string) => {
    const exists = activeAlertCrops.includes(crop);
    if (!exists && activeAlertCrops.length >= MAX_ALERT_CROPS_COUNT) {
      setMaxCropsWarningVisible(true);
      return;
    }
    setMaxCropsWarningVisible(false);
    const next = exists
      ? activeAlertCrops.filter((item) => item !== crop)
      : [...activeAlertCrops, crop];
    void handleSaveAlertCrops(next.length > 0 ? next : null);
  };

  const handleToggleDraftAlertCrop = (crop: string) => {
    const exists = draftAlertCrops.includes(crop);
    if (!exists && draftAlertCrops.length >= MAX_ALERT_CROPS_COUNT) {
      setMaxCropsWarningVisible(true);
      return;
    }
    setMaxCropsWarningVisible(false);
    setAlertCropsStatus("idle");
    setAlertCropsMessage(null);
    setDraftAlertCrops((prev) =>
      exists ? prev.filter((item) => item !== crop) : [...prev, crop]
    );
  };

  const handleConfirmAlertCrops = async () => {
    if (
      !user ||
      isConfirmingAlertCrops ||
      draftAlertCrops.length === 0 ||
      draftAlertCrops.length > MAX_ALERT_CROPS_COUNT
    ) {
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAlertCropsStatus("error");
      setAlertCropsMessage("Supabase client unavailable.");
      return;
    }

    setIsConfirmingAlertCrops(true);
    setAlertCropsStatus("saving");
    setAlertCropsMessage(null);
    setConfirmToastMessage(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setAlertCropsStatus("error");
        setAlertCropsMessage(t.dailyEmailAlertsCard.noEmailWarning);
        return;
      }

      const existingTargets = sanitizeTargetAlerts(farmerProfile?.target_alerts);
      const targetAlertsToSave: TargetAlertItem[] = [];
      for (const crop of draftAlertCrops) {
        const rawVal = (draftTargetPrices[crop] ?? "").trim();
        if (!rawVal) continue;
        const parsed = Number.parseFloat(rawVal);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          setAlertCropsStatus("error");
          setAlertCropsMessage(t.dailyEmailAlertsCard.invalidTargetPriceError);
          setIsConfirmingAlertCrops(false);
          return;
        }
        const rounded = Math.round(parsed * 100) / 100;
        const prevMatch = existingTargets.find(
          (item) => item.crop.toLowerCase() === crop.toLowerCase()
        );
        targetAlertsToSave.push({
          crop,
          target_price_per_qtl: rounded,
          ...(prevMatch &&
          prevMatch.target_price_per_qtl === rounded &&
          prevMatch.last_triggered_date
            ? { last_triggered_date: prevMatch.last_triggered_date }
            : {}),
        });
      }

      const res = await fetch("/api/alerts/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          alertCrops: draftAlertCrops,
          targetAlerts: targetAlertsToSave,
          originDistrict: origin.districtEn || farmerProfile?.preferred_district || null,
          originLabel: locale === "kn" ? origin.labelKn : origin.labelEn,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        alertCrops?: string[];
        targetAlerts?: TargetAlertItem[];
        supervisorEmailSent?: boolean;
        profile?: typeof farmerProfile;
      };

      if (!res.ok || !payload.ok) {
        setAlertCropsStatus("error");
        setAlertCropsMessage(
          payload.error || "Failed confirming alert crops. Please try again."
        );
        return;
      }

      if (payload.profile) {
        setFarmerProfileState(payload.profile);
      } else if (farmerProfile) {
        setFarmerProfileState({
          ...farmerProfile,
          alert_crops: payload.alertCrops ?? draftAlertCrops,
          target_alerts: payload.targetAlerts ?? targetAlertsToSave,
          daily_email_alerts: true,
          daily_alerts_enabled: true,
        });
      }

      setAlertCropsStatus("saved");
      setAlertCropsMessage(null);
      setConfirmToastMessage(
        payload.supervisorEmailSent
          ? t.dailyEmailAlertsCard.confirmedToast
          : t.dailyEmailAlertsCard.confirmedUserOnlyToast
      );
      setMaxCropsWarningVisible(false);
      setIsAlertCropsPickerOpen(false);
    } catch (err) {
      setAlertCropsStatus("error");
      setAlertCropsMessage(
        err instanceof Error ? err.message : "Failed confirming alert crops."
      );
    } finally {
      setIsConfirmingAlertCrops(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!user || testEmailStatus === "sending") return;
    const userEmail = user.email?.trim() || farmerProfile?.email?.trim() || "";
    if (!userEmail) {
      setTestEmailStatus("error");
      setTestEmailMessage(t.dailyEmailAlertsCard.noEmailWarning);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setTestEmailStatus("error");
      setTestEmailMessage("Supabase client unavailable.");
      return;
    }

    setTestEmailStatus("sending");
    setTestEmailMessage(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setTestEmailStatus("error");
        setTestEmailMessage(t.dailyEmailAlertsCard.noEmailWarning);
        return;
      }

      const res = await fetch("/api/alerts/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          crop: selectedCrop,
          variety: selectedVariety,
          quantityQtl,
          ratePerKm,
          hamaliPerQtl,
          originDistrictEn: origin.districtEn,
          originDistrictKn: origin.districtKn,
          originLabel: locale === "kn" ? origin.labelKn : origin.labelEn,
          originLat: origin.lat,
          originLon: origin.lon,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setTestEmailStatus("error");
        setTestEmailMessage(payload.error || "Failed sending email.");
        return;
      }

      setTestEmailStatus("sent");
      setTestEmailMessage(t.dailyEmailAlertsCard.testSentSuccess(userEmail));
    } catch (err) {
      setTestEmailStatus("error");
      setTestEmailMessage(
        err instanceof Error ? err.message : "Failed sending email."
      );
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

  // Apply authenticated farmer's saved Supabase location (latitude, longitude,
  // district, taluk, locality) -> localStorage -> preferred_district, or open
  // the post-login GPS modal when no saved location exists yet.
  useEffect(() => {
    if (!user) {
      autoLoadedUserRef.current = null;
      return;
    }
    if (authLoading || isLoadingProfile) return;
    if (autoLoadedUserRef.current === user.id) return;

    const resolvedKey = `kisanbhav_gps_prompt_resolved_${user.id}`;
    const savedOriginKey = `kisanbhav_saved_origin_${user.id}`;

    const raf = window.requestAnimationFrame(() => {
      autoLoadedUserRef.current = user.id;
      const savedOriginRaw = window.localStorage.getItem(savedOriginKey);
      const hasResolvedFlag = window.localStorage.getItem(resolvedKey) === "true";

      window.sessionStorage.removeItem("kisanbhav_just_logged_in");

      if (
        !hasManualOrigin &&
        typeof farmerProfile?.latitude === "number" &&
        typeof farmerProfile?.longitude === "number"
      ) {
        const lat = farmerProfile.latitude;
        const lon = farmerProfile.longitude;
        const fallback = resolveOriginFromCoordinates(lat, lon);
        const districtEn =
          farmerProfile.district ||
          farmerProfile.preferred_district ||
          fallback.districtEn;
        const matchedDistrict = KARNATAKA_DISTRICTS.find(
          (d) => d.nameEn.toLowerCase() === districtEn?.toLowerCase()
        );
        const labelEn = farmerProfile.locality?.trim() || fallback.labelEn;
        const labelKn =
          formatLocalityToKannada(labelEn, lat, lon) || fallback.labelKn;

        const restoredOrigin: OriginLocation = {
          labelEn,
          labelKn,
          districtEn,
          districtKn: matchedDistrict?.nameKn ?? fallback.districtKn,
          lat,
          lon,
          source: "gps",
        };
        setOrigin(restoredOrigin);
        setSelectedDestinationMarket(null);
        setGpsLocalityStatus("saved");
        window.localStorage.setItem(resolvedKey, "true");
        window.localStorage.setItem(
          savedOriginKey,
          JSON.stringify(restoredOrigin)
        );
        return;
      }

      if (!hasManualOrigin && savedOriginRaw) {
        try {
          const parsed = JSON.parse(savedOriginRaw) as OriginLocation;
          if (
            parsed &&
            typeof parsed.lat === "number" &&
            typeof parsed.lon === "number"
          ) {
            const normalizedOrigin =
              parsed.labelEn && parsed.labelKn
                ? parsed
                : resolveOriginFromCoordinates(parsed.lat, parsed.lon);
            setOrigin(normalizedOrigin);
            setSelectedDestinationMarket(null);
            if (normalizedOrigin.source === "gps") {
              setGpsLocalityStatus("saved");
            }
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
          setSelectedDestinationMarket(null);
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

  const saveUserLocationToSupabase = useCallback(
    async (locOrigin: OriginLocation) => {
      if (!user) return;
      const { district: nearestDistrict, taluk: nearestTaluk } =
        findNearestKarnatakaDistrict(locOrigin.lat, locOrigin.lon);
      const resolvedDistrict = locOrigin.districtEn || nearestDistrict.nameEn;

      const { data } = await upsertFarmerProfile({
        id: user.id,
        phone: user.phone ?? farmerProfile?.phone ?? null,
        email: user.email ?? farmerProfile?.email ?? null,
        full_name:
          farmerProfile?.full_name ??
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          null,
        preferred_district: resolvedDistrict,
        preferred_crop: selectedCrop,
        latitude: locOrigin.lat,
        longitude: locOrigin.lon,
        district: resolvedDistrict,
        taluk: nearestTaluk.nameEn,
        locality: locOrigin.labelEn,
        preferred_commodities:
          farmerProfile?.preferred_commodities &&
          farmerProfile.preferred_commodities.length > 0
            ? farmerProfile.preferred_commodities
            : [selectedCrop, "Rice", "Tomato"],
        daily_email_alerts: isDailyEmailAlertsEnabled,
        daily_alerts_enabled: isDailyEmailAlertsEnabled,
        preferred_language: farmerProfile?.preferred_language ?? locale,
      });

      if (data) {
        setFarmerProfileState(data);
      }
    },
    [
      farmerProfile,
      isDailyEmailAlertsEnabled,
      locale,
      selectedCrop,
      setFarmerProfileState,
      user,
    ]
  );

  const refineGpsOriginWithNominatim = useCallback(
    async (baseOrigin: OriginLocation) => {
      if (baseOrigin.source !== "gps") {
        gpsRefineRequestIdRef.current += 1;
        setGpsLocalityStatus("idle");
        return;
      }

      const reqId = ++gpsRefineRequestIdRef.current;
      setGpsLocalityStatus("refining");

      const geocoded = await reverseGeocodeNominatim(
        baseOrigin.lat,
        baseOrigin.lon,
        locale
      );

      if (reqId !== gpsRefineRequestIdRef.current) {
        return;
      }

      if (!geocoded) {
        // Silently keep the nearest Karnataka taluk/district fallback
        setGpsLocalityStatus("fallback");
        return;
      }

      const refinedOrigin: OriginLocation = {
        ...baseOrigin,
        labelEn: geocoded.labelEn,
        labelKn: geocoded.labelKn,
      };

      setOrigin((prev) =>
        prev.source === "gps" &&
        prev.lat === baseOrigin.lat &&
        prev.lon === baseOrigin.lon
          ? refinedOrigin
          : prev
      );
      persistResolvedOrigin(refinedOrigin);
      setGpsLocalityStatus("resolved");
      void saveUserLocationToSupabase(refinedOrigin);
    },
    [locale, persistResolvedOrigin, saveUserLocationToSupabase]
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
      setSelectedDestinationMarket(null);
      setFocusedMarket(null);
      setCustomDistances({});
      setSaveStatus("idle");
      persistResolvedOrigin(nextOrigin);
      setIsGpsModalOpen(false);
      void refineGpsOriginWithNominatim(nextOrigin);

      // Refresh displayed mandi prices from Supabase after setting farmer origin
      const [summary, liveCropRows] = await Promise.all([
        fetchDistinctCommoditiesFromSupabase(),
        fetchCropRowsFromSupabase(selectedCrop),
      ]);
      if (summary) {
        setCommodities(summary.commodities);
        setSupabaseDistricts(summary.districts);
        setSupabaseDistances(summary.distances);
        setSupabaseMarketDistricts(summary.marketDistricts);
        setSupabaseMarketCoords(summary.marketCoords);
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
        const { taluk: nearestTaluk } = findNearestKarnatakaDistrict(
          nextOrigin.lat,
          nextOrigin.lon
        );
        const { data } = await upsertFarmerProfile({
          id: user.id,
          phone: user.phone ?? farmerProfile?.phone ?? null,
          email: user.email ?? farmerProfile?.email ?? null,
          full_name:
            farmerProfile?.full_name ??
            (user.user_metadata?.full_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            null,
          preferred_district: districtNameEn,
          preferred_crop: selectedCrop,
          latitude: nextOrigin.lat,
          longitude: nextOrigin.lon,
          district: districtNameEn,
          taluk: nearestTaluk.nameEn,
          locality: nextOrigin.labelEn,
          preferred_commodities:
            farmerProfile?.preferred_commodities &&
            farmerProfile.preferred_commodities.length > 0
              ? farmerProfile.preferred_commodities
              : [selectedCrop, "Rice", "Tomato"],
          daily_email_alerts: isDailyEmailAlertsEnabled,
          daily_alerts_enabled: isDailyEmailAlertsEnabled,
          preferred_language: farmerProfile?.preferred_language ?? locale,
        });
        if (data) {
          setFarmerProfileState(data);
        }
      }
    },
    [
      farmerProfile,
      isDailyEmailAlertsEnabled,
      locale,
      persistResolvedOrigin,
      refineGpsOriginWithNominatim,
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
    <div className="flex w-full max-w-full flex-1 flex-col overflow-x-clip bg-[#F7F2EA] text-[#111827]">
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

              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white py-1 pl-1.5 pr-3.5 text-xs font-semibold text-stone-700 shadow-2xs">
                <Image
                  src={getCropImage(selectedCrop).src}
                  alt={selectedCropDisplay.name}
                  width={24}
                  height={24}
                  className="h-6 w-6 rounded-full border border-amber-200 object-cover"
                />
                <span>{selectedCropDisplay.name}</span>
              </div>
            </div>
          </div>

          {/* Top Executive KPI & Market Pulse Strip */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {/* KPI 1: Best Market */}
            <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 sm:h-12 sm:w-12">
                <Award className="h-5 w-5 sm:h-6 sm:w-6" />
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
                <p className="whitespace-nowrap text-xs font-bold text-amber-700 tabular-nums">
                  {bestMandi
                    ? `${formatINR(bestMandi.netPerQtl)}${t.results.perQtlUnit} ${t.results.netProfitShort}`
                    : "—"}
                </p>
              </div>
            </div>

            {/* KPI 2: Extra Gain Over Local Mandya APMC */}
            <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-700 sm:h-12 sm:w-12">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-500">
                  {t.calculator.kpiExtraGainLabel}
                </p>
                <p className="whitespace-nowrap text-lg font-extrabold text-teal-700 tabular-nums sm:text-xl">
                  +{formatINR(extraGain.amount)}
                </p>
                <p className="truncate text-xs font-medium text-stone-600 tabular-nums">
                  {extraGain.label}
                </p>
              </div>
            </div>

            {/* KPI 3: Active Dataset & Markets */}
            <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:col-span-2 sm:gap-4 lg:col-span-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-800 sm:h-12 sm:w-12">
                <Database className="h-5 w-5 sm:h-6 sm:w-6" />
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

          {/* Signed-in Farmer Daily Email Alerts Control Bar */}
          {user && (
            <div className="mb-6 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-[#FFFDF7] via-amber-50/80 to-teal-50/50 p-4 shadow-sm dark:border-amber-700/60 dark:from-stone-900 dark:via-stone-900 dark:to-stone-800">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#111827] dark:text-stone-100">
                        {t.dailyEmailAlertsCard.title}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isDailyEmailAlertsEnabled
                            ? "border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : "border border-stone-300 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        <Bell className="h-3 w-3" />
                        {isUpdatingEmailAlerts
                          ? t.dailyEmailAlertsCard.savingLabel
                          : isDailyEmailAlertsEnabled
                            ? t.dailyEmailAlertsCard.enabledBadge
                            : t.dailyEmailAlertsCard.pausedBadge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-stone-600 dark:text-stone-300">
                      {t.dailyEmailAlertsCard.subtitle(
                        alertTargetSummaryLabel,
                        locale === "kn"
                          ? origin.districtKn || origin.labelKn
                          : origin.districtEn || origin.labelEn
                      )}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {activeAlertCrops.length > 0 ? (
                        activeAlertCrops.map((crop) => {
                          const label =
                            getCropDisplay(crop, locale).name.split("•")[0]?.trim() ||
                            crop;
                          return (
                            <button
                              key={crop}
                              type="button"
                              disabled={alertCropsStatus === "saving"}
                              onClick={() => handleToggleAlertCrop(crop)}
                              aria-label={`${label} ×`}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/90 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-60 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200"
                            >
                              <span>{label}</span>
                              <X className="h-3 w-3 text-amber-800 dark:text-amber-300" />
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          {effectiveLastSearchedCrop
                            ? t.dailyEmailAlertsCard.defaultLastSearchedNote(
                                getCropDisplay(effectiveLastSearchedCrop, locale).name.split("•")[0]?.trim() ||
                                  effectiveLastSearchedCrop
                              )
                            : t.dailyEmailAlertsCard.defaultNoCropNote}
                        </span>
                      )}
                      {user.email && (
                        <span className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-300/90">
                          • {user.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid w-full grid-cols-1 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center lg:shrink-0">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={isAlertCropsPickerOpen}
                    onClick={() => {
                      setDraftAlertCrops(activeAlertCrops);
                      const initialTargets: Record<string, string> = {};
                      for (const item of sanitizeTargetAlerts(
                        farmerProfile?.target_alerts
                      )) {
                        initialTargets[item.crop] = String(
                          item.target_price_per_qtl
                        );
                      }
                      setDraftTargetPrices(initialTargets);
                      setMaxCropsWarningVisible(false);
                      setAlertCropsStatus("idle");
                      setAlertCropsMessage(null);
                      setShowPickerGuideNotice(true);
                      setIsAlertCropsPickerOpen(true);
                    }}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 shadow-2xs transition hover:border-amber-400 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:w-auto dark:border-amber-700/70 dark:bg-stone-800 dark:text-amber-200 dark:hover:bg-stone-700"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
                    <span className="whitespace-nowrap">
                      {t.dailyEmailAlertsCard.chooseCropsButton}
                    </span>
                    {activeAlertCrops.length > 0 && (
                      <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 tabular-nums dark:bg-amber-900 dark:text-amber-100">
                        {activeAlertCrops.length}/{MAX_ALERT_CROPS_COUNT}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-2.5 sm:justify-start">
                    <span className="text-xs font-bold text-stone-700 sm:hidden dark:text-stone-200">
                      {isDailyEmailAlertsEnabled
                        ? t.dailyEmailAlertsCard.enabledBadge
                        : t.dailyEmailAlertsCard.pausedBadge}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDailyEmailAlertsEnabled}
                      aria-label={t.dailyEmailAlertsCard.toggleAria}
                      disabled={isUpdatingEmailAlerts}
                      onClick={() => void handleToggleDailyEmailAlerts()}
                      className={`relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center rounded-full border-2 p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-60 sm:h-8 sm:w-14 ${
                        isDailyEmailAlertsEnabled
                          ? "border-amber-500 bg-gradient-to-r from-amber-400 to-orange-400"
                          : "border-stone-300 bg-stone-200 dark:border-stone-600 dark:bg-stone-700"
                      }`}
                    >
                      <span
                        className={`inline-block h-7 w-7 transform rounded-full bg-white shadow-sm transition-transform sm:h-6 sm:w-6 ${
                          isDailyEmailAlertsEnabled
                            ? "translate-x-7 sm:translate-x-6"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <GlassShatterButton
                    onClick={() => void handleSendTestEmail()}
                    disabled={testEmailStatus === "sending"}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-amber-400/80 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {testEmailStatus === "sending" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {testEmailStatus === "sending"
                        ? t.dailyEmailAlertsCard.sendingTestButton
                        : t.dailyEmailAlertsCard.sendTestButton}
                    </span>
                  </GlassShatterButton>
                </div>
              </div>

              {confirmToastMessage && (
                <div
                  role="status"
                  className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  <span className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <span>{confirmToastMessage}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Dismiss message"
                    onClick={() => setConfirmToastMessage(null)}
                    className="shrink-0 cursor-pointer rounded-full p-0.5 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {alertCropsStatus === "error" && alertCropsMessage && !isAlertCropsPickerOpen && (
                <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                  {alertCropsMessage}
                </p>
              )}

              {testEmailStatus !== "idle" && testEmailMessage && (
                <div
                  className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    testEmailStatus === "sent"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200"
                      : testEmailStatus === "error"
                        ? "border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200"
                        : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
                  }`}
                >
                  {testEmailMessage}
                </div>
              )}
            </div>
          )}

          {/* Responsive Alert Crop Picker (Bottom-Sheet on Mobile, Right-Side Slide-Over Drawer on Tablet/Desktop) */}
          <AnimatePresence>
            {user && isAlertCropsPickerOpen && (
              <div
                className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end"
                role="dialog"
                aria-modal="true"
                aria-label={t.dailyEmailAlertsCard.pickerTitle}
              >
                <motion.button
                  type="button"
                  aria-label={t.dailyEmailAlertsCard.closePickerAria}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setIsAlertCropsPickerOpen(false)}
                  className="fixed inset-0 cursor-default bg-slate-950/40 backdrop-blur-[2px]"
                />

                <motion.aside
                  initial={{ y: "24%", opacity: 0.6 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0.4 }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  className="relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-amber-200/80 bg-[#FFFDF7] shadow-2xl sm:h-[100dvh] sm:max-h-none sm:max-w-sm sm:rounded-none sm:border-l sm:border-t-0 dark:border-stone-700 dark:bg-stone-900"
                >
                  {/* Mobile drag handle indicator */}
                  <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                    <span className="h-1 w-10 rounded-full bg-stone-300 dark:bg-stone-600" />
                  </div>
                  {/* Drawer Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 px-5 py-4 dark:border-stone-700">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#1F2937] dark:text-stone-100">
                        {t.dailyEmailAlertsCard.pickerTitle}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            draftAlertCrops.length >= MAX_ALERT_CROPS_COUNT
                              ? "border border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-200"
                              : "border border-stone-200 bg-[#FAF7F0] text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                          }`}
                        >
                          {t.dailyEmailAlertsCard.selectedRatioLabel(
                            draftAlertCrops.length,
                            MAX_ALERT_CROPS_COUNT
                          )}
                        </span>
                        {isConfirmingAlertCrops && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {t.dailyEmailAlertsCard.confirmingButton}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={t.dailyEmailAlertsCard.closePickerAria}
                      onClick={() => setIsAlertCropsPickerOpen(false)}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-amber-400 hover:bg-amber-50 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Search Input + Bilingual Helper Notice + Max-3 Notice */}
                  <div className="border-b border-stone-200/70 bg-[#FAF7F0]/70 px-5 py-3 dark:border-stone-700 dark:bg-stone-900/80">
                    <AnimatePresence initial={false}>
                      {showPickerGuideNotice && (
                        <motion.div
                          role="status"
                          aria-live="polite"
                          initial={{ opacity: 0, y: -6, height: 0 }}
                          animate={{ opacity: 1, y: 0, height: "auto" }}
                          exit={{ opacity: 0, y: -6, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="mb-2.5 overflow-hidden"
                        >
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-[#1B5E20] px-3 py-2 text-white shadow-sm">
                            <p className="min-w-0 text-xs font-semibold leading-snug sm:text-[13px]">
                              {t.dailyEmailAlertsCard.pickerGuideNotice}
                            </p>
                            <button
                              type="button"
                              aria-label={t.dailyEmailAlertsCard.dismissNoticeAria}
                              onClick={() => setShowPickerGuideNotice(false)}
                              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400" />
                      <input
                        type="search"
                        value={alertCropSearchQuery}
                        onChange={(e) => setAlertCropSearchQuery(e.target.value)}
                        placeholder={t.dailyEmailAlertsCard.searchCropsPlaceholder}
                        className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs font-medium text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
                      />
                    </div>

                    {(maxCropsWarningVisible ||
                      draftAlertCrops.length >= MAX_ALERT_CROPS_COUNT) && (
                      <p className="mt-2 rounded-lg border border-amber-300/80 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200">
                        {t.dailyEmailAlertsCard.maxCropsReachedWarning}
                      </p>
                    )}

                    {alertCropsStatus === "error" && alertCropsMessage && (
                      <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                        {alertCropsMessage}
                      </p>
                    )}
                  </div>

                  {/* Vertical Scrollable Crop List (One crop per row) */}
                  <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2">
                    {filteredAlertCommodities.length > 0 ? (
                      <ul className="space-y-1">
                        {filteredAlertCommodities.map((commodity) => {
                          const isPicked = draftAlertCrops.includes(commodity);
                          const isLimitBlocked =
                            !isPicked &&
                            draftAlertCrops.length >= MAX_ALERT_CROPS_COUNT;
                          const display = getCropDisplay(commodity, locale);
                          const cropImage = getCropImage(commodity);
                          const primaryName =
                            display.name.split("•")[0]?.trim() || commodity;

                          return (
                            <li key={commodity}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isPicked}
                                aria-disabled={
                                  isLimitBlocked || isConfirmingAlertCrops
                                }
                                onClick={() => handleToggleDraftAlertCrop(commodity)}
                                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                                  isPicked
                                    ? "cursor-pointer border-amber-400 bg-amber-50/90 text-amber-950 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-100"
                                    : isLimitBlocked
                                      ? "cursor-not-allowed border-transparent bg-transparent text-stone-400 opacity-55 dark:text-stone-500"
                                      : "cursor-pointer border-transparent bg-transparent text-stone-800 hover:border-stone-200 hover:bg-white dark:text-stone-200 dark:hover:border-stone-700 dark:hover:bg-stone-800"
                                }`}
                              >
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                    isPicked
                                      ? "border-amber-500 bg-amber-500 text-white"
                                      : "border-stone-300 bg-white dark:border-stone-600 dark:bg-stone-800"
                                  }`}
                                >
                                  {isPicked && (
                                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                                  )}
                                </span>

                                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100 dark:border-stone-700 dark:bg-stone-800">
                                  <Image
                                    src={cropImage.src}
                                    alt={primaryName}
                                    fill
                                    sizes="32px"
                                    className="object-cover"
                                  />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold">
                                    {primaryName}
                                  </p>
                                  {display.subname &&
                                    display.subname.toLowerCase() !==
                                      primaryName.toLowerCase() && (
                                      <p className="truncate text-[11px] font-medium text-stone-500 dark:text-stone-400">
                                        {display.subname}
                                      </p>
                                    )}
                                </div>
                              </button>

                              {isPicked && (
                                <div className="mx-1 mt-1.5 mb-2 space-y-1.5 rounded-xl border border-amber-200/80 bg-[#FAF7F0] p-2.5 dark:border-stone-700 dark:bg-stone-800/80">
                                  <label
                                    htmlFor={`target-price-${commodity}`}
                                    className="block text-[11px] font-bold text-stone-700 dark:text-stone-200"
                                  >
                                    {t.dailyEmailAlertsCard.targetPriceInputLabel}
                                  </label>
                                  <div className="relative">
                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500 dark:text-stone-400">
                                      ₹
                                    </span>
                                    <input
                                      id={`target-price-${commodity}`}
                                      type="number"
                                      inputMode="decimal"
                                      min={1}
                                      step="any"
                                      value={draftTargetPrices[commodity] ?? ""}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setAlertCropsStatus("idle");
                                        setAlertCropsMessage(null);
                                        setDraftTargetPrices((prev) => ({
                                          ...prev,
                                          [commodity]: val,
                                        }));
                                      }}
                                      placeholder={
                                        t.dailyEmailAlertsCard
                                          .targetPricePlaceholder
                                      }
                                      className="min-h-[44px] w-full rounded-lg border border-stone-300 bg-white py-2 pl-7 pr-12 text-sm font-semibold text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
                                    />
                                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </div>
                                  {classifyCropPerishability(commodity) ===
                                    "high" && (
                                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                                      {
                                        t.dailyEmailAlertsCard
                                          .perishableWarningNote
                                      }
                                    </p>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="px-3 py-8 text-center text-xs font-medium text-stone-500 dark:text-stone-400">
                        {t.dailyEmailAlertsCard.noCropsFoundLabel}
                      </p>
                    )}
                  </div>

                  {/* Sticky Drawer Footer */}
                  <div className="flex items-center justify-between gap-3 border-t border-stone-200/80 bg-[#FAF7F0] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-stone-700 dark:bg-stone-900">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-700 tabular-nums dark:text-stone-200">
                        {t.dailyEmailAlertsCard.selectedRatioLabel(
                          draftAlertCrops.length,
                          MAX_ALERT_CROPS_COUNT
                        )}
                      </p>
                      {draftAlertCrops.length === 0 ? (
                        <p className="mt-0.5 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          {t.dailyEmailAlertsCard.selectAtLeastOneHint}
                        </p>
                      ) : activeAlertCrops.length > 0 ? (
                        <button
                          type="button"
                          disabled={isConfirmingAlertCrops || alertCropsStatus === "saving"}
                          onClick={() => {
                            setMaxCropsWarningVisible(false);
                            setDraftAlertCrops([]);
                            void handleSaveAlertCrops(null).then(() => {
                              setIsAlertCropsPickerOpen(false);
                            });
                          }}
                          className="mt-0.5 cursor-pointer text-[11px] font-semibold text-amber-800 underline-offset-2 hover:underline disabled:opacity-60 dark:text-amber-300"
                        >
                          {t.dailyEmailAlertsCard.useLastSearchedButton}
                        </button>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={
                        isConfirmingAlertCrops ||
                        draftAlertCrops.length === 0 ||
                        draftAlertCrops.length > MAX_ALERT_CROPS_COUNT
                      }
                      onClick={() => void handleConfirmAlertCrops()}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-amber-400 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-5 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isConfirmingAlertCrops ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>{t.dailyEmailAlertsCard.confirmingButton}</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          <span>{t.dailyEmailAlertsCard.confirmButton}</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>

          {/* All-Karnataka Origin ("From") -> Auto-Locked #1 Destination ("To") */}
          <OriginDestinationPanel
            origin={origin}
            isAuthenticated={Boolean(user)}
            authPromptReason={authPromptReason}
            onRequestAuthPrompt={(reason) => setAuthPromptReason(reason)}
            onDismissAuthPrompt={() => setAuthPromptReason(null)}
            gpsLocalityStatus={gpsLocalityStatus}
            supabaseDistricts={supabaseDistricts}
            onOriginChange={(nextOrigin) => {
              setHasManualOrigin(true);
              setOrigin(nextOrigin);
              setSelectedDestinationMarket(null);
              setFocusedMarket(null);
              setCustomDistances({});
              setSaveStatus("idle");
              persistResolvedOrigin(nextOrigin);
              if (nextOrigin.source === "gps") {
                void saveUserLocationToSupabase(nextOrigin);
                void refineGpsOriginWithNominatim(nextOrigin);
              } else {
                gpsRefineRequestIdRef.current += 1;
                setGpsLocalityStatus("idle");
                void saveUserLocationToSupabase(nextOrigin);
              }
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
            selectedDestinationMarket={selectedDestinationMarket}
            onSelectDestinationMarket={(mkt) => {
              setSelectedDestinationMarket(mkt);
              setFocusedMarket(mkt);
              setSaveStatus("idle");
            }}
            todayIso={todayIso}
            selectedCrop={selectedCrop}
            priceTrend={selectedCropTrend}
            priceTrendSeries={
              (selectedDestinationMarket
                ? marketTrendSeriesMap[selectedDestinationMarket]
                : null) ?? selectedCropTrendSeries
            }
          />

          {/* Always-Visible High-Contrast Transport Cost & Hamali Controls (Mobile / Tablet / Desktop) */}
          <section
            aria-label={
              locale === "kn"
                ? "ಸಾರಿಗೆ ವೆಚ್ಚ ಮತ್ತು ಹಮಾಲಿ ನಿಯಂತ್ರಣಗಳು"
                : "Transport Cost and Hamali controls"
            }
            className="mb-6 rounded-2xl border-2 border-stone-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-700">
                  <Truck className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#111827] sm:text-base">
                    {locale === "kn"
                      ? "ಸಾರಿಗೆ ವೆಚ್ಚ & ಹಮಾಲಿ"
                      : "Transport Cost & Hamali"}
                  </h3>
                  <p className="text-xs font-medium text-stone-600">
                    {locale === "kn"
                      ? "ಬೆಲೆ ಬದಲಾಯಿಸಿದರೆ ನಿವ್ವಳ ಲಾಭ ತಕ್ಷಣ ನವೀಕರಣಗೊಳ್ಳುತ್ತದೆ"
                      : "Adjusting either updates Net-Profit live across all APMCs"}
                  </p>
                </div>
              </div>

              {(ratePerKm !== DEFAULT_RATE_PER_KM ||
                hamaliPerQtl !== DEFAULT_HAMALI_PER_QTL) && (
                <button
                  type="button"
                  onClick={() => {
                    setRatePerKm(DEFAULT_RATE_PER_KM);
                    setHamaliPerQtl(DEFAULT_HAMALI_PER_QTL);
                    setSelectedDestinationMarket(null);
                    setSaveStatus("idle");
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{locale === "kn" ? "ಮೂಲ ದರ" : "Reset defaults"}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {/* Transport Cost (Fuel / Diesel ₹/km) */}
              <div className="rounded-xl border border-stone-200 bg-[#FAF7F0] p-3">
                <label
                  htmlFor="quick-rate-per-km"
                  className="mb-2 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900 sm:text-sm"
                >
                  <span>
                    {locale === "kn" ? "ಸಾರಿಗೆ ವೆಚ್ಚ" : "Transport Cost"}
                  </span>
                  <span className="text-[11px] font-semibold text-stone-600 tabular-nums">
                    ₹/{t.results.kmUnit}
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={
                      locale === "kn"
                        ? "ಸಾರಿಗೆ ವೆಚ್ಚ ಕಡಿಮೆ ಮಾಡಿ"
                        : "Decrease transport cost"
                    }
                    onClick={() => {
                      setRatePerKm((prev) =>
                        Math.max(0, Math.round((prev - 1) * 10) / 10)
                      );
                      setSelectedDestinationMarket(null);
                      setSaveStatus("idle");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-stone-300 bg-white text-slate-900 transition hover:border-amber-400 hover:bg-amber-50"
                  >
                    <Minus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                  <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-stone-500">
                      ₹
                    </span>
                    <input
                      id="quick-rate-per-km"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.5}
                      value={ratePerKm}
                      onChange={(e) => {
                        const val = Number.parseFloat(e.target.value);
                        setRatePerKm(Number.isNaN(val) || val < 0 ? 0 : val);
                        setSelectedDestinationMarket(null);
                        setSaveStatus("idle");
                      }}
                      className="min-h-[44px] w-full rounded-xl border-2 border-stone-300 bg-white py-2 pl-7 pr-3 text-center text-base font-extrabold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={
                      locale === "kn"
                        ? "ಸಾರಿಗೆ ವೆಚ್ಚ ಹೆಚ್ಚಿಸಿ"
                        : "Increase transport cost"
                    }
                    onClick={() => {
                      setRatePerKm((prev) =>
                        Math.round((prev + 1) * 10) / 10
                      );
                      setSelectedDestinationMarket(null);
                      setSaveStatus("idle");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-400 bg-amber-300 text-slate-950 transition hover:bg-amber-400"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              {/* Hamali (Labor ₹/Qtl) */}
              <div className="rounded-xl border border-stone-200 bg-[#FAF7F0] p-3">
                <label
                  htmlFor="quick-hamali-per-qtl"
                  className="mb-2 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900 sm:text-sm"
                >
                  <span>{locale === "kn" ? "ಹಮಾಲಿ" : "Hamali"}</span>
                  <span className="text-[11px] font-semibold text-stone-600 tabular-nums">
                    ₹{t.results.perQtlUnit}
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={
                      locale === "kn" ? "ಹಮಾಲಿ ಕಡಿಮೆ ಮಾಡಿ" : "Decrease hamali"
                    }
                    onClick={() => {
                      setHamaliPerQtl((prev) => Math.max(0, prev - 5));
                      setSelectedDestinationMarket(null);
                      setSaveStatus("idle");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-stone-300 bg-white text-slate-900 transition hover:border-amber-400 hover:bg-amber-50"
                  >
                    <Minus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                  <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-stone-500">
                      ₹
                    </span>
                    <input
                      id="quick-hamali-per-qtl"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={1}
                      value={hamaliPerQtl}
                      onChange={(e) => {
                        const val = Number.parseFloat(e.target.value);
                        setHamaliPerQtl(
                          Number.isNaN(val) || val < 0 ? 0 : val
                        );
                        setSelectedDestinationMarket(null);
                        setSaveStatus("idle");
                      }}
                      className="min-h-[44px] w-full rounded-xl border-2 border-stone-300 bg-white py-2 pl-7 pr-3 text-center text-base font-extrabold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={
                      locale === "kn" ? "ಹಮಾಲಿ ಹೆಚ್ಚಿಸಿ" : "Increase hamali"
                    }
                    onClick={() => {
                      setHamaliPerQtl((prev) => prev + 5);
                      setSelectedDestinationMarket(null);
                      setSaveStatus("idle");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-400 bg-amber-300 text-slate-950 transition hover:bg-amber-400"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 12-Column Agri-Fintech Workspace (Independent L/R Column Scrolling on Desktop) */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:h-[calc(100vh-88px)] lg:grid-cols-12 lg:gap-8 lg:overflow-hidden">
            {/* Sleek Left Control Dock (4 cols, independently scrollable on desktop) */}
            <aside className="min-w-0 space-y-5 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-[0_16px_40px_rgba(17,24,39,0.06)] sm:p-6 lg:col-span-4 lg:h-full lg:overflow-y-auto lg:pr-5">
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

              {/* Dynamic Karnataka Crop Dropdown + Searchable Grid (populated from all distinct Supabase commodities) */}
              <div className="space-y-2.5">
                <label
                  htmlFor="crop-select"
                  className="block text-xs font-semibold text-stone-600 sm:text-sm"
                >
                  {t.controls.cropDropdownLabel}
                </label>
                {commodities.length > 0 ? (
                  <>
                    <select
                      id="crop-select"
                      value={selectedCrop}
                      onChange={(e) => handleSelectCrop(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/85 px-3.5 py-2.5 text-sm font-bold text-[#111827] transition-colors focus:border-[#F59E0B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                    >
                      {commodities.map((commodity) => {
                        const display = getCropDisplay(commodity, locale);
                        return (
                          <option key={commodity} value={commodity}>
                            {display.name}
                          </option>
                        );
                      })}
                    </select>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-700" />
                      <input
                        type="search"
                        value={cropSearchQuery}
                        onChange={(e) => setCropSearchQuery(e.target.value)}
                        placeholder={t.controls.cropSearchPlaceholder}
                        className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/75 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                      />
                    </div>
                    {filteredCommodities.length > 0 ? (
                      <div className="grid max-h-[260px] grid-cols-2 gap-2.5 overflow-y-auto p-1">
                        {filteredCommodities.map((commodity) => {
                          const isActive = selectedCrop === commodity;
                          const display = getCropDisplay(commodity, locale);
                          const cropImage = getCropImage(commodity);

                          return (
                            <GlassShatterButton
                              key={commodity}
                              type="button"
                              onClick={() => handleSelectCrop(commodity)}
                              aria-pressed={isActive}
                              className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-2xl p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                                isActive
                                  ? "border-2 border-amber-500 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 font-bold text-amber-950 shadow-[0_8px_25px_rgba(245,158,11,0.28)]"
                                  : "border border-stone-200 bg-white text-slate-800 hover:bg-amber-50/60"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <div
                                  className={`relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border shadow-2xs ${
                                    isActive
                                      ? "border-amber-400 ring-2 ring-amber-300/60"
                                      : "border-stone-200 bg-stone-100"
                                  }`}
                                >
                                  <Image
                                    src={cropImage.src}
                                    alt={display.name}
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                  />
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
                        {t.controls.noMatchingCrops}
                      </p>
                    )}
                  </>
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
                    setSelectedDestinationMarket(null);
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
                        setSelectedDestinationMarket(null);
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rate-per-km"
                      className="mb-1 block text-xs font-semibold text-stone-700"
                    >
                      {locale === "kn" ? "ಸಾರಿಗೆ ವೆಚ್ಚ" : "Transport Cost"} ({t.controls.ratePerKmLabel})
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
                          setSelectedDestinationMarket(null);
                          setSaveStatus("idle");
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-6 pr-10 text-sm font-bold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-stone-500">
                        {t.controls.perKmSuffix}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="hamali-per-qtl"
                      className="mb-1 block text-xs font-semibold text-stone-700"
                    >
                      {locale === "kn" ? "ಹಮಾಲಿ" : "Hamali"} ({t.controls.hamaliLabel})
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
                          setSelectedDestinationMarket(null);
                          setSaveStatus("idle");
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-6 pr-10 text-sm font-bold text-[#111827] tabular-nums focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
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

            {/* Right Results Panel (8 cols, independently scrollable on desktop): Visual Comparison Chart + Ranked APMC Cards */}
            <div className="min-w-0 space-y-5 lg:col-span-8 lg:h-full lg:overflow-y-auto lg:pr-2">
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

                    <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
                      {visibleRankedMandis.map((mandi) => {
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

                  {/* Ranked APMC Cards (with dynamic Karnataka District filter) */}
                  <div className="flex flex-col justify-between gap-2 rounded-2xl border border-stone-200/80 bg-white/80 px-4 py-3 sm:flex-row sm:items-center">
                    <label
                      htmlFor="results-district-filter"
                      className="text-xs font-bold text-stone-700 sm:text-sm"
                    >
                      {t.controls.filterDistrictLabel} ({visibleRankedMandis.length}/{rankedMandis.length})
                    </label>
                    <select
                      id="results-district-filter"
                      value={selectedResultDistrict}
                      onChange={(e) => setSelectedResultDistrict(e.target.value)}
                      className="rounded-xl border border-stone-200 bg-[#F7F2EA]/80 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none sm:text-sm"
                    >
                      <option value="ALL">
                        {t.controls.allDistrictsOption} ({availableResultDistricts.length})
                      </option>
                      {availableResultDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {t.districts[dist] ?? dist}
                        </option>
                      ))}
                    </select>
                  </div>

                  <LayoutGroup>
                    <div className="space-y-4">
                      {visibleRankedMandis.map((mandi) => {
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
                            onClick={() => {
                              setFocusedMarket(mandi.market);
                              setSelectedDestinationMarket(
                                isFirst ? null : mandi.market
                              );
                            }}
                            className={`min-w-0 max-w-full cursor-pointer rounded-2xl border bg-white p-4 transition-all hover:shadow-md sm:p-5 ${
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

                                  <MarketVolatilityBadge
                                    minPrice={mandi.minPrice}
                                    maxPrice={mandi.maxPrice}
                                    modalPrice={mandi.modalPrice}
                                  />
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

                              {/* Clean Metrics (Stacked rows on mobile, 3-col grid on sm+) */}
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                                <div className="flex min-w-0 items-center justify-between rounded-xl border border-stone-200/80 bg-[#F7F2EA]/65 px-3.5 py-2.5 tabular-nums sm:block">
                                  <p className="text-[11px] font-medium text-stone-500">
                                    {t.results.modalPriceLabel}
                                  </p>
                                  <p className="mt-0 whitespace-nowrap text-sm font-bold text-[#111827] sm:mt-0.5 sm:text-base">
                                    {formatINR(mandi.modalPrice)}
                                    <span className="text-[11px] font-medium text-stone-500">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </p>
                                </div>

                                <div className="flex min-w-0 items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 tabular-nums sm:block">
                                  <p className="text-[11px] font-medium text-amber-900/80">
                                    {t.calculator.logisticsLabel}
                                  </p>
                                  <p className="mt-0 whitespace-nowrap text-sm font-bold text-[#D97706] sm:mt-0.5 sm:text-base">
                                    -{formatINR(mandi.deductionPerQtl)}
                                    <span className="text-[11px] font-medium">
                                      {t.results.perQtlUnit}
                                    </span>
                                  </p>
                                </div>

                                <div className="flex min-w-0 items-center justify-between rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2.5 tabular-nums sm:block">
                                  <p className="text-[11px] font-bold text-teal-900">
                                    {t.results.netProfitShort}
                                  </p>
                                  <div className="text-right sm:text-left">
                                    <p className="mt-0 whitespace-nowrap text-sm font-black text-[#0D9488] sm:mt-0.5 sm:text-base">
                                      {formatINR(mandi.netPerQtl)}
                                      <span className="text-[11px] font-semibold">
                                        {t.results.perQtlUnit}
                                      </span>
                                    </p>
                                    <p className="whitespace-nowrap text-[10px] font-bold text-stone-700">
                                      {formatINR(mandi.totalNet)}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Visible 7d vs 15d Trend Chart & Hold/Sell Decision Banner */}
                            <PriceTrendComparisonBar
                              crop={mandi.commodity}
                              marketName={mandi.market}
                              currentPrice={mandi.modalPrice}
                              trend={selectedCropTrend}
                              series={
                                marketTrendSeriesMap[mandi.market] ??
                                selectedCropTrendSeries
                              }
                              compact
                            />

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
                                      setSelectedDestinationMarket(null);
                                      setSaveStatus("idle");
                                      return;
                                    }
                                    const parsed = Number.parseFloat(raw);
                                    if (!Number.isNaN(parsed) && parsed >= 0) {
                                      setCustomDistances((prev) => ({
                                        ...prev,
                                        [mandi.market]: parsed,
                                      }));
                                      setSelectedDestinationMarket(null);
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
