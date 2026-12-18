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
  Route,
  Search,
  Trophy,
  WifiOff,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import {
  DEFAULT_ORIGIN_DISTRICT,
  DEFAULT_ORIGIN_TALUK,
  KARNATAKA_DISTRICTS,
  type KarnatakaDistrict,
  type KarnatakaTaluk,
} from "@/data/karnatakaLocations";
import {
  reverseGeocodeNominatim,
  type OriginLocation,
} from "@/lib/distanceEngine";
import { formatINR } from "@/lib/i18n";
import type { RankedMandiResult } from "@/lib/mandi-data";

interface OriginDestinationPanelProps {
  origin: OriginLocation;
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
  onSelectMarket: (market: string) => void;
  todayIso: string;
}

export function OriginDestinationPanel({
  origin,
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
  onSelectMarket,
  todayIso,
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
  const [gpsStatusMessage, setGpsStatusMessage] = useState<{
    type: "error" | "info";
    text: string;
  } | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDistricts = useMemo(() => {
    if (!normalizedQuery) return KARNATAKA_DISTRICTS;
    return KARNATAKA_DISTRICTS.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(normalizedQuery) ||
        d.nameKn.includes(normalizedQuery) ||
        d.taluks.some(
          (tk) =>
            tk.nameEn.toLowerCase().includes(normalizedQuery) ||
            tk.nameKn.includes(normalizedQuery)
        )
    );
  }, [normalizedQuery]);

  const matchingQuickTaluks = useMemo(() => {
    if (!normalizedQuery) return [];
    const matches: Array<{
      district: KarnatakaDistrict;
      taluk: KarnatakaTaluk;
    }> = [];
    for (const d of KARNATAKA_DISTRICTS) {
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
  }, [normalizedQuery]);

  const derivedDistrict = useMemo(
    () =>
      origin.source === "manual" && origin.districtEn
        ? KARNATAKA_DISTRICTS.find(
            (d) => d.nameEn.toLowerCase() === origin.districtEn?.toLowerCase()
          )
        : undefined,
    [origin.source, origin.districtEn]
  );

  const activeDistrict = useMemo(
    () =>
      derivedDistrict ??
      KARNATAKA_DISTRICTS.find((d) => d.id === selectedDistrictId) ??
      DEFAULT_ORIGIN_DISTRICT,
    [derivedDistrict, selectedDistrictId]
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
      KARNATAKA_DISTRICTS.find((d) => d.id === districtId) ??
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

  const handleUseCurrentLocation = () => {
    setGpsStatusMessage(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatusMessage({
        type: "error",
        text: t.routing.gpsUnsupportedError,
      });
      return;
    }

    setIsLocatingGps(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const coordsLabel = `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`;

        const geocoded = await reverseGeocodeNominatim(lat, lon, locale);
        setIsLocatingGps(false);

        if (geocoded) {
          const fullLabel = geocoded.districtName
            ? `${geocoded.placeName}, ${geocoded.districtName}`
            : geocoded.placeName;
          onOriginChange({
            labelEn: fullLabel,
            labelKn: fullLabel,
            districtEn: geocoded.districtName,
            districtKn: geocoded.districtName,
            lat,
            lon,
            source: "gps",
          });
        } else {
          setGpsStatusMessage({
            type: "info",
            text: t.routing.gpsOfflineGeocodeNote,
          });
          onOriginChange({
            labelEn: coordsLabel,
            labelKn: coordsLabel,
            lat,
            lon,
            source: "gps",
          });
        }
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
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const bestMandi = rankedMandis[0] ?? null;
  const runnerUps = rankedMandis.slice(1, 3);
  const isBestToday = Boolean(todayIso && bestMandi && bestMandi.arrivalDate === todayIso);

  return (
    <div className="mb-8 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
      {/* LEFT: ORIGIN CARD ("From / ಮೂಲ ಸ್ಥಳ") */}
      <motion.section
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col justify-between rounded-3xl border border-amber-300/60 bg-white/90 p-5 shadow-[0_18px_45px_rgba(17,24,39,0.07)] backdrop-blur-xl sm:p-6 lg:col-span-5"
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
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm"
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

          {/* GPS / Offline Status Alert */}
          {gpsStatusMessage && (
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
          )}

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
                    : KARNATAKA_DISTRICTS
                  ).map((d) => (
                    <option key={d.id} value={d.id}>
                      {locale === "kn" ? `${d.nameKn} (${d.nameEn})` : d.nameEn}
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
                      {locale === "kn" ? `${tk.nameKn} (${tk.nameEn})` : tk.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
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
        className="flex flex-col justify-between rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF7] to-teal-50/75 p-5 text-slate-900 shadow-xl sm:p-6 lg:col-span-7"
      >
        {bestMandi ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${bestMandi.market}-${bestMandi.distanceKm}-${bestMandi.totalNet}`}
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
                    <span>{t.routing.toBadge}</span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/15 px-3 py-1 text-[11px] font-extrabold text-teal-900">
                      <Lock className="h-3 w-3" />
                      <span>{t.routing.autoLockedTag}</span>
                    </span>
                    {extraGain.amount > 0 && (
                      <span className="inline-flex items-center rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-extrabold text-amber-900 tabular-nums shadow-2xs">
                        {t.calculator.extraProfitCallout(
                          formatINR(extraGain.amount)
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Route Header: Origin -> #1 Destination */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-stone-600">
                      <span>
                        {locale === "kn" ? origin.labelKn : origin.labelEn}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-600" />
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-950 tabular-nums">
                        {bestMandi.distanceKm} {t.results.kmUnit}
                      </span>
                      {bestMandi.isCustomDistance && (
                        <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                          {t.routing.customDistanceBadge}
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                          isBestToday
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-amber-300 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {isBestToday
                          ? t.results.updatedTodayBadge
                          : t.results.ratesAsOfBadge(bestMandi.arrivalDate)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                      {t.markets[bestMandi.market] ?? bestMandi.market}
                    </h3>
                  </div>

                  {/* Giant Net Take-Home Profit Box */}
                  <div className="shrink-0 rounded-2xl border border-amber-300 bg-white/95 px-5 py-3 text-left shadow-sm sm:text-right">
                    <span className="block text-[11px] font-bold text-stone-600">
                      {t.routing.netTakeHomeLabel} ({quantityQtl}{" "}
                      {t.controls.qtlUnit})
                    </span>
                    <span className="block text-2xl font-black text-amber-700 tabular-nums sm:text-3xl">
                      {formatINR(bestMandi.totalNet)}
                    </span>
                    <span className="block text-xs font-extrabold text-teal-700 tabular-nums">
                      {formatINR(bestMandi.netPerQtl)}
                      {t.results.perQtlUnit}
                    </span>
                  </div>
                </div>

                {/* 4-Card Exact Formula Breakdown */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-stone-200 bg-white/90 px-3 py-2.5 tabular-nums">
                    <p className="text-[11px] font-semibold text-stone-500">
                      {t.routing.grossRevenueLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                      {formatINR(bestMandi.grossRevenue)}
                    </p>
                    <p className="text-[10px] font-medium text-stone-500">
                      {formatINR(bestMandi.modalPrice)} × {quantityQtl}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 tabular-nums">
                    <p className="text-[11px] font-semibold text-amber-900/80">
                      {t.routing.transportDeductionLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-amber-800">
                      -{formatINR(bestMandi.transportTotal)}
                    </p>
                    <p className="text-[10px] font-medium text-amber-900/70">
                      {bestMandi.distanceKm} km × ₹{ratePerKm}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 tabular-nums">
                    <p className="text-[11px] font-semibold text-amber-900/80">
                      {t.routing.hamaliDeductionLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-amber-800">
                      -{formatINR(bestMandi.hamaliTotal)}
                    </p>
                    <p className="text-[10px] font-medium text-amber-900/70">
                      {quantityQtl} × ₹{hamaliPerQtl}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-teal-200 bg-teal-50/85 px-3 py-2.5 tabular-nums">
                    <p className="text-[11px] font-bold text-teal-900">
                      {t.results.netProfitShort}
                    </p>
                    <p className="mt-0.5 text-sm font-black text-teal-800">
                      {formatINR(bestMandi.totalNet)}
                    </p>
                    <p className="text-[10px] font-bold text-teal-700">
                      {formatINR(bestMandi.netPerQtl)}
                      {t.results.perQtlUnit}
                    </p>
                  </div>
                </div>
              </div>

              {/* Save Action + #2 & #3 Runner-Up Markets */}
              <div className="space-y-3 border-t border-amber-200/80 pt-3.5">
                {runnerUps.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-stone-600">
                      {t.routing.runnerUpsTitle}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {runnerUps.map((mandi) => {
                        const diff = bestMandi.totalNet - mandi.totalNet;
                        return (
                          <button
                            key={mandi.market}
                            type="button"
                            onClick={() => onSelectMarket(mandi.market)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white/90 px-3 py-2 text-left transition-colors hover:border-amber-300 hover:bg-amber-50/60"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-800">
                                  #{mandi.rank}
                                </span>
                                <span className="truncate text-xs font-bold text-slate-900">
                                  {t.markets[mandi.market] ?? mandi.market}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[10px] font-semibold text-stone-500 tabular-nums">
                                {mandi.distanceKm} {t.results.kmUnit} •{" "}
                                {formatINR(mandi.netPerQtl)}
                                {t.results.perQtlUnit}
                              </p>
                            </div>
                            <div className="shrink-0 text-right tabular-nums">
                              <p className="text-xs font-extrabold text-teal-800">
                                {formatINR(mandi.totalNet)}
                              </p>
                              {diff > 0 && (
                                <p className="text-[10px] font-bold text-amber-700">
                                  -{formatINR(diff)}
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
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold shadow-sm transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm ${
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
