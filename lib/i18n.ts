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
  routing: {
    fromBadge: string;
    fromTitle: string;
    gpsButton: string;
    gpsLocating: string;
    gpsSourceTag: string;
    manualSourceTag: string;
    searchPlaceholder: string;
    noSearchMatches: string;
    districtLabel: string;
    talukLabel: string;
    osrmActiveLabel: string;
    haversineFallbackLabel: string;
    calculatingDistances: string;
    gpsUnsupportedError: string;
    gpsPermissionDeniedError: string;
    gpsUnavailableError: string;
    gpsTimeoutError: string;
    gpsOfflineGeocodeNote: string;
    gpsNominatimSuccessNote: string;
    gpsRefiningNote: string;
    gpsSignInRequiredTitle: string;
    gpsSignInRequiredBody: string;
    voiceSignInRequiredTitle: string;
    voiceSignInRequiredBody: string;
    gpsGoogleSignInCta: string;
    gpsSavedInProfileNote: string;
    toBadge: string;
    toManualBadge: string;
    autoLockedTag: string;
    manualSelectedTag: string;
    rankSelectedBadge: (rank: number) => string;
    diffVsBestLabel: (diffFormatted: string, bestMarketName: string) => string;
    resetToOptimalButton: string;
    grossRevenueLabel: string;
    transportDeductionLabel: string;
    hamaliDeductionLabel: string;
    netTakeHomeLabel: string;
    runnerUpsTitle: string;
    customDistanceLabel: string;
    resetDistanceAria: string;
    customDistanceBadge: string;
    listenButton: string;
    stopListeningButton: string;
    leftDestinationLabel: string;
    leftDestinationAutoTag: string;
    leftDestinationProfitTag: string;
    extraProfitWorthIt: (diffProfit: string, diffKm: number) => string;
    nearestSavesFuel: (loss: string) => string;
    shareWhatsAppButton: string;
    printSlipButton: string;
    printSlipTitle: string;
    perishabilityLabel: string;
    perishabilityHigh: string;
    perishabilityMedium: string;
    perishabilityLow: string;
    voiceSummaryChunks: (params: {
      farmerName: string;
      totalCommodities: number;
      totalDistricts: number;
      totalMarkets: number;
      quantityQtl: number;
      cropName: string;
      bestMarketName: string;
      bestDistanceKm: number;
      bestNetProfit: string;
      bestTransportCost: string;
      lowestMarketName: string;
      lowestNetProfit: string;
    }) => string[];
    voiceSummaryText: (params: {
      farmerName: string;
      totalCommodities: number;
      totalDistricts: number;
      totalMarkets: number;
      quantityQtl: number;
      cropName: string;
      bestMarketName: string;
      bestDistanceKm: number;
      bestNetProfit: string;
      bestTransportCost: string;
      lowestMarketName: string;
      lowestNetProfit: string;
    }) => string;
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
    cropSearchPlaceholder: string;
    noMatchingCrops: string;
    cropDropdownLabel: string;
    filterDistrictLabel: string;
    allDistrictsOption: string;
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
    updatedTodayBadge: string;
    ratesAsOfBadge: (isoDate: string) => string;
    syncStatusPill: (dateLabel: string, districts: number, markets: number) => string;
    volatilityLabel: string;
    volatilityLow: string;
    volatilityMedium: string;
    volatilityHigh: string;
    volatilityTooltip: (spreadPct: number) => string;
    trend7dVs15dLabel: string;
    trend7dAvgLabel: string;
    trend15dAvgLabel: string;
    trendHigher: string;
    trendLower: string;
    trendSteady: string;
    sellNowHighPerishability: string;
    partialHistoryNote: string;
    decisionSellNow: string;
    decisionHoldWait: string;
    decisionStable: string;
    decisionReasonHighPerish: string;
    decisionReasonHigher: string;
    decisionReasonLower: string;
    decisionReasonSteady: string;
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
    otp: {
      phoneTab: string;
      emailTab: string;
      phoneLabel: string;
      phonePlaceholder: string;
      phoneValidationHint: string;
      sendOtpButton: string;
      sendingOtpLabel: string;
      otpSentTitle: (maskedPhone: string) => string;
      otpInputLabel: string;
      verifyOtpButton: string;
      verifyingOtpLabel: string;
      resendIn: (seconds: number) => string;
      resendOtpButton: string;
      changePhoneButton: string;
      invalidPhoneError: string;
      incompleteOtpError: string;
      invalidOtpError: string;
      expiredOtpError: string;
      rateLimitError: string;
    };
    profile: {
      navBadge: string;
      pageTitle: string;
      pageSubtitle: string;
      backToCalculator: string;
      fullNameLabel: string;
      fullNamePlaceholder: string;
      phoneLabel: string;
      emailLabel: string;
      emailPlaceholder: string;
      preferredDistrictLabel: string;
      dailyAlertsTitle: string;
      dailyAlertsSubtitle: string;
      preferredLangLabel: string;
      trackedCropsLabel: string;
      trackedCropsHint: string;
      saveButton: string;
      savingLabel: string;
      savedToast: string;
      signInRequired: string;
    };
    gpsModal: {
      title: string;
      subtitle: string;
      allowGpsButton: string;
      locatingButton: string;
      selectManuallyButton: string;
      districtPromptLabel: string;
      confirmDistrictButton: string;
      savingLocationLabel: string;
      retryGpsButton: string;
      dismissAria: string;
      permissionDeniedError: string;
      positionUnavailableError: string;
      timeoutError: string;
      unsupportedError: string;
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
  dailyEmailAlertsCard: {
    title: string;
    subtitle: (cropName: string, districtName: string) => string;
    enabledBadge: string;
    pausedBadge: string;
    toggleAria: string;
    savingLabel: string;
    sendTestButton: string;
    sendingTestButton: string;
    testSentSuccess: (email: string) => string;
    noEmailWarning: string;
    alertCropsLabel: string;
    defaultLastSearchedNote: (cropName: string) => string;
    defaultNoCropNote: string;
    chooseCropsButton: string;
    hideCropsButton: string;
    searchCropsPlaceholder: string;
    useLastSearchedButton: string;
    savedCropsFeedback: string;
    selectedCountLabel: (count: number) => string;
    pickerTitle: string;
    selectedRatioLabel: (count: number, max: number) => string;
    maxCropsReachedWarning: string;
    doneButton: string;
    confirmButton: string;
    confirmingButton: string;
    confirmedToast: string;
    confirmedUserOnlyToast: string;
    selectAtLeastOneHint: string;
    closePickerAria: string;
    noCropsFoundLabel: string;
    targetPriceInputLabel: string;
    targetPricePlaceholder: string;
    perishableWarningNote: string;
    invalidTargetPriceError: string;
    pickerGuideNotice: string;
    dismissNoticeAria: string;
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
      regionTag: "ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ • All Karnataka Markets",
      toggleAriaLabel: "ಭಾಷೆಯನ್ನು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಾಯಿಸಿ",
      kannadaLabel: "ಕನ್ನಡ",
      englishLabel: "English",
    },
    hero: {
      badge: "ಕರ್ನಾಟಕ ರೈತರಿಗಾಗಿ • ದೈನಂದಿನ ಎಪಿಎಂಸಿ ದರ",
      title: "ನಿಮ್ಮ ಬೆಳೆಗೆ ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ನೀಡುವ ಮಂಡಿಯನ್ನು ಹುಡುಕಿ",
      description:
        "ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ದೈನಂದಿನ ಬೆಲೆಗಳನ್ನು ಸಾಗಣೆ ಮತ್ತು ಹಮಾಲಿ ವೆಚ್ಚ ಕಳೆದು ಹೋಲಿಸಿ, ನಿಮ್ಮ ಕೈಗೆ ಸಿಗುವ ನಿಜವಾದ ಲಾಭವನ್ನು ತಿಳಿಯಿರಿ.",
      ctaLabel: "ದರಗಳನ್ನು ಹೋಲಿಸಿ",
      updatedLabel: "ನವೀಕರಣ: 03 ಡಿಸೆಂ 2026 • ನೈಜ APMC ದತ್ತಾಂಶ",
      imageAlt: "ಮುಂಜಾನೆಯ ಬಿಸಿಲಿನಲ್ಲಿ ಮಂಡ್ಯದ ಹಚ್ಚ ಹಸಿರಿನ ಭತ್ತದ ಗದ್ದೆ",
      liveTag: "ತಾಜಾ ಎಪಿಎಂಸಿ ದರಗಳು",
      mandiCountLabel: "ಸಕ್ರಿಯ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು",
      spreadLabel: "ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್ ವ್ಯತ್ಯಾಸ",
      sceneAriaLabel: "ಮಂಡ್ಯ ಭತ್ತದ ಗದ್ದೆಯಲ್ಲಿ ರೈತ ಸಸಿ ನೆಡುತ್ತಿರುವ 3D ದೃಶ್ಯ",
      story: {
        chip: "ಸಮಸ್ತ ಕರ್ನಾಟಕ • ನೇರ ಎಪಿಎಂಸಿ",
        beat1Headline: "ನಿಮ್ಮ ಬೆಳೆಗೆ ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ನೀಡುವ ಮಂಡಿ ತಿಳಿಯಿರಿ",
        beat1Sub: "ಕರ್ನಾಟಕದ ಎಲ್ಲಾ APMC ದರಗಳು, ದೂರ ಮತ್ತು ಸಾರಿಗೆ ವೆಚ್ಚದ ನೈಜ ಲೆಕ್ಕಾಚಾರ",
        hudCoords: "LAT 12.5218° N • LON 76.8951° E",
        hudMandi: "KARNATAKA APMC",
        hudStatus: "ನೇರ ಮಾರುಕಟ್ಟೆ ದೃಶ್ಯ",
        scrollHint: "ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ",
        beat2Vision:
          "ಮಧ್ಯವರ್ತಿಗಳ ಗೊಂದಲವಿಲ್ಲದೆ, ಸಾರಿಗೆ ವೆಚ್ಚ ಕಳೆದು ನಿಖರ ನಿವ್ವಳ ಲಾಭ ತಿಳಿಯಿರಿ",
        beat2Caption: "ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ",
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
      liveTelemetryPill: "Agmarknet ನೇರ ದತ್ತಾಂಶ • ಸಮಸ್ತ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ",
      bestMarketBadge: "ಅತ್ಯುತ್ತಮ ಮಂಡಿ • Best Market",
      optimalMandiBadge: "🏆 ಅತ್ಯುತ್ತಮ ಮಾರುಕಟ್ಟೆ • #1 Optimal Mandi",
      bestRealisationBadge: "🏆 #1 ಅತ್ಯುತ್ತಮ ನಿವ್ವಳ ಆದಾಯ",
      logisticsLabel: "ಸಾಗಣೆ ವೆಚ್ಚ",
      netRealisationLabel: "ನಿವ್ವಳ ಆದಾಯ",
      profitLegend: "ನಿವ್ವಳ ಲಾಭ",
      logisticsLegend: "ಸಾಗಣೆ + ಹಮಾಲಿ",
      kpiBestMarketLabel: "ಅತ್ಯುತ್ತಮ ಮಾರುಕಟ್ಟೆ (#1)",
      kpiExtraGainLabel: "ಹತ್ತಿರದ ಮಂಡಿಗಿಂತ ಹೆಚ್ಚುವರಿ ಲಾಭ",
      kpiMarketsLabel: "ಸಕ್ರಿಯ ದತ್ತಾಂಶ ಮತ್ತು ಮಂಡಿಗಳು",
      kpiMarketsCount: (count) => `${count} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳು`,
      kpiBaselineNote: "ಸ್ಥಳೀಯ ಹತ್ತಿರದ ಮಂಡಿ ದರವೇ ಅತ್ಯುತ್ತಮ",
      chartTitle: "ನಿವ್ವಳ ಲಾಭ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚದ ಹೋಲಿಕೆ",
      chartSubtitle: "ಪ್ರತಿ ಮಂಡಿಯ ಮಾದರಿ ಬೆಲೆಯಲ್ಲಿ ನಿವ್ವಳ ಲಾಭ ಹಾಗೂ ಸಾಗಣೆ ವೆಚ್ಚದ ಪಾಲು",
      extraProfitCallout: (amountFormatted) => `+${amountFormatted} ಹೆಚ್ಚುವರಿ ಲಾಭ`,
      extraVsMandya: (amountFormatted) =>
        `ಮಂಡ್ಯ APMC ಗಿಂತ +${amountFormatted} ಹೆಚ್ಚು`,
      extraVsNext: (amountFormatted, marketName) =>
        `${marketName} ಗಿಂತ +${amountFormatted} ಹೆಚ್ಚು`,
    },
    routing: {
      fromBadge: "ಮೂಲ ಸ್ಥಳ",
      fromTitle: "ರೈತರು ಬೆಳೆ ಕಳುಹಿಸುವ ಸ್ಥಳ",
      gpsButton: "ನನ್ನ ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ",
      gpsLocating: "GPS ಸ್ಥಳ ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
      gpsSourceTag: "GPS ನೇರ ಸ್ಥಳ",
      manualSourceTag: "ಜಿಲ್ಲೆ / ತಾಲೂಕು",
      searchPlaceholder: "ಜಿಲ್ಲೆ ಅಥವಾ ತಾಲೂಕು ಹುಡುಕಿ (ಉದಾ. ಹಾಸನ, ದಾವಣಗೆರೆ)...",
      noSearchMatches: "ಯಾವುದೇ ಜಿಲ್ಲೆ/ತಾಲೂಕು ಕಂಡುಬಂದಿಲ್ಲ",
      districtLabel: "ಜಿಲ್ಲೆ",
      talukLabel: "ತಾಲೂಕು",
      osrmActiveLabel: "OSRM ನೈಜ ರಸ್ತೆ ದೂರ",
      haversineFallbackLabel: "ಆಫ್‌ಲೈನ್ Haversine ×1.25 ದೂರ",
      calculatingDistances: "ಎಲ್ಲಾ ಎಪಿಎಂಸಿ ರಸ್ತೆ ದೂರ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತಿದೆ...",
      gpsUnsupportedError: "ನಿಮ್ಮ ಬ್ರೌಸರ್ GPS ಸ್ಥಳವನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಜಿಲ್ಲೆ/ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ.",
      gpsPermissionDeniedError: "GPS ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಜಿಲ್ಲೆ ಮತ್ತು ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ.",
      gpsUnavailableError: "ಪ್ರಸ್ತುತ GPS ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಕೈಯಾರೆ ಜಿಲ್ಲೆ/ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ.",
      gpsTimeoutError: "GPS ಸಮಯ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಜಿಲ್ಲೆ/ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ.",
      gpsOfflineGeocodeNote: "GPS ನಿರ್ದೇಶಾಂಕಗಳಿಂದ ಹತ್ತಿರದ ಕರ್ನಾಟಕ ಜಿಲ್ಲೆ ಪತ್ತೆಯಾಗಿದೆ.",
      gpsNominatimSuccessNote: "ನಿಖರ GPS ಸ್ಥಳದ ಹೆಸರು ಪತ್ತೆಯಾಗಿದೆ.",
      gpsRefiningNote: "ನಿಖರ ಸ್ಥಳದ ಹೆಸರನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
      gpsSignInRequiredTitle: "Google ಸೈನ್-ಇನ್ ಅಗತ್ಯವಿದೆ",
      gpsSignInRequiredBody:
        "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಪತ್ತೆಹಚ್ಚಲು ಮತ್ತು ಉಳಿಸಲು ದಯವಿಟ್ಟು Google ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.",
      voiceSignInRequiredTitle: "ಧ್ವನಿ ಮಾಹಿತಿಗಾಗಿ Google ಸೈನ್-ಇನ್ ಅಗತ್ಯವಿದೆ",
      voiceSignInRequiredBody:
        "ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಕನ್ನಡ ಧ್ವನಿ ಮಂಡಿ ವಿವರವನ್ನು ಕೇಳಲು ದಯವಿಟ್ಟು Google ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.",
      gpsGoogleSignInCta: "Google ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ",
      gpsSavedInProfileNote: "ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ಉಳಿಸಿದ ಸ್ಥಳ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲೋಡ್ ಆಗಿದೆ.",
      toBadge: "ಗಮ್ಯಸ್ಥಾನ: ಅತಿ ಹೆಚ್ಚು ಲಾಭದಾಯಕ ಎಪಿಎಂಸಿ",
      toManualBadge: "ಗಮ್ಯಸ್ಥಾನ: ಆಯ್ಕೆ ಮಾಡಿದ ಎಪಿಎಂಸಿ",
      autoLockedTag: "ಸ್ವಯಂ-ಆಯ್ಕೆ: ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ",
      manualSelectedTag: "ಕೈಯಾರೆ ಆಯ್ಕೆ ಮಾಡಿದ ಮಂಡಿ",
      rankSelectedBadge: (rank) => `#${rank} ಆಯ್ಕೆ (Selected)`,
      diffVsBestLabel: (diffFormatted, bestMarketName) =>
        `#1 ${bestMarketName} ಗಿಂತ -${diffFormatted}`,
      resetToOptimalButton: "#1 ಅತ್ಯುತ್ತಮ ಮಂಡಿಗೆ ಹಿಂತಿರುಗಿ",
      grossRevenueLabel: "ಒಟ್ಟು ಮಾರಾಟ ಆದಾಯ",
      transportDeductionLabel: "ಸಾಗಣೆ ವೆಚ್ಚ",
      hamaliDeductionLabel: "ಹಮಾಲಿ ವೆಚ್ಚ",
      netTakeHomeLabel: "ಕೈಗೆ ಸಿಗುವ ನಿವ್ವಳ ಲಾಭ",
      runnerUpsTitle: "ಟಾಪ್ 3 ಮಂಡಿಗಳನ್ನು ಹೋಲಿಸಲು ಕ್ಲಿಕ್ ಮಾಡಿ (#1 • #2 • #3)",
      customDistanceLabel: "ಕಸ್ಟಮ್ ದೂರ (ಕಿ.ಮೀ)",
      resetDistanceAria: "ಸ್ವಯಂಚಾಲಿತ ರಸ್ತೆ ದೂರಕ್ಕೆ ಮರುಹೊಂದಿಸಿ",
      customDistanceBadge: "ಕಸ್ಟಮ್",
      listenButton: "ಕೇಳಿ",
      stopListeningButton: "ನಿಲ್ಲಿಸಿ",
      leftDestinationLabel: "ಗಮ್ಯಸ್ಥಾನ (To)",
      leftDestinationAutoTag: "#1 ಅತಿ ಹೆಚ್ಚು ಲಾಭ • ಸ್ವಯಂ-ಆಯ್ಕೆ",
      leftDestinationProfitTag: "ಅತಿ ಹೆಚ್ಚು ಲಾಭ",
      extraProfitWorthIt: (diffProfit, diffKm) =>
        `+${diffProfit} ಹೆಚ್ಚು ಲಾಭ (+${diffKm} ಕಿ.ಮೀ ದೂರ) — ಲಾಭದಾಯಕ`,
      nearestSavesFuel: (loss) =>
        `ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ${loss} ಉಳಿತಾಯ — ಇಲ್ಲೇ ಮಾರಾಟ ಮಾಡಿ`,
      shareWhatsAppButton: "ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ",
      printSlipButton: "ಪ್ರಿಂಟ್ / PDF ಸ್ಲಿಪ್",
      printSlipTitle: "ಕಿಸಾನ್‌ಭಾವ್ APMC ಲಾಭ ಅಂದಾಜು ಸ್ಲಿಪ್",
      perishabilityLabel: "ಬಾಳಿಕೆ",
      perishabilityHigh: "ಹೆಚ್ಚು (1–3 ದಿನಗಳು)",
      perishabilityMedium: "ಮಧ್ಯಮ (ವಾರಗಳು)",
      perishabilityLow: "ಕಡಿಮೆ (ತಿಂಗಳುಗಳು)",
      voiceSummaryChunks: ({
        farmerName,
        totalCommodities,
        totalDistricts,
        totalMarkets,
        quantityQtl,
        cropName,
        bestMarketName,
        bestDistanceKm,
        bestNetProfit,
        bestTransportCost,
        lowestMarketName,
        lowestNetProfit,
      }) => [
        `ನಮಸ್ಕಾರ ${farmerName}, ಕಿಸಾನ್‌ಭಾವ್‌ಗೆ ಸ್ವಾಗತ.`,
        `ನಮ್ಮ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಸುಮಾರು ${totalCommodities} ಬೆಳೆಗಳು ಮತ್ತು ಕರ್ನಾಟಕದ ${totalDistricts} ಜಿಲ್ಲೆಗಳ ${totalMarkets} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ದೈನಂದಿನ ಬೆಲೆ ಮಾಹಿತಿ ಲಭ್ಯವಿದೆ.`,
        `ಈಗ ನೀವು ಆಯ್ಕೆ ಮಾಡಿರುವ ${quantityQtl} ಕ್ವಿಂಟಾಲ್ ${cropName} ಬೆಳೆಗೆ, ಅತಿ ಹೆಚ್ಚು ಲಾಭ ನೀಡುವ ಮಾರುಕಟ್ಟೆ ${bestMarketName}. ಇದರ ನಿವ್ವಳ ಲಾಭ ${bestNetProfit} ರೂಪಾಯಿ, ಸಾಗಣೆ ವೆಚ್ಚ ${bestTransportCost} ರೂಪಾಯಿ, ಮತ್ತು ದೂರ ${bestDistanceKm} ಕಿಲೋಮೀಟರ್.`,
        `ಹಾಗೆಯೇ, ಕಡಿಮೆ ಲಾಭ ನೀಡುವ ಮಾರುಕಟ್ಟೆ ${lowestMarketName}, ಇಲ್ಲಿ ನಿವ್ವಳ ಲಾಭ ${lowestNetProfit} ರೂಪಾಯಿ ಮಾತ್ರ. ನೀವು ಈಗಲೇ ${bestMarketName} ಕಡೆಗೆ ಪ್ರಯಾಣಿಸಬಹುದು. ಧನ್ಯವಾದಗಳು!`,
      ],
      voiceSummaryText: ({
        farmerName,
        totalCommodities,
        totalDistricts,
        totalMarkets,
        quantityQtl,
        cropName,
        bestMarketName,
        bestDistanceKm,
        bestNetProfit,
        bestTransportCost,
        lowestMarketName,
        lowestNetProfit,
      }) =>
        `ನಮಸ್ಕಾರ ${farmerName}, ಕಿಸಾನ್‌ಭಾವ್‌ಗೆ ಸ್ವಾಗತ. ನಮ್ಮ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಸುಮಾರು ${totalCommodities} ಬೆಳೆಗಳು ಮತ್ತು ಕರ್ನಾಟಕದ ${totalDistricts} ಜಿಲ್ಲೆಗಳ ${totalMarkets} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ದೈನಂದಿನ ಬೆಲೆ ಮಾಹಿತಿ ಲಭ್ಯವಿದೆ. ಈಗ ನೀವು ಆಯ್ಕೆ ಮಾಡಿರುವ ${quantityQtl} ಕ್ವಿಂಟಾಲ್ ${cropName} ಬೆಳೆಗೆ, ಅತಿ ಹೆಚ್ಚು ಲಾಭ ನೀಡುವ ಮಾರುಕಟ್ಟೆ ${bestMarketName}. ಇದರ ನಿವ್ವಳ ಲಾಭ ${bestNetProfit} ರೂಪಾಯಿ, ಸಾಗಣೆ ವೆಚ್ಚ ${bestTransportCost} ರೂಪಾಯಿ, ಮತ್ತು ದೂರ ${bestDistanceKm} ಕಿಲೋಮೀಟರ್. ಹಾಗೆಯೇ, ಕಡಿಮೆ ಲಾಭ ನೀಡುವ ಮಾರುಕಟ್ಟೆ ${lowestMarketName}, ಇಲ್ಲಿ ನಿವ್ವಳ ಲಾಭ ${lowestNetProfit} ರೂಪಾಯಿ ಮಾತ್ರ. ನೀವು ಈಗಲೇ ${bestMarketName} ಕಡೆಗೆ ಪ್ರಯಾಣಿಸಬಹುದು. ಧನ್ಯವಾದಗಳು!`,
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
      ratePerKmLabel: "ಸಾಗಣೆ ದರ (₹ / ಕಿ.ಮೀ)",
      hamaliLabel: "ಹಮಾಲಿ ₹ / ಕ್ವಿಂಟಾಲ್",
      perKmSuffix: "/ಕಿ.ಮೀ",
      perQtlSuffix: "/ಕ್ವಿಂ",
      defaultsHint:
        "* ಪೂರ್ವನಿಯೋಜಿತ ದರ: ₹15/ಕಿ.ಮೀ ಸಾಗಣೆ + ₹25/ಕ್ವಿಂಟಾಲ್ ಹಮಾಲಿ (ಲೋಡಿಂಗ್/ಅನ್‌ಲೋಡಿಂಗ್).",
      loadingCrops: "ಬೆಳೆಗಳ ಪಟ್ಟಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
      loadingVarieties: "ತಳಿಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
      fallbackCropSub: "ಎಪಿಎಂಸಿ ಬೆಳೆ",
      cropSearchPlaceholder: "ಬೆಳೆ ಹುಡುಕಿ (ಉದಾ. Tomato, Arecanut, ರಾಗಿ)...",
      noMatchingCrops: "ಹೊಂದಾಣಿಕೆಯಾಗುವ ಬೆಳೆ ಕಂಡುಬಂದಿಲ್ಲ",
      cropDropdownLabel: "ಬೆಳೆ ಪಟ್ಟಿ (ಎಲ್ಲಾ ಕರ್ನಾಟಕ ಬೆಳೆಗಳು)",
      filterDistrictLabel: "ಜಿಲ್ಲೆಯ ಪ್ರಕಾರ ಎಪಿಎಂಸಿ ಫಿಲ್ಟರ್ ಮಾಡಿ",
      allDistrictsOption: "ಎಲ್ಲಾ ಕರ್ನಾಟಕ ಜಿಲ್ಲೆಗಳು",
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
      updatedTodayBadge: "ಇಂದಿನ ದರ",
      ratesAsOfBadge: (isoDate) => `ದಿನಾಂಕ: ${isoDate}`,
      syncStatusPill: (dateLabel, districts, markets) =>
        `ನವೀಕರಣ: ${dateLabel} • ${districts} ಜಿಲ್ಲೆಗಳು • ${markets} ಎಪಿಎಂಸಿಗಳು`,
      volatilityLabel: "ಏರಿಳಿತ",
      volatilityLow: "ಕಡಿಮೆ",
      volatilityMedium: "ಮಧ್ಯಮ",
      volatilityHigh: "ಹೆಚ್ಚು",
      volatilityTooltip: (spreadPct) =>
        `ಕನಿಷ್ಠ ಮತ್ತು ಗರಿಷ್ಠ ಸಗಟು ದರಗಳ ವ್ಯತ್ಯಾಸ ಮಾದರಿ ದರದ ${spreadPct.toFixed(1)}% ಇದೆ`,
      trend7dVs15dLabel: "7 ದಿನ vs 15 ದಿನ ಸರಾಸರಿ",
      trend7dAvgLabel: "7 ದಿನ",
      trend15dAvgLabel: "15 ದಿನ",
      trendHigher: "ಹೆಚ್ಚಾಗಿದೆ",
      trendLower: "ಕಡಿಮೆಯಾಗಿದೆ",
      trendSteady: "ಸ್ಥಿರವಾಗಿದೆ",
      sellNowHighPerishability:
        "ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ — ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ ಹೋಲಿಸಿ",
      partialHistoryNote: "ಲಭ್ಯವಿರುವ ಹಿಂದಿನ ದರಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ",
      decisionSellNow: "ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ",
      decisionHoldWait: "ನಿರೀಕ್ಷಿಸಿ / ಇಟ್ಟುಕೊಳ್ಳಿ",
      decisionStable: "ಸ್ಥಿರವಾಗಿದೆ",
      decisionReasonHighPerish:
        "ಬೇಗನೆ ಹಾಳಾಗುವ ಬೆಳೆ — ಹೆಚ್ಚು ದಿನ ಸಂಗ್ರಹಿಸಬೇಡಿ.",
      decisionReasonHigher:
        "7 ದಿನದ ಸರಾಸರಿ 15 ದಿನಕ್ಕಿಂತ ಹೆಚ್ಚಾಗಿದೆ — ಮಾರಾಟಕ್ಕೆ ಉತ್ತಮ ಸಮಯ.",
      decisionReasonLower:
        "7 ದಿನದ ಸರಾಸರಿ 15 ದಿನಕ್ಕಿಂತ ಕಡಿಮೆಯಾಗಿದೆ — ಸಂಗ್ರಹ ಯೋಗ್ಯ ಬೆಳೆ ಕಾಯಬಹುದು.",
      decisionReasonSteady:
        "7 ದಿನ ಮತ್ತು 15 ದಿನಗಳ ಸರಾಸರಿ ದರ ಸ್ಥಿರವಾಗಿದೆ.",
    },
    footer: {
      builtFor: "ಕಿಸಾನ್‌ಭಾವ್ • ಕರ್ನಾಟಕದ ರೈತರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ",
      sourceNote:
        "ಸಮಸ್ತ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಆವಕ ದತ್ತಾಂಶ ಆಧಾರಿತ",
    },
    auth: {
      loginNavButton: "ಲಾಗಿನ್ • Login",
      signOutButton: "ಲಾಗ್ ಔಟ್",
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
      otp: {
        phoneTab: "📱 ಮೊಬೈಲ್ OTP",
        emailTab: "✉️ ಇಮೇಲ್",
        phoneLabel: "ರೈತರ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (10 ಅಂಕಿಗಳು)",
        phonePlaceholder: "9876543210",
        phoneValidationHint: "6, 7, 8 ಅಥವಾ 9 ರಿಂದ ಪ್ರಾರಂಭವಾಗುವ 10 ಅಂಕಿಯ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ",
        sendOtpButton: "ಓಟಿಪಿ ಕಳುಹಿಸಿ • Send OTP",
        sendingOtpLabel: "ಓಟಿಪಿ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...",
        otpSentTitle: (maskedPhone) =>
          `${maskedPhone} ಗೆ 6-ಅಂಕಿಯ ಓಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ`,
        otpInputLabel: "6-ಅಂಕಿಯ ಓಟಿಪಿ ನಮೂದಿಸಿ (ಅಥವಾ ಪೇಸ್ಟ್ ಮಾಡಿ)",
        verifyOtpButton: "ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಲಾಗಿನ್ ಆಗಿ • Verify & Login",
        verifyingOtpLabel: "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
        resendIn: (seconds) => `ಮತ್ತೆ ಕಳುಹಿಸಿ (${seconds} ಸೆ)`,
        resendOtpButton: "ಮತ್ತೆ ಓಟಿಪಿ ಕಳುಹಿಸಿ • Resend OTP",
        changePhoneButton: "ಸಂಖ್ಯೆ ಬದಲಾಯಿಸಿ",
        invalidPhoneError: "ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
        incompleteOtpError: "ದಯವಿಟ್ಟು ಎಲ್ಲಾ 6 ಓಟಿಪಿ ಅಂಕಿಗಳನ್ನು ನಮೂದಿಸಿ.",
        invalidOtpError: "ತಪ್ಪಾದ ಓಟಿಪಿ ಕೋಡ್. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ನಮೂದಿಸಿ.",
        expiredOtpError: "ಓಟಿಪಿ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಹೊಸ ಓಟಿಪಿ ಪಡೆಯಿರಿ.",
        rateLimitError: "ಹಲವು ಪ್ರಯತ್ನಗಳಾಗಿವೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
      },
      profile: {
        navBadge: "ಪ್ರೊಫೈಲ್",
        pageTitle: "ರೈತರ ಪ್ರೊಫೈಲ್ ಮತ್ತು ದೈನಂದಿನ ದರ ಮಾಹಿತಿ",
        pageSubtitle: "ತವರು ಜಿಲ್ಲೆ, ಬೆಳೆಗಳು ಮತ್ತು ಬೆಳಿಗ್ಗೆ 8:00 ಗಂಟೆಯ ದೈನಂದಿನ ಅಲರ್ಟ್ ಆಯ್ಕೆಮಾಡಿ",
        backToCalculator: "ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ಗೆ ಹಿಂತಿರುಗಿ",
        fullNameLabel: "ರೈತರ ಹೆಸರು",
        fullNamePlaceholder: "ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು",
        phoneLabel: "ನೋಂದಾಯಿತ ಮೊಬೈಲ್ / ಖಾತೆ",
        emailLabel: "ದೈನಂದಿನ ಅಲರ್ಟ್ ಇಮೇಲ್ (ಐಚ್ಛಿಕ)",
        emailPlaceholder: "farmer@example.com",
        preferredDistrictLabel: "ತವರು ಜಿಲ್ಲೆ (ಡೀಫಾಲ್ಟ್ ಮೂಲ ಸ್ಥಳ)",
        dailyAlertsTitle: "ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 8:00 ಗಂಟೆಗೆ ದರ ಮಾಹಿತಿ • Daily 8:00 AM Price Alerts",
        dailyAlertsSubtitle: "AGMARKNET ದರ ಅಪ್‌ಡೇಟ್ ಆದ ತಕ್ಷಣ ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ಬೆಳೆಗಳ ನಿವ್ವಳ ಲಾಭದ ಮಾಹಿತಿ ಪಡೆಯಿರಿ",
        preferredLangLabel: "ಆದ್ಯತೆಯ ಭಾಷೆ",
        trackedCropsLabel: "ಟ್ರ್ಯಾಕ್ ಮಾಡುವ ಬೆಳೆಗಳು (16 ಬೆಳೆಗಳಿಂದ ಆಯ್ಕೆಮಾಡಿ)",
        trackedCropsHint: "ನೀವು ಗಮನಿಸಲು ಇಷ್ಟಪಡುವ ಬೆಳೆಗಳನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ",
        saveButton: "ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ • Save Preferences",
        savingLabel: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
        savedToast: "ನಿಮ್ಮ ರೈತ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಬೆಳಿಗ್ಗೆ 8:00 ಗಂಟೆಯ ಅಲರ್ಟ್ ಆಯ್ಕೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ!",
        signInRequired: "ಪ್ರೊಫೈಲ್ ನಿರ್ವಹಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.",
      },
      gpsModal: {
        title: "GPS ಸ್ಥಳ ಅನುಮತಿ ನೀಡಿ • Enable GPS Location",
        subtitle:
          "ನಿಮ್ಮ ಹತ್ತಿರದ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ಮಂಡಿಯನ್ನು ಹುಡುಕಲು ಮತ್ತು ಇಂದಿನ ಉತ್ತಮ ದರಗಳನ್ನು ತೋರಿಸಲು ದಯವಿಟ್ಟು ಸ್ಥಳ ಅನುಮತಿ ನೀಡಿ.",
        allowGpsButton: "GPS ಅನುಮತಿಸಿ ಮತ್ತು ಆನ್ ಮಾಡಿ • Allow & Turn On GPS",
        locatingButton: "ನಿಮ್ಮ GPS ಸ್ಥಳ ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
        selectManuallyButton: "ಜಿಲ್ಲೆಯನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಿ • Select District Manually",
        districtPromptLabel: "ನಿಮ್ಮ ಕರ್ನಾಟಕ ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
        confirmDistrictButton: "ಜಿಲ್ಲೆಯನ್ನು ಉಳಿಸಿ ಮತ್ತು ದರ ನೋಡಿ",
        savingLocationLabel: "ಸ್ಥಳವನ್ನು ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
        retryGpsButton: "ಮತ್ತೆ GPS ಪ್ರಯತ್ನಿಸಿ",
        dismissAria: "ಸ್ಥಳ ಕೇಳುವ ಪಾಪ್-ಅಪ್ ಮುಚ್ಚಿ",
        permissionDeniedError:
          "ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ Location ಅನುಮತಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಜಿಲ್ಲೆಯನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಿ.",
        positionUnavailableError:
          "GPS ಸಿಗ್ನಲ್ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಫೋನ್ ಅಥವಾ ಲ್ಯಾಪ್‌ಟಾಪ್‌ನಲ್ಲಿ GPS / Location Services ಆನ್ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ.",
        timeoutError:
          "GPS ಸ್ಥಳ ಪಡೆಯಲು ಸಮಯ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ.",
        unsupportedError:
          "ಈ ಬ್ರೌಸರ್ GPS ಸ್ಥಳವನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ನಿಮ್ಮ ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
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
    dailyEmailAlertsCard: {
      title: "ದೈನಂದಿನ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆ • Daily Email Alerts",
      subtitle: (cropName: string, districtName: string) =>
        `ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 6:00 ಗಂಟೆಗೆ ${districtName} ಮೂಲದಿಂದ ${cropName} ಬೆಳೆಗೆ ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ನೀಡುವ APMC ಇಮೇಲ್ ಪಡೆಯಿರಿ`,
      enabledBadge: "ಸಕ್ರಿಯವಾಗಿದೆ",
      pausedBadge: "ವಿರಾಮದಲ್ಲಿದೆ",
      toggleAria: "ದೈನಂದಿನ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆಯನ್ನು ಆನ್ ಅಥವಾ ಆಫ್ ಮಾಡಿ",
      savingLabel: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
      sendTestButton: "ಇಮೇಲ್ ಕಳುಹಿಸಿ",
      sendingTestButton: "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...",
      testSentSuccess: (email: string) =>
        `ಮಂಡಿ ವರದಿಯನ್ನು ${email} ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ!`,
      noEmailWarning: "ಇಮೇಲ್ ಎಚ್ಚರಿಕೆಗಾಗಿ ನಿಮ್ಮ Google ಖಾತೆಗೆ ಇಮೇಲ್ ಜೋಡಿಸಿರಬೇಕು.",
      alertCropsLabel: "ಎಚ್ಚರಿಕೆ ಬೆಳೆಗಳು",
      defaultLastSearchedNote: (cropName: string) =>
        `ನಿರ್ದಿಷ್ಟ ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡದಿದ್ದರೆ, ನೀವು ಕೊನೆಯದಾಗಿ ಹುಡುಕಿದ ಬೆಳೆ (${cropName}) ಗೆ ಅಲರ್ಟ್ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.`,
      defaultNoCropNote:
        "ನಿರ್ದಿಷ್ಟ ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡದಿದ್ದರೆ, ನೀವು ಕೊನೆಯದಾಗಿ ಹುಡುಕಿದ ಬೆಳೆಗೆ ಅಲರ್ಟ್ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.",
      chooseCropsButton: "3 ಬೆಳೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      hideCropsButton: "ಮುಚ್ಚಿ",
      searchCropsPlaceholder: "ಬೆಳೆ ಹುಡುಕಿ (ಉದಾ: ಸೇಬು, ಟೊಮ್ಯಾಟೊ)...",
      useLastSearchedButton: "ಕೊನೆಯ ಹುಡುಕಾಟ ಬಳಸಿ",
      savedCropsFeedback: "ಅಲರ್ಟ್ ಬೆಳೆ ಆಯ್ಕೆ ಉಳಿಸಲಾಗಿದೆ",
      selectedCountLabel: (count: number) => `${count} / 3 ಬೆಳೆ ಆಯ್ಕೆ`,
      pickerTitle: "ಅಲರ್ಟ್ ಬೆಳೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      selectedRatioLabel: (count: number, max: number) =>
        `${count} / ${max} ಆಯ್ಕೆಯಾಗಿದೆ`,
      maxCropsReachedWarning:
        "ಗರಿಷ್ಠ 3 ಬೆಳೆಗಳನ್ನು ಮಾತ್ರ ಆಯ್ಕೆ ಮಾಡಬಹುದು. ಹೊಸದನ್ನು ಸೇರಿಸಲು ಒಂದನ್ನು ತೆಗೆದುಹಾಕಿ.",
      doneButton: "ಮುಗಿಯಿತು",
      confirmButton: "ದೃಢೀಕರಿಸಿ",
      confirmingButton: "ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...",
      confirmedToast:
        "ದೃಢೀಕರಿಸಲಾಗಿದೆ! ನಿಮ್ಮ ಅಲರ್ಟ್‌ಗಳು ನವೀಕರಿಸಲ್ಪಟ್ಟಿವೆ ಮತ್ತು ಮೇಲ್ವಿಚಾರಕರಿಗೆ ಮಾಹಿತಿ ನೀಡಲಾಗಿದೆ.",
      confirmedUserOnlyToast:
        "ದೃಢೀಕರಿಸಲಾಗಿದೆ! ನಿಮ್ಮ ಅಲರ್ಟ್‌ಗಳು ನವೀಕರಿಸಲ್ಪಟ್ಟಿವೆ.",
      selectAtLeastOneHint: "ದೃಢೀಕರಿಸಲು 1–3 ಬೆಳೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      closePickerAria: "ಬೆಳೆ ಆಯ್ಕೆ ಪ್ಯಾನಲ್ ಮುಚ್ಚಿ",
      noCropsFoundLabel: "ಹೊಂದಾಣಿಕೆಯಾಗುವ ಬೆಳೆ ಕಂಡುಬಂದಿಲ್ಲ",
      targetPriceInputLabel: "ಗುರಿ ಬೆಲೆ ₹/ಕ್ವಿಂಟಾಲ್ (ಐಚ್ಛಿಕ)",
      targetPricePlaceholder: "ಉದಾ: 3000",
      perishableWarningNote:
        "ಬೇಗನೆ ಹಾಳಾಗುವ ಬೆಳೆ — ಗುರಿ ಬೆಲೆ ಸಿಗದಿದ್ದರೆ ಹೆಚ್ಚು ದಿನ ಕಾಯಬೇಡಿ.",
      invalidTargetPriceError:
        "ದಯವಿಟ್ಟು ಮಾನ್ಯ ಧನಾತ್ಮಕ ಗುರಿ ಬೆಲೆ (₹/ಕ್ವಿಂ) ನಮೂದಿಸಿ.",
      pickerGuideNotice:
        "ನೀವು ಯಾವುದಾದರೂ ಬೆಳೆ ಬೆಳೆಯುತ್ತಿದ್ದರೆ, ಅದನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ.",
      dismissNoticeAria: "ಸೂಚನೆಯನ್ನು ಮುಚ್ಚಿ",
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
      "Mysuru APMC": "ಮೈಸೂರು APMC",
      "Bengaluru APMC": "ಬೆಂಗಳೂರು APMC",
      "Kolar APMC": "ಕೋಲಾರ APMC",
      "Davanagere APMC": "ದಾವಣಗೆರೆ APMC",
      "Davangere APMC": "ದಾವಣಗೆರೆ APMC",
      "Shivamogga APMC": "ಶಿವಮೊಗ್ಗ APMC",
      "Belagavi APMC": "ಬೆಳಗಾವಿ APMC",
      "Hubballi APMC": "ಹುಬ್ಬಳ್ಳಿ APMC",
      "Kalaburagi APMC": "ಕಲಬುರಗಿ APMC",
      "Vijayapura APMC": "ವಿಜಯಪುರ APMC",
      "Ballari APMC": "ಬಳ್ಳಾರಿ APMC",
      "Bellary APMC": "ಬಳ್ಳಾರಿ APMC",
      "Raichur APMC": "ರಾಯಚೂರು APMC",
      "Bagalkote APMC": "ಬಾಗಲಕೋಟೆ APMC",
      "Bagalkot APMC": "ಬಾಗಲಕೋಟೆ APMC",
      "Bidar APMC": "ಬೀದರ್ APMC",
      "Chamarajanagara APMC": "ಚಾಮರಾಜನಗರ APMC",
      "Chamarajanagar APMC": "ಚಾಮರಾಜನಗರ APMC",
      "Chikkaballapura APMC": "ಚಿಕ್ಕಬಳ್ಳಾಪುರ APMC",
      "Chikkaballapur APMC": "ಚಿಕ್ಕಬಳ್ಳಾಪುರ APMC",
      "Chikkamagaluru APMC": "ಚಿಕ್ಕಮಗಳೂರು APMC",
      "Chitradurga APMC": "ಚಿತ್ರದುರ್ಗ APMC",
      "Gadag APMC": "ಗದಗ APMC",
      "Haveri APMC": "ಹಾವೇರಿ APMC",
      "Byadgi APMC": "ಬ್ಯಾಡಗಿ APMC",
      "Koppal APMC": "ಕೊಪ್ಪಳ APMC",
      "Mangaluru APMC": "ಮಂಗಳೂರು APMC",
      "Ramanagara APMC": "ರಾಮನಗರ APMC",
      "Udupi APMC": "ಉಡುಪಿ APMC",
      "Yadgir APMC": "ಯಾದಗಿರಿ APMC",
    },
    districts: {
      Bagalkot: "ಬಾಗಲಕೋಟೆ",
      Bagalkote: "ಬಾಗಲಕೋಟೆ",
      Ballari: "ಬಳ್ಳಾರಿ",
      Belagavi: "ಬೆಳಗಾವಿ",
      Bellary: "ಬಳ್ಳಾರಿ",
      Bengaluru: "ಬೆಂಗಳೂರು",
      "Bengaluru Rural": "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
      "Bengaluru South": "ಬೆಂಗಳೂರು ದಕ್ಷಿಣ",
      "Bengaluru Urban": "ಬೆಂಗಳೂರು ನಗರ",
      Bidar: "ಬೀದರ್",
      Chamarajanagar: "ಚಾಮರಾಜನಗರ",
      Chamarajanagara: "ಚಾಮರಾಜನಗರ",
      Chikkaballapur: "ಚಿಕ್ಕಬಳ್ಳಾಪುರ",
      Chikkaballapura: "ಚಿಕ್ಕಬಳ್ಳಾಪುರ",
      Chikkamagaluru: "ಚಿಕ್ಕಮಗಳೂರು",
      Chitradurga: "ಚಿತ್ರದುರ್ಗ",
      "Dakshina Kannada": "ದಕ್ಷಿಣ ಕನ್ನಡ",
      Davanagere: "ದಾವಣಗೆರೆ",
      Davangere: "ದಾವಣಗೆರೆ",
      Dharwad: "ಧಾರವಾಡ",
      Gadag: "ಗದಗ",
      Hassan: "ಹಾಸನ",
      Haveri: "ಹಾವೇರಿ",
      Kalaburagi: "ಕಲಬುರಗಿ",
      Kodagu: "ಕೊಡಗು",
      Kolar: "ಕೋಲಾರ",
      Koppal: "ಕೊಪ್ಪಳ",
      Mandya: "ಮಂಡ್ಯ",
      Mysuru: "ಮೈಸೂರು",
      Raichur: "ರಾಯಚೂರು",
      Ramanagara: "ರಾಮನಗರ",
      Shivamogga: "ಶಿವಮೊಗ್ಗ",
      Tumakuru: "ತುಮಕೂರು",
      Udupi: "ಉಡುಪಿ",
      "Uttara Kannada": "ಉತ್ತರ ಕನ್ನಡ",
      Vijayanagara: "ವಿಜಯನಗರ",
      Vijayapura: "ವಿಜಯಪುರ",
      Yadgir: "ಯಾದಗಿರಿ",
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
      regionTag: "Karnataka APMC • ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ",
      toggleAriaLabel: "Switch language between Kannada and English",
      kannadaLabel: "ಕನ್ನಡ",
      englishLabel: "English",
    },
    hero: {
      badge: "For Karnataka Farmers • Daily APMC Rates",
      title: "Find the Best Mandi for Maximum Net Profit",
      description:
        "Compare live APMC prices across all Karnataka districts after transport and hamali costs.",
      ctaLabel: "Compare Rates",
      updatedLabel: "Updated: 03 Dec 2026 • Verified APMC Data",
      imageAlt: "Lush sunlit paddy field in Mandya, Karnataka",
      liveTag: "Live APMC Rates",
      mandiCountLabel: "Active APMC Mandis",
      spreadLabel: "Diff/Qtl",
      sceneAriaLabel: "Interactive 3D Mandya paddy field with farmer planting rice saplings",
      story: {
        chip: "ALL KARNATAKA • LIVE APMC",
        beat1Headline: "Find the Best Mandi for Maximum Net Profit",
        beat1Sub:
          "Compare live APMC prices across all Karnataka districts after transport and hamali costs.",
        hudCoords: "LAT 12.5218° N • LON 76.8951° E",
        hudMandi: "KARNATAKA APMC",
        hudStatus: "AERIAL TELEMETRY",
        scrollHint: "Scroll to fly in",
        beat2Vision:
          "From raw mandi rates to real net profit after transport",
        beat2Caption: "Across All Karnataka APMC Markets",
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
      liveTelemetryPill: "Agmarknet Live • All Karnataka APMCs",
      bestMarketBadge: "Best Market",
      optimalMandiBadge: "🏆 #1 Optimal Mandi",
      bestRealisationBadge: "🏆 #1 Best Net Realisation",
      logisticsLabel: "Logistics",
      netRealisationLabel: "Net Realisation",
      profitLegend: "Net Profit",
      logisticsLegend: "Logistics Cost",
      kpiBestMarketLabel: "Best Market (#1)",
      kpiExtraGainLabel: "Extra Gain vs Nearest APMC",
      kpiMarketsLabel: "Active Dataset & Markets",
      kpiMarketsCount: (count) => `${count} APMC Markets`,
      kpiBaselineNote: "Nearest local mandi leads",
      chartTitle: "Net Profit vs. Logistics Cost Comparison",
      chartSubtitle: "Side-by-side breakdown of net realisation and haulage cost per quintal",
      extraProfitCallout: (amountFormatted) => `+${amountFormatted} Extra Profit`,
      extraVsMandya: (amountFormatted) =>
        `+${amountFormatted} extra vs Mandya APMC`,
      extraVsNext: (amountFormatted, marketName) =>
        `+${amountFormatted} extra vs ${marketName}`,
    },
    routing: {
      fromBadge: "From",
      fromTitle: "Farmer Origin Location",
      gpsButton: "Use My Current Location",
      gpsLocating: "Detecting GPS location...",
      gpsSourceTag: "GPS Live",
      manualSourceTag: "District / Taluk",
      searchPlaceholder: "Search Karnataka district or taluk...",
      noSearchMatches: "No matching district or taluk found",
      districtLabel: "District",
      talukLabel: "Taluk",
      osrmActiveLabel: "OSRM Live Road Distance",
      haversineFallbackLabel: "Haversine ×1.25 Fallback",
      calculatingDistances: "Calculating road distances across APMCs...",
      gpsUnsupportedError: "Geolocation is not supported in this browser. Please pick your District & Taluk.",
      gpsPermissionDeniedError: "Location permission denied. Select your District & Taluk manually below.",
      gpsUnavailableError: "GPS position unavailable right now. Please select District & Taluk manually.",
      gpsTimeoutError: "GPS request timed out. Try again or select your District & Taluk manually.",
      gpsOfflineGeocodeNote: "Matched nearest Karnataka district from your GPS coordinates.",
      gpsNominatimSuccessNote: "Exact GPS locality detected.",
      gpsRefiningNote: "Detecting exact locality name...",
      gpsSignInRequiredTitle: "Sign in with Google Required",
      gpsSignInRequiredBody:
        "Please sign in with Google to detect and save your location.",
      voiceSignInRequiredTitle: "Sign in with Google for Voice Updates",
      voiceSignInRequiredBody:
        "Please sign in with Google to unlock personalized Kannada & English voice profit updates.",
      gpsGoogleSignInCta: "Continue with Google",
      gpsSavedInProfileNote: "Loaded your saved farm location.",
      toBadge: "To: #1 Most Profitable APMC",
      toManualBadge: "To: Selected Destination APMC",
      autoLockedTag: "Auto-Locked #1",
      manualSelectedTag: "Manually Selected",
      rankSelectedBadge: (rank) => `#${rank} Selected`,
      diffVsBestLabel: (diffFormatted, bestMarketName) =>
        `-${diffFormatted} vs #1 ${bestMarketName}`,
      resetToOptimalButton: "Switch back to #1 Best",
      grossRevenueLabel: "Gross Revenue",
      transportDeductionLabel: "Transport",
      hamaliDeductionLabel: "Hamali",
      netTakeHomeLabel: "Net Take-Home Profit",
      runnerUpsTitle: "Compare Top 3 Mandis (Click #1, #2, or #3)",
      customDistanceLabel: "Custom Distance (km)",
      resetDistanceAria: "Reset to calculated road distance",
      customDistanceBadge: "Custom",
      listenButton: "Listen",
      stopListeningButton: "Stop",
      leftDestinationLabel: "Destination (To)",
      leftDestinationAutoTag: "Auto-Locked #1",
      leftDestinationProfitTag: "Highest Net Profit",
      extraProfitWorthIt: (diffProfit, diffKm) =>
        `+${diffProfit} net profit for +${diffKm} km drive — Worth it`,
      nearestSavesFuel: (loss) =>
        `Nearest mandi saves ${loss} after fuel — Stay closer`,
      shareWhatsAppButton: "Share on WhatsApp",
      printSlipButton: "Print / PDF Slip",
      printSlipTitle: "KisanBhav APMC Profit Estimate Slip",
      perishabilityLabel: "Shelf life",
      perishabilityHigh: "High (1–3 days)",
      perishabilityMedium: "Medium (weeks)",
      perishabilityLow: "Low (months)",
      voiceSummaryChunks: ({
        farmerName,
        totalCommodities,
        totalDistricts,
        totalMarkets,
        quantityQtl,
        cropName,
        bestMarketName,
        bestDistanceKm,
        bestNetProfit,
        bestTransportCost,
        lowestMarketName,
        lowestNetProfit,
      }) => [
        `Hello ${farmerName}, welcome to KisanBhav.`,
        `Our platform tracks daily prices for around ${totalCommodities} commodities across ${totalMarkets} APMCs in ${totalDistricts} districts of Karnataka.`,
        `For your ${quantityQtl} quintals of ${cropName}, the highest profit market is ${bestMarketName} at ${bestDistanceKm} kilometers, giving a net profit of ${bestNetProfit} rupees after ${bestTransportCost} rupees transport cost.`,
        `The lowest profit market is ${lowestMarketName} with ${lowestNetProfit} rupees net profit. You can travel to ${bestMarketName} now for the best return.`,
      ],
      voiceSummaryText: ({
        farmerName,
        totalCommodities,
        totalDistricts,
        totalMarkets,
        quantityQtl,
        cropName,
        bestMarketName,
        bestDistanceKm,
        bestNetProfit,
        bestTransportCost,
        lowestMarketName,
        lowestNetProfit,
      }) =>
        `Hello ${farmerName}, welcome to KisanBhav. Our platform tracks daily prices for around ${totalCommodities} commodities across ${totalMarkets} APMCs in ${totalDistricts} districts of Karnataka. For your ${quantityQtl} quintals of ${cropName}, the highest profit market is ${bestMarketName} at ${bestDistanceKm} kilometers, giving a net profit of ${bestNetProfit} rupees after ${bestTransportCost} rupees transport cost. The lowest profit market is ${lowestMarketName} with ${lowestNetProfit} rupees net profit. You can travel to ${bestMarketName} now for the best return.`,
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
      ratePerKmLabel: "Transport (₹ / km)",
      hamaliLabel: "Hamali ₹ / Qtl",
      perKmSuffix: "/km",
      perQtlSuffix: "/Qtl",
      defaultsHint:
        "* Defaults: ₹15/km transport + ₹25/Qtl hamali (loading/unloading).",
      loadingCrops: "Loading available crops...",
      loadingVarieties: "Fetching varieties...",
      fallbackCropSub: "APMC Crop",
      cropSearchPlaceholder: "Search crop (e.g. Tomato, Arecanut, Onion)...",
      noMatchingCrops: "No matching crops found",
      cropDropdownLabel: "All Karnataka Commodities",
      filterDistrictLabel: "Filter APMCs by District",
      allDistrictsOption: "All Karnataka Districts",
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
      updatedTodayBadge: "Updated Today",
      ratesAsOfBadge: (isoDate) => `Rates as of ${isoDate}`,
      syncStatusPill: (dateLabel, districts, markets) =>
        `Synced: ${dateLabel} • ${districts} Districts • ${markets} APMCs`,
      volatilityLabel: "Volatility",
      volatilityLow: "Low",
      volatilityMedium: "Medium",
      volatilityHigh: "High",
      volatilityTooltip: (spreadPct) =>
        `Gap between min and max wholesale prices is ${spreadPct.toFixed(1)}% of modal price`,
      trend7dVs15dLabel: "7d vs 15d average",
      trend7dAvgLabel: "7d avg",
      trend15dAvgLabel: "15d avg",
      trendHigher: "Higher",
      trendLower: "Lower",
      trendSteady: "Steady",
      sellNowHighPerishability: "Sell Now — Compare Nearest Mandis",
      partialHistoryNote: "Showing available historical data",
      decisionSellNow: "Sell Now",
      decisionHoldWait: "Hold / Wait",
      decisionStable: "Stable",
      decisionReasonHighPerish:
        "Perishable crop — avoid holding past shelf life.",
      decisionReasonHigher:
        "7d avg is above 15d avg — favorable selling window.",
      decisionReasonLower:
        "7d avg is below 15d avg — storable crop may wait for rebound.",
      decisionReasonSteady:
        "7d and 15d average prices are steady.",
    },
    footer: {
      builtFor: "KisanBhav • Built for Karnataka Farmers",
      sourceNote:
        "Powered by All-Karnataka AGMARKNET market arrivals data",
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
      otp: {
        phoneTab: "📱 Mobile OTP",
        emailTab: "✉️ Email",
        phoneLabel: "Farmer Mobile Number (10 digits)",
        phonePlaceholder: "9876543210",
        phoneValidationHint: "Enter a valid 10-digit Indian mobile number starting with 6–9",
        sendOtpButton: "Send OTP / ಓಟಿಪಿ ಕಳುಹಿಸಿ",
        sendingOtpLabel: "Sending OTP...",
        otpSentTitle: (maskedPhone) =>
          `Enter the 6-digit OTP sent to ${maskedPhone}`,
        otpInputLabel: "6-Digit Verification Code (supports paste)",
        verifyOtpButton: "Verify & Login / ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಲಾಗಿನ್ ಆಗಿ",
        verifyingOtpLabel: "Verifying OTP...",
        resendIn: (seconds) => `Resend in ${seconds}s`,
        resendOtpButton: "Resend OTP / ಮತ್ತೆ ಓಟಿಪಿ ಕಳುಹಿಸಿ",
        changePhoneButton: "Change Number",
        invalidPhoneError: "Please enter a valid 10-digit Indian mobile number.",
        incompleteOtpError: "Please enter all 6 digits of your OTP.",
        invalidOtpError: "Invalid OTP code. Please double-check and try again.",
        expiredOtpError: "This OTP has expired. Please request a fresh code.",
        rateLimitError: "Too many OTP attempts. Please wait a minute and retry.",
      },
      profile: {
        navBadge: "Profile",
        pageTitle: "Farmer Profile & Daily Price Alerts",
        pageSubtitle: "Set your home district, tracked crops, and 8:00 AM daily APMC update opt-in",
        backToCalculator: "Back to Calculator",
        fullNameLabel: "Farmer Full Name",
        fullNamePlaceholder: "Enter your full name",
        phoneLabel: "Registered Mobile / Account",
        emailLabel: "Email for Daily Alerts (Optional)",
        emailPlaceholder: "farmer@example.com",
        preferredDistrictLabel: "Home District (Default Origin)",
        dailyAlertsTitle: "Daily 8:00 AM Price Alerts / ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 8:00 ಗಂಟೆಗೆ ದರ ಮಾಹಿತಿ",
        dailyAlertsSubtitle: "Receive morning net-profit APMC summaries after the 8:00 AM IST AGMARKNET sync",
        preferredLangLabel: "Preferred Language",
        trackedCropsLabel: "Tracked Crops (Select from 16 Commodities)",
        trackedCropsHint: "Tap crops you want included in your daily mandi updates",
        saveButton: "Save Profile & Alerts",
        savingLabel: "Saving preferences...",
        savedToast: "Profile and 8:00 AM daily alert preferences saved!",
        signInRequired: "Please sign in to manage your farmer profile.",
      },
      gpsModal: {
        title: "Enable GPS Location",
        subtitle:
          "Allow location access so KisanBhav can find your nearest Karnataka APMC mandi and show today's best prices.",
        allowGpsButton: "Allow & Turn On GPS",
        locatingButton: "Detecting your GPS location...",
        selectManuallyButton: "Select District Manually",
        districtPromptLabel: "Choose Your Karnataka District",
        confirmDistrictButton: "Save District & Show Prices",
        savingLocationLabel: "Saving location...",
        retryGpsButton: "Retry GPS",
        dismissAria: "Close GPS location modal",
        permissionDeniedError:
          "Location access was denied. Please allow Location in your browser settings, or select your Karnataka district manually below.",
        positionUnavailableError:
          "Your position is currently unavailable. Please turn on GPS / Location Services on your phone or laptop and retry, or select a district manually.",
        timeoutError:
          "GPS request timed out. Tap Retry GPS or select your Karnataka district manually below.",
        unsupportedError:
          "Geolocation is not supported in this browser. Please select your Karnataka district manually below.",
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
    dailyEmailAlertsCard: {
      title: "ದೈನಂದಿನ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆ • Daily Email Alerts",
      subtitle: (cropName: string, districtName: string) =>
        `Receive daily 6:00 AM IST #1 net-profit APMC alert for ${cropName} from ${districtName}`,
      enabledBadge: "Active",
      pausedBadge: "Paused",
      toggleAria: "Toggle daily email alerts",
      savingLabel: "Saving...",
      sendTestButton: "Send Email",
      sendingTestButton: "Sending...",
      testSentSuccess: (email: string) =>
        `Live mandi report sent to ${email}!`,
      noEmailWarning: "A verified Google email is required for email alerts.",
      alertCropsLabel: "Alert crops",
      defaultLastSearchedNote: (cropName: string) =>
        `Defaults to your last searched crop (${cropName}) if you don't pick specific ones.`,
      defaultNoCropNote:
        "Defaults to your last searched crop if you don't pick specific ones.",
      chooseCropsButton: "Select up to 3 crops",
      hideCropsButton: "Close",
      searchCropsPlaceholder: "Search crops (e.g., Apple, Tomato)...",
      useLastSearchedButton: "Use last searched",
      savedCropsFeedback: "Alert crops saved",
      selectedCountLabel: (count: number) => `${count} / 3 selected`,
      pickerTitle: "Alert Crops",
      selectedRatioLabel: (count: number, max: number) =>
        `${count} / ${max} selected`,
      maxCropsReachedWarning:
        "You can select up to 3 crops. Uncheck one to add another.",
      doneButton: "Done",
      confirmButton: "Confirm",
      confirmingButton: "Confirming...",
      confirmedToast: "Confirmed! Alerts updated and supervisor notified.",
      confirmedUserOnlyToast: "Confirmed! Your crop alerts have been updated.",
      selectAtLeastOneHint: "Select 1–3 crops to confirm.",
      closePickerAria: "Close crop selector panel",
      noCropsFoundLabel: "No matching crops found",
      targetPriceInputLabel: "Target ₹/Qtl (optional)",
      targetPricePlaceholder: "e.g. 3000",
      perishableWarningNote:
        "Perishable crop — avoid waiting past shelf life if prices stay below target.",
      invalidTargetPriceError:
        "Please enter a valid positive target price (₹/Qtl).",
      pickerGuideNotice:
        "If you are growing any of these crops, click to select them.",
      dismissNoticeAria: "Dismiss helper notice",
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

interface CropLabelDef {
  keys: string[];
  knName: string;
  enName: string;
  iconKind: CropIconKind;
}

const CROP_LABEL_DEFS: CropLabelDef[] = [
  { keys: ["rice"], knName: "ಅಕ್ಕಿ", enName: "Rice", iconKind: "rice" },
  {
    keys: ["paddy(common)", "paddy (dhan)(common)", "paddy", "dhan"],
    knName: "ಭತ್ತ",
    enName: "Paddy",
    iconKind: "paddy",
  },
  { keys: ["tomato"], knName: "ಟೊಮ್ಯಾಟೊ", enName: "Tomato", iconKind: "tomato" },
  {
    keys: ["ragi(finger millet)", "ragi", "finger millet"],
    knName: "ರಾಗಿ",
    enName: "Ragi",
    iconKind: "paddy",
  },
  {
    keys: ["maize", "corn"],
    knName: "ಮೆಕ್ಕೆಜೋಳ",
    enName: "Maize",
    iconKind: "paddy",
  },
  {
    keys: ["copra", "dry coconut"],
    knName: "ಕೊಬ್ಬರಿ",
    enName: "Copra",
    iconKind: "generic",
  },
  {
    keys: ["tender coconut"],
    knName: "ಎಳನೀರು",
    enName: "Tender Coconut",
    iconKind: "generic",
  },
  {
    keys: ["coconut"],
    knName: "ತೆಂಗಿನಕಾಯಿ",
    enName: "Coconut",
    iconKind: "generic",
  },
  { keys: ["onion"], knName: "ಈರುಳ್ಳಿ", enName: "Onion", iconKind: "generic" },
  {
    keys: ["sweet potato"],
    knName: "ಗೆಣಸು",
    enName: "Sweet Potato",
    iconKind: "generic",
  },
  { keys: ["potato"], knName: "ಆಲೂಗಡ್ಡೆ", enName: "Potato", iconKind: "generic" },
  { keys: ["banana"], knName: "ಬಾಳೆಹಣ್ಣು", enName: "Banana", iconKind: "generic" },
  {
    keys: ["gur(jaggery)", "jaggery", "gur"],
    knName: "ಬೆಲ್ಲ",
    enName: "Jaggery",
    iconKind: "generic",
  },
  {
    keys: ["ground nut seed", "groundnut", "peanut"],
    knName: "ಕಡಲೆಕಾಯಿ ಬೀಜ",
    enName: "Groundnut",
    iconKind: "generic",
  },
  { keys: ["turmeric"], knName: "ಅರಿಶಿನ", enName: "Turmeric", iconKind: "generic" },
  {
    keys: ["green chilli", "green chillies"],
    knName: "ಹಸಿ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Green Chilli",
    iconKind: "chilli",
  },
  {
    keys: ["dry chillies", "dry chilli", "red chillies"],
    knName: "ಒಣ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Dry Chillies",
    iconKind: "chilli",
  },
  {
    keys: ["chilly capsicum", "bajji chilli"],
    knName: "ಬಜ್ಜಿ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Chilly Capsicum",
    iconKind: "chilli",
  },
  {
    keys: ["capsicum", "bell pepper"],
    knName: "ದಪ್ಪ ಮೆಣಸಿನಕಾಯಿ",
    enName: "Capsicum",
    iconKind: "chilli",
  },
  { keys: ["sugarcane"], knName: "ಕಬ್ಬು", enName: "Sugarcane", iconKind: "paddy" },
  { keys: ["wheat"], knName: "ಗೋಧಿ", enName: "Wheat", iconKind: "rice" },
  { keys: ["lint", "cotton lint"], knName: "ಹತ್ತಿ ನಾರು", enName: "Cotton Lint", iconKind: "generic" },
  { keys: ["cotton"], knName: "ಹತ್ತಿ", enName: "Cotton", iconKind: "generic" },
  {
    keys: ["bunch beans", "cluster beans"],
    knName: "ಗೋರಿಕಾಯಿ",
    enName: "Bunch Beans",
    iconKind: "generic",
  },
  { keys: ["beans", "french beans"], knName: "ಹುರುಳಿಕಾಯಿ", enName: "Beans", iconKind: "generic" },
  {
    keys: ["coriander(leaves)", "coriander leaves", "cilantro"],
    knName: "ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು",
    enName: "Coriander Leaves",
    iconKind: "generic",
  },
  {
    keys: ["corriander seed", "coriander seed", "coriander seeds"],
    knName: "ಧನಿಯಾ ಬೀಜ",
    enName: "Coriander Seed",
    iconKind: "generic",
  },
  {
    keys: ["red gram split/arhar dal/tur dal", "tur dal", "toor dal", "arhar dal"],
    knName: "ತೊಗರಿ ಬೇಳೆ",
    enName: "Tur Dal",
    iconKind: "generic",
  },
  {
    keys: ["red gram/arhar/tur(whole)", "red gram", "arhar", "tur whole"],
    knName: "ತೊಗರಿ ಕಾಳು",
    enName: "Red Gram Whole",
    iconKind: "generic",
  },
  {
    keys: ["sesamum(sesame,gingelly,til)", "sesamum", "sesame", "gingelly", "til"],
    knName: "ಎಳ್ಳು",
    enName: "Sesamum",
    iconKind: "generic",
  },
  {
    keys: ["tamarind seed"],
    knName: "ಹುಣಸೆ ಬೀಜ",
    enName: "Tamarind Seed",
    iconKind: "generic",
  },
  {
    keys: ["tamarind fruit", "tamarind"],
    knName: "ಹುಣಸೆಹಣ್ಣು",
    enName: "Tamarind Fruit",
    iconKind: "generic",
  },
  {
    keys: ["arecanut(betelnut/supari)", "arecanut", "betelnut", "supari"],
    knName: "ಅಡಿಕೆ",
    enName: "Arecanut",
    iconKind: "generic",
  },
  {
    keys: ["white pumpkin", "ash gourd", "winter melon"],
    knName: "ಬಿಳಿ ಕುಂಬಳಕಾಯಿ",
    enName: "White Pumpkin",
    iconKind: "generic",
  },
  {
    keys: ["sweet pumpkin", "pumpkin"],
    knName: "ಸಿಹಿ ಕುಂಬಳಕಾಯಿ",
    enName: "Sweet Pumpkin",
    iconKind: "generic",
  },
  {
    keys: ["alasande gram", "alasande"],
    knName: "ಅಲಸಂದೆ ಕಾಳು",
    enName: "Alasande Gram",
    iconKind: "generic",
  },
  {
    keys: ["alsandikai"],
    knName: "ಅಲಸಂದೆ ಕಾಯಿ",
    enName: "Alsandikai",
    iconKind: "generic",
  },
  { keys: ["apple"], knName: "ಸೇಬು", enName: "Apple", iconKind: "generic" },
  {
    keys: ["avare dal"],
    knName: "ಅವರೆ ಬೇಳೆ",
    enName: "Avare Dal",
    iconKind: "generic",
  },
  {
    keys: ["chapparad avare"],
    knName: "ಚಪ್ಪರದ ಅವರೆ",
    enName: "Chapparad Avare",
    iconKind: "generic",
  },
  {
    keys: ["green avare(w)", "green avare", "avare"],
    knName: "ಹಸಿ ಅವರೆಕಾಯಿ",
    enName: "Green Avare",
    iconKind: "generic",
  },
  {
    keys: ["bajra(pearl millet/cumbu)", "bajra", "pearl millet", "cumbu"],
    knName: "ಸಜ್ಜೆ",
    enName: "Bajra",
    iconKind: "paddy",
  },
  { keys: ["beetroot"], knName: "ಬೀಟ್‌ರೂಟ್", enName: "Beetroot", iconKind: "generic" },
  {
    keys: ["bengal gram dal(chana dal)", "chana dal", "bengal gram dal"],
    knName: "ಕಡಲೆ ಬೇಳೆ",
    enName: "Chana Dal",
    iconKind: "generic",
  },
  {
    keys: ["bengal gram(gram)(whole)", "bengal gram", "chickpea"],
    knName: "ಕಡಲೆಕಾಳು",
    enName: "Bengal Gram",
    iconKind: "generic",
  },
  {
    keys: ["bitter gourd", "karela"],
    knName: "ಹಾಗಲಕಾಯಿ",
    enName: "Bitter Gourd",
    iconKind: "generic",
  },
  {
    keys: ["black gram dal(urd dal)", "black gram dal", "urd dal", "urad dal"],
    knName: "ಉದ್ದಿನ ಬೇಳೆ",
    enName: "Urad Dal",
    iconKind: "generic",
  },
  {
    keys: ["black gram(urd beans)(whole)", "black gram", "urd beans"],
    knName: "ಉದ್ದಿನ ಕಾಳು",
    enName: "Black Gram",
    iconKind: "generic",
  },
  {
    keys: ["black pepper", "pepper"],
    knName: "ಕಾಳುಮೆಣಸು",
    enName: "Black Pepper",
    iconKind: "generic",
  },
  {
    keys: ["borehannu", "indian jujube", "ber"],
    knName: "ಬೋರೆಹಣ್ಣು",
    enName: "Borehannu",
    iconKind: "generic",
  },
  {
    keys: ["bottle gourd", "lauki", "sorakkai"],
    knName: "ಸೋರೆಕಾಯಿ",
    enName: "Bottle Gourd",
    iconKind: "generic",
  },
  {
    keys: ["brinjal", "eggplant", "aubergine"],
    knName: "ಬದನೆಕಾಯಿ",
    enName: "Brinjal",
    iconKind: "generic",
  },
  { keys: ["cabbage"], knName: "ಎಲೆಕೋಸು", enName: "Cabbage", iconKind: "generic" },
  { keys: ["carrot"], knName: "ಕ್ಯಾರೆಟ್", enName: "Carrot", iconKind: "generic" },
  {
    keys: ["cauliflower"],
    knName: "ಹೂಕೋಸು",
    enName: "Cauliflower",
    iconKind: "generic",
  },
  {
    keys: ["chennangi dal", "masoor dal"],
    knName: "ಚನ್ನಂಗಿ ಬೇಳೆ",
    enName: "Chennangi Dal",
    iconKind: "generic",
  },
  {
    keys: ["chikoos(sapota)", "sapota", "chikoo"],
    knName: "ಸಪೋಟ",
    enName: "Sapota",
    iconKind: "generic",
  },
  {
    keys: ["chrysanthemum(loose)", "chrysanthemum"],
    knName: "ಸೇವಂತಿಗೆ ಹೂವು",
    enName: "Chrysanthemum",
    iconKind: "generic",
  },
  {
    keys: ["cowpea(lobia/karamani)", "cowpea", "lobia", "karamani"],
    knName: "ಲೋಬಿಯಾ / ಅಲಸಂದೆ",
    enName: "Cowpea (Lobia)",
    iconKind: "generic",
  },
  {
    keys: ["cowpea(veg)"],
    knName: "ಹಸಿ ಅಲಸಂದೆ ಕಾಯಿ",
    enName: "Cowpea (Veg)",
    iconKind: "generic",
  },
  {
    keys: ["cucumbar(kheera)", "cucumber", "kheera"],
    knName: "ಸೌತೆಕಾಯಿ",
    enName: "Cucumber",
    iconKind: "generic",
  },
  {
    keys: ["drumstick", "moringa"],
    knName: "ನುಗ್ಗೆಕಾಯಿ",
    enName: "Drumstick",
    iconKind: "generic",
  },
  {
    keys: ["dry grapes", "raisins"],
    knName: "ಒಣ ದ್ರಾಕ್ಷಿ",
    enName: "Dry Grapes",
    iconKind: "generic",
  },
  { keys: ["grapes"], knName: "ದ್ರಾಕ್ಷಿ", enName: "Grapes", iconKind: "generic" },
  {
    keys: ["elephant yam(suran)/amorphophallus", "elephant yam", "suran"],
    knName: "ಸುವರ್ಣ ಗೆಡ್ಡೆ",
    enName: "Elephant Yam",
    iconKind: "generic",
  },
  {
    keys: ["foxtail millet(navane)", "foxtail millet", "navane"],
    knName: "ನವಣೆ",
    enName: "Foxtail Millet",
    iconKind: "paddy",
  },
  { keys: ["garlic"], knName: "ಬೆಳ್ಳುಳ್ಳಿ", enName: "Garlic", iconKind: "generic" },
  {
    keys: ["ginger(dry)", "dry ginger"],
    knName: "ಒಣ ಶುಂಠಿ",
    enName: "Dry Ginger",
    iconKind: "generic",
  },
  {
    keys: ["ginger(green)", "green ginger", "ginger"],
    knName: "ಹಸಿ ಶುಂಠಿ",
    enName: "Green Ginger",
    iconKind: "generic",
  },
  {
    keys: ["green gram dal(moong dal)", "moong dal", "green gram dal"],
    knName: "ಹೆಸರು ಬೇಳೆ",
    enName: "Moong Dal",
    iconKind: "generic",
  },
  {
    keys: ["green gram(moong)(whole)", "green gram", "moong"],
    knName: "ಹೆಸರು ಕಾಳು",
    enName: "Green Gram",
    iconKind: "generic",
  },
  {
    keys: ["green peas"],
    knName: "ಹಸಿ ಬಟಾಣಿ",
    enName: "Green Peas",
    iconKind: "generic",
  },
  {
    keys: ["peas wet"],
    knName: "ಬಟಾಣಿ ಕಾಯಿ",
    enName: "Peas Wet",
    iconKind: "generic",
  },
  { keys: ["guava"], knName: "ಸೀಬೆಹಣ್ಣು", enName: "Guava", iconKind: "generic" },
  {
    keys: ["jowar(sorghum)", "jowar", "sorghum"],
    knName: "ಜೋಳ",
    enName: "Jowar",
    iconKind: "paddy",
  },
  {
    keys: ["karbuja(musk melon)", "musk melon", "muskmelon", "karbuja"],
    knName: "ಕರಬೂಜ",
    enName: "Musk Melon",
    iconKind: "generic",
  },
  {
    keys: ["knool khol", "knol khol", "kohlrabi"],
    knName: "ನವಿಲುಕೋಸು",
    enName: "Knol Khol",
    iconKind: "generic",
  },
  {
    keys: ["kulthi(horse gram)", "horse gram", "kulthi"],
    knName: "ಹುರುಳಿ ಕಾಳು",
    enName: "Horse Gram",
    iconKind: "generic",
  },
  {
    keys: ["ladies finger", "okra", "bhindi"],
    knName: "ಬೆಂಡೆಕಾಯಿ",
    enName: "Ladies Finger",
    iconKind: "generic",
  },
  {
    keys: ["leafy vegetable", "greens", "soppu"],
    knName: "ಸೊಪ್ಪು ತರಕಾರಿ",
    enName: "Leafy Vegetable",
    iconKind: "generic",
  },
  {
    keys: ["mousambi(sweet lime)", "mousambi", "mosambi", "sweet lime"],
    knName: "ಮೂಸಂಬಿ",
    enName: "Mosambi",
    iconKind: "generic",
  },
  { keys: ["lime", "lemon"], knName: "ನಿಂಬೆಹಣ್ಣು", enName: "Lime", iconKind: "generic" },
  {
    keys: ["marigold(calcutta)", "marigold"],
    knName: "ಚೆಂಡು ಹೂವು",
    enName: "Marigold",
    iconKind: "generic",
  },
  {
    keys: ["mataki", "moth bean", "matki"],
    knName: "ಮಡಿಕೆ ಕಾಳು",
    enName: "Mataki",
    iconKind: "generic",
  },
  {
    keys: ["methi seeds", "fenugreek seeds"],
    knName: "ಮೆಂತ್ಯ ಬೀಜ",
    enName: "Methi Seeds",
    iconKind: "generic",
  },
  {
    keys: ["mustard", "mustard seed"],
    knName: "ಸಾಸಿವೆ",
    enName: "Mustard",
    iconKind: "generic",
  },
  { keys: ["orange"], knName: "ಕಿತ್ತಳೆ ಹಣ್ಣು", enName: "Orange", iconKind: "generic" },
  { keys: ["papaya"], knName: "ಪಪ್ಪಾಯಿ", enName: "Papaya", iconKind: "generic" },
  {
    keys: ["pineapple"],
    knName: "ಅನಾನಸ್",
    enName: "Pineapple",
    iconKind: "generic",
  },
  {
    keys: ["pomegranate"],
    knName: "ದಾಳಿಂಬೆ",
    enName: "Pomegranate",
    iconKind: "generic",
  },
  { keys: ["raddish", "radish"], knName: "ಮೂಲಂಗಿ", enName: "Radish", iconKind: "generic" },
  {
    keys: ["ridgeguard(tori)", "ridgeguard", "ridge gourd", "tori"],
    knName: "ಹೀರೆಕಾಯಿ",
    enName: "Ridge Gourd",
    iconKind: "generic",
  },
  {
    keys: ["rose(loose))", "rose(loose)", "rose"],
    knName: "ಗುಲಾಬಿ ಹೂವು",
    enName: "Rose",
    iconKind: "generic",
  },
  {
    keys: ["safflower"],
    knName: "ಕುಸುಬೆ",
    enName: "Safflower",
    iconKind: "generic",
  },
  {
    keys: ["same/savi", "same", "savi", "little millet"],
    knName: "ಸಾಮೆ",
    enName: "Same / Little Millet",
    iconKind: "paddy",
  },
  {
    keys: ["seemebadnekai", "chayote", "chow chow"],
    knName: "ಸೀಮೆ ಬದನೆಕಾಯಿ",
    enName: "Seemebadnekai",
    iconKind: "generic",
  },
  {
    keys: ["seetapal", "custard apple", "sitaphal"],
    knName: "ಸೀತಾಫಲ",
    enName: "Seetapal",
    iconKind: "generic",
  },
  {
    keys: ["snakeguard", "snake gourd"],
    knName: "ಪಡವಲಕಾಯಿ",
    enName: "Snake Gourd",
    iconKind: "generic",
  },
  {
    keys: ["soyabean", "soybean"],
    knName: "ಸೋಯಾಬೀನ್",
    enName: "Soyabean",
    iconKind: "generic",
  },
  {
    keys: ["sunflower/sunflower seed", "sunflower seed", "sunflower"],
    knName: "ಸೂರ್ಯಕಾಂತಿ ಬೀಜ",
    enName: "Sunflower Seed",
    iconKind: "generic",
  },
  {
    keys: ["thogrikai"],
    knName: "ಹಸಿ ತೊಗರಿಕಾಯಿ",
    enName: "Thogrikai",
    iconKind: "generic",
  },
  {
    keys: ["thondekai", "ivy gourd", "tindora"],
    knName: "ತೊಂಡೆಕಾಯಿ",
    enName: "Thondekai",
    iconKind: "generic",
  },
  {
    keys: ["water melon", "watermelon"],
    knName: "ಕಲ್ಲಂಗಡಿ",
    enName: "Watermelon",
    iconKind: "generic",
  },
];

function normalizeCropLookupKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function stripCropParentheses(raw: string): string {
  return normalizeCropLookupKey(raw)
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const EXACT_CROP_LABEL_MAP = new Map<string, CropLabelDef>();
const SORTED_CROP_KEY_ENTRIES: Array<{ key: string; def: CropLabelDef }> = [];

for (const def of CROP_LABEL_DEFS) {
  for (const rawKey of def.keys) {
    const exact = normalizeCropLookupKey(rawKey);
    const stripped = stripCropParentheses(rawKey);
    if (exact && !EXACT_CROP_LABEL_MAP.has(exact)) {
      EXACT_CROP_LABEL_MAP.set(exact, def);
      SORTED_CROP_KEY_ENTRIES.push({ key: exact, def });
    }
    if (stripped && !EXACT_CROP_LABEL_MAP.has(stripped)) {
      EXACT_CROP_LABEL_MAP.set(stripped, def);
      SORTED_CROP_KEY_ENTRIES.push({ key: stripped, def });
    }
  }
}

// Match longer specific phrases first so compound names ("white pumpkin",
// "tender coconut", "dry grapes", "sweet potato") never hit shorter names.
SORTED_CROP_KEY_ENTRIES.sort((a, b) => b.key.length - a.key.length);

/**
 * Resolves a dynamic commodity name into Kannada + English display labels and icon type.
 */
export function getCropDisplay(
  commodity: string,
  locale: Locale
): CropDisplayInfo {
  const normalized = normalizeCropLookupKey(commodity);
  const stripped = stripCropParentheses(commodity);

  const entry =
    EXACT_CROP_LABEL_MAP.get(normalized) ??
    EXACT_CROP_LABEL_MAP.get(stripped) ??
    SORTED_CROP_KEY_ENTRIES.find(
      ({ key }) =>
        normalized.includes(key) ||
        stripped.includes(key) ||
        (stripped.length >= 4 && key.includes(stripped))
    )?.def;

  if (!entry) {
    const formattedEnglish = commodity.replace(/\s+/g, " ").trim();
    return {
      name: formattedEnglish,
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
