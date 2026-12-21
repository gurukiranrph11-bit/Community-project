"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  Check,
  CheckCircle2,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Sprout,
  User as UserIcon,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { KARNATAKA_DISTRICTS } from "@/data/karnatakaLocations";
import {
  ALL_16_COMMODITIES,
  upsertFarmerProfile,
  type FarmerProfile,
} from "@/lib/farmer-profile";
import { getCropImage } from "@/lib/cropImages";
import { getCropDisplay } from "@/lib/i18n";
import { fetchDistinctCommoditiesFromSupabase } from "@/lib/mandi-data";

interface ProfileEditorProps {
  user: User;
  initialProfile: FarmerProfile | null;
  onSaved: (profile: FarmerProfile) => void;
}

function ProfileEditor({ user, initialProfile, onSaved }: ProfileEditorProps) {
  const { locale, setLocale, t } = useLanguage();

  const [fullName, setFullName] = useState<string>(
    initialProfile?.full_name ??
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      ""
  );
  const [alertEmail, setAlertEmail] = useState<string>(
    initialProfile?.email ?? user.email ?? ""
  );
  const [preferredDistrict, setPreferredDistrict] = useState<string>(
    initialProfile?.preferred_district ??
      (user.user_metadata?.district as string | undefined) ??
      "Mandya"
  );
  const [dailyAlertsEnabled, setDailyAlertsEnabled] = useState<boolean>(
    initialProfile?.daily_alerts_enabled ?? true
  );
  const [preferredLanguage, setPreferredLanguage] = useState<"kn" | "en">(
    initialProfile?.preferred_language ?? locale
  );
  const [selectedCommodities, setSelectedCommodities] = useState<string[]>(
    initialProfile?.preferred_commodities &&
      initialProfile.preferred_commodities.length > 0
      ? initialProfile.preferred_commodities
      : ["Rice", "Tomato", "Copra"]
  );

  const [availableCommodities, setAvailableCommodities] = useState<string[]>(
    () =>
      Array.from(
        new Set([
          ...ALL_16_COMMODITIES,
          ...(initialProfile?.preferred_commodities ?? []),
        ])
      ).sort((a, b) => a.localeCompare(b))
  );

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchDistinctCommoditiesFromSupabase().then((res) => {
      if (!active || !res || res.commodities.length === 0) return;
      setAvailableCommodities((prev) =>
        Array.from(new Set([...res.commodities, ...prev])).sort((a, b) =>
          a.localeCompare(b)
        )
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleCommodity = (commodity: string) => {
    setSavedBanner(false);
    setSelectedCommodities((prev) =>
      prev.includes(commodity)
        ? prev.filter((item) => item !== commodity)
        : [...prev, commodity]
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);
    setSavedBanner(false);
    setIsSaving(true);

    try {
      const { data, error } = await upsertFarmerProfile({
        id: user.id,
        phone: user.phone ?? initialProfile?.phone ?? null,
        email: alertEmail || user.email || initialProfile?.email || null,
        full_name: fullName,
        preferred_district: preferredDistrict,
        preferred_crop:
          selectedCommodities[0] ?? initialProfile?.preferred_crop ?? "Rice",
        preferred_commodities: selectedCommodities,
        daily_email_alerts: dailyAlertsEnabled,
        daily_alerts_enabled: dailyAlertsEnabled,
        preferred_language: preferredLanguage,
      });

      if (error || !data) {
        setSaveError(error ?? "Could not save profile.");
        return;
      }

      setLocale(preferredLanguage);
      onSaved(data);
      setSavedBanner(true);
    } finally {
      setIsSaving(false);
    }
  };

  const identityDisplay =
    user.email ||
    initialProfile?.email ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.id.slice(0, 8);

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: -14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 rounded-3xl border border-amber-300/60 bg-white/95 p-6 shadow-[0_24px_60px_rgba(17,24,39,0.08)] backdrop-blur-xl sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <Image
            src="/images/kisanbhav-logo.png"
            alt="KisanBhav logo"
            width={52}
            height={52}
            className="h-12 w-12 rounded-full border-2 border-amber-400/80 object-cover shadow-sm"
          />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
              <Mail className="h-3 w-3 text-amber-700" />
              <span>{identityDisplay}</span>
            </span>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {t.auth.profile.pageTitle}
            </h1>
            <p className="text-xs font-medium text-stone-600 sm:text-sm">
              {t.auth.profile.pageSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation / Error Banners */}
      <AnimatePresence>
        {savedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{t.auth.profile.savedToast}</span>
          </motion.div>
        )}

        {saveError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 sm:text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{saveError}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily 8:00 AM Price Alerts Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-50 via-[#FFFDF7] to-emerald-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/25 text-amber-900">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900 sm:text-base">
              {t.auth.profile.dailyAlertsTitle}
            </p>
            <p className="mt-0.5 text-xs font-medium text-stone-600">
              {t.auth.profile.dailyAlertsSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={dailyAlertsEnabled}
          onClick={() => {
            setSavedBanner(false);
            setDailyAlertsEnabled((prev) => !prev);
          }}
          className={`relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center rounded-full border-2 p-1 transition-colors ${
            dailyAlertsEnabled
              ? "border-emerald-500 bg-emerald-500"
              : "border-stone-300 bg-stone-200"
          }`}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className={`h-6 w-6 rounded-full bg-white shadow-md ${
              dailyAlertsEnabled ? "ml-auto" : "mr-auto"
            }`}
          />
        </button>
      </div>

      {/* Name, Email, Home District */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label
            htmlFor="profile-fullname"
            className="block text-xs font-bold text-slate-700 sm:text-sm"
          >
            {t.auth.profile.fullNameLabel}
          </label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => {
                setSavedBanner(false);
                setFullName(e.target.value);
              }}
              placeholder={t.auth.profile.fullNamePlaceholder}
              className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-email"
            className="block text-xs font-bold text-slate-700 sm:text-sm"
          >
            {t.auth.profile.emailLabel}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
            <input
              id="profile-email"
              type="email"
              value={alertEmail}
              onChange={(e) => {
                setSavedBanner(false);
                setAlertEmail(e.target.value);
              }}
              placeholder={t.auth.profile.emailPlaceholder}
              className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-district"
            className="block text-xs font-bold text-slate-700 sm:text-sm"
          >
            {t.auth.profile.preferredDistrictLabel}
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
            <select
              id="profile-district"
              value={preferredDistrict}
              onChange={(e) => {
                setSavedBanner(false);
                setPreferredDistrict(e.target.value);
              }}
              className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/70 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            >
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.nameEn}>
                  {locale === "kn" ? `${d.nameKn} (${d.nameEn})` : d.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Preferred Language */}
      <div className="space-y-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 sm:text-sm">
          <Globe className="h-4 w-4 text-amber-600" />
          <span>{t.auth.profile.preferredLangLabel}</span>
        </span>
        <div className="grid max-w-xs grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-[#F7F2EA] p-1">
          <button
            type="button"
            onClick={() => {
              setSavedBanner(false);
              setPreferredLanguage("kn");
            }}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-sm ${
              preferredLanguage === "kn"
                ? "border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-sm"
                : "text-slate-700 hover:bg-white/70"
            }`}
          >
            ಕನ್ನಡ
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedBanner(false);
              setPreferredLanguage("en");
            }}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-sm ${
              preferredLanguage === "en"
                ? "border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-sm"
                : "text-slate-700 hover:bg-white/70"
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Dynamic Commodities Multi-Select */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 sm:text-sm">
            <Sprout className="h-4 w-4 text-emerald-700" />
            <span>{t.auth.profile.trackedCropsLabel}</span>
          </span>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-950 tabular-nums">
            {selectedCommodities.length} / {availableCommodities.length}
          </span>
        </div>
        <p className="text-xs font-medium text-stone-500">
          {t.auth.profile.trackedCropsHint}
        </p>

        <div className="grid max-h-[260px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {availableCommodities.map((commodity) => {
            const selected = selectedCommodities.includes(commodity);
            const display = getCropDisplay(commodity, locale);
            const cropImage = getCropImage(commodity);
            return (
              <GlassShatterButton
                key={commodity}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCommodity(commodity)}
                className={`flex min-h-[52px] cursor-pointer items-center justify-between gap-2 rounded-2xl px-2.5 py-2 text-left text-xs font-bold transition-all ${
                  selected
                    ? "border-2 border-amber-500 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 text-amber-950 shadow-sm"
                    : "border border-stone-200 bg-white text-slate-700 hover:bg-amber-50/50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Image
                    src={cropImage.src}
                    alt={display.name}
                    width={28}
                    height={28}
                    className="h-7 w-7 shrink-0 rounded-lg border border-amber-200/70 object-cover"
                  />
                  <span className="line-clamp-2 leading-snug">
                    {display.name}
                  </span>
                </span>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </GlassShatterButton>
            );
          })}
        </div>
      </div>

      {/* Save Preferences CTA */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200/80 pt-4">
        <GlassShatterButton
          type="submit"
          disabled={isSaving}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.auth.profile.savingLabel}</span>
            </>
          ) : (
            <span>{t.auth.profile.saveButton}</span>
          )}
        </GlassShatterButton>
      </div>
    </motion.form>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { t } = useLanguage();
  const {
    user,
    authLoading,
    farmerProfile,
    isLoadingProfile,
    setFarmerProfileState,
  } = useAuthAndSaved();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/profile");
    }
  }, [authLoading, user, router]);

  if (authLoading || isLoadingProfile || !user) {
    return (
      <div className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#F7F2EA] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-6 py-4 text-sm font-bold text-slate-800 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
          <span>{t.auth.sessionCheckingLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-72px)] overflow-hidden bg-[#F7F2EA] text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-80 w-96 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl"
      />

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-2xs transition-colors hover:bg-amber-50 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-amber-600" />
            <span>{t.auth.profile.backToCalculator}</span>
          </Link>
        </div>

        <ProfileEditor
          key={`${user.id}-${farmerProfile?.updated_at ?? "new"}`}
          user={user}
          initialProfile={farmerProfile}
          onSaved={(saved) => setFarmerProfileState(saved)}
        />
      </main>
    </div>
  );
}
