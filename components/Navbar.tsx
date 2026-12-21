"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { useLanguage } from "@/components/LanguageProvider";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  // Login page provides its own centered emblem and top-right toggle
  if (pathname === "/login") {
    return null;
  }

  const handleSignOut = async () => {
    setIsMobileMenuOpen(false);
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
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip border-b border-border bg-cream/95 shadow-[0_2px_10px_rgba(27,94,32,0.06)] backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:min-h-[72px] sm:gap-3 sm:px-6 lg:px-8">
        {/* Left: Emblem Logo + Title + Desktop Region Pill */}
        <Link
          href="/"
          className="flex min-w-0 shrink items-center gap-2 sm:gap-3"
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
              <span className="truncate text-sm font-extrabold tracking-tight text-primary sm:text-lg lg:text-xl">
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

        {/* Right: Single-line compact mobile header (< md) + full desktop controls (md+) */}
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 lg:gap-2.5">
          {/* Desktop/Tablet inline auth controls (hidden on < md; moved to collapsible menu) */}
          {!authLoading &&
            (user ? (
              <div className="hidden items-center gap-1.5 md:flex lg:gap-2">
                <Link
                  href="/profile"
                  className="inline-flex min-h-[40px] max-w-[150px] items-center gap-1.5 truncate rounded-full border border-amber-300/70 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-2xs backdrop-blur-md transition-colors hover:border-amber-400 hover:bg-amber-50 lg:max-w-[180px] lg:text-sm"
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
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-amber-300 bg-gradient-to-r from-amber-100 to-orange-100 px-3 py-1.5 text-xs font-bold text-amber-950 shadow-2xs transition-colors hover:from-amber-200 hover:to-orange-200 lg:text-sm"
                >
                  <Bookmark className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span className="whitespace-nowrap">
                    {t.auth.savedNavButton(savedCalculations.length)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label={t.auth.signOutButton}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border border-stone-200 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs backdrop-blur-md transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 lg:px-3 lg:text-sm"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">
                    {t.auth.signOutButton}
                  </span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden min-h-[40px] items-center gap-1.5 rounded-full border border-amber-300 bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-amber-950 shadow-2xs backdrop-blur-md transition-colors hover:bg-amber-50 md:inline-flex lg:text-sm"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="whitespace-nowrap">
                  {t.auth.loginNavButton}
                </span>
              </Link>
            ))}

          {/* Prominent Guided Voice Summary Pill (compact on mobile) */}
          {pathname === "/" && hasVoiceHandler && (
            <button
              type="button"
              onClick={triggerVoiceReadout}
              aria-pressed={isVoicePlaying || isVoiceLoading}
              aria-label={
                isVoicePlaying
                  ? locale === "kn"
                    ? "ನಿಲ್ಲಿಸಿ"
                    : "Stop audio"
                  : locale === "kn"
                    ? "ಕೇಳಿ"
                    : "Listen"
              }
              className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold shadow-sm transition-all hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm lg:min-h-[44px] lg:px-5 lg:text-base ${
                isVoicePlaying
                  ? "animate-pulse border-2 border-teal-500 bg-teal-50 text-teal-950"
                  : isVoiceLoading
                    ? "border-2 border-amber-500 bg-amber-100 text-amber-950"
                    : "border-2 border-amber-400 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 text-slate-950 hover:from-amber-400 hover:to-orange-400"
              }`}
            >
              {isVoiceLoading ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-800 sm:h-5 sm:w-5" />
                  <span className="hidden whitespace-nowrap sm:inline">
                    {locale === "kn" ? "ಲೋಡ್..." : "Loading..."}
                  </span>
                </>
              ) : isVoicePlaying ? (
                <>
                  <VolumeX className="h-4 w-4 shrink-0 text-teal-700 sm:h-5 sm:w-5" />
                  <span className="hidden whitespace-nowrap sm:inline">
                    {locale === "kn" ? "ನಿಲ್ಲಿಸಿ" : "Stop"}
                  </span>
                  <span className="hidden whitespace-nowrap lg:inline">
                    • {locale === "kn" ? "Stop" : "ನಿಲ್ಲಿಸಿ"}
                  </span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 shrink-0 text-amber-950 sm:h-5 sm:w-5" />
                  <span className="whitespace-nowrap">
                    {locale === "kn" ? "ಕೇಳಿ" : "Listen"}
                  </span>
                  <span className="hidden whitespace-nowrap lg:inline">
                    • {locale === "kn" ? "Listen" : "ಕೇಳಿ"}
                  </span>
                </>
              )}
            </button>
          )}

          {/* Language Toggle */}
          <div
            role="group"
            aria-label={t.nav.toggleAriaLabel}
            className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border-2 border-primary/25 bg-surface p-0.5 shadow-sm sm:p-1"
          >
            <button
              type="button"
              onClick={() => setLocale("kn")}
              aria-pressed={locale === "kn"}
              className={`relative min-h-[32px] cursor-pointer rounded-full px-2 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3 sm:py-1 sm:text-xs lg:px-3.5 lg:py-1.5 lg:text-sm ${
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
              <span className="relative z-10 whitespace-nowrap font-kannada">
                {t.nav.kannadaLabel}
              </span>
            </button>

            <span
              aria-hidden="true"
              className="mx-0.5 select-none text-[11px] font-medium text-border sm:mx-1"
            >
              |
            </span>

            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`relative min-h-[32px] cursor-pointer rounded-full px-2 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3 sm:py-1 sm:text-xs lg:px-3.5 lg:py-1.5 lg:text-sm ${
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
              <span className="relative z-10 whitespace-nowrap font-jakarta">
                {t.nav.englishLabel}
              </span>
            </button>
          </div>

          {/* Mobile Collapsible Menu Button (< md) */}
          {!authLoading && (
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-amber-300/80 bg-white/90 text-slate-800 shadow-2xs transition hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 md:hidden"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Mobile Account / Saved Menu (< md) */}
      <AnimatePresence>
        {isMobileMenuOpen && !authLoading && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Mobile account navigation"
            className="overflow-hidden border-t border-border/80 bg-[#FFFDF7] md:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-3">
              {user ? (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 shadow-2xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <UserCheck className="h-4 w-4 shrink-0 text-teal-600" />
                      <span className="truncate">{displayIdentity}</span>
                    </span>
                    {farmerProfile?.daily_alerts_enabled && (
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500"
                      />
                    )}
                  </Link>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openDrawer();
                      }}
                      className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-gradient-to-r from-amber-100 to-orange-100 px-3 py-2 text-xs font-bold text-amber-950"
                    >
                      <Bookmark className="h-4 w-4 shrink-0 text-amber-700" />
                      <span className="truncate">
                        {t.auth.savedNavButton(savedCalculations.length)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-rose-700"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.auth.signOutButton}</span>
                    </button>
                  </div>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-300 bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-2xs"
                >
                  <LogIn className="h-4 w-4 shrink-0 text-amber-950" />
                  <span>{t.auth.loginNavButton}</span>
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Mobile Region Sub-bar (< lg) */}
      <div className="border-t border-border/70 bg-cream-soft/80 px-3 py-1.5 sm:px-6 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 text-[11px] font-medium text-primary sm:text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-accent"
              strokeWidth={2.25}
            />
            <span className="truncate">{t.nav.regionTag}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap font-semibold text-primary">
            {t.brand.stateTag}
          </span>
        </div>
      </div>
    </header>
  );
}
