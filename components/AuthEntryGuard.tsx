"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { KisanBhavWorkspace } from "@/components/KisanBhavWorkspace";
import { useLanguage } from "@/components/LanguageProvider";
import type { MandiPriceRow } from "@/lib/mandi-data";
import { getSupabaseClient } from "@/lib/supabase";

interface AuthEntryGuardProps {
  initialRows: MandiPriceRow[];
}

export function AuthEntryGuard({ initialRows }: AuthEntryGuardProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const [entryState, setEntryState] = useState<
    "checking" | "authorized" | "redirecting"
  >("checking");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();

    async function checkSessionOrDemo() {
      const isDemo =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem("kisanbhav_demo_mode") === "true";

      let hasSession = false;
      if (supabase) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        hasSession = Boolean(session?.user);
      }

      if (!active) return;

      if (hasSession || isDemo) {
        setEntryState("authorized");
      } else {
        setEntryState("redirecting");
        router.replace("/login");
      }
    }

    checkSessionOrDemo();

    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const isDemo =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem("kisanbhav_demo_mode") === "true";
      if (session?.user || isDemo) {
        setEntryState("authorized");
      } else {
        setEntryState("redirecting");
        router.replace("/login");
      }
    });

    return () => {
      active = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [router]);

  if (entryState !== "authorized") {
    return (
      <div className="flex min-h-[calc(100vh-72px)] flex-col items-center justify-center bg-[#F7F2EA] px-4 text-center text-slate-900">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-stone-200 bg-white px-8 py-9 shadow-[0_18px_45px_rgba(17,24,39,0.08)]">
          <Image
            src="/images/kisanbhav-logo.png"
            alt="KisanBhav logo"
            width={56}
            height={56}
            priority
            className="h-14 w-14 rounded-full border-2 border-amber-400/70 object-cover shadow-sm"
          />
          <div className="flex items-center gap-2.5 text-sm font-bold text-slate-800 sm:text-base">
            <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
            <span>{t.auth.sessionCheckingLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  return <KisanBhavWorkspace initialRows={initialRows} />;
}
