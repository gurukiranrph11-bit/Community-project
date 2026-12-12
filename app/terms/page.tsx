"use client";

import { AlertTriangle, BarChart3, Scale, Truck } from "lucide-react";
import { LegalPageShell } from "@/components/LegalPageShell";
import { useLanguage } from "@/components/LanguageProvider";

const TERMS_SECTIONS = [
  {
    icon: BarChart3,
    titleKn: "1. ಸಾರ್ವಜನಿಕ AGMARKNET ದತ್ತಾಂಶ ಮೂಲ",
    titleEn: "1. Public AGMARKNET Data Source",
    bodyKn:
      "ಕಿಸಾನ್‌ಭಾವ್ ತೋರಿಸುವ ಮಂಡಿ ಮಾದರಿ ದರಗಳು (Modal Prices) ಸಾರ್ವಜನಿಕ AGMARKNET (data.gov.in) ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದ್ದು, ರೈತರಿಗೆ ಬೆಲೆ ಹೋಲಿಕೆ ಮತ್ತು ಶೈಕ್ಷಣಿಕ/ಸಲಹಾ ಸಹಾಯಕ್ಕಾಗಿ ಮಾತ್ರ ನೀಡಲಾಗುತ್ತದೆ.",
    bodyEn:
      "Mandi modal prices displayed on KisanBhav are sourced from public AGMARKNET (data.gov.in) records for advisory and educational decision support.",
  },
  {
    icon: Truck,
    titleKn: "2. ನಿವ್ವಳ ಲಾಭದ ಅಂದಾಜು ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬದಲಾವಣೆಗಳು",
    titleEn: "2. Net Profit Estimates & Real-Time Charges",
    bodyKn:
      "ನಿಜವಾದ ನಿವ್ವಳ ಲಾಭವು ಮಾರುಕಟ್ಟೆಯ ತಕ್ಷಣದ ದರಗಳು, ಬೆಳೆಯ ಗುಣಮಟ್ಟ, ತೇವಾಂಶ, ಸ್ಥಳೀಯ ಸಾಗಣೆ ದರ (₹/km) ಮತ್ತು ಹಮಾಲಿ/ಕಮಿಷನ್ ಶುಲ್ಕಗಳ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.",
    bodyEn:
      "Actual net take-home profit depends on real-time mandi auction rates, crop grade, local transport tariffs, and APMC hamali or handling charges on the day of sale.",
  },
  {
    icon: AlertTriangle,
    titleKn: "3. ಸಲಹಾ ಸ್ವರೂಪ ಮತ್ತು ಹೊಣೆಗಾರಿಕೆ",
    titleEn: "3. Advisory Use Only",
    bodyKn:
      "ಮಂಡಿಗೆ ಬೆಳೆ ಕೊಂಡೊಯ್ಯುವ ಮುನ್ನ ಸಂಬಂಧಿತ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯ ಇಂದಿನ ನೇರ ದರವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಲು ಶಿಫಾರಸು ಮಾಡಲಾಗುತ್ತದೆ.",
    bodyEn:
      "Farmers and users are encouraged to confirm live daily rates directly with their local APMC yard before dispatching produce.",
  },
];

export default function TermsOfServicePage() {
  const { locale } = useLanguage();

  return (
    <LegalPageShell
      title="Terms of Service • ಸೇವಾ ನಿಯಮಗಳು — KisanBhav"
      subtitleKn="ಕಿಸಾನ್‌ಭಾವ್ ಮಂಡಿ ದರ ಹೋಲಿಕೆ ವೇದಿಕೆಯ ಬಳಕೆಯ ನಿಯಮಗಳು ಮತ್ತು ದತ್ತಾಂಶ ಮಾರ್ಗಸೂಚಿ."
      subtitleEn="Usage guidelines and advisory notice for KisanBhav APMC price & net-profit comparisons."
      updatedLabel={
        locale === "kn"
          ? "AGMARKNET ಸಾರ್ವಜನಿಕ ದತ್ತಾಂಶ"
          : "AGMARKNET Advisory Terms"
      }
      badgeIcon={<Scale className="h-3.5 w-3.5 text-amber-700" />}
      otherPageHref="/privacy"
      otherPageLabelKn="ಗೌಪ್ಯತಾ ನೀತಿ • Privacy Policy"
      otherPageLabelEn="Privacy Policy • ಗೌಪ್ಯತಾ ನೀತಿ"
    >
      {/* Always-visible bilingual summary banner */}
      <div className="rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 text-sm leading-relaxed text-slate-800">
        <p className="font-semibold">
          Mandi modal prices are sourced from public AGMARKNET (data.gov.in)
          records for advisory and educational decision support, and actual net
          profit depends on real-time market rates and local transport/hamali
          charges.
        </p>
        <p className="mt-2 font-kannada text-xs font-medium text-stone-700 sm:text-sm">
          ಮಂಡಿ ಮಾದರಿ ದರಗಳನ್ನು ಸಾರ್ವಜನಿಕ AGMARKNET (data.gov.in) ದಾಖಲೆಗಳಿಂದ ಸಲಹಾ
          ಮತ್ತು ಶೈಕ್ಷಣಿಕ ನಿರ್ಧಾರ ಬೆಂಬಲಕ್ಕಾಗಿ ಪಡೆಯಲಾಗಿದೆ; ನಿಜವಾದ ನಿವ್ವಳ ಲಾಭವು
          ತಕ್ಷಣದ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಸ್ಥಳೀಯ ಸಾಗಣೆ/ಹಮಾಲಿ ವೆಚ್ಚಗಳ ಮೇಲೆ
          ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.
        </p>
      </div>

      <div className="space-y-4">
        {TERMS_SECTIONS.map((section) => {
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
