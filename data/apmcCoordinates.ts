export interface ApmcCoordinate {
  market: string;
  nameKn: string;
  district: string;
  districtKn: string;
  lat: number;
  lon: number;
}

/**
 * Coordinates for all 19 APMCs in the Agmarknet dataset plus major
 * statewide Karnataka agricultural market yards.
 */
export const APMC_COORDINATES: ApmcCoordinate[] = [
  // Mandya District APMCs
  {
    market: "Mandya APMC",
    nameKn: "ಮಂಡ್ಯ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.5218,
    lon: 76.8951,
  },
  {
    market: "Maddur APMC",
    nameKn: "ಮದ್ದೂರು APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.5842,
    lon: 77.0439,
  },
  {
    market: "Srirangapattana APMC",
    nameKn: "ಶ್ರೀರಂಗಪಟ್ಟಣ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.4237,
    lon: 76.6829,
  },
  {
    market: "Pandavapura APMC",
    nameKn: "ಪಾಂಡವಪುರ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.495,
    lon: 76.67,
  },
  {
    market: "Malavalli APMC",
    nameKn: "ಮಳವಳ್ಳಿ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.3866,
    lon: 77.0586,
  },
  {
    market: "K.R. Pet APMC",
    nameKn: "ಕೆ.ಆರ್. ಪೇಟೆ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.6602,
    lon: 76.491,
  },
  {
    market: "Nagamangala APMC",
    nameKn: "ನಾಗಮಂಗಲ APMC",
    district: "Mandya",
    districtKn: "ಮಂಡ್ಯ",
    lat: 12.8213,
    lon: 76.7544,
  },

  // Hassan District APMCs
  {
    market: "Hassan APMC",
    nameKn: "ಹಾಸನ APMC",
    district: "Hassan",
    districtKn: "ಹಾಸನ",
    lat: 13.0033,
    lon: 76.1004,
  },
  {
    market: "Channarayapatna APMC",
    nameKn: "ಚನ್ನರಾಯಪಟ್ಟಣ APMC",
    district: "Hassan",
    districtKn: "ಹಾಸನ",
    lat: 12.9056,
    lon: 76.3887,
  },
  {
    market: "Belur APMC",
    nameKn: "ಬೇಲೂರು APMC",
    district: "Hassan",
    districtKn: "ಹಾಸನ",
    lat: 13.1656,
    lon: 75.8658,
  },
  {
    market: "Arasikere APMC",
    nameKn: "ಅರಸೀಕೆರೆ APMC",
    district: "Hassan",
    districtKn: "ಹಾಸನ",
    lat: 13.3131,
    lon: 76.2561,
  },

  // Tumakuru District APMCs
  {
    market: "Tumakuru APMC",
    nameKn: "ತುಮಕೂರು APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.3379,
    lon: 77.1173,
  },
  {
    market: "Kunigal APMC",
    nameKn: "ಕುಣಿಗಲ್ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.0252,
    lon: 77.0249,
  },
  {
    market: "Turvekere APMC",
    nameKn: "ತುರುವೇಕೆರೆ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.1642,
    lon: 76.6664,
  },
  {
    market: "Gubbi APMC",
    nameKn: "ಗುಬ್ಬಿ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.3118,
    lon: 76.9422,
  },
  {
    market: "Tiptur APMC",
    nameKn: "ತಿಪಟೂರು APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.2564,
    lon: 76.4776,
  },
  {
    market: "Huliyar APMC",
    nameKn: "ಹುಳಿಯಾರ್ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.5843,
    lon: 76.5396,
  },
  {
    market: "Madhugiri APMC",
    nameKn: "ಮಧುಗಿರಿ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.6615,
    lon: 77.2116,
  },
  {
    market: "Sira APMC",
    nameKn: "ಶಿರಾ APMC",
    district: "Tumakuru",
    districtKn: "ತುಮಕೂರು",
    lat: 13.7412,
    lon: 76.9041,
  },

  // Additional Major Karnataka APMCs
  {
    market: "Mysuru APMC",
    nameKn: "ಮೈಸೂರು APMC",
    district: "Mysuru",
    districtKn: "ಮೈಸೂರು",
    lat: 12.2958,
    lon: 76.6394,
  },
  {
    market: "Kolar APMC",
    nameKn: "ಕೋಲಾರ APMC",
    district: "Kolar",
    districtKn: "ಕೋಲಾರ",
    lat: 13.1367,
    lon: 78.1292,
  },
  {
    market: "Bengaluru APMC",
    nameKn: "ಬೆಂಗಳೂರು APMC",
    district: "Bengaluru Urban",
    districtKn: "ಬೆಂಗಳೂರು ನಗರ",
    lat: 13.0258,
    lon: 77.5489,
  },
  {
    market: "Chikkamagaluru APMC",
    nameKn: "ಚಿಕ್ಕಮಗಳೂರು APMC",
    district: "Chikkamagaluru",
    districtKn: "ಚಿಕ್ಕಮಗಳೂರು",
    lat: 13.3161,
    lon: 75.772,
  },
  {
    market: "Davanagere APMC",
    nameKn: "ದಾವಣಗೆರೆ APMC",
    district: "Davanagere",
    districtKn: "ದಾವಣಗೆರೆ",
    lat: 14.4644,
    lon: 75.9218,
  },
  {
    market: "Shivamogga APMC",
    nameKn: "ಶಿವಮೊಗ್ಗ APMC",
    district: "Shivamogga",
    districtKn: "ಶಿವಮೊಗ್ಗ",
    lat: 13.9299,
    lon: 75.5681,
  },
  {
    market: "Hubballi APMC",
    nameKn: "ಹುಬ್ಬಳ್ಳಿ APMC",
    district: "Dharwad",
    districtKn: "ಧಾರವಾಡ",
    lat: 15.3647,
    lon: 75.124,
  },
  {
    market: "Belagavi APMC",
    nameKn: "ಬೆಳಗಾವಿ APMC",
    district: "Belagavi",
    districtKn: "ಬೆಳಗಾವಿ",
    lat: 15.8497,
    lon: 74.4977,
  },
  {
    market: "Ballari APMC",
    nameKn: "ಬಳ್ಳಾರಿ APMC",
    district: "Ballari",
    districtKn: "ಬಳ್ಳಾರಿ",
    lat: 15.1394,
    lon: 76.9214,
  },
  {
    market: "Raichur APMC",
    nameKn: "ರಾಯಚೂರು APMC",
    district: "Raichur",
    districtKn: "ರಾಯಚೂರು",
    lat: 16.212,
    lon: 77.3439,
  },
  {
    market: "Kalaburagi APMC",
    nameKn: "ಕಲಬುರಗಿ APMC",
    district: "Kalaburagi",
    districtKn: "ಕಲಬುರಗಿ",
    lat: 17.3297,
    lon: 76.8343,
  },
  {
    market: "Vijayapura APMC",
    nameKn: "ವಿಜಯಪುರ APMC",
    district: "Vijayapura",
    districtKn: "ವಿಜಯಪುರ",
    lat: 16.8302,
    lon: 75.71,
  },
];

export const APMC_COORDINATES_MAP: Record<string, ApmcCoordinate> =
  Object.fromEntries(APMC_COORDINATES.map((item) => [item.market, item]));
