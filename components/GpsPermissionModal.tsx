"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  X,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import {
  DEFAULT_ORIGIN_DISTRICT,
  KARNATAKA_DISTRICTS,
} from "@/data/karnatakaLocations";
import {
  findNearestKarnatakaDistrict,
  reverseGeocodeNominatim,
  type OriginLocation,
} from "@/lib/distanceEngine";

interface GpsPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmLocation: (payload: {
    origin: OriginLocation;
    districtNameEn: string;
  }) => Promise<void> | void;
}

export function GpsPermissionModal({
  isOpen,
  onClose,
  onConfirmLocation,
}: GpsPermissionModalProps) {
  const { locale, t } = useLanguage();

  const [isLocating, setIsLocating] = useState(false);
  const [isSavingManual, setIsSavingManual] = useState(false);
  const [showManualPicker, setShowManualPicker] = useState(false);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    DEFAULT_ORIGIN_DISTRICT.id
  );
  const [errorState, setErrorState] = useState<{
    code: "denied" | "unavailable" | "timeout" | "unsupported";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const handleRequestGps = () => {
    setErrorState(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setShowManualPicker(true);
      setErrorState({
        code: "unsupported",
        message: t.auth.gpsModal.unsupportedError,
      });
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const nearest = findNearestKarnatakaDistrict(lat, lon);
        const geocoded = await reverseGeocodeNominatim(lat, lon, locale);

        const coordsLabel = `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`;
        const resolvedLabel = geocoded
          ? geocoded.districtName
            ? `${geocoded.placeName}, ${geocoded.districtName}`
            : geocoded.placeName
          : `${nearest.taluk.nameEn}, ${nearest.district.nameEn} (${coordsLabel})`;

        await onConfirmLocation({
          origin: {
            labelEn: resolvedLabel,
            labelKn: geocoded
              ? resolvedLabel
              : `${nearest.taluk.nameKn}, ${nearest.district.nameKn} (${coordsLabel})`,
            districtEn: nearest.district.nameEn,
            districtKn: nearest.district.nameKn,
            lat,
            lon,
            source: "gps",
          },
          districtNameEn: nearest.district.nameEn,
        });

        setIsLocating(false);
        onClose();
      },
      (err) => {
        setIsLocating(false);
        setShowManualPicker(true);

        if (err.code === err.PERMISSION_DENIED) {
          setErrorState({
            code: "denied",
            message: t.auth.gpsModal.permissionDeniedError,
          });
        } else if (err.code === err.TIMEOUT) {
          setErrorState({
            code: "timeout",
            message: t.auth.gpsModal.timeoutError,
          });
        } else {
          setErrorState({
            code: "unavailable",
            message: t.auth.gpsModal.positionUnavailableError,
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const handleConfirmManualDistrict = async () => {
    const district =
      KARNATAKA_DISTRICTS.find((d) => d.id === selectedDistrictId) ??
      DEFAULT_ORIGIN_DISTRICT;
    const taluk = district.taluks[0];
    if (!taluk) return;

    setIsSavingManual(true);
    try {
      await onConfirmLocation({
        origin: {
          labelEn: `${taluk.nameEn}, ${district.nameEn}`,
          labelKn: `${taluk.nameKn}, ${district.nameKn}`,
          districtEn: district.nameEn,
          districtKn: district.nameKn,
          lat: taluk.lat,
          lon: taluk.lon,
          source: "manual",
        },
        districtNameEn: district.nameEn,
      });
      onClose();
    } finally {
      setIsSavingManual(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gps-modal-title"
        >
          {/* Scrim Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
          />

          {/* Centered Sunlit Liquid-Glass Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-[#FFFDF8] p-6 text-slate-900 shadow-[0_28px_70px_rgba(17,24,39,0.28)] sm:p-7"
          >
            {/* Top Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.auth.gpsModal.dismissAria}
              className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-900"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Icon + Title + Subtitle */}
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-100 to-orange-100 text-amber-800 shadow-sm">
                <LocateFixed className="h-7 w-7" />
              </div>

              <h2
                id="gps-modal-title"
                className="mt-4 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
              >
                {t.auth.gpsModal.title}
              </h2>

              <p className="mt-2 text-xs font-medium leading-relaxed text-stone-600 sm:text-sm">
                {t.auth.gpsModal.subtitle}
              </p>
            </div>

            {/* Geolocation Error Banner */}
            {errorState && (
              <div
                role="alert"
                className="mt-4 space-y-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorState.message}</span>
                </div>

                {(errorState.code === "unavailable" ||
                  errorState.code === "timeout") && (
                  <button
                    type="button"
                    disabled={isLocating}
                    onClick={handleRequestGps}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-2xs transition-colors hover:bg-amber-50 disabled:opacity-60"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-amber-700" />
                    <span>{t.auth.gpsModal.retryGpsButton}</span>
                  </button>
                )}
              </div>
            )}

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-5 space-y-2.5">
              <GlassShatterButton
                type="button"
                disabled={isLocating || isSavingManual}
                onClick={handleRequestGps}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-5 py-3.5 text-xs font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-65 sm:text-sm"
              >
                {isLocating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t.auth.gpsModal.locatingButton}</span>
                  </>
                ) : (
                  <>
                    <LocateFixed className="h-4 w-4 text-amber-950" />
                    <span>{t.auth.gpsModal.allowGpsButton}</span>
                  </>
                )}
              </GlassShatterButton>

              {!showManualPicker && (
                <button
                  type="button"
                  disabled={isLocating}
                  onClick={() => setShowManualPicker(true)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-[#F7F2EA] px-5 py-3 text-xs font-bold text-slate-800 transition-colors hover:border-amber-300 hover:bg-amber-50 disabled:opacity-60 sm:text-sm"
                >
                  <MapPin className="h-4 w-4 text-amber-700" />
                  <span>{t.auth.gpsModal.selectManuallyButton}</span>
                </button>
              )}
            </div>

            {/* Inline Manual District Picker Fallback */}
            {showManualPicker && (
              <div className="mt-4 space-y-3 rounded-2xl border border-stone-200 bg-[#F7F2EA] p-4">
                <label
                  htmlFor="gps-modal-district"
                  className="block text-xs font-bold text-slate-700"
                >
                  {t.auth.gpsModal.districtPromptLabel}
                </label>

                <select
                  id="gps-modal-district"
                  value={selectedDistrictId}
                  onChange={(e) => setSelectedDistrictId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                >
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {locale === "kn" ? `${d.nameKn} (${d.nameEn})` : d.nameEn}
                    </option>
                  ))}
                </select>

                <GlassShatterButton
                  type="button"
                  disabled={isSavingManual}
                  onClick={handleConfirmManualDistrict}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-100 px-4 py-2.5 text-xs font-extrabold text-amber-950 transition-colors hover:bg-amber-200 disabled:opacity-60 sm:text-sm"
                >
                  {isSavingManual ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t.auth.gpsModal.savingLocationLabel}</span>
                    </>
                  ) : (
                    <span>{t.auth.gpsModal.confirmDistrictButton}</span>
                  )}
                </GlassShatterButton>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
