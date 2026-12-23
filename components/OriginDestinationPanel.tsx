"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  LocateFixed,
  Lock,
  Loader2,
  LogIn,
  MapPin,
  Navigation,
  Printer,
  RotateCcw,
  Route,
  Search,
  Trophy,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { MarketVolatilityBadge } from "@/components/MarketVolatilityBadge";
import {
  PriceTrendComparisonBar,
  TargetPriceAlertCard,
} from "@/components/PriceTrendComparisonBar";
import {
  classifyCropPerishability,
  type PriceTrend7d15d,
  type PriceTrendSeries,
} from "@/lib/price-intelligence";
import { computeMarketVolatility } from "@/lib/volatility";
import {
  DEFAULT_ORIGIN_DISTRICT,
  DEFAULT_ORIGIN_TALUK,
  KARNATAKA_DISTRICTS,
  type KarnatakaDistrict,
  type KarnatakaTaluk,
} from "@/data/karnatakaLocations";
import {
  resolveApmcCoordinates,
  resolveOriginFromCoordinates,
  type OriginLocation,
} from "@/lib/distanceEngine";
import { formatINR } from "@/lib/i18n";
import type { RankedMandiResult } from "@/lib/mandi-data";
import { getSupabaseClient } from "@/lib/supabase";

interface OriginDestinationPanelProps {
  origin: OriginLocation;
  isAuthenticated: boolean;
  authPromptReason: "gps" | "voice" | null;
  onRequestAuthPrompt: (reason: "gps" | "voice") => void;
  onDismissAuthPrompt: () => void;
  gpsLocalityStatus: "idle" | "refining" | "resolved" | "saved" | "fallback";
  supabaseDistricts?: string[];
  onOriginChange: (nextOrigin: OriginLocation) => void;
  distanceEngine: "osrm" | "haversine-fallback";
  isCalculatingDistances: boolean;
  rankedMandis: RankedMandiResult[];
  quantityQtl: number;
  ratePerKm: number;
  hamaliPerQtl: number;
  extraGain: { amount: number; label: string };
  saveStatus: "idle" | "saving" | "saved" | "guest-prompt" | "error";
  saveError: string | null;
  onSaveCalculation: () => void;
  selectedDestinationMarket: string | null;
  onSelectDestinationMarket: (market: string | null) => void;
  todayIso: string;
  selectedCrop?: string;
  priceTrend?: PriceTrend7d15d | null;
  priceTrendSeries?: PriceTrendSeries | null;
}

export function OriginDestinationPanel({
  origin,
  isAuthenticated,
  authPromptReason,
  onRequestAuthPrompt,
  onDismissAuthPrompt,
  gpsLocalityStatus,
  supabaseDistricts = [],
  onOriginChange,
  distanceEngine,
  isCalculatingDistances,
  rankedMandis,
  quantityQtl,
  ratePerKm,
  hamaliPerQtl,
  extraGain,
  saveStatus,
  saveError,
  onSaveCalculation,
  selectedDestinationMarket,
  onSelectDestinationMarket,
  todayIso,
  selectedCrop = "",
  priceTrend = null,
  priceTrendSeries = null,
}: OriginDestinationPanelProps) {
  const { locale, t } = useLanguage();

  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    DEFAULT_ORIGIN_DISTRICT.id
  );
  const [selectedTalukId, setSelectedTalukId] = useState<string>(
    DEFAULT_ORIGIN_TALUK.id
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState<boolean>(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [gpsStatusMessage, setGpsStatusMessage] = useState<{
    type: "error" | "info";
    text: string;
  } | null>(null);

  const allDistrictOptions = useMemo(() => {
    const normalizeAlias = (raw: string) =>
      raw
        .trim()
        .toLowerCase()
        .replace(/^bangalore$/, "bengaluru urban")
        .replace(/^bengaluru$/, "bengaluru urban")
        .replace(/^bangalore rural$/, "bengaluru rural")
        .replace(/^bellary$/, "ballari")
        .replace(/^bagalkot$/, "bagalkote")
        .replace(/^chikkaballapur$/, "chikkaballapura")
        .replace(/^chamarajanagar$/, "chamarajanagara")
        .replace(/^davangere$/, "davanagere");

    const knownKeys = new Set(
      KARNATAKA_DISTRICTS.map((d) => d.nameEn.toLowerCase())
    );
    const extras: KarnatakaDistrict[] = [];
    for (const distName of supabaseDistricts) {
      const clean = distName.trim();
      if (!clean) continue;
      const alias = normalizeAlias(clean);
      if (knownKeys.has(clean.toLowerCase()) || knownKeys.has(alias)) continue;
      const coords = resolveApmcCoordinates(clean);
      if (!coords) continue;
      const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      knownKeys.add(clean.toLowerCase());
      extras.push({
        id: `sb-${slug}`,
        nameEn: clean,
        nameKn: t.districts[clean] ?? clean,
        taluks: [
          {
            id: `sb-${slug}-main`,
            nameEn: clean,
            nameKn: t.districts[clean] ?? clean,
            lat: coords.lat,
            lon: coords.lon,
          },
        ],
      });
    }
    return [...KARNATAKA_DISTRICTS, ...extras];
  }, [supabaseDistricts, t.districts]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDistricts = useMemo(() => {
    if (!normalizedQuery) return allDistrictOptions;
    return allDistrictOptions.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(normalizedQuery) ||
        d.nameKn.includes(normalizedQuery) ||
        d.taluks.some(
          (tk) =>
            tk.nameEn.toLowerCase().includes(normalizedQuery) ||
            tk.nameKn.includes(normalizedQuery)
        )
    );
  }, [allDistrictOptions, normalizedQuery]);

  const matchingQuickTaluks = useMemo(() => {
    if (!normalizedQuery) return [];
    const matches: Array<{
      district: KarnatakaDistrict;
      taluk: KarnatakaTaluk;
    }> = [];
    for (const d of allDistrictOptions) {
      const districtHit =
        d.nameEn.toLowerCase().includes(normalizedQuery) ||
        d.nameKn.includes(normalizedQuery);
      for (const tk of d.taluks) {
        if (
          districtHit ||
          tk.nameEn.toLowerCase().includes(normalizedQuery) ||
          tk.nameKn.includes(normalizedQuery)
        ) {
          matches.push({ district: d, taluk: tk });
        }
      }
    }
    return matches.slice(0, 6);
  }, [allDistrictOptions, normalizedQuery]);

  const derivedDistrict = useMemo(
    () =>
      origin.districtEn
        ? allDistrictOptions.find(
            (d) => d.nameEn.toLowerCase() === origin.districtEn?.toLowerCase()
          )
        : undefined,
    [allDistrictOptions, origin.districtEn]
  );

  const activeDistrict = useMemo(
    () =>
      derivedDistrict ??
      allDistrictOptions.find((d) => d.id === selectedDistrictId) ??
      DEFAULT_ORIGIN_DISTRICT,
    [allDistrictOptions, derivedDistrict, selectedDistrictId]
  );

  const activeTalukId = useMemo(() => {
    if (derivedDistrict) {
      const talukMatch = derivedDistrict.taluks.find((tk) =>
        origin.labelEn.toLowerCase().startsWith(tk.nameEn.toLowerCase())
      );
      if (talukMatch) return talukMatch.id;
    }
    return activeDistrict.taluks.some((tk) => tk.id === selectedTalukId)
      ? selectedTalukId
      : (activeDistrict.taluks[0]?.id ?? DEFAULT_ORIGIN_TALUK.id);
  }, [derivedDistrict, origin.labelEn, activeDistrict, selectedTalukId]);

  const applyDistrictTaluk = (
    district: KarnatakaDistrict,
    taluk: KarnatakaTaluk
  ) => {
    setSelectedDistrictId(district.id);
    setSelectedTalukId(taluk.id);
    setGpsStatusMessage(null);
    onOriginChange({
      labelEn: `${taluk.nameEn}, ${district.nameEn}`,
      labelKn: `${taluk.nameKn}, ${district.nameKn}`,
      districtEn: district.nameEn,
      districtKn: district.nameKn,
      lat: taluk.lat,
      lon: taluk.lon,
      source: "manual",
    });
  };

  const handleDistrictSelect = (districtId: string) => {
    const district =
      allDistrictOptions.find((d) => d.id === districtId) ??
      DEFAULT_ORIGIN_DISTRICT;
    const firstTaluk = district.taluks[0];
    if (firstTaluk) {
      applyDistrictTaluk(district, firstTaluk);
    }
  };

  const handleTalukSelect = (talukId: string) => {
    const taluk =
      activeDistrict.taluks.find((tk) => tk.id === talukId) ??
      activeDistrict.taluks[0];
    if (taluk) {
      applyDistrictTaluk(activeDistrict, taluk);
    }
  };

  const handleGoogleSignInFromGps = async () => {
    setGoogleAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setGoogleAuthError(t.auth.missingSupabaseError);
      return;
    }

    setIsGoogleRedirecting(true);
    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("kisanbhav_demo_mode");
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/`
              : undefined,
        },
      });
      if (error) {
        setGoogleAuthError(error.message);
        setIsGoogleRedirecting(false);
      }
    } catch (err) {
      setGoogleAuthError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
      setIsGoogleRedirecting(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setGpsStatusMessage(null);
    setGoogleAuthError(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      onRequestAuthPrompt("gps");
      return;
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || !isAuthenticated) {
      onRequestAuthPrompt("gps");
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatusMessage({
        type: "error",
        text: t.routing.gpsUnsupportedError,
      });
      return;
    }

    setIsLocatingGps(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const resolved = resolveOriginFromCoordinates(lat, lon);
        setIsLocatingGps(false);
        setGpsStatusMessage(null);
        onOriginChange(resolved);
      },
      (err) => {
        setIsLocatingGps(false);
        let text = t.routing.gpsUnavailableError;
        if (err.code === err.PERMISSION_DENIED) {
          text = t.routing.gpsPermissionDeniedError;
        } else if (err.code === err.TIMEOUT) {
          text = t.routing.gpsTimeoutError;
        }
        setGpsStatusMessage({ type: "error", text });
      },
      {
        enableHighAccuracy: false,
        timeout: 3000,
        maximumAge: 600000,
      }
    );
  };

  const optimalMandi = rankedMandis[0] ?? null;
  const activeDestination =
    (selectedDestinationMarket
      ? rankedMandis.find((m) => m.market === selectedDestinationMarket)
      : null) ?? optimalMandi;
  const isAutoSelected = Boolean(
    optimalMandi &&
      activeDestination &&
      (!selectedDestinationMarket ||
        activeDestination.market === optimalMandi.market)
  );
  const topThreeMandis = rankedMandis.slice(0, 3);
  const diffFromOptimal =
    optimalMandi && activeDestination
      ? Math.max(0, optimalMandi.totalNet - activeDestination.totalNet)
      : 0;
  const isDestToday = Boolean(
    todayIso && activeDestination && activeDestination.arrivalDate === todayIso
  );

  // Real live math: Extra Distance vs Extra Profit decision pill
  const distanceProfitDecision = useMemo(() => {
    if (!optimalMandi || !activeDestination || rankedMandis.length < 2) {
      return null;
    }

    const validMandis = rankedMandis.filter(
      (m) => Number.isFinite(m.distanceKm) && Number.isFinite(m.totalNet)
    );
    if (validMandis.length < 2) return null;

    const nearestMandi = validMandis.reduce((closest, candidate) =>
      candidate.distanceKm < closest.distanceKm ? candidate : closest
    );

    const comparedMandi = activeDestination;

    // Case A: Comparing a farther selected/#1 mandi against the nearest mandi
    if (comparedMandi.market !== nearestMandi.market) {
      const diffProfit = Math.round(
        comparedMandi.totalNet - nearestMandi.totalNet
      );
      const diffKm = Math.round(
        comparedMandi.distanceKm - nearestMandi.distanceKm
      );
      if (diffKm > 0 && diffProfit > 0) {
        return {
          kind: "worth-it" as const,
          text: t.routing.extraProfitWorthIt(formatINR(diffProfit), diffKm),
        };
      }
      if (diffKm > 0 && diffProfit < 0) {
        return {
          kind: "stay-closer" as const,
          text: t.routing.nearestSavesFuel(formatINR(Math.abs(diffProfit))),
        };
      }
    }

    // Case B: Optimal mandi IS already nearest — compare against the #2 runner-up if farther
    const runnerUp = validMandis.find((m) => m.market !== optimalMandi.market);
    if (
      runnerUp &&
      runnerUp.distanceKm > optimalMandi.distanceKm &&
      optimalMandi.totalNet > runnerUp.totalNet
    ) {
      const savedAmount = Math.round(optimalMandi.totalNet - runnerUp.totalNet);
      if (savedAmount > 0) {
        return {
          kind: "stay-closer" as const,
          text: t.routing.nearestSavesFuel(formatINR(savedAmount)),
        };
      }
    }

    return null;
  }, [activeDestination, optimalMandi, rankedMandis, t.routing]);

  // Real live WhatsApp deep link (`wa.me`) built directly from calculated state
  const whatsAppShareUrl = useMemo(() => {
    if (!activeDestination) return "";
    const marketName =
      t.markets[activeDestination.market] ?? activeDestination.market;
    const cropLabel = activeDestination.commodity || selectedCrop || "Crop";
    const originLabel = locale === "kn" ? origin.labelKn : origin.labelEn;
    const volatility = computeMarketVolatility(
      activeDestination.minPrice,
      activeDestination.maxPrice,
      activeDestination.modalPrice
    );
    const volatilityText = volatility
      ? `${
          volatility.level === "low"
            ? t.results.volatilityLow
            : volatility.level === "medium"
              ? t.results.volatilityMedium
              : t.results.volatilityHigh
        } (${Math.round(volatility.spreadPct)}%)`
      : null;

    const lines =
      locale === "kn"
        ? [
            `🌾 *ಕಿಸಾನ್‌ಭಾವ್ ಮಂಡಿ ಲಾಭ ಸ್ಲಿಪ್*`,
            `ಬೆಳೆ: ${cropLabel}`,
            `ಪ್ರಮಾಣ: ${quantityQtl} ${t.controls.qtlUnit}`,
            `ಮೂಲ: ${originLabel}`,
            `🏆 ಉತ್ತಮ ಮಂಡಿ: ${marketName} (${activeDestination.distanceKm} ${t.results.kmUnit})`,
            `ಸಾಗಣೆ + ಹಮಾಲಿ ವೆಚ್ಚ: -${formatINR(activeDestination.totalDeductions)}`,
            `✅ ಕೈಗೆ ಸಿಗುವ ನಿವ್ವಳ ಲಾಭ: ${formatINR(activeDestination.totalNet)} (${formatINR(activeDestination.netPerQtl)}${t.results.perQtlUnit})`,
            volatilityText ? `ದರ ಏರಿಳಿತ: ${volatilityText}` : "",
            `ದರ ದಿನಾಂಕ: ${activeDestination.arrivalDate}`,
            `https://kishanbhav.online`,
          ]
        : [
            `🌾 *KisanBhav APMC Profit Slip*`,
            `Crop: ${cropLabel}`,
            `Quantity: ${quantityQtl} ${t.controls.qtlUnit}`,
            `From: ${originLabel}`,
            `🏆 Winning Mandi: ${marketName} (${activeDestination.distanceKm} ${t.results.kmUnit})`,
            `Transport + Hamali deducted: -${formatINR(activeDestination.totalDeductions)}`,
            `✅ Net Take-Home Profit: ${formatINR(activeDestination.totalNet)} (${formatINR(activeDestination.netPerQtl)}${t.results.perQtlUnit})`,
            volatilityText ? `Volatility: ${volatilityText}` : "",
            `Rate Date: ${activeDestination.arrivalDate}`,
            `https://kishanbhav.online`,
          ];

    return `https://wa.me/?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
  }, [activeDestination, locale, origin.labelEn, origin.labelKn, quantityQtl, selectedCrop, t]);

  const activePerishability = activeDestination
    ? classifyCropPerishability(activeDestination.commodity || selectedCrop)
    : "medium";
  const activePerishabilityLabel =
    activePerishability === "high"
      ? t.routing.perishabilityHigh
      : activePerishability === "low"
        ? t.routing.perishabilityLow
        : t.routing.perishabilityMedium;
  const activeVolatility = activeDestination
    ? computeMarketVolatility(
        activeDestination.minPrice,
        activeDestination.maxPrice,
        activeDestination.modalPrice
      )
    : null;

  return (
    <div className="mb-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
      {/* LEFT ROW 1: ORIGIN CARD ("From / ಮೂಲ ಸ್ಥಳ") */}
      <motion.section
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="order-1 flex min-w-0 flex-col rounded-3xl border border-amber-300/60 bg-white/90 p-4 shadow-[0_18px_45px_rgba(17,24,39,0.07)] backdrop-blur-xl sm:p-6 lg:col-span-5 lg:col-start-1 lg:row-start-1"
      >
        <div className="space-y-4">
          {/* Header & Source Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-100/80 px-3 py-1 text-xs font-extrabold text-amber-950">
              <MapPin className="h-3.5 w-3.5 text-amber-700" />
              <span>{t.routing.fromBadge}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#F7F2EA] px-2.5 py-1 text-[11px] font-bold text-stone-700">
              {origin.source === "gps" ? (
                <>
                  <Navigation className="h-3 w-3 text-teal-600" />
                  <span>{t.routing.gpsSourceTag}</span>
                </>
              ) : (
                <span>{t.routing.manualSourceTag}</span>
              )}
            </span>
          </div>

          {/* Active Origin Summary Pill */}
          <div className="rounded-2xl border border-stone-200/90 bg-[#FBF8F1] px-4 py-3">
            <p className="text-[11px] font-semibold text-stone-500">
              {t.routing.fromTitle}
            </p>
            <p className="mt-0.5 text-base font-extrabold text-slate-900 sm:text-lg">
              {locale === "kn" ? origin.labelKn : origin.labelEn}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-stone-500 tabular-nums">
              {origin.lat.toFixed(4)}° N, {origin.lon.toFixed(4)}° E
            </p>
          </div>

          {/* GPS Button */}
          <GlassShatterButton
            type="button"
            disabled={isLocatingGps}
            onClick={handleUseCurrentLocation}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm"
          >
            {isLocatingGps ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-amber-950" />
                <span>{t.routing.gpsLocating}</span>
              </>
            ) : (
              <>
                <LocateFixed className="h-4 w-4 text-amber-950" />
                <span>{t.routing.gpsButton}</span>
              </>
            )}
          </GlassShatterButton>

          {/* Google Sign-In Required Modal Gate (shared for GPS & Voice Readout) */}
          <AnimatePresence>
            {authPromptReason && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="gps-auth-modal-title"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={onDismissAuthPrompt}
                  className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
                />

                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border-2 border-amber-300/85 bg-[#FFFDF8] p-5 text-slate-900 shadow-[0_28px_70px_rgba(17,24,39,0.28)] sm:p-7"
                >
                  <button
                    type="button"
                    onClick={onDismissAuthPrompt}
                    aria-label="Close sign-in prompt"
                    className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-900"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-100 to-orange-100 text-amber-800 shadow-sm">
                      {authPromptReason === "voice" ? (
                        <Volume2 className="h-7 w-7" />
                      ) : (
                        <LocateFixed className="h-7 w-7" />
                      )}
                    </div>

                    <h3
                      id="gps-auth-modal-title"
                      className="mt-4 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl"
                    >
                      {authPromptReason === "voice"
                        ? t.routing.voiceSignInRequiredTitle
                        : t.routing.gpsSignInRequiredTitle}
                    </h3>

                    <p className="mt-2 text-xs font-medium leading-relaxed text-stone-700 sm:text-sm">
                      {authPromptReason === "voice"
                        ? t.routing.voiceSignInRequiredBody
                        : t.routing.gpsSignInRequiredBody}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-stone-500">
                      {authPromptReason === "voice"
                        ? locale === "kn"
                          ? "Sign in with Google to unlock personalized voice updates."
                          : "ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಧ್ವನಿ ಮಾಹಿತಿ ಪಡೆಯಲು ದಯವಿಟ್ಟು Google ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ."
                        : locale === "kn"
                          ? "Please sign in with Google to detect and save your location."
                          : "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಪತ್ತೆಹಚ್ಚಲು ಮತ್ತು ಉಳಿಸಲು ದಯವಿಟ್ಟು Google ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ."}
                    </p>
                  </div>

                  {googleAuthError && (
                    <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                      {googleAuthError}
                    </p>
                  )}

                  <div className="mt-5 space-y-2.5">
                    <GlassShatterButton
                      type="button"
                      disabled={isGoogleRedirecting}
                      onClick={handleGoogleSignInFromGps}
                      className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-300/80 bg-white px-5 py-3.5 text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:scale-[1.01] hover:bg-amber-50/70 disabled:cursor-not-allowed disabled:opacity-65 sm:text-sm"
                    >
                      {isGoogleRedirecting ? (
                        <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
                      ) : (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="h-4 w-4 shrink-0"
                        >
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.98-2.19-6.96-5.13H1.04v3.14C3.05 21.14 7.21 24 12 24Z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.04 14.02A7.18 7.18 0 0 1 4.66 12c0-.7.13-1.38.38-2.02V6.84H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.16l4-3.14Z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.86 1.04 6.84l4 3.14C6.02 6.94 8.76 4.75 12 4.75Z"
                          />
                        </svg>
                      )}
                      <span>{t.routing.gpsGoogleSignInCta}</span>
                    </GlassShatterButton>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* GPS / Nominatim Status Alert */}
          {gpsStatusMessage ? (
            <div
              role="alert"
              className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                gpsStatusMessage.type === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{gpsStatusMessage.text}</span>
            </div>
          ) : origin.source === "gps" && gpsLocalityStatus === "refining" ? (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-xs font-semibold text-amber-900">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-700" />
              <span>{t.routing.gpsRefiningNote}</span>
            </div>
          ) : origin.source === "gps" && gpsLocalityStatus === "resolved" ? (
            <div className="flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/90 px-3.5 py-2 text-xs font-semibold text-teal-900">
              <Navigation className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span>{t.routing.gpsNominatimSuccessNote}</span>
            </div>
          ) : origin.source === "gps" && gpsLocalityStatus === "saved" ? (
            <div className="flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/90 px-3.5 py-2 text-xs font-semibold text-teal-900">
              <Navigation className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span>{t.routing.gpsSavedInProfileNote}</span>
            </div>
          ) : null}

          {/* Searchable Bilingual District -> Taluk Manual Selector */}
          <div className="space-y-2.5 border-t border-stone-200/80 pt-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-700" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.routing.searchPlaceholder}
                className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/75 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 sm:text-sm"
              />
            </div>

            {normalizedQuery && matchingQuickTaluks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {matchingQuickTaluks.map(({ district, taluk }) => (
                  <button
                    key={`${district.id}-${taluk.id}`}
                    type="button"
                    onClick={() => {
                      applyDistrictTaluk(district, taluk);
                      setSearchQuery("");
                    }}
                    className="cursor-pointer rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-950 transition-colors hover:bg-amber-200"
                  >
                    {locale === "kn"
                      ? `${taluk.nameKn} (${district.nameKn})`
                      : `${taluk.nameEn} (${district.nameEn})`}
                  </button>
                ))}
              </div>
            )}

            {normalizedQuery && matchingQuickTaluks.length === 0 && (
              <p className="text-[11px] font-medium text-stone-500">
                {t.routing.noSearchMatches}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="origin-district"
                  className="mb-1 block text-[11px] font-semibold text-stone-600"
                >
                  {t.routing.districtLabel}
                </label>
                <select
                  id="origin-district"
                  value={activeDistrict.id}
                  onChange={(e) => handleDistrictSelect(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 px-3 py-2 text-xs font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none sm:text-sm"
                >
                  {(filteredDistricts.length > 0
                    ? filteredDistricts
                    : allDistrictOptions
                  ).map((d) => (
                    <option key={d.id} value={d.id}>
                      {locale === "kn" ? d.nameKn : d.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="origin-taluk"
                  className="mb-1 block text-[11px] font-semibold text-stone-600"
                >
                  {t.routing.talukLabel}
                </label>
                <select
                  id="origin-taluk"
                  value={activeTalukId}
                  onChange={(e) => handleTalukSelect(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 px-3 py-2 text-xs font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none sm:text-sm"
                >
                  {activeDistrict.taluks.map((tk) => (
                    <option key={tk.id} value={tk.id}>
                      {locale === "kn" ? tk.nameKn : tk.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Auto-Locked Highest-Profit Destination Summary Row */}
          {activeDestination && (
            <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-[#FFFDF7] to-teal-50/70 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="text-[11px] font-bold text-stone-600">
                  {t.routing.leftDestinationLabel}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                  <Lock className="h-2.5 w-2.5 text-amber-700" />
                  <span>
                    {isAutoSelected
                      ? t.routing.leftDestinationAutoTag
                      : t.routing.rankSelectedBadge(activeDestination.rank)}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-xs font-extrabold text-slate-900 sm:text-sm">
                {t.markets[activeDestination.market] ?? activeDestination.market}{" "}
                •{" "}
                <span className="tabular-nums">
                  {activeDestination.distanceKm} {t.results.kmUnit}
                </span>{" "}
                •{" "}
                <span className="text-teal-800">
                  #{activeDestination.rank}{" "}
                  {isAutoSelected
                    ? t.routing.leftDestinationProfitTag
                    : t.results.netProfitShort}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Distance Engine Telemetry Footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-200/80 pt-3 text-[11px] font-semibold text-stone-600">
          {isCalculatingDistances ? (
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{t.routing.calculatingDistances}</span>
            </span>
          ) : distanceEngine === "osrm" ? (
            <span className="inline-flex items-center gap-1.5 text-teal-800">
              <Route className="h-3.5 w-3.5 text-teal-600" />
              <span>{t.routing.osrmActiveLabel}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <WifiOff className="h-3.5 w-3.5 text-amber-600" />
              <span>{t.routing.haversineFallbackLabel}</span>
            </span>
          )}
        </div>
      </motion.section>

      {/* RIGHT: AUTO-LOCKED DESTINATION CARD ("To: #1 Most Profitable APMC") */}
      <motion.section
        layout
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="order-2 flex min-w-0 flex-col justify-between rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF7] to-teal-50/75 p-4 text-slate-900 shadow-xl sm:p-6 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1"
      >
        {activeDestination ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeDestination.market}-${activeDestination.distanceKm}-${activeDestination.totalNet}`}
              initial={{ opacity: 0.5, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0.5, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex h-full flex-col justify-between gap-4"
            >
              {/* Top Badges + Market Title */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-3.5 py-1 text-xs font-extrabold text-slate-950 shadow-sm">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>
                      {isAutoSelected
                        ? t.routing.toBadge
                        : t.routing.rankSelectedBadge(activeDestination.rank)}
                    </span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAutoSelected ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/15 px-3 py-1 text-[11px] font-extrabold text-teal-900">
                        <Lock className="h-3 w-3" />
                        <span>{t.routing.autoLockedTag}</span>
                      </span>
                    ) : (
                      <>
                        {optimalMandi && diffFromOptimal > 0 && (
                          <span className="inline-flex items-center rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-extrabold text-amber-900 tabular-nums shadow-2xs">
                            {t.routing.diffVsBestLabel(
                              formatINR(diffFromOptimal),
                              t.markets[optimalMandi.market] ??
                                optimalMandi.market
                            )}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectDestinationMarket(null)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400 bg-white px-3 py-1 text-[11px] font-extrabold text-amber-950 shadow-2xs transition-colors hover:bg-amber-100"
                        >
                          <RotateCcw className="h-3 w-3 text-amber-700" />
                          <span>{t.routing.resetToOptimalButton}</span>
                        </button>
                      </>
                    )}

                    {extraGain.amount > 0 && isAutoSelected && (
                      <span className="inline-flex items-center rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-extrabold text-amber-900 tabular-nums shadow-2xs">
                        {t.calculator.extraProfitCallout(
                          formatINR(extraGain.amount)
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Route Header: Origin -> Destination */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-stone-600">
                      <span>
                        {locale === "kn" ? origin.labelKn : origin.labelEn}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-600" />
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-950 tabular-nums">
                        {activeDestination.distanceKm} {t.results.kmUnit}
                      </span>
                      {activeDestination.isCustomDistance && (
                        <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                          {t.routing.customDistanceBadge}
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                          isDestToday
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-amber-300 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {isDestToday
                          ? t.results.updatedTodayBadge
                          : t.results.ratesAsOfBadge(
                              activeDestination.arrivalDate
                            )}
                      </span>
                      <MarketVolatilityBadge
                        minPrice={activeDestination.minPrice}
                        maxPrice={activeDestination.maxPrice}
                        modalPrice={activeDestination.modalPrice}
                      />
                    </div>
                    <h3 className="mt-1 break-words text-xl font-black tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
                      {t.markets[activeDestination.market] ??
                        activeDestination.market}
                    </h3>
                    {distanceProfitDecision && (
                      <div className="mt-2">
                        <span
                          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold leading-snug tabular-nums sm:text-xs ${
                            distanceProfitDecision.kind === "worth-it"
                              ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                              : "border-amber-400 bg-amber-100/90 text-amber-950"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              distanceProfitDecision.kind === "worth-it"
                                ? "bg-emerald-600"
                                : "bg-amber-600"
                            }`}
                          />
                          <span>{distanceProfitDecision.text}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Giant Net Take-Home Profit Box */}
                  <div className="shrink-0 rounded-2xl border border-amber-300 bg-white/95 px-4 py-3 text-left shadow-sm sm:px-5 sm:text-right">
                    <span className="block text-[11px] font-bold text-stone-600">
                      {t.routing.netTakeHomeLabel} ({quantityQtl}{" "}
                      {t.controls.qtlUnit})
                    </span>
                    <span className="block whitespace-nowrap text-xl font-black text-amber-700 tabular-nums sm:text-2xl lg:text-3xl">
                      {formatINR(activeDestination.totalNet)}
                    </span>
                    <span className="block whitespace-nowrap text-xs font-extrabold text-teal-700 tabular-nums">
                      {formatINR(activeDestination.netPerQtl)}
                      {t.results.perQtlUnit}
                    </span>
                  </div>
                </div>

                {/* 4-Card Exact Formula Breakdown */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
                  <div className="min-w-0 rounded-2xl border border-stone-200 bg-white/90 px-3 py-2.5 tabular-nums">
                    <p className="truncate text-[11px] font-semibold text-stone-500">
                      {t.routing.grossRevenueLabel}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap text-sm font-extrabold text-slate-900">
                      {formatINR(activeDestination.grossRevenue)}
                    </p>
                    <p className="whitespace-nowrap text-[10px] font-medium text-stone-500">
                      {formatINR(activeDestination.modalPrice)} × {quantityQtl}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 tabular-nums">
                    <p className="truncate text-[11px] font-semibold text-amber-900/80">
                      {t.routing.transportDeductionLabel}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap text-sm font-extrabold text-amber-800">
                      -{formatINR(activeDestination.transportTotal)}
                    </p>
                    <p className="whitespace-nowrap text-[10px] font-medium text-amber-900/70">
                      {activeDestination.distanceKm} {t.results.kmUnit} × ₹
                      {ratePerKm}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 tabular-nums">
                    <p className="truncate text-[11px] font-semibold text-amber-900/80">
                      {t.routing.hamaliDeductionLabel}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap text-sm font-extrabold text-amber-800">
                      -{formatINR(activeDestination.hamaliTotal)}
                    </p>
                    <p className="whitespace-nowrap text-[10px] font-medium text-amber-900/70">
                      {quantityQtl} × ₹{hamaliPerQtl}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-teal-200 bg-teal-50/85 px-3 py-2.5 tabular-nums">
                    <p className="truncate text-[11px] font-bold text-teal-900">
                      {t.results.netProfitShort}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap text-sm font-black text-teal-800">
                      {formatINR(activeDestination.totalNet)}
                    </p>
                    <p className="whitespace-nowrap text-[10px] font-bold text-teal-700">
                      {formatINR(activeDestination.netPerQtl)}
                      {t.results.perQtlUnit}
                    </p>
                  </div>
                </div>

                {/* 7d vs 15d Average Price Trend Chart & Hold/Sell Decision Banner */}
                <PriceTrendComparisonBar
                  crop={activeDestination.commodity || selectedCrop}
                  marketName={activeDestination.market}
                  currentPrice={activeDestination.modalPrice}
                  trend={priceTrend}
                  series={priceTrendSeries}
                  hideTargetAlert
                />
              </div>

              {/* Interactive Top 3 Mandis (#1, #2, #3 clickable to inspect) */}
              {topThreeMandis.length > 0 && (
                <div className="border-t border-amber-200/80 pt-3.5">
                  <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-stone-600">
                    {t.routing.runnerUpsTitle}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {topThreeMandis.map((mandi) => {
                      const isCardActive =
                        mandi.market === activeDestination.market;
                      const isBest =
                        optimalMandi && mandi.market === optimalMandi.market;
                      const diffFromBest = optimalMandi
                        ? optimalMandi.totalNet - mandi.totalNet
                        : 0;
                      return (
                        <button
                          key={mandi.market}
                          type="button"
                          aria-pressed={isCardActive}
                          onClick={() =>
                            onSelectDestinationMarket(
                              isBest ? null : mandi.market
                            )
                          }
                          className={`flex min-h-[44px] min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-all ${
                            isCardActive
                              ? "border-2 border-amber-500 bg-amber-50/90 ring-2 ring-amber-400/35 shadow-sm"
                              : "border border-stone-200 bg-white/90 hover:border-amber-300 hover:bg-amber-50/60"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  isCardActive
                                    ? "bg-amber-500 text-slate-950"
                                    : "bg-stone-200 text-slate-800"
                                }`}
                              >
                                #{mandi.rank}
                              </span>
                              <span className="truncate text-xs font-bold text-slate-900">
                                {t.markets[mandi.market] ?? mandi.market}
                              </span>
                            </div>
                            <p className="mt-0.5 whitespace-nowrap text-[10px] font-semibold text-stone-500 tabular-nums">
                              {mandi.distanceKm} {t.results.kmUnit} •{" "}
                              {formatINR(mandi.netPerQtl)}
                              {t.results.perQtlUnit}
                            </p>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <p className="whitespace-nowrap text-xs font-extrabold text-teal-800">
                              {formatINR(mandi.totalNet)}
                            </p>
                            {diffFromBest > 0 ? (
                              <p className="whitespace-nowrap text-[10px] font-bold text-amber-700">
                                -{formatINR(diffFromBest)}
                              </p>
                            ) : (
                              <p className="whitespace-nowrap text-[10px] font-extrabold text-emerald-700">
                                {isCardActive
                                  ? t.controls.activeBadge
                                  : t.results.bestChoiceTag}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm font-medium text-stone-600">
            {t.results.emptyState}
          </div>
        )}
      </motion.section>

      {/* LEFT ROW 2 (3rd on mobile/tablet): Target Price Alert + Quick Actions — balances both columns with zero dead whitespace */}
      {activeDestination && (
        <div className="order-3 flex min-w-0 flex-col gap-5 lg:sticky lg:top-20 lg:col-span-5 lg:col-start-1 lg:row-start-2">
          <TargetPriceAlertCard
            crop={activeDestination.commodity || selectedCrop}
            variant="card"
          />

          <div className="no-print rounded-3xl border border-stone-200/90 bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.06)] sm:p-5">
            <p className="mb-3 text-xs font-extrabold text-stone-700">
              {locale === "kn"
                ? "ಲೆಕ್ಕ ಉಳಿಸಿ & ಹಂಚಿಕೊಳ್ಳಿ"
                : "Save & Share Slip"}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2">
              <GlassShatterButton
                type="button"
                disabled={saveStatus === "saving"}
                onClick={onSaveCalculation}
                className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm xl:col-span-2 ${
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

              {/* Real One-Tap WhatsApp Profit Slip (`wa.me` deep link) */}
              {whatsAppShareUrl && (
                <a
                  href={whatsAppShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-[#16A34A] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#15803D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:text-sm"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0 fill-current"
                  >
                    <path d="M12.04 2a9.93 9.93 0 0 0-8.5 15.05L2 22l5.1-1.34A9.93 9.93 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.41 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.14-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.5-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.66.78 1.95.92.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
                  </svg>
                  <span className="whitespace-nowrap">
                    {t.routing.shareWhatsAppButton}
                  </span>
                </a>
              )}

              {/* Real One-Tap Printable / PDF Mandi Slip */}
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.print();
                  }
                }}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:border-amber-400 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:text-sm"
              >
                <Printer className="h-4 w-4 shrink-0 text-amber-800" />
                <span className="whitespace-nowrap">
                  {t.routing.printSlipButton}
                </span>
              </button>
            </div>

            {saveStatus === "guest-prompt" && (
              <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
                <span>{t.saved.guestPrompt}</span>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-200 px-2.5 py-1 font-extrabold text-amber-950 transition-colors hover:bg-amber-300"
                >
                  <LogIn className="h-3 w-3" />
                  <span>{t.saved.guestSignInLink}</span>
                </Link>
              </div>
            )}

            {saveStatus === "error" && saveError && (
              <p className="mt-2 text-xs font-semibold text-red-700">
                {saveError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Crisp Print-Only Single-Page PDF Mandi Slip (`@media print`) */}
      {activeDestination && (
        <section
          aria-hidden="true"
          className="kisanbhav-print-slip font-sans text-slate-900"
        >
          <div className="border-b-2 border-amber-500 pb-3">
            <h1 className="text-2xl font-black text-[#1B5E20]">
              {t.routing.printSlipTitle}
            </h1>
            <p className="mt-1 text-xs font-semibold text-stone-600">
              {t.results.arrivalDateLabel} {activeDestination.arrivalDate} •{" "}
              {locale === "kn" ? origin.labelKn : origin.labelEn} →{" "}
              {t.markets[activeDestination.market] ?? activeDestination.market} •{" "}
              kishanbhav.online
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-stone-300 p-3">
              <p className="text-xs font-semibold text-stone-500">
                Crop / ಬೆಳೆ
              </p>
              <p className="mt-0.5 text-base font-extrabold">
                {activeDestination.commodity || selectedCrop} ({quantityQtl}{" "}
                {t.controls.qtlUnit})
              </p>
            </div>
            <div className="rounded-lg border border-stone-300 p-3">
              <p className="text-xs font-semibold text-stone-500">
                {t.routing.perishabilityLabel} &amp; {t.results.volatilityLabel}
              </p>
              <p className="mt-0.5 text-sm font-bold">
                {activePerishabilityLabel}
                {activeVolatility
                  ? ` • ${
                      activeVolatility.level === "low"
                        ? t.results.volatilityLow
                        : activeVolatility.level === "medium"
                          ? t.results.volatilityMedium
                          : t.results.volatilityHigh
                    } (${Math.round(activeVolatility.spreadPct)}%)`
                  : ""}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border-2 border-amber-500 bg-amber-50/40 p-4">
            <p className="text-xs font-bold uppercase text-amber-900">
              #1 {t.routing.toBadge}
            </p>
            <h2 className="mt-0.5 text-xl font-black">
              {t.markets[activeDestination.market] ?? activeDestination.market}{" "}
              ({activeDestination.distanceKm} {t.results.kmUnit})
            </h2>
            <div className="mt-3 grid grid-cols-4 gap-2 text-xs tabular-nums">
              <div className="rounded border border-stone-300 bg-white p-2">
                <p className="text-stone-500">{t.routing.grossRevenueLabel}</p>
                <p className="font-extrabold">
                  {formatINR(activeDestination.grossRevenue)}
                </p>
              </div>
              <div className="rounded border border-stone-300 bg-white p-2">
                <p className="text-stone-500">
                  {t.routing.transportDeductionLabel}
                </p>
                <p className="font-extrabold">
                  -{formatINR(activeDestination.transportTotal)}
                </p>
              </div>
              <div className="rounded border border-stone-300 bg-white p-2">
                <p className="text-stone-500">
                  {t.routing.hamaliDeductionLabel}
                </p>
                <p className="font-extrabold">
                  -{formatINR(activeDestination.hamaliTotal)}
                </p>
              </div>
              <div className="rounded border border-emerald-500 bg-emerald-50 p-2">
                <p className="font-bold text-emerald-900">
                  {t.routing.netTakeHomeLabel}
                </p>
                <p className="text-base font-black text-emerald-900">
                  {formatINR(activeDestination.totalNet)}
                </p>
              </div>
            </div>
          </div>

          {rankedMandis.length > 0 && (
            <table className="mt-5 w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b-2 border-stone-400 bg-stone-100">
                  <th className="p-2">#</th>
                  <th className="p-2">APMC Market</th>
                  <th className="p-2 text-right">{t.results.distanceLabel}</th>
                  <th className="p-2 text-right">{t.results.modalPriceLabel}</th>
                  <th className="p-2 text-right">{t.results.netProfitShort}</th>
                  <th className="p-2 text-right">
                    {t.results.totalNetProfitLabel}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rankedMandis.slice(0, 5).map((m) => (
                  <tr key={`print-${m.market}`} className="border-b border-stone-200">
                    <td className="p-2 font-bold">#{m.rank}</td>
                    <td className="p-2 font-bold">
                      {t.markets[m.market] ?? m.market}
                    </td>
                    <td className="p-2 text-right">
                      {m.distanceKm} {t.results.kmUnit}
                    </td>
                    <td className="p-2 text-right">
                      {formatINR(m.modalPrice)}
                      {t.results.perQtlUnit}
                    </td>
                    <td className="p-2 text-right font-bold">
                      {formatINR(m.netPerQtl)}
                      {t.results.perQtlUnit}
                    </td>
                    <td className="p-2 text-right font-black">
                      {formatINR(m.totalNet)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p className="mt-6 border-t border-stone-300 pt-2 text-center text-[10px] text-stone-500">
            {t.footer.builtFor} • {t.footer.sourceNote} • https://kishanbhav.online
          </p>
        </section>
      )}
    </div>
  );
}
