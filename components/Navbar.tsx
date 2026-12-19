"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bookmark,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  UserCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { useLanguage } from "@/components/LanguageProvider";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();
  const {
    user,
    authLoading,
    farmerProfile,
    savedCalculations,
    openDrawer,
    signOut,
    isVoicePlaying,
    isVoiceLoading,
    hasVoiceHandler,
    triggerVoiceReadout,
  } = useAuthAndSaved();

  // Login page provides its own centered emblem and top-right toggle
  if (pathname === "/login") {
    return null;
  }

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("kisanbhav_demo_mode");
    }
    await signOut();
    if (pathname === "/profile") {
      router.replace("/login");
    }
  };

  const displayIdentity =
    farmerProfile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    t.auth.profile.navBadge;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-cream/95 backdrop-blur-md shadow-[0_2px_10px_rgba(27,94,32,0.06)]">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:min-h-[72px] sm:gap-4 sm:px-6 lg:flex-nowrap lg:px-8">
        {/* Left: Emblem Logo + Title + Desktop Region Pill */}
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 sm:gap-3.5"
        >
          <Image
            src="/images/kisanbhav-logo.png"
            alt="KisanBhav logo"
            width={40}
            height={40}
            priority
            className="h-9 w-9 shrink-0 rounded-full border border-[#1B5E20]/20 object-cover shadow-sm sm:h-10 sm:w-10"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="truncate text-base font-extrabold tracking-tight text-primary sm:text-xl">
                {t.brand.name}
              </span>

              <span className="hidden items-center gap-1.5 rounded-full border border-primary/15 bg-primary-light/75 px-3 py-1 text-xs font-semibold text-primary lg:inline-flex">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-accent"
                  strokeWidth={2.25}
                />
                <span className="whitespace-nowrap">{t.nav.regionTag}</span>
              </span>
            </div>
            <p className="hidden truncate text-[11px] font-medium text-muted sm:block sm:text-xs">
              {t.brand.subtitle}
            </p>
          </div>
        </Link>

        {/* Right: Liquid-Glass Auth / Profile Controls + Header Listen Pill + Language Toggle */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5 lg:flex-nowrap">
          {!authLoading &&
            (user ? (
              <>
                <Link
                  href="/profile"
                  className="inline-flex max-w-[180px] items-center gap-1.5 truncate rounded-full border border-amber-300/70 bg-white/85 px-2.5 py-1.5 text-xs font-bold text-slate-900 shadow-2xs backdrop-blur-md transition-colors hover:border-amber-400 hover:bg-amber-50 sm:px-3.5 sm:text-sm"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span className="truncate">{displayIdentity}</span>
                  {farmerProfile?.daily_alerts_enabled && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                    />
                  )}
                </Link>

                <button
                  type="button"
                  onClick={openDrawer}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300 bg-gradient-to-r from-amber-100 to-orange-100 px-2.5 py-1.5 text-xs font-bold text-amber-950 shadow-2xs transition-colors hover:from-amber-200 hover:to-orange-200 sm:px-3.5 sm:text-sm"
                >
                  <Bookmark className="h-3.5 w-3.5 text-amber-700" />
                  <span className="whitespace-nowrap">
                    {t.auth.savedNavButton(savedCalculations.length)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-stone-200 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs backdrop-blur-md transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:px-3 sm:text-sm"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {t.auth.signOutButton}
                  </span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white/85 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-2xs backdrop-blur-md transition-colors hover:bg-amber-50 sm:px-4 sm:text-sm"
              >
                <LogIn className="h-3.5 w-3.5 text-amber-700" />
                <span className="whitespace-nowrap">
                  {t.auth.loginNavButton}
                </span>
              </Link>
            ))}

          {/* Prominent Guided Voice Summary Pill (left of Kannada | English toggle) */}
          {pathname === "/" && hasVoiceHandler && (
            <button
              type="button"
              onClick={triggerVoiceReadout}
              aria-pressed={isVoicePlaying || isVoiceLoading}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-sm transition-all hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-5 sm:py-2.5 sm:text-base ${
                isVoicePlaying
                  ? "animate-pulse border-2 border-teal-500 bg-teal-50 text-teal-950"
                  : isVoiceLoading
                    ? "border-2 border-amber-500 bg-amber-100 text-amber-950"
                    : "border-2 border-amber-400 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 text-slate-950 hover:from-amber-400 hover:to-orange-400"
              }`}
            >
              {isVoiceLoading ? (
                <>
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-amber-800" />
                  <span className="whitespace-nowrap">
                    {locale === "kn" ? "ಲೋಡ್ ಆಗುತ್ತಿದೆ..." : "Loading..."}
                  </span>
                </>
              ) : isVoicePlaying ? (
                <>
                  <VolumeX className="h-5 w-5 shrink-0 text-teal-700" />
                  <span className="whitespace-nowrap">ನಿಲ್ಲಿಸಿ • Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-5 w-5 shrink-0 text-amber-950" />
                  <span className="whitespace-nowrap">ಕೇಳಿ • Listen</span>
                </>
              )}
            </button>
          )}

          <div
            role="group"
            aria-label={t.nav.toggleAriaLabel}
            className="inline-flex shrink-0 items-center rounded-full border-2 border-primary/25 bg-surface p-1 shadow-sm"
          >
            <button
              type="button"
              onClick={() => setLocale("kn")}
              aria-pressed={locale === "kn"}
              className={`relative cursor-pointer rounded-full px-2 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3.5 sm:py-1.5 sm:text-sm ${
                locale === "kn"
                  ? "text-slate-950"
                  : "text-slate-700 hover:text-amber-800"
              }`}
            >
              {locale === "kn" && (
                <motion.span
                  layoutId="kisanbhav-lang-pill"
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
              className="mx-0.5 select-none text-xs font-medium text-border sm:mx-1"
            >
              |
            </span>

            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`relative cursor-pointer rounded-full px-2 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3.5 sm:py-1.5 sm:text-sm ${
                locale === "en"
                  ? "text-slate-950"
                  : "text-slate-700 hover:text-amber-800"
              }`}
            >
              {locale === "en" && (
                <motion.span
                  layoutId="kisanbhav-lang-pill"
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
      </div>

      {/* Mobile Region Sub-bar (< lg) */}
      <div className="border-t border-border/70 bg-cream-soft/80 px-4 py-1.5 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 text-xs font-medium text-primary">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-accent"
              strokeWidth={2.25}
            />
            <span className="truncate">{t.nav.regionTag}</span>
          </span>
          <span className="shrink-0 font-semibold text-primary">
            {t.brand.stateTag}
          </span>
        </div>
      </div>
    </header>
  );
}
