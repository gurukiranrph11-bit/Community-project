"use client";

import { useEffect } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Loader2,
  RotateCcw,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useAuthAndSaved } from "@/components/AuthAndSavedProvider";
import { GlassShatterButton } from "@/components/GlassShatterButton";
import { useLanguage } from "@/components/LanguageProvider";
import { getCropImage } from "@/lib/cropImages";
import { formatINR, getCropDisplay } from "@/lib/i18n";

export function SavedCalculationsDrawer() {
  const { locale, t } = useLanguage();
  const {
    savedCalculations,
    isLoadingSaved,
    isDrawerOpen,
    closeDrawer,
    deleteCalculation,
    requestLoadCalculation,
  } = useAuthAndSaved();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  const formatSavedTimestamp = (iso: string) => {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat(locale === "kn" ? "kn-IN" : "en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/30 backdrop-blur-xs"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t.saved.drawerTitle}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-stone-200 bg-[#F7F2EA] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-stone-200/90 bg-white/80 px-5 py-5 backdrop-blur-md">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700">
                  <Bookmark className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {t.saved.drawerTitle}
                  </h2>
                  <p className="text-xs font-medium text-stone-600">
                    {t.saved.drawerSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label={t.saved.closeDrawerAria}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5">
              {isLoadingSaved ? (
                <div className="flex items-center justify-center py-12 text-amber-700">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : savedCalculations.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-2xs">
                  <Bookmark className="mx-auto mb-2.5 h-8 w-8 text-amber-500" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {t.saved.emptyTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {t.saved.emptyBody}
                  </p>
                </div>
              ) : (
                savedCalculations.map((item) => {
                  const cropDisplay = getCropDisplay(item.commodity, locale);
                  const varietyLabel =
                    !item.variety || item.variety === "ALL"
                      ? t.controls.allVarietiesOption
                      : t.varieties[item.variety] ?? item.variety;
                  const marketLabel =
                    t.markets[item.best_market] ?? item.best_market;

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Image
                            src={getCropImage(item.commodity).src}
                            alt={cropDisplay.name}
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-xl border border-amber-200/80 object-cover"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-slate-900">
                              {cropDisplay.name}
                            </h3>
                            <p className="truncate text-xs font-medium text-stone-500">
                              {varietyLabel} • {item.quantity_quintals}{" "}
                              {t.controls.qtlUnit}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteCalculation(item.id)}
                          aria-label={t.saved.deleteAria}
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2.5 tabular-nums">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900">
                            <Trophy className="h-3 w-3 shrink-0 text-amber-600" />
                            <span className="truncate">{marketLabel}</span>
                          </span>
                          <p className="whitespace-nowrap text-xs font-bold text-teal-700">
                            {formatINR(item.net_profit_per_qtl)}
                            {t.results.perQtlUnit}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className="block text-[10px] font-semibold text-stone-500">
                            {t.results.totalNetProfitLabel}
                          </span>
                          <span className="whitespace-nowrap text-base font-black text-amber-800">
                            {formatINR(item.total_net_profit)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 tabular-nums">
                        <span className="whitespace-nowrap">
                          ₹{item.transport_rate_per_km}
                          {t.controls.perKmSuffix} • ₹{item.hamali_per_qtl}
                          {t.controls.perQtlSuffix}
                        </span>
                        <span className="whitespace-nowrap">
                          {formatSavedTimestamp(item.created_at)}
                        </span>
                      </div>

                      <GlassShatterButton
                        type="button"
                        onClick={() => requestLoadCalculation(item)}
                        className="mt-3 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition-transform hover:scale-[1.01]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t.saved.loadButton}</span>
                      </GlassShatterButton>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
