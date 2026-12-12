"use client";

import { Database, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { LegalPageShell } from "@/components/LegalPageShell";
import { useLanguage } from "@/components/LanguageProvider";

const SECTIONS = [
  {
    icon: UserCheck,
    titleKn: "1. ನಾವು ಸಂಗ್ರಹಿಸುವ ಮಾಹಿತಿ (Authentication & Identity)",
    titleEn: "1. Information We Collect",
    bodyKn:
      "ಕಿಸಾನ್‌ಭಾವ್ Google Sign-In ಮತ್ತು ಇಮೇಲ್ ಲಾಗಿನ್ ಅನ್ನು ಕೇವಲ ರೈತರನ್ನು ಗುರುತಿಸಲು ಮತ್ತು ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ವಹಿಸಲು ಮಾತ್ರ ಬಳಸುತ್ತದೆ (ಹೆಸರು, ಇಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಆಯ್ಕೆಯ ಜಿಲ್ಲೆ).",
    bodyEn:
      "KisanBhav uses Google Sign-In and email authentication solely to identify the farmer and manage account access (your display name, email address, and optional district).",
  },
  {
    icon: Database,
    titleKn: "2. ಉಳಿಸಿದ ಮಂಡಿ ಲೆಕ್ಕಾಚಾರಗಳು (Saved Calculations)",
    titleEn: "2. Saved Mandi Calculations & Security",
    bodyKn:
      "ನೀವು ಉಳಿಸುವ ಬೆಳೆ, ಪ್ರಮಾಣ, ಸಾರಿಗೆ ವೆಚ್ಚ ಮತ್ತು ನಿವ್ವಳ ಲಾಭದ ಲೆಕ್ಕಾಚಾರಗಳನ್ನು Supabase PostgreSQL ನಲ್ಲಿ Row Level Security (RLS) ರಕ್ಷಣೆಯೊಂದಿಗೆ ಸಂಗ್ರಹಿಸಲಾಗುತ್ತದೆ. ನಿಮ್ಮ ಉಳಿಸಿದ ಲೆಕ್ಕಗಳನ್ನು ನೀವು ಮಾತ್ರ ನೋಡಬಹುದು ಮತ್ತು ಅಳಿಸಬಹುದು.",
    bodyEn:
      "Your saved crop, quintal, logistics, and net-profit calculations are stored securely in Supabase PostgreSQL protected by Row Level Security (RLS) so only your authenticated account can view, insert, or delete your records.",
  },
  {
    icon: Lock,
    titleKn: "3. ಮೂರನೇ ವ್ಯಕ್ತಿಗಳಿಗೆ ಮಾಹಿತಿ ಹಂಚಿಕೆ ಇಲ್ಲ (Zero Data Selling)",
    titleEn: "3. No Selling or Third-Party Sharing",
    bodyKn:
      "ನಾವು ಯಾವುದೇ ಜಾಹೀರಾತುದಾರರಿಗೆ, ದಲ್ಲಾಳಿಗಳಿಗೆ ಅಥವಾ ಮೂರನೇ ವ್ಯಕ್ತಿಗಳಿಗೆ ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ಎಂದಿಗೂ ಮಾರಾಟ ಮಾಡುವುದಿಲ್ಲ ಅಥವಾ ಹಂಚಿಕೊಳ್ಳುವುದಿಲ್ಲ.",
    bodyEn:
      "KisanBhav never sells, rents, or shares your personal information or calculation history with advertisers, brokers, or unrelated third parties.",
  },
];

export default function PrivacyPolicyPage() {
  const { locale } = useLanguage();

  return (
    <LegalPageShell
      title="Privacy Policy • ಗೌಪ್ಯತಾ ನೀತಿ — KisanBhav"
      subtitleKn="ನಿಮ್ಮ ಗೌಪ್ಯತೆ ಮತ್ತು ಕೃಷಿ ದತ್ತಾಂಶವನ್ನು ಸುರಕ್ಷಿತವಾಗಿಡಲು ಕಿಸಾನ್‌ಭಾವ್ ಬದ್ಧವಾಗಿದೆ."
      subtitleEn="How KisanBhav handles Google Sign-In, farmer profiles, and saved mandi profit calculations."
      updatedLabel={
        locale === "kn" ? "ಗೌಪ್ಯತಾ ಭರವಸೆ • RLS ಸುರಕ್ಷಿತ" : "Privacy & RLS Protected"
      }
      badgeIcon={<ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />}
      otherPageHref="/terms"
      otherPageLabelKn="ಸೇವಾ ನಿಯಮಗಳು • Terms of Service"
      otherPageLabelEn="Terms of Service • ಸೇವಾ ನಿಯಮಗಳು"
    >
      {/* Always-visible bilingual summary banner */}
      <div className="rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 text-sm leading-relaxed text-slate-800">
        <p className="font-semibold">
          KisanBhav uses Google Sign-In and email authentication solely to
          identify the farmer and store saved mandi profit calculations
          securely in Supabase PostgreSQL with Row Level Security, and never
          sells or shares personal data with third parties.
        </p>
        <p className="mt-2 font-kannada text-xs font-medium text-stone-700 sm:text-sm">
          ಕಿಸಾನ್‌ಭಾವ್ Google Sign-In ಮತ್ತು ಇಮೇಲ್ ಲಾಗಿನ್ ಅನ್ನು ಕೇವಲ ರೈತರನ್ನು ಗುರುತಿಸಲು
          ಮತ್ತು ಉಳಿಸಿದ ಮಂಡಿ ಲಾಭದ ಲೆಕ್ಕಾಚಾರಗಳನ್ನು Supabase PostgreSQL ನಲ್ಲಿ RLS
          ಸುರಕ್ಷತೆಯೊಂದಿಗೆ ಸಂಗ್ರಹಿಸಲು ಮಾತ್ರ ಬಳಸುತ್ತದೆ; ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ಎಂದಿಗೂ
          ಮಾರಾಟ ಅಥವಾ ಹಂಚಿಕೆ ಮಾಡುವುದಿಲ್ಲ.
        </p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section
              key={section.titleEn}
              className="rounded-2xl border border-stone-200 bg-[#FBF8F1] p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {locale === "kn" ? section.titleKn : section.titleEn}
                  </h2>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-stone-700 sm:text-sm">
                    {locale === "kn" ? section.bodyKn : section.bodyEn}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </LegalPageShell>
  );
}
