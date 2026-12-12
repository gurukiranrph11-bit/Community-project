"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { getSupabaseClient } from "@/lib/supabase";

type AuthMode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [district, setDistrict] = useState("Mandya");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setNoticeMessage(null);
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage(t.auth.missingSupabaseError);
      return;
    }

    setIsGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage(t.auth.missingSupabaseError);
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        router.push("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              district,
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setNoticeMessage(t.auth.signUpConfirmNotice);
          setMode("signin");
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F7F2EA] text-slate-900">
      {/* Soft Golden-Amber Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-12 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-8 h-80 w-80 rounded-full bg-orange-300/15 blur-3xl"
      />

      {/* Top Navigation Row: Back to Calculator + ಕನ್ನಡ | English Pill Toggle */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/90 px-4 py-2 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:bg-amber-50 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-amber-600" />
          <span>{t.auth.backToCalculator}</span>
        </Link>

        <div
          role="group"
          aria-label={t.nav.toggleAriaLabel}
          className="inline-flex shrink-0 items-center rounded-full border-2 border-amber-400/50 bg-white p-1 shadow-sm"
        >
          <button
            type="button"
            onClick={() => setLocale("kn")}
            aria-pressed={locale === "kn"}
            className={`relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors sm:px-3.5 sm:text-sm ${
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
            className="mx-1 select-none text-xs font-medium text-stone-300"
          >
            |
          </span>

          <button
            type="button"
            onClick={() => setLocale("en")}
            aria-pressed={locale === "en"}
            className={`relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors sm:px-3.5 sm:text-sm ${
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

      {/* Main Centered Auth Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        {/* Centered Circular Emblem & Brand Title */}
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/images/kisanbhav-logo.png"
            alt="KisanBhav logo"
            width={68}
            height={68}
            priority
            className="h-16 w-16 rounded-full border-2 border-amber-400/70 object-cover shadow-md sm:h-[72px] sm:w-[72px]"
          />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav
          </h1>
          <p className="mt-1 text-xs font-medium text-stone-600 sm:text-sm">
            {t.auth.pageSubtitle}
          </p>
        </div>

        {/* Elevated White Auth Card */}
        <div className="rounded-3xl border border-stone-200/80 bg-white p-7 shadow-[0_20px_50px_rgba(17,24,39,0.08)] md:p-9">
          {/* Inline Error / Success Status Banners */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {noticeMessage && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900 sm:text-sm"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>{noticeMessage}</span>
            </div>
          )}

          {/* Primary Google OAuth Button */}
          <GlassShatterButton
            type="button"
            disabled={isGoogleLoading || isSubmitting}
            onClick={handleGoogleSignIn}
            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-stone-200 bg-white px-5 py-3.5 text-xs font-extrabold text-slate-900 shadow-sm transition-all hover:border-amber-400 hover:bg-amber-50/70 disabled:cursor-not-allowed disabled:opacity-65 sm:text-sm"
          >
            {isGoogleLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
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

          {/* OR Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-stone-200" />
            <span className="text-xs font-bold tracking-wide text-stone-400">
              {t.auth.orDivider}
            </span>
            <span className="h-px flex-1 bg-stone-200" />
          </div>

          {/* Segmented Auth Mode Tabs */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-[#F7F2EA] p-1.5">
            <button
              type="button"
              onClick={() => handleModeChange("signin")}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                mode === "signin"
                  ? "border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-sm"
                  : "text-slate-700 hover:bg-white/70"
              }`}
            >
              {t.auth.signInTab}
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("signup")}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                mode === "signup"
                  ? "border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-sm"
                  : "text-slate-700 hover:bg-white/70"
              }`}
            >
              {t.auth.signUpTab}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-bold text-slate-700 sm:text-sm"
                  >
                    {t.auth.fullNameLabel}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t.auth.fullNamePlaceholder}
                      className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/60 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                    />
                  </div>
                </div>

                {/* District / Village */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-district"
                    className="block text-xs font-bold text-slate-700 sm:text-sm"
                  >
                    {t.auth.districtLabel}
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
                    <select
                      id="auth-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/60 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                    >
                      <option value="Mandya">
                        {t.auth.districtOptions.Mandya}
                      </option>
                      <option value="Hassan">
                        {t.auth.districtOptions.Hassan}
                      </option>
                      <option value="Tumakuru">
                        {t.auth.districtOptions.Tumakuru}
                      </option>
                      <option value="Mysuru">
                        {t.auth.districtOptions.Mysuru}
                      </option>
                      <option value="Other">
                        {t.auth.districtOptions.Other}
                      </option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-bold text-slate-700 sm:text-sm"
              >
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/60 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold text-slate-700 sm:text-sm"
              >
                {t.auth.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full rounded-xl border border-stone-200 bg-[#F7F2EA]/60 py-3 pl-10 pr-11 text-sm font-semibold text-slate-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? t.auth.hidePasswordAria
                      : t.auth.showPasswordAria
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-stone-500 hover:bg-amber-50 hover:text-amber-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Primary Sunlit Saffron-Gold Submit Button */}
            <GlassShatterButton
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.auth.submittingLabel}</span>
                </>
              ) : (
                <span>
                  {mode === "signin" ? t.auth.signInSubmit : t.auth.signUpSubmit}
                </span>
              )}
            </GlassShatterButton>
          </form>

          {/* OR Divider */}
          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-stone-200" />
            <span className="text-xs font-bold tracking-wide text-stone-400">
              {t.auth.orDivider}
            </span>
            <span className="h-px flex-1 bg-stone-200" />
          </div>

          {/* Judge-Friendly Instant Demo Bypass Button */}
          <GlassShatterButton
            type="button"
            onClick={() => router.push("/")}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-xs font-bold text-amber-950 transition-colors hover:bg-amber-100 sm:text-sm"
          >
            <Sparkles className="h-4 w-4 text-amber-600" />
            <span>{t.auth.demoBypassButton}</span>
          </GlassShatterButton>
          <p className="mt-2 text-center text-[11px] font-medium text-stone-500">
            {t.auth.demoBypassHint}
          </p>
        </div>
      </main>
    </div>
  );
}
