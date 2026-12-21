"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { getCropImageSrc } from "@/lib/cropImages";
import { formatINR } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase";

type CropPresetId = "tomato" | "onion" | "ragi";

interface CropRealityPreset {
  id: CropPresetId;
  emoji: string;
  labelKn: string;
  labelEn: string;
  qty: number;
  nearest: {
    marketKn: string;
    marketEn: string;
    distanceKm: number;
    modalPerQtl: number;
    deductionPerQtl: number;
    netTotal: number;
  };
  optimal: {
    marketKn: string;
    marketEn: string;
    distanceKm: number;
    modalPerQtl: number;
    deductionPerQtl: number;
    netTotal: number;
  };
}

const CROP_PRESETS: CropRealityPreset[] = [
  {
    id: "tomato",
    emoji: "🍅",
    labelKn: "ಟೊಮೆಟೊ",
    labelEn: "Tomato",
    qty: 10,
    nearest: {
      marketKn: "ಮಂಡ್ಯ APMC",
      marketEn: "Mandya APMC",
      distanceKm: 0,
      modalPerQtl: 1800,
      deductionPerQtl: 25,
      netTotal: 17750,
    },
    optimal: {
      marketKn: "ಹಾಸನ APMC",
      marketEn: "Hassan APMC",
      distanceKm: 110,
      modalPerQtl: 2350,
      deductionPerQtl: 58,
      netTotal: 22920,
    },
  },
  {
    id: "onion",
    emoji: "🧅",
    labelKn: "ಈರುಳ್ಳಿ",
    labelEn: "Onion",
    qty: 15,
    nearest: {
      marketKn: "ಮಂಡ್ಯ APMC",
      marketEn: "Mandya APMC",
      distanceKm: 0,
      modalPerQtl: 2400,
      deductionPerQtl: 25,
      netTotal: 35625,
    },
    optimal: {
      marketKn: "ತುಮಕೂರು APMC",
      marketEn: "Tumakuru APMC",
      distanceKm: 130,
      modalPerQtl: 2950,
      deductionPerQtl: 64,
      netTotal: 43290,
    },
  },
  {
    id: "ragi",
    emoji: "🌾",
    labelKn: "ರಾಗಿ",
    labelEn: "Ragi",
    qty: 12,
    nearest: {
      marketKn: "ಮಂಡ್ಯ APMC",
      marketEn: "Mandya APMC",
      distanceKm: 0,
      modalPerQtl: 3250,
      deductionPerQtl: 25,
      netTotal: 38700,
    },
    optimal: {
      marketKn: "ಹಾಸನ APMC",
      marketEn: "Hassan APMC",
      distanceKm: 110,
      modalPerQtl: 3680,
      deductionPerQtl: 58,
      netTotal: 43464,
    },
  },
];

const TICKER_RATES = [
  {
    marketKn: "ಮಂಡ್ಯ APMC",
    marketEn: "Mandya APMC",
    cropKn: "ಭತ್ತ",
    cropEn: "Paddy",
    price: 2540,
    delta: "+₹80",
  },
  {
    marketKn: "ಹಾಸನ APMC",
    marketEn: "Hassan APMC",
    cropKn: "ಟೊಮೆಟೊ",
    cropEn: "Tomato",
    price: 2350,
    delta: "+₹190",
  },
  {
    marketKn: "ತುಮಕೂರು APMC",
    marketEn: "Tumakuru APMC",
    cropKn: "ಈರುಳ್ಳಿ",
    cropEn: "Onion",
    price: 2950,
    delta: "+₹140",
  },
  {
    marketKn: "ಮೈಸೂರು APMC",
    marketEn: "Mysuru APMC",
    cropKn: "ಅಕ್ಕಿ",
    cropEn: "Rice",
    price: 4120,
    delta: "+₹110",
  },
  {
    marketKn: "ಕೋಲಾರ APMC",
    marketEn: "Kolar APMC",
    cropKn: "ಟೊಮೆಟೊ",
    cropEn: "Tomato",
    price: 2480,
    delta: "+₹210",
  },
];

const silkDrop = {
  hidden: { opacity: 0, y: -16, filter: "blur(6px)" },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.55,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export default function LoginPage() {
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();

  const [selectedCropId, setSelectedCropId] = useState<CropPresetId>("tomato");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activePreset =
    CROP_PRESETS.find((p) => p.id === selectedCropId) ?? CROP_PRESETS[0];
  const extraGain = activePreset.optimal.netTotal - activePreset.nearest.netTotal;
  const nearestRatio = Math.round(
    (activePreset.nearest.netTotal / activePreset.optimal.netTotal) * 100
  );

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage(t.auth.missingSupabaseError);
      return;
    }

    setIsGoogleLoading(true);
    try {
      window.sessionStorage.removeItem("kisanbhav_demo_mode");
      const params =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;
      const requestedNext = params?.get("next");
      const redirectPath =
        requestedNext && requestedNext.startsWith("/") ? requestedNext : "/";

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}${redirectPath}`
              : undefined,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setIsGoogleLoading(false);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
      setIsGoogleLoading(false);
    }
  };

  const handleContinueAsDemo = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("kisanbhav_demo_mode", "true");
    }
    router.push("/");
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-[#071D13] via-[#103221] to-[#2B1D0A] text-white">
      {/* Sunlit Atmospheric Glow & Liquid-Glass Mesh Lighting */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-mist-drift absolute -left-24 -top-28 h-[420px] w-[420px] rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="animate-mist-drift absolute -right-24 top-12 h-[440px] w-[440px] rounded-full bg-amber-400/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-[380px] w-[380px] rounded-full bg-orange-400/15 blur-3xl" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
      </div>

      {/* Main Split-Screen Command Gateway */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-7 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-10">
        {/* LEFT PANEL (Desktop) / TOP PREVIEW CARD (Mobile): Interactive Showcase */}
        <section className="space-y-5 lg:col-span-7">
          <motion.div
            variants={silkDrop}
            initial="hidden"
            animate="visible"
            custom={0}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <Image
                src="/images/kisanbhav-logo.png"
                alt="KisanBhav logo"
                width={52}
                height={52}
                priority
                className="h-12 w-12 rounded-full border-2 border-amber-300/80 object-cover shadow-lg sm:h-[54px] sm:w-[54px]"
              />
              <div>
                <p className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav
                </p>
                <p className="text-xs font-medium text-amber-200/90">
                  {t.nav.regionTag}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-amber-200 backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#C6F35C]" />
              <span>{t.auth.gateway.livePill}</span>
            </span>
          </motion.div>

          {/* Silk-Drop Editorial Headline */}
          <motion.div
            variants={silkDrop}
            initial="hidden"
            animate="visible"
            custom={0.08}
            className="space-y-2.5"
          >
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              {t.auth.gateway.heroTitle}
            </h1>
            <p className="max-w-2xl text-sm font-medium leading-relaxed text-emerald-100/85 sm:text-base">
              {t.auth.gateway.heroSubtitle}
            </p>
          </motion.div>

          {/* Live Interactive "Profit Reality Check" Mini-Simulator */}
          <motion.div
            variants={silkDrop}
            initial="hidden"
            animate="visible"
            custom={0.16}
            className="rounded-3xl border border-white/20 bg-white/10 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop-blur-xl sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <span className="text-sm font-extrabold text-white sm:text-base">
                  {t.auth.gateway.simTitle}
                </span>
              </div>

              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-amber-200">
                {t.auth.gateway.simQtyBadge(activePreset.qty)}
              </span>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {CROP_PRESETS.map((preset) => {
                const isActive = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedCropId(preset.id)}
                    className={`flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                      isActive
                        ? "border-amber-200 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 text-slate-950 shadow-md"
                        : "border-white/15 bg-white/5 text-white/90 hover:border-amber-300/40 hover:bg-white/15"
                    }`}
                  >
                    <Image
                      src={getCropImageSrc(preset.labelEn)}
                      alt={locale === "kn" ? preset.labelKn : preset.labelEn}
                      width={22}
                      height={22}
                      className="h-5 w-5 shrink-0 rounded-full border border-white/40 object-cover"
                    />
                    <span className="truncate">
                      {locale === "kn" ? preset.labelKn : preset.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activePreset.id}-${locale}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-100/75">
                      <span>{t.auth.gateway.nearestLabel}</span>
                      <span>{activePreset.nearest.distanceKm} km</span>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-white">
                      {locale === "kn"
                        ? activePreset.nearest.marketKn
                        : activePreset.nearest.marketEn}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-100/80">
                      <span>
                        {t.auth.gateway.modalShort}:{" "}
                        {formatINR(activePreset.nearest.modalPerQtl)}
                      </span>
                      <span className="text-amber-200">
                        -{formatINR(activePreset.nearest.deductionPerQtl)}/Qtl
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between border-t border-white/10 pt-2">
                      <span className="text-[11px] font-medium text-emerald-100/70">
                        {t.auth.gateway.netTakeHomeLabel}
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-white">
                        {formatINR(activePreset.nearest.netTotal)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${nearestRatio}%` }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="h-full rounded-full bg-white/60"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-300/45 bg-gradient-to-br from-amber-400/20 via-emerald-400/10 to-white/10 p-3.5 shadow-inner">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-200">
                      <span className="inline-flex items-center gap-1">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        {t.auth.gateway.optimalLabel}
                      </span>
                      <span>{activePreset.optimal.distanceKm} km</span>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-white">
                      {locale === "kn"
                        ? activePreset.optimal.marketKn
                        : activePreset.optimal.marketEn}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-50/90">
                      <span>
                        {t.auth.gateway.modalShort}:{" "}
                        {formatINR(activePreset.optimal.modalPerQtl)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-200">
                        <Truck className="h-3 w-3" />-
                        {formatINR(activePreset.optimal.deductionPerQtl)}/Qtl
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between border-t border-white/15 pt-2">
                      <span className="text-[11px] font-medium text-amber-100/90">
                        {t.auth.gateway.netTakeHomeLabel}
                      </span>
                      <span className="text-lg font-extrabold tabular-nums text-[#C6F35C]">
                        {formatINR(activePreset.optimal.netTotal)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 to-[#C6F35C]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C6F35C]/35 bg-[#C6F35C]/15 px-4 py-2.5 text-xs font-bold text-[#DCFCE7] sm:text-sm">
                  <span>{t.auth.gateway.extraGainPrefix}</span>
                  <span className="text-base font-extrabold tabular-nums text-[#C6F35C] sm:text-lg">
                    +{formatINR(extraGain)}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Live Scrolling APMC Ticker */}
          <motion.div
            variants={silkDrop}
            initial="hidden"
            animate="visible"
            custom={0.22}
            className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 py-2.5 backdrop-blur-md"
          >
            <div className="mb-1.5 flex items-center gap-2 px-4">
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                {t.auth.gateway.tickerLabel}
              </span>
            </div>
            <div className="overflow-hidden">
              <div className="animate-apmc-marquee gap-3 px-2">
                {[...TICKER_RATES, ...TICKER_RATES].map((item, index) => (
                  <div
                    key={`${item.marketEn}-${index}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <span className="font-bold text-amber-200">
                      {locale === "kn" ? item.marketKn : item.marketEn}
                    </span>
                    <span className="text-white/60">•</span>
                    <span>{locale === "kn" ? item.cropKn : item.cropEn}</span>
                    <span className="font-extrabold tabular-nums text-white">
                      {formatINR(item.price)}/Qtl
                    </span>
                    <span className="rounded-md bg-[#C6F35C]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#C6F35C]">
                      {item.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* RIGHT PANEL: Tactile Bilingual Google Sign-In Card */}
        <motion.section
          variants={silkDrop}
          initial="hidden"
          animate="visible"
          custom={0.12}
          className="lg:col-span-5"
        >
          <div className="rounded-3xl border border-amber-200/40 bg-[#FFFDF8]/95 p-6 text-slate-900 shadow-[0_28px_70px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-8">
            {/* Top Row: Back link + Prominent ಕನ್ನಡ | English Pill Toggle */}
            <div className="mb-6 flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-amber-600" />
                <span>{t.auth.backToCalculator}</span>
              </Link>

              <div
                role="group"
                aria-label={t.nav.toggleAriaLabel}
                className="inline-flex shrink-0 items-center rounded-full border-2 border-amber-400/60 bg-white p-1 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setLocale("kn")}
                  aria-pressed={locale === "kn"}
                  className={`relative cursor-pointer rounded-full px-2.5 py-1 text-xs font-extrabold transition-colors ${
                    locale === "kn"
                      ? "text-slate-950"
                      : "text-slate-700 hover:text-amber-800"
                  }`}
                >
                  {locale === "kn" && (
                    <motion.span
                      layoutId="login-lang-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 font-kannada">
                    {t.nav.kannadaLabel}
                  </span>
                </button>

                <span
                  aria-hidden="true"
                  className="mx-0.5 select-none text-xs font-medium text-stone-300"
                >
                  |
                </span>

                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  aria-pressed={locale === "en"}
                  className={`relative cursor-pointer rounded-full px-2.5 py-1 text-xs font-extrabold transition-colors ${
                    locale === "en"
                      ? "text-slate-950"
                      : "text-slate-700 hover:text-amber-800"
                  }`}
                >
                  {locale === "en" && (
                    <motion.span
                      layoutId="login-lang-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 font-jakarta">
                    {t.nav.englishLabel}
                  </span>
                </button>
              </div>
            </div>

            {/* Centered Emblem + Heading */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/70 bg-amber-50 shadow-xs">
                <Image
                  src="/images/kisanbhav-logo.png"
                  alt="KisanBhav logo"
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full object-cover"
                />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {t.auth.signInTab}
              </h2>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-stone-600 sm:text-sm">
                {t.auth.pageSubtitle}
              </p>
            </div>

            {/* Inline Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Primary & Front-and-Center Google Sign-In CTA */}
            <GlassShatterButton
              type="button"
              disabled={isGoogleLoading}
              onClick={handleGoogleSignIn}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-amber-400/80 bg-white px-5 py-4 text-sm font-extrabold text-slate-900 shadow-[0_12px_30px_rgba(245,158,11,0.18)] transition-all hover:-translate-y-0.5 hover:border-amber-500 hover:bg-amber-50/70 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
            >
              {isGoogleLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                  <span>{t.auth.googleRedirectingLabel}</span>
                </>
              ) : (
                <>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.5 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.03 21.18 7.21 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.02A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.02 5.18l4.01-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.82 1.02 6.82l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
                    />
                  </svg>
                  <span>{t.auth.googleSignInButton}</span>
                </>
              )}
            </GlassShatterButton>

            {/* Benefits Pill */}
            <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                {locale === "kn"
                  ? "ಸೇವ್ ಮಾಡಿದ ಲೆಕ್ಕಾಚಾರಗಳು ಮತ್ತು ಬೆಳಿಗ್ಗೆ 8:00 ಗಂಟೆಯ ಇಮೇಲ್ ದರ ಅಲರ್ಟ್ ಪಡೆಯಿರಿ"
                  : "Unlock saved mandi calculations & daily 8:00 AM email price alerts"}
              </span>
            </div>

            {/* OR Divider */}
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-stone-200" />
              <span className="text-xs font-bold tracking-wide text-stone-400">
                {t.auth.orDivider}
              </span>
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            {/* Guest Access */}
            <GlassShatterButton
              type="button"
              onClick={handleContinueAsDemo}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-5 py-3.5 text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:scale-[1.01] sm:text-sm"
            >
              <Sparkles className="h-4 w-4 text-amber-900" />
              <span>{t.auth.demoBypassButton}</span>
            </GlassShatterButton>
            <p className="mt-2 text-center text-[11px] font-medium text-stone-500">
              {t.auth.demoBypassHint}
            </p>

            {/* Legal Footer Links for Google OAuth Verification */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-stone-200/80 pt-3.5 text-[11px] font-semibold text-stone-600">
              <Link
                href="/privacy"
                className="transition-colors hover:text-amber-700 hover:underline"
              >
                Privacy Policy • ಗೌಪ್ಯತಾ ನೀತಿ
              </Link>
              <span aria-hidden="true" className="text-stone-300">
                •
              </span>
              <Link
                href="/terms"
                className="transition-colors hover:text-amber-700 hover:underline"
              >
                Terms of Service • ಸೇವಾ ನಿಯಮಗಳು
              </Link>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
