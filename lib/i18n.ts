export type Locale = "kn" | "en";

export const DEFAULT_LOCALE: Locale = "kn";

export interface Translations {
  brand: {
    name: string;
    subtitle: string;
    stateTag: string;
  };
  nav: {
    regionTag: string;
    toggleAriaLabel: string;
    kannadaLabel: string;
    englishLabel: string;
  };
  hero: {
    badge: string;
    title: string;
    description: string;
    ctaLabel: string;
    updatedLabel: string;
    imageAlt: string;
    liveTag: string;
    mandiCountLabel: string;
    spreadLabel: string;
    sceneAriaLabel: string;
    story: {
      chip: string;
      beat1Headline: string;
      beat1Sub: string;
      hudCoords: string;
      hudMandi: string;
      hudStatus: string;
      scrollHint: string;
      beat2Vision: string;
      beat2Caption: string;
      beat3Tag: string;
      beat3Title: string;
      snapshotTitle: string;
      snapshotBadge: string;
      snapshotTrendLabel: string;
      snapshotCta: string;
      hotspotMandya: string;
      hotspotHassan: string;
      hotspotTumakuru: string;
      scrollDownCta: string;
    };
  };
  calculator: {
    sectionTitle: string;
    sectionSubtitle: string;
    liveTelemetryPill: string;
    bestMarketBadge: string;
    optimalMandiBadge: string;
    bestRealisationBadge: string;
    logisticsLabel: string;
    netRealisationLabel: string;
    profitLegend: string;
    logisticsLegend: string;
    kpiBestMarketLabel: string;
    kpiExtraGainLabel: string;
    kpiMarketsLabel: string;
    kpiMarketsCount: (count: number) => string;
    kpiBaselineNote: string;
    chartTitle: string;
    chartSubtitle: string;
    extraProfitCallout: (amountFormatted: string) => string;
    extraVsMandya: (amountFormatted: string) => string;
    extraVsNext: (amountFormatted: string, marketName: string) => string;
  };
  controls: {
    heading: string;
    selectCropLabel: string;
    activeBadge: string;
    crops: {
      Rice: {
        name: string;
        subname: string;
      };
      Tomato: {
        name: string;
        subname: string;
      };
    };
    varietyLabel: string;
    allVarietiesOption: string;
    quantityLabel: string;
    qtlUnit: string;
    decreaseQtyAria: string;
    increaseQtyAria: string;
    transportTitle: string;
    ratePerKmLabel: string;
    hamaliLabel: string;
    perKmSuffix: string;
    perQtlSuffix: string;
    defaultsHint: string;
    loadingCrops: string;
    loadingVarieties: string;
    fallbackCropSub: string;
  };
  results: {
    bestChoiceBadge: string;
    netProfitShort: string;
    totalNetProfitLabel: string;
    totalForQty: (totalFormatted: string, qty: number) => string;
    highestAfterDeductions: string;
    rankBadge: (rank: number) => string;
    bestChoiceTag: string;
    arrivalDateLabel: string;
    distanceLabel: string;
    kmUnit: string;
    modalPriceLabel: string;
    deductionLabel: string;
    netProfitCardLabel: string;
    totalPrefix: string;
    perQtlUnit: string;
    varietyTagPrefix: string;
    freshnessNote: string;
    emptyState: string;
  };
  footer: {
    builtFor: string;
    sourceNote: string;
  };
  auth: {
    loginNavButton: string;
    signOutButton: string;
    savedNavButton: (count: number) => string;
    backToCalculator: string;
    pageSubtitle: string;
    signInTab: string;
    signUpTab: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    districtLabel: string;
    districtOptions: {
      Mandya: string;
      Hassan: string;
      Tumakuru: string;
      Mysuru: string;
      Other: string;
    };
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    signInSubmit: string;
    signUpSubmit: string;
    submittingLabel: string;
    orDivider: string;
    googleSignInButton: string;
    googleRedirectingLabel: string;
    demoBypassButton: string;
    demoBypassHint: string;
    missingSupabaseError: string;
    signUpConfirmNotice: string;
    sessionCheckingLabel: string;
    gateway: {
      livePill: string;
      heroTitle: string;
      heroSubtitle: string;
      simTitle: string;
      simQtyBadge: (qty: number) => string;
      nearestLabel: string;
      optimalLabel: string;
      modalShort: string;
      deductionShort: string;
      netTakeHomeLabel: string;
      extraGainPrefix: string;
      tickerLabel: string;
      emailToggleLabel: string;
    };
  };
  saved: {
    saveButton: string;
    savingButton: string;
    savedBadge: string;
    guestPrompt: string;
    guestSignInLink: string;
    drawerTitle: string;
    drawerSubtitle: string;
    closeDrawerAria: string;
    emptyTitle: string;
    emptyBody: string;
    loadButton: string;
    deleteAria: string;
    savedOnPrefix: string;
  };
  markets: Record<string, string>;
  districts: Record<string, string>;
  varieties: Record<string, string>;
}

export const translations: Record<Locale, Translations> = {
  kn: {
    brand: {
      name: "ಕಿಸಾನ್‌ಭಾವ್",
      subtitle: "ರೈತರ ಮಂಡಿ ಬೆಲೆ ಮತ್ತು ನಿವ್ವಳ ಲಾಭ",
      stateTag: "ಕರ್ನಾಟಕ",
    },
    nav: {
      regionTag: "ಮಂಡ್ಯ • ಹಾಸನ • ತುಮಕೂರು",
      toggleAriaLabel: "ಭಾಷೆಯನ್ನು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಾಯಿಸಿ",
      kannadaLabel: "ಕನ್ನಡ",
      englishLabel: "English",
    },
    hero: {
      badge: "ಕರ್ನಾಟಕ ರೈತರಿಗಾಗಿ • ದೈನಂದಿನ ಎಪಿಎಂಸಿ ದರ",
      title: "ನಿಮ್ಮ ಬೆಳೆಗೆ ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ನೀಡುವ ಮಂಡಿಯನ್ನು ಹುಡುಕಿ",
      description:
        "ಮಂಡ್ಯ, ಹಾಸನ ಮತ್ತು ತುಮಕೂರು ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ದೈನಂದಿನ ಬೆಲೆಗಳನ್ನು ಸಾಗಣೆ ಮತ್ತು ಹಮಾಲಿ ವೆಚ್ಚ ಕಳೆದು ಹೋಲಿಸಿ, ನಿಮ್ಮ ಕೈಗೆ ಸಿಗುವ ನಿಜವಾದ ಲಾಭವನ್ನು ತಿಳಿಯಿರಿ.",
      ctaLabel: "ದರಗಳನ್ನು ಹೋಲಿಸಿ",
      updatedLabel: "ನವೀಕರಣ: 03 ಡಿಸೆಂ 2026 • ನೈಜ APMC ದತ್ತಾಂಶ",
      imageAlt: "ಮುಂಜಾನೆಯ ಬಿಸಿಲಿನಲ್ಲಿ ಮಂಡ್ಯದ ಹಚ್ಚ ಹಸಿರಿನ ಭತ್ತದ ಗದ್ದೆ",
      liveTag: "ತಾಜಾ ಎಪಿಎಂಸಿ ದರಗಳು",
      mandiCountLabel: "ಸಕ್ರಿಯ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು",
      spreadLabel: "ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್ ವ್ಯತ್ಯಾಸ",
      sceneAriaLabel: "ಮಂಡ್ಯ ಭತ್ತದ ಗದ್ದೆಯಲ್ಲಿ ರೈತ ಸಸಿ ನೆಡುತ್ತಿರುವ 3D ದೃಶ್ಯ",
      story: {
        chip: "ಮಂಡ್ಯ • ಹಾಸನ • ತುಮಕೂರು",
        beat1Headline: "ನಿಮ್ಮ ಬೆಳೆಗೆ ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ನೀಡುವ ಮಂಡಿ ತಿಳಿಯಿರಿ",
        beat1Sub: "ದೈನಂದಿನ APMC ದರಗಳು, ದೂರ ಮತ್ತು ಸಾರಿಗೆ ವೆಚ್ಚದ ನೈಜ ಲೆಕ್ಕಾಚಾರ",
        hudCoords: "LAT 12.5218° N • LON 76.8951° E",
        hudMandi: "MANDYA APMC",
        hudStatus: "ನೇರ ಮಾರುಕಟ್ಟೆ ದೃಶ್ಯ",
        scrollHint: "ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ",
        beat2Vision:
          "ಮಧ್ಯವರ್ತಿಗಳ ಗೊಂದಲವಿಲ್ಲದೆ, ಸಾರಿಗೆ ವೆಚ್ಚ ಕಳೆದು ನಿಖರ ನಿವ್ವಳ ಲಾಭ ತಿಳಿಯಿರಿ",
        beat2Caption: "ಮಂಡ್ಯದಿಂದ ಹಾಸನ ಮತ್ತು ತುಮಕೂರು ಎಪಿಎಂಸಿ ವರೆಗೆ",
        beat3Tag: "ಭತ್ತದ ಗದ್ದೆ • ನೇರ ವೀಕ್ಷಣೆ",
        beat3Title: "ನಿಮ್ಮ ಬೆಳೆಗೆ ಉತ್ತಮ ಮಂಡಿ ಆಯ್ಕೆ ಈಗ ಕೈಯಲ್ಲೇ",
        snapshotTitle: "Agmarknet ಲೈವ್ ಸ್ನ್ಯಾಪ್‌ಶಾಟ್",
        snapshotBadge: "ಇಂದಿನ ದರ",
        snapshotTrendLabel: "7-ದಿನಗಳ ಮಾದರಿ ದರ ಏರಿಳಿತ",
        snapshotCta: "ಲೆಕ್ಕಾಚಾರಕ್ಕೆ ತೆರಳಿ",
        hotspotMandya: "ಮಂಡ್ಯ APMC • 0 km",
        hotspotHassan: "ಹಾಸನ APMC • 110 km",
        hotspotTumakuru: "ತುಮಕೂರು APMC • 130 km",
        scrollDownCta: "ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ • Scroll Down",
      },
    },
    calculator: {
      sectionTitle: "ಮಂಡಿ ನಿವ್ವಳ ಲಾಭ ವಿಶ್ಲೇಷಣೆ",
      sectionSubtitle: "Net Mandi Profit Intelligence",
      liveTelemetryPill: "Agmarknet ನೇರ ದತ್ತಾಂಶ • ಮಂಡ್ಯ • ಹಾಸನ • ತುಮಕೂರು",
      bestMarketBadge: "ಅತ್ಯುತ್ತಮ ಮಂಡಿ • Best Market",
      optimalMandiBadge: "🏆 ಅತ್ಯುತ್ತಮ ಮಾರುಕಟ್ಟೆ • #1 Optimal Mandi",
      bestRealisationBadge: "🏆 #1 ಅತ್ಯುತ್ತಮ ನಿವ್ವಳ ಆದಾಯ",
      logisticsLabel: "ಸಾಗಣೆ ವೆಚ್ಚ",
      netRealisationLabel: "ನಿವ್ವಳ ಆದಾಯ",
      profitLegend: "ನಿವ್ವಳ ಲಾಭ",
      logisticsLegend: "ಸಾಗಣೆ + ಹಮಾಲಿ",
      kpiBestMarketLabel: "ಅತ್ಯುತ್ತಮ ಮಾರುಕಟ್ಟೆ (#1)",
      kpiExtraGainLabel: "ಹೆಚ್ಚುವರಿ ಲಾಭ (ಮಂಡ್ಯ APMC ಗಿಂತ)",
      kpiMarketsLabel: "ಸಕ್ರಿಯ ದತ್ತಾಂಶ ಮತ್ತು ಮಂಡಿಗಳು",
      kpiMarketsCount: (count) => `${count} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು`,
      kpiBaselineNote: "ಸ್ಥಳೀಯ ಮಂಡ್ಯ ದರವೇ ಅತ್ಯುತ್ತಮ",
      chartTitle: "ನಿವ್ವಳ ಲಾಭ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚದ ಹೋಲಿಕೆ",
      chartSubtitle: "ಪ್ರತಿ ಮಂಡಿಯ ಮಾದರಿ ಬೆಲೆಯಲ್ಲಿ ನಿವ್ವಳ ಲಾಭ ಹಾಗೂ ಸಾಗಣೆ ವೆಚ್ಚದ ಪಾಲು",
      extraProfitCallout: (amountFormatted) => `+${amountFormatted} ಹೆಚ್ಚುವರಿ ಲಾಭ`,
      extraVsMandya: (amountFormatted) =>
        `ಮಂಡ್ಯ APMC ಗಿಂತ +${amountFormatted} ಹೆಚ್ಚು`,
      extraVsNext: (amountFormatted, marketName) =>
        `${marketName} ಗಿಂತ +${amountFormatted} ಹೆಚ್ಚು`,
    },
    controls: {
      heading: "ಬೆಳೆ ಮತ್ತು ವೆಚ್ಚದ ವಿವರ",
      selectCropLabel: "ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ",
      activeBadge: "ಆಯ್ಕೆ",
      crops: {
        Rice: {
          name: "ಭತ್ತ",
          subname: "Rice (Paddy)",
        },
        Tomato: {
          name: "ಟೊಮ್ಯಾಟೊ",
          subname: "Tomato",
        },
      },
      varietyLabel: "ತಳಿ (Variety)",
      allVarietiesOption: "ಎಲ್ಲಾ ತಳಿಗಳು (ತಾಜಾ ದರ)",
      quantityLabel: "ಪ್ರಮಾಣ (ಕ್ವಿಂಟಾಲ್‌ಗಳಲ್ಲಿ)",
      qtlUnit: "ಕ್ವಿಂಟಾಲ್",
      decreaseQtyAria: "ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ",
      increaseQtyAria: "ಪ್ರಮಾಣ ಹೆಚ್ಚಿಸಿ",
      transportTitle: "ಸಾರಿಗೆ ವೆಚ್ಚ (Transport Cost)",
      ratePerKmLabel: "₹ / ಕಿ.ಮೀ (ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್)",
      hamaliLabel: "ಹಮಾಲಿ ₹ / ಕ್ವಿಂಟಾಲ್",
      perKmSuffix: "/ಕಿ.ಮೀ",
      perQtlSuffix: "/ಕ್ವಿಂ",
      defaultsHint:
        "* ಪೂರ್ವನಿಯೋಜಿತ ದರ: ₹0.30/ಕಿ.ಮೀ ಸಾಗಣೆ + ₹25/ಕ್ವಿಂಟಾಲ್ ಹಮಾಲಿ (ಲೋಡಿಂಗ್/ಅನ್‌ಲೋಡಿಂಗ್).",
      loadingCrops: "ಬೆಳೆಗಳ ಪಟ್ಟಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
      loadingVarieties: "ತಳಿಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
      fallbackCropSub: "ಎಪಿಎಂಸಿ ಬೆಳೆ",
    },
    results: {
      bestChoiceBadge: "#1 ಅತ್ಯುತ್ತಮ ನಿವ್ವಳ ಲಾಭ",
      netProfitShort: "ನಿವ್ವಳ ಲಾಭ",
      totalNetProfitLabel: "ಒಟ್ಟು ನಿವ್ವಳ ಲಾಭ",
      totalForQty: (totalFormatted, qty) =>
        `${qty} ಕ್ವಿಂಟಾಲ್‌ಗೆ ಒಟ್ಟು ${totalFormatted}`,
      highestAfterDeductions: "ಸಾಗಣೆ ಮತ್ತು ಹಮಾಲಿ ಕಳೆದ ನಂತರ ಅತಿ ಹೆಚ್ಚು ಆದಾಯ",
      rankBadge: (rank) => `ಶ್ರೇಣಿ #${rank}`,
      bestChoiceTag: "ಉತ್ತಮ ಆಯ್ಕೆ",
      arrivalDateLabel: "ಆವಕ ದಿನಾಂಕ:",
      distanceLabel: "ದೂರ:",
      kmUnit: "ಕಿ.ಮೀ",
      modalPriceLabel: "ಮಾದರಿ ಬೆಲೆ",
      deductionLabel: "ಸಾಗಣೆ + ಹಮಾಲಿ",
      netProfitCardLabel: "ನಿವ್ವಳ ಲಾಭ (Net Profit)",
      totalPrefix: "ಒಟ್ಟು:",
      perQtlUnit: "/ಕ್ವಿಂ",
      varietyTagPrefix: "ತಳಿ:",
      freshnessNote: "ಕಳೆದ 10 ದಿನಗಳ ತಾಜಾ ಮಾರುಕಟ್ಟೆ ಆವಕ",
      emptyState: "ಈ ಬೆಳೆ ಮತ್ತು ತಳಿಗೆ ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ದತ್ತಾಂಶ ಲಭ್ಯವಿಲ್ಲ.",
    },
    footer: {
      builtFor: "ಕಿಸಾನ್‌ಭಾವ್ • ಕರ್ನಾಟಕದ ರೈತರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ",
      sourceNote:
        "ಮಂಡ್ಯ, ಹಾಸನ ಮತ್ತು ತುಮಕೂರು ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಆವಕ ದತ್ತಾಂಶ ಆಧಾರಿತ",
    },
    auth: {
      loginNavButton: "ಲಾಗಿನ್ • Login",
      signOutButton: "ಹೊರಹೋಗಿ",
      savedNavButton: (count) => `ಉಳಿಸಿದ ಲೆಕ್ಕಗಳು (${count})`,
      backToCalculator: "ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ಗೆ ಹಿಂತಿರುಗಿ",
      pageSubtitle: "ನಿಮ್ಮ ಮಂಡಿ ಲೆಕ್ಕಾಚಾರಗಳನ್ನು ಉಳಿಸಲು ಮತ್ತು ಹೋಲಿಸಲು ಲಾಗಿನ್ ಆಗಿ",
      signInTab: "ಲಾಗಿನ್ • Sign In",
      signUpTab: "ಹೊಸ ಖಾತೆ • Create Account",
      fullNameLabel: "ಪೂರ್ಣ ಹೆಸರು",
      fullNamePlaceholder: "ಉದಾ: ರಮೇಶ್ ಗೌಡ",
      districtLabel: "ಜಿಲ್ಲೆ / ಗ್ರಾಮ",
      districtOptions: {
        Mandya: "ಮಂಡ್ಯ (Mandya)",
        Hassan: "ಹಾಸನ (Hassan)",
        Tumakuru: "ತುಮಕೂರು (Tumakuru)",
        Mysuru: "ಮೈಸೂರು (Mysuru)",
        Other: "ಇತರೆ (Other)",
      },
      emailLabel: "ಇಮೇಲ್ ವಿಳಾಸ",
      emailPlaceholder: "farmer@example.com",
      passwordLabel: "ಪಾಸ್‌ವರ್ಡ್",
      passwordPlaceholder: "ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು",
      showPasswordAria: "ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ",
      hidePasswordAria: "ಪಾಸ್‌ವರ್ಡ್ ಮರೆಮಾಡಿ",
      signInSubmit: "ಲಾಗಿನ್ ಆಗಿ",
      signUpSubmit: "ಖಾತೆ ರಚಿಸಿ",
      submittingLabel: "ಪ್ರಕ್ರಿಯೆ ನಡೆಯುತ್ತಿದೆ...",
      orDivider: "ಅಥವಾ • OR",
      googleSignInButton: "Google ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ • Continue with Google",
      googleRedirectingLabel: "Google ಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ...",
      demoBypassButton: "ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ • Continue as Demo Farmer",
      demoBypassHint: "ನೋಂದಣಿ ಇಲ್ಲದೆ ತಕ್ಷಣ ಕ್ಯಾಲ್ಕುಲೇಟರ್ ಪರೀಕ್ಷಿಸಿ",
      missingSupabaseError:
        "Supabase Auth ಪರಿಸರ ಕೀಗಳು (.env.local) ಇನ್ನೂ ಸೆಟ್ ಆಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಡೆಮೊ ರೈತರಾಗಿ ಮುಂದುವರಿಯಿರಿ.",
      signUpConfirmNotice:
        "ಖಾತೆ ರಚಿಸಲಾಗಿದೆ! ನಿಮ್ಮ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಲಾಗಿನ್ ಮಾಡಿ.",
      sessionCheckingLabel: "ಕಿಸಾನ್‌ಭಾವ್ ಪ್ರವೇಶ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
      gateway: {
        livePill: "ಲೈವ್ ಮಂಡಿ ಕಮಾಂಡ್ ಗೇಟ್‌ವೇ",
        heroTitle: "ಬೆಳೆ ಮಾರಾಟಕ್ಕೂ ಮುನ್ನ ನಿಮ್ಮ ನಿಜವಾದ ನಿವ್ವಳ ಲಾಭ ನೋಡಿ",
        heroSubtitle:
          "ಹತ್ತಿರದ ಮಂಡಿಗಿಂತ ಉತ್ತಮ ಮಂಡಿಯಲ್ಲಿ ಸಾರಿಗೆ ಮತ್ತು ಹಮಾಲಿ ಕಳೆದು ಎಷ್ಟು ಹೆಚ್ಚು ಹಣ ಉಳಿಯುತ್ತದೆ ಎಂಬುದನ್ನು ತಕ್ಷಣ ಹೋಲಿಸಿ.",
        simTitle: "ಲೈವ್ ಲಾಭದ ನೈಜ ಹೋಲಿಕೆ",
        simQtyBadge: (qty) => `${qty} ಕ್ವಿಂಟಾಲ್‌ಗೆ`,
        nearestLabel: "ಹತ್ತಿರದ ಮಂಡಿ",
        optimalLabel: "ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ",
        modalShort: "ಮಾದರಿ ದರ",
        deductionShort: "ಸಾಗಣೆ + ಹಮಾಲಿ",
        netTakeHomeLabel: "ಕೈಗೆ ಸಿಗುವ ನಿವ್ವಳ ಹಣ",
        extraGainPrefix: "ಹೆಚ್ಚುವರಿ ಲಾಭ:",
        tickerLabel: "ಲೈವ್ APMC ದರಗಳು",
        emailToggleLabel: "ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ",
      },
    },
    saved: {
      saveButton: "ಉಳಿಸಿ • Save Calculation",
      savingButton: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
      savedBadge: "ಉಳಿಸಲಾಗಿದೆ! • Saved",
      guestPrompt: "ಮಂಡಿ ಲಾಭದ ಲೆಕ್ಕಾಚಾರಗಳನ್ನು ಉಳಿಸಲು ಲಾಗಿನ್ ಆಗಿ",
      guestSignInLink: "ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ತೆರಳಿ",
      drawerTitle: "ಉಳಿಸಿದ ಲೆಕ್ಕಾಚಾರಗಳು",
      drawerSubtitle: "ಹಳೆಯ ಮಂಡಿ ಲಾಭದ ಲೆಕ್ಕಗಳನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಮರುಲೋಡ್ ಮಾಡಿ",
      closeDrawerAria: "ಪ್ಯಾನಲ್ ಮುಚ್ಚಿ",
      emptyTitle: "ಇನ್ನೂ ಯಾವುದೇ ಲೆಕ್ಕಾಚಾರ ಉಳಿಸಲಾಗಿಲ್ಲ",
      emptyBody:
        "ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವ 'ಉಳಿಸಿ' ಬಟನ್ ಒತ್ತುವ ಮೂಲಕ ನಿಮ್ಮ ಬೆಳೆ ಲೆಕ್ಕಗಳನ್ನು ಇಲ್ಲಿ ಸಂಗ್ರಹಿಸಿ.",
      loadButton: "ಮರುಲೋಡ್ • Load",
      deleteAria: "ಲೆಕ್ಕಾಚಾರ ಅಳಿಸಿ",
      savedOnPrefix: "ಉಳಿಸಿದ ದಿನಾಂಕ:",
    },
    markets: {
      "Mandya APMC": "ಮಂಡ್ಯ APMC",
      "Maddur APMC": "ಮದ್ದೂರು APMC",
      "Srirangapattana APMC": "ಶ್ರೀರಂಗಪಟ್ಟಣ APMC",
      "Pandavapura APMC": "ಪಾಂಡವಪುರ APMC",
      "Malavalli APMC": "ಮಳವಳ್ಳಿ APMC",
      "K.R. Pet APMC": "ಕೆ.ಆರ್. ಪೇಟೆ APMC",
      "Nagamangala APMC": "ನಾಗಮಂಗಲ APMC",
      "Channarayapatna APMC": "ಚನ್ನರಾಯಪಟ್ಟಣ APMC",
      "Hassan APMC": "ಹಾಸನ APMC",
      "Tumakuru APMC": "ತುಮಕೂರು APMC",
      "Belur APMC": "ಬೇಲೂರು APMC",
      "Arasikere APMC": "ಅರಸೀಕೆರೆ APMC",
      "Kunigal APMC": "ಕುಣಿಗಲ್ APMC",
      "Gubbi APMC": "ಗುಬ್ಬಿ APMC",
      "Tiptur APMC": "ತಿಪಟೂರು APMC",
      "Turvekere APMC": "ತುರುವೇಕೆರೆ APMC",
      "Madhugiri APMC": "ಮಧುಗಿರಿ APMC",
      "Huliyar APMC": "ಹುಳಿಯಾರ್ APMC",
      "Sira APMC": "ಶಿರಾ APMC",
    },
    districts: {
      Mandya: "ಮಂಡ್ಯ",
      Hassan: "ಹಾಸನ",
      Tumakuru: "ತುಮಕೂರು",
    },
    varieties: {
      "Broken Rice": "ನುಚ್ಚು ಅಕ್ಕಿ (Broken Rice)",
      Jaya: "ಜಯಾ (Jaya)",
      Medium: "ಮಧ್ಯಮ (Medium)",
      Coarse: "ದಪ್ಪ ಅಕ್ಕಿ (Coarse)",
      Other: "ಇತರೆ ತಳಿ (Other)",
      Tomato: "ನಾಟಿ ಟೊಮ್ಯಾಟೊ (Tomato)",
      "Sona Masoori": "ಸೋನಾ ಮಸೂರಿ (Sona Masoori)",
      Jyothi: "ಜ್ಯೋತಿ (Jyothi)",
      "IR-64": "ಐಆರ್-64 (IR-64)",
      Nattu: "ನಾಟಿ ಟೊಮ್ಯಾಟೊ (Nattu)",
      Hybrid: "ಹೈಬ್ರಿಡ್ (Hybrid)",
      Sankranthi: "ಸಂಕ್ರಾಂತಿ (Sankranthi)",
    },
  },
  en: {
    brand: {
      name: "KisanBhav",
      subtitle: "Mandi Price & Net Profit Guide",
      stateTag: "Karnataka",
    },
    nav: {
      regionTag: "Mandya • Hassan • Tumakuru",
      toggleAriaLabel: "Switch language between Kannada and English",
      kannadaLabel: "ಕನ್ನಡ",
      englishLabel: "English",
    },
    hero: {
      badge: "For Karnataka Farmers • Daily APMC Rates",
      title: "Find the Best Mandi for Maximum Net Profit",
      description:
        "Compare live APMC prices across Mandya, Hassan & Tumakuru after transport and hamali costs.",
      ctaLabel: "Compare Rates",
      updatedLabel: "Updated: 03 Dec 2026 • Verified APMC Data",
      imageAlt: "Lush sunlit paddy field in Mandya, Karnataka",
      liveTag: "Live APMC Rates",
      mandiCountLabel: "Active APMC Mandis",
      spreadLabel: "Diff/Qtl",
      sceneAriaLabel: "Interactive 3D Mandya paddy field with farmer planting rice saplings",
      story: {
        chip: "MANDYA • HASSAN • TUMAKURU",
        beat1Headline: "Find the Best Mandi for Maximum Net Profit",
        beat1Sub:
          "Compare live APMC prices across Mandya, Hassan & Tumakuru after transport and hamali costs.",
        hudCoords: "LAT 12.5218° N • LON 76.8951° E",
        hudMandi: "MANDYA APMC",
        hudStatus: "AERIAL TELEMETRY",
        scrollHint: "Scroll to fly in",
        beat2Vision:
          "From raw mandi rates to real net profit after transport",
        beat2Caption: "Across Mandya, Hassan & Tumakuru APMCs",
        beat3Tag: "EYE-LEVEL FIELD VIEW",
        beat3Title: "Every quintal priced against real haulage cost",
        snapshotTitle: "Agmarknet Live Snapshot",
        snapshotBadge: "LIVE FEED",
        snapshotTrendLabel: "7-Day Modal Price Curve",
        snapshotCta: "Open Calculator",
        hotspotMandya: "Mandya APMC • 0 km",
        hotspotHassan: "Hassan APMC • 110 km",
        hotspotTumakuru: "Tumakuru APMC • 130 km",
        scrollDownCta: "ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ • Scroll Down",
      },
    },
    calculator: {
      sectionTitle: "Net Mandi Profit Intelligence",
      sectionSubtitle: "ಮಂಡಿ ನಿವ್ವಳ ಲಾಭ ವಿಶ್ಲೇಷಣೆ",
      liveTelemetryPill: "Agmarknet Live • Mandya • Hassan • Tumakuru",
      bestMarketBadge: "Best Market",
      optimalMandiBadge: "🏆 ಅತ್ಯುತ್ತಮ ಮಾರುಕಟ್ಟೆ • #1 Optimal Mandi",
      bestRealisationBadge: "🏆 #1 Best Net Realisation",
      logisticsLabel: "Logistics",
      netRealisationLabel: "Net Realisation",
      profitLegend: "Net Profit",
      logisticsLegend: "Logistics Cost",
      kpiBestMarketLabel: "Best Market (#1)",
      kpiExtraGainLabel: "Extra Gain vs Mandya APMC",
      kpiMarketsLabel: "Active Dataset & Markets",
      kpiMarketsCount: (count) => `${count} APMC Markets`,
      kpiBaselineNote: "Local Mandya rate leads",
      chartTitle: "Net Profit vs. Logistics Cost Comparison",
      chartSubtitle: "Side-by-side breakdown of net realisation and haulage cost per quintal",
      extraProfitCallout: (amountFormatted) => `+${amountFormatted} Extra Profit`,
      extraVsMandya: (amountFormatted) =>
        `+${amountFormatted} extra vs Mandya APMC`,
      extraVsNext: (amountFormatted, marketName) =>
        `+${amountFormatted} extra vs ${marketName}`,
    },
    controls: {
      heading: "Crop & Costs",
      selectCropLabel: "Select Crop",
      activeBadge: "Active",
      crops: {
        Rice: {
          name: "Rice (Paddy)",
          subname: "ಭತ್ತ",
        },
        Tomato: {
          name: "Tomato",
          subname: "ಟೊಮ್ಯಾಟೊ",
        },
      },
      varietyLabel: "Variety",
      allVarietiesOption: "All Varieties (Latest Rate)",
      quantityLabel: "Quantity (Quintals)",
      qtlUnit: "Qtl",
      decreaseQtyAria: "Decrease quantity",
      increaseQtyAria: "Increase quantity",
      transportTitle: "Transport Cost",
      ratePerKmLabel: "₹ / km per Qtl",
      hamaliLabel: "Hamali ₹ / Qtl",
      perKmSuffix: "/km",
      perQtlSuffix: "/Qtl",
      defaultsHint:
        "* Defaults: ₹0.30/km transport + ₹25/Qtl hamali (loading/unloading).",
      loadingCrops: "Loading available crops...",
      loadingVarieties: "Fetching varieties...",
      fallbackCropSub: "APMC Crop",
    },
    results: {
      bestChoiceBadge: "#1 Best Net Profit",
      netProfitShort: "Net Profit",
      totalNetProfitLabel: "Total Net Profit",
      totalForQty: (totalFormatted, qty) =>
        `${totalFormatted} Total for ${qty} Qtl`,
      highestAfterDeductions:
        "Highest net return after transport & hamali",
      rankBadge: (rank) => `Rank #${rank}`,
      bestChoiceTag: "Best Choice",
      arrivalDateLabel: "Arrival Date:",
      distanceLabel: "Distance:",
      kmUnit: "km",
      modalPriceLabel: "Modal Price",
      deductionLabel: "Transport + Hamali",
      netProfitCardLabel: "Net Profit",
      totalPrefix: "Total:",
      perQtlUnit: "/Qtl",
      varietyTagPrefix: "Variety:",
      freshnessNote: "10-day fresh APMC arrivals",
      emptyState: "No market entries found for this crop and variety.",
    },
    footer: {
      builtFor: "KisanBhav • Built for Karnataka Farmers",
      sourceNote:
        "Powered by Mandya, Hassan & Tumakuru APMC market arrivals data",
    },
    auth: {
      loginNavButton: "ಲಾಗಿನ್ • Login",
      signOutButton: "Sign Out",
      savedNavButton: (count) => `Saved (${count})`,
      backToCalculator: "Back to Calculator",
      pageSubtitle: "Sign in to save mandi comparisons and reload past routes",
      signInTab: "ಲಾಗಿನ್ • Sign In",
      signUpTab: "ಹೊಸ ಖಾತೆ • Create Account",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. Ramesh Gowda",
      districtLabel: "District / Village",
      districtOptions: {
        Mandya: "Mandya",
        Hassan: "Hassan",
        Tumakuru: "Tumakuru",
        Mysuru: "Mysuru",
        Other: "Other",
      },
      emailLabel: "Email Address",
      emailPlaceholder: "farmer@example.com",
      passwordLabel: "Password",
      passwordPlaceholder: "Minimum 6 characters",
      showPasswordAria: "Show password",
      hidePasswordAria: "Hide password",
      signInSubmit: "Sign In",
      signUpSubmit: "Create Account",
      submittingLabel: "Please wait...",
      orDivider: "ಅಥವಾ • OR",
      googleSignInButton: "Google ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ • Continue with Google",
      googleRedirectingLabel: "Connecting to Google...",
      demoBypassButton: "ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ • Continue as Demo Farmer",
      demoBypassHint: "Test the full calculator immediately without signing up",
      missingSupabaseError:
        "Supabase Auth keys are not configured in .env.local yet. Use Demo Farmer mode to explore.",
      signUpConfirmNotice:
        "Account created! Check your inbox if email confirmation is enabled, or sign in.",
      sessionCheckingLabel: "Checking your KisanBhav session...",
      gateway: {
        livePill: "LIVE MANDI COMMAND GATEWAY",
        heroTitle: "See Your True Net Take-Home Before You Load the Truck",
        heroSubtitle:
          "Compare nearest vs. highest-paying Karnataka APMCs after transport & hamali deductions in real time.",
        simTitle: "Profit Reality Check",
        simQtyBadge: (qty) => `For ${qty} Qtl Load`,
        nearestLabel: "Nearest Mandi",
        optimalLabel: "Optimal Net Mandi",
        modalShort: "Modal",
        deductionShort: "Logistics",
        netTakeHomeLabel: "Net Take-Home",
        extraGainPrefix: "Extra Take-Home:",
        tickerLabel: "LIVE APMC TICKER",
        emailToggleLabel: "Use Email & Password",
      },
    },
    saved: {
      saveButton: "ಉಳಿಸಿ • Save Calculation",
      savingButton: "Saving...",
      savedBadge: "ಉಳಿಸಲಾಗಿದೆ! • Saved",
      guestPrompt: "Sign in to save mandi profit calculations",
      guestSignInLink: "Sign In",
      drawerTitle: "Saved Calculations",
      drawerSubtitle: "Reload any past mandi comparison in one tap",
      closeDrawerAria: "Close saved drawer",
      emptyTitle: "No saved calculations yet",
      emptyBody:
        "Click 'Save Calculation' on the winning mandi card to bookmark crop & transport setups here.",
      loadButton: "ಮರುಲೋಡ್ • Load",
      deleteAria: "Delete saved calculation",
      savedOnPrefix: "Saved:",
    },
    markets: {
      "Mandya APMC": "Mandya APMC",
      "Maddur APMC": "Maddur APMC",
      "Srirangapattana APMC": "Srirangapattana APMC",
      "Pandavapura APMC": "Pandavapura APMC",
      "Malavalli APMC": "Malavalli APMC",
      "K.R. Pet APMC": "K.R. Pet APMC",
      "Nagamangala APMC": "Nagamangala APMC",
      "Channarayapatna APMC": "Channarayapatna APMC",
      "Hassan APMC": "Hassan APMC",
      "Tumakuru APMC": "Tumakuru APMC",
      "Belur APMC": "Belur APMC",
      "Arasikere APMC": "Arasikere APMC",
      "Kunigal APMC": "Kunigal APMC",
      "Gubbi APMC": "Gubbi APMC",
      "Tiptur APMC": "Tiptur APMC",
      "Turvekere APMC": "Turvekere APMC",
      "Madhugiri APMC": "Madhugiri APMC",
      "Huliyar APMC": "Huliyar APMC",
      "Sira APMC": "Sira APMC",
    },
    districts: {
      Mandya: "Mandya",
      Hassan: "Hassan",
      Tumakuru: "Tumakuru",
    },
    varieties: {
      "Broken Rice": "Broken Rice",
      Jaya: "Jaya",
      Medium: "Medium",
      Coarse: "Coarse",
      Other: "Other",
      Tomato: "Tomato (Local)",
      "Sona Masoori": "Sona Masoori",
      Jyothi: "Jyothi",
      "IR-64": "IR-64",
      Nattu: "Nattu (Local)",
      Hybrid: "Hybrid",
      Sankranthi: "Sankranthi",
    },
  },
};

export function getTranslations(locale: Locale): Translations {
  return translations[locale];
}

export type CropIconKind = "rice" | "paddy" | "tomato" | "chilli" | "generic";

export interface CropDisplayInfo {
  name: string;
  subname: string;
  iconKind: CropIconKind;
}

const KNOWN_CROP_LABELS: Array<{
  match: (normalized: string) => boolean;
  knName: string;
  enName: string;
  iconKind: CropIconKind;
}> = [
  {
    match: (c) => c === "rice",
    knName: "ಅಕ್ಕಿ",
    enName: "Rice",
    iconKind: "rice",
  },
  {
    match: (c) => c.includes("paddy") || c.includes("dhan"),
    knName: "ಭತ್ತ",
    enName: "Paddy",
    iconKind: "paddy",
  },
  {
    match: (c) => c.includes("tomato"),
    knName: "ಟೊಮ್ಯಾಟೊ",
    enName: "Tomato",
    iconKind: "tomato",
  },
  {
    match: (c) => c.includes("ragi"),
    knName: "ರಾಗಿ",
    enName: "Ragi",
    iconKind: "paddy",
  },
  {
    match: (c) => c.includes("maize") || c.includes("corn"),
    knName: "ಮೆಕ್ಕೆಜೋಳ",
    enName: "Maize",
    iconKind: "paddy",
  },
  {
    match: (c) => c.includes("copra"),
    knName: "ಕೊಬ್ಬರಿ",
    enName: "Copra",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("coconut"),
    knName: "ತೆಂಗಿನಕಾಯಿ",
    enName: "Coconut",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("onion"),
    knName: "ಈರುಳ್ಳಿ",
    enName: "Onion",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("potato"),
    knName: "ಆಲೂಗಡ್ಡೆ",
    enName: "Potato",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("banana"),
    knName: "ಬಾಳೆಹಣ್ಣು",
    enName: "Banana",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("jaggery"),
    knName: "ಬೆಲ್ಲ",
    enName: "Jaggery",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("groundnut") || c.includes("ground nut"),
    knName: "ಕಡಲೆಕಾಯಿ",
    enName: "Groundnut",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("turmeric"),
    knName: "ಅರಿಶಿನ",
    enName: "Turmeric",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("green chilli"),
    knName: "ಹಸಿ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Green Chilli",
    iconKind: "chilli",
  },
  {
    match: (c) => c.includes("dry chilli") || c.includes("chilli"),
    knName: "ಒಣ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Dry Chilli",
    iconKind: "chilli",
  },
  {
    match: (c) => c.includes("sugarcane"),
    knName: "ಕಬ್ಬು",
    enName: "Sugarcane",
    iconKind: "paddy",
  },
  {
    match: (c) => c.includes("wheat"),
    knName: "ಗೋಧಿ",
    enName: "Wheat",
    iconKind: "rice",
  },
  {
    match: (c) => c.includes("cotton"),
    knName: "ಹತ್ತಿ",
    enName: "Cotton",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("beans"),
    knName: "ಹುರುಳಿಕಾಯಿ",
    enName: "Beans",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("coriander"),
    knName: "ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು",
    enName: "Coriander",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("red gram") || c.includes("arhar") || c.includes("tur"),
    knName: "ತೊಗರಿ ಬೇಳೆ",
    enName: "Red Gram",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("sesamum") || c.includes("sesame"),
    knName: "ಎಳ್ಳು",
    enName: "Sesamum",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("tamarind"),
    knName: "ಹುಣಸೆಹಣ್ಣು",
    enName: "Tamarind",
    iconKind: "generic",
  },
  {
    match: (c) => c.includes("arecanut"),
    knName: "ಅಡಿಕೆ",
    enName: "Arecanut",
    iconKind: "generic",
  },
];

/**
 * Resolves a dynamic commodity name into Kannada + English display labels and icon type.
 */
export function getCropDisplay(
  commodity: string,
  locale: Locale
): CropDisplayInfo {
  const normalized = commodity.trim().toLowerCase();
  const entry = KNOWN_CROP_LABELS.find((item) => item.match(normalized));

  if (!entry) {
    const cleanName = commodity.replace(/\(.*?\)/g, "").trim() || commodity;
    return {
      name: cleanName,
      subname: translations[locale].controls.fallbackCropSub,
      iconKind: "generic",
    };
  }

  if (locale === "kn") {
    return {
      name: `${entry.knName} • ${entry.enName}`,
      subname: entry.enName,
      iconKind: entry.iconKind,
    };
  }

  return {
    name: `${entry.enName} • ${entry.knName}`,
    subname: entry.knName,
    iconKind: entry.iconKind,
  };
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTHS_KN = [
  "ಜನ",
  "ಫೆಬ್ರ",
  "ಮಾರ್ಚ್",
  "ಏಪ್ರಿ",
  "ಮೇ",
  "ಜೂನ್",
  "ಜುಲೈ",
  "ಆಗ",
  "ಸೆಪ್ಟೆಂ",
  "ಅಕ್ಟೋ",
  "ನವೆಂ",
  "ಡಿಸೆಂ",
];

export function formatArrivalDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, monthStr, day] = parts;
  const monthIdx = Number.parseInt(monthStr, 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  const monthLabel = locale === "kn" ? MONTHS_KN[monthIdx] : MONTHS_EN[monthIdx];
  return `${day} ${monthLabel} ${year}`;
}
