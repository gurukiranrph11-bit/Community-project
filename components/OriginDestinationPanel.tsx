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
import { PriceTrendComparisonBar } from "@/components/PriceTrendComparisonBar";
import type { PriceTrend7d15d } from "@/lib/price-intelligence";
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

  return (
    <div className="mb-8 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
      {/* LEFT: ORIGIN CARD ("From / ಮೂಲ ಸ್ಥಳ") */}
      <motion.section
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex min-w-0 flex-col justify-between rounded-3xl border border-amber-300/60 bg-white/90 p-4 shadow-[0_18px_45px_rgba(17,24,39,0.07)] backdrop-blur-xl sm:p-6 lg:col-span-5"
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
        className="flex min-w-0 flex-col justify-between rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF7] to-teal-50/75 p-4 text-slate-900 shadow-xl sm:p-6 lg:col-span-7"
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

                {/* Compact 7d vs 15d Average Comparison & High-Perishability Spoilage Guard */}
                <PriceTrendComparisonBar
                  crop={activeDestination.commodity || selectedCrop}
                  trend={priceTrend}
                />
              </div>

              {/* Save Action + Interactive Top 3 Mandis (#1, #2, #3 clickable to inspect) */}
              <div className="space-y-3 border-t border-amber-200/80 pt-3.5">
                {topThreeMandis.length > 0 && (
                  <div>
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

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <GlassShatterButton
                    type="button"
                    disabled={saveStatus === "saving"}
                    onClick={onSaveCalculation}
                    className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto sm:text-sm ${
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
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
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
          </AnimatePresence>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm font-medium text-stone-600">
            {t.results.emptyState}
          </div>
        )}
      </motion.section>
    </div>
  );
}
