"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface LegalPageShellProps {
  title: string;
  subtitleKn: string;
  subtitleEn: string;
  updatedLabel: string;
  badgeIcon: ReactNode;
  otherPageHref: "/privacy" | "/terms";
  otherPageLabelKn: string;
  otherPageLabelEn: string;
  children: ReactNode;
}

/**
 * Shared sunlit layout wrapper for KisanBhav's bilingual legal pages.
 */
export function LegalPageShell({
  title,
  subtitleKn,
  subtitleEn,
  updatedLabel,
  badgeIcon,
  otherPageHref,
  otherPageLabelKn,
  otherPageLabelEn,
  children,
}: LegalPageShellProps) {
  const { locale } = useLanguage();

  return (
    <div className="relative min-h-[calc(100vh-72px)] overflow-hidden bg-[#F7F2EA] text-slate-900">
      {/* Soft Sunlit Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-80 w-96 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl"
      />

      <main className="relative z-10 mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Top Action Row */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-2xs transition-colors hover:bg-amber-50 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-amber-600" />
            <span>
              {locale === "kn"
                ? "ಲಾಗಿನ್‌ಗೆ ಹಿಂತಿರುಗಿ • Back to Login"
                : "Back to Login • ಲಾಗಿನ್‌ಗೆ ಹಿಂತಿರುಗಿ"}
            </span>
          </Link>

          <Link
            href={otherPageHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/80 px-3.5 py-2 text-xs font-bold text-stone-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-950"
          >
            <span>{locale === "kn" ? otherPageLabelKn : otherPageLabelEn}</span>
          </Link>
        </div>

        {/* Elevated Sunlit Card */}
        <article className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-[0_20px_50px_rgba(17,24,39,0.06)] sm:p-10">
          <header className="border-b border-stone-200/80 pb-6">
            <div className="mb-4 flex items-center gap-3">
              <Image
                src="/images/kisanbhav-logo.png"
                alt="KisanBhav logo"
                width={44}
                height={44}
                className="h-11 w-11 rounded-full border border-amber-300/80 object-cover shadow-xs"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                {badgeIcon}
                <span>{updatedLabel}</span>
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-stone-600 sm:text-base">
              {locale === "kn" ? subtitleKn : subtitleEn}
            </p>
          </header>

          <div className="mt-6 space-y-5">{children}</div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-5 text-xs font-semibold text-stone-600">
            <span>ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav (Mandya • Hassan • Tumakuru)</span>
            <Link
              href="/login"
              className="font-bold text-amber-700 underline-offset-4 hover:underline"
            >
              {locale === "kn"
                ? "ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ತೆರಳಿ →"
                : "Return to Login →"}
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
