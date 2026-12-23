export interface KarnatakaTaluk {
  id: string;
  nameEn: string;
  nameKn: string;
  lat: number;
  lon: number;
}

export interface KarnatakaDistrict {
  id: string;
  nameEn: string;
  nameKn: string;
  taluks: KarnatakaTaluk[];
}

/**
 * Bilingual directory of all 31 Karnataka districts and major agricultural
 * taluks with coordinates for manual origin selection and distance routing.
 */
export const KARNATAKA_DISTRICTS: KarnatakaDistrict[] = [
  {
    id: "mandya",
    nameEn: "Mandya",
    nameKn: "ಮಂಡ್ಯ",
    taluks: [
      { id: "mandya", nameEn: "Mandya", nameKn: "ಮಂಡ್ಯ", lat: 12.5218, lon: 76.8951 },
      { id: "maddur", nameEn: "Maddur", nameKn: "ಮದ್ದೂರು", lat: 12.5842, lon: 77.0439 },
      { id: "malavalli", nameEn: "Malavalli", nameKn: "ಮಳವಳ್ಳಿ", lat: 12.3866, lon: 77.0586 },
      { id: "pandavapura", nameEn: "Pandavapura", nameKn: "ಪಾಂಡವಪುರ", lat: 12.495, lon: 76.67 },
      { id: "srirangapattana", nameEn: "Srirangapattana", nameKn: "ಶ್ರೀರಂಗಪಟ್ಟಣ", lat: 12.4237, lon: 76.6829 },
      { id: "kr-pet", nameEn: "K.R. Pet", nameKn: "ಕೆ.ಆರ್. ಪೇಟೆ", lat: 12.6602, lon: 76.491 },
      { id: "nagamangala", nameEn: "Nagamangala", nameKn: "ನಾಗಮಂಗಲ", lat: 12.8213, lon: 76.7544 },
    ],
  },
  {
    id: "hassan",
    nameEn: "Hassan",
    nameKn: "ಹಾಸನ",
    taluks: [
      { id: "hassan", nameEn: "Hassan", nameKn: "ಹಾಸನ", lat: 13.0033, lon: 76.1004 },
      { id: "channarayapatna", nameEn: "Channarayapatna", nameKn: "ಚನ್ನರಾಯಪಟ್ಟಣ", lat: 12.9056, lon: 76.3887 },
      { id: "arasikere", nameEn: "Arasikere", nameKn: "ಅರಸೀಕೆರೆ", lat: 13.3131, lon: 76.2561 },
      { id: "belur", nameEn: "Belur", nameKn: "ಬೇಲೂರು", lat: 13.1656, lon: 75.8658 },
      { id: "holenarasipura", nameEn: "Holenarasipura", nameKn: "ಹೊಳೆನರಸೀಪುರ", lat: 12.7851, lon: 76.2449 },
      { id: "arkalgud", nameEn: "Arkalgud", nameKn: "ಅರಕಲಗೂಡು", lat: 12.7654, lon: 76.0575 },
      { id: "sakleshpura", nameEn: "Sakleshpura", nameKn: "ಸಕಲೇಶಪುರ", lat: 12.9442, lon: 75.7866 },
      { id: "alur", nameEn: "Alur", nameKn: "ಆಲೂರು", lat: 12.9765, lon: 75.9936 },
    ],
  },
  {
    id: "tumakuru",
    nameEn: "Tumakuru",
    nameKn: "ತುಮಕೂರು",
    taluks: [
      { id: "tumakuru", nameEn: "Tumakuru", nameKn: "ತುಮಕೂರು", lat: 13.3379, lon: 77.1173 },
      { id: "tiptur", nameEn: "Tiptur", nameKn: "ತಿಪಟೂರು", lat: 13.2564, lon: 76.4776 },
      { id: "kunigal", nameEn: "Kunigal", nameKn: "ಕುಣಿಗಲ್", lat: 13.0252, lon: 77.0249 },
      { id: "gubbi", nameEn: "Gubbi", nameKn: "ಗುಬ್ಬಿ", lat: 13.3118, lon: 76.9422 },
      { id: "turvekere", nameEn: "Turvekere", nameKn: "ತುರುವೇಕೆರೆ", lat: 13.1642, lon: 76.6664 },
      { id: "sira", nameEn: "Sira", nameKn: "ಶಿರಾ", lat: 13.7412, lon: 76.9041 },
      { id: "madhugiri", nameEn: "Madhugiri", nameKn: "ಮಧುಗಿರಿ", lat: 13.6615, lon: 77.2116 },
      { id: "chikkanayakanahalli", nameEn: "Chikkanayakanahalli", nameKn: "ಚಿಕ್ಕನಾಯಕನಹಳ್ಳಿ", lat: 13.4176, lon: 76.6186 },
      { id: "pavagada", nameEn: "Pavagada", nameKn: "ಪಾವಗಡ", lat: 14.1003, lon: 77.2799 },
      { id: "koratagere", nameEn: "Koratagere", nameKn: "ಕೊರಟಗೆರೆ", lat: 13.5245, lon: 77.2371 },
    ],
  },
  {
    id: "mysuru",
    nameEn: "Mysuru",
    nameKn: "ಮೈಸೂರು",
    taluks: [
      { id: "mysuru", nameEn: "Mysuru", nameKn: "ಮೈಸೂರು", lat: 12.2958, lon: 76.6394 },
      { id: "nanjangud", nameEn: "Nanjangud", nameKn: "ನಂಜನಗೂಡು", lat: 12.119, lon: 76.6815 },
      { id: "hunsur", nameEn: "Hunsur", nameKn: "ಹುಣಸೂರು", lat: 12.3075, lon: 76.2869 },
      { id: "kr-nagar", nameEn: "K.R. Nagar", nameKn: "ಕೆ.ಆರ್. ನಗರ", lat: 12.4398, lon: 76.3827 },
      { id: "t-narasipura", nameEn: "T. Narasipura", nameKn: "ಟಿ. ನರಸೀಪುರ", lat: 12.2102, lon: 76.903 },
      { id: "periyapatna", nameEn: "Periyapatna", nameKn: "ಪಿರಿಯಾಪಟ್ಟಣ", lat: 12.3367, lon: 76.1004 },
    ],
  },
  {
    id: "ramanagara",
    nameEn: "Ramanagara",
    nameKn: "ರಾಮನಗರ",
    taluks: [
      { id: "ramanagara", nameEn: "Ramanagara", nameKn: "ರಾಮನಗರ", lat: 12.7209, lon: 77.2799 },
      { id: "channapatna", nameEn: "Channapatna", nameKn: "ಚನ್ನಪಟ್ಟಣ", lat: 12.6518, lon: 77.2067 },
      { id: "kanakapura", nameEn: "Kanakapura", nameKn: "ಕನಕಪುರ", lat: 12.5462, lon: 77.4199 },
      { id: "magadi", nameEn: "Magadi", nameKn: "ಮಾಗಡಿ", lat: 12.9571, lon: 77.2267 },
    ],
  },
  {
    id: "bengaluru-rural",
    nameEn: "Bengaluru Rural",
    nameKn: "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
    taluks: [
      { id: "doddaballapura", nameEn: "Doddaballapura", nameKn: "ದೊಡ್ಡಬಳ್ಳಾಪುರ", lat: 13.2957, lon: 77.5378 },
      { id: "devanahalli", nameEn: "Devanahalli", nameKn: "ದೇವನಹಳ್ಳಿ", lat: 13.2473, lon: 77.7125 },
      { id: "hosakote", nameEn: "Hosakote", nameKn: "ಹೊಸಕೋಟೆ", lat: 13.0706, lon: 77.7982 },
      { id: "nelamangala", nameEn: "Nelamangala", nameKn: "ನೆಲಮಂಗಲ", lat: 13.0998, lon: 77.3935 },
    ],
  },
  {
    id: "bengaluru-urban",
    nameEn: "Bengaluru Urban",
    nameKn: "ಬೆಂಗಳೂರು ನಗರ",
    taluks: [
      { id: "yeshwanthpur", nameEn: "Yeshwanthpur (Bengaluru North)", nameKn: "ಯಶವಂತಪುರ (ಬೆಂಗಳೂರು ಉತ್ತರ)", lat: 13.0258, lon: 77.5489 },
      { id: "andrahalli", nameEn: "Andrahalli", nameKn: "ಅಂದ್ರಹಳ್ಳಿ", lat: 13.0054, lon: 77.4933 },
      { id: "peenya", nameEn: "Peenya", nameKn: "ಪೀಣ್ಯ", lat: 13.0285, lon: 77.5197 },
      { id: "vijayanagar", nameEn: "Vijayanagar", nameKn: "ವಿಜಯನಗರ", lat: 12.9719, lon: 77.53 },
      { id: "nagarbhavi", nameEn: "Nagarbhavi", nameKn: "ನಾಗರಭಾವಿ", lat: 12.9612, lon: 77.5112 },
      { id: "binny-mill", nameEn: "Binny Mill / Magadi Road", nameKn: "ಬಿನ್ನಿ ಮಿಲ್ / ಮಾಗಡಿ ರಸ್ತೆ", lat: 12.971, lon: 77.5618 },
      { id: "rajajinagar", nameEn: "Rajajinagar", nameKn: "ರಾಜಾಜಿನಗರ", lat: 12.9982, lon: 77.553 },
      { id: "malleswaram", nameEn: "Malleswaram", nameKn: "ಮಲ್ಲೇಶ್ವರಂ", lat: 13.0068, lon: 77.5713 },
      { id: "bengaluru-central", nameEn: "Shivajinagar (Bengaluru Central)", nameKn: "ಶಿವಾಜಿನಗರ (ಬೆಂಗಳೂರು ಕೇಂದ್ರ)", lat: 12.9716, lon: 77.5946 },
      { id: "jayanagar", nameEn: "Jayanagar", nameKn: "ಜಯನಗರ", lat: 12.9308, lon: 77.5838 },
      { id: "banashankari", nameEn: "Banashankari", nameKn: "ಬನಶಂಕರಿ", lat: 12.9255, lon: 77.5468 },
      { id: "hebbal", nameEn: "Hebbal", nameKn: "ಹೆಬ್ಬಾಳ", lat: 13.0358, lon: 77.597 },
      { id: "yelahanka", nameEn: "Yelahanka", nameKn: "ಯಲಹಂಕ", lat: 13.1007, lon: 77.5963 },
      { id: "dasarahalli", nameEn: "Dasarahalli", nameKn: "ದಾಸರಹಳ್ಳಿ", lat: 13.0439, lon: 77.5125 },
      { id: "kr-puram", nameEn: "K.R. Puram (Bengaluru East)", nameKn: "ಕೆ.ಆರ್. ಪುರಂ (ಬೆಂಗಳೂರು ಪೂರ್ವ)", lat: 13.0012, lon: 77.696 },
      { id: "whitefield", nameEn: "Whitefield", nameKn: "ವೈಟ್‌ಫೀಲ್ಡ್", lat: 12.9698, lon: 77.75 },
      { id: "kengeri", nameEn: "Kengeri (Bengaluru South)", nameKn: "ಕೆಂಗೇರಿ (ಬೆಂಗಳೂರು ದಕ್ಷಿಣ)", lat: 12.9073, lon: 77.482 },
      { id: "electronic-city", nameEn: "Electronic City", nameKn: "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ", lat: 12.8399, lon: 77.677 },
      { id: "anekal", nameEn: "Anekal", nameKn: "ಆನೇಕಲ್", lat: 12.7109, lon: 77.6956 },
    ],
  },
  {
    id: "kolar",
    nameEn: "Kolar",
    nameKn: "ಕೋಲಾರ",
    taluks: [
      { id: "kolar", nameEn: "Kolar", nameKn: "ಕೋಲಾರ", lat: 13.1367, lon: 78.1292 },
      { id: "malur", nameEn: "Malur", nameKn: "ಮಾಲೂರು", lat: 13.0037, lon: 77.9383 },
      { id: "mulbagal", nameEn: "Mulbagal", nameKn: "ಮುಳಬಾಗಿಲು", lat: 13.1642, lon: 78.3976 },
      { id: "bangarapet", nameEn: "Bangarapet", nameKn: "ಬಂಗಾರಪೇಟೆ", lat: 12.9906, lon: 78.1779 },
      { id: "srinivaspur", nameEn: "Srinivaspur", nameKn: "ಶ್ರೀನಿವಾಸಪುರ", lat: 13.3389, lon: 78.2156 },
    ],
  },
  {
    id: "chikkaballapura",
    nameEn: "Chikkaballapura",
    nameKn: "ಚಿಕ್ಕಬಳ್ಳಾಪುರ",
    taluks: [
      { id: "chikkaballapura", nameEn: "Chikkaballapura", nameKn: "ಚಿಕ್ಕಬಳ್ಳಾಪುರ", lat: 13.4355, lon: 77.7315 },
      { id: "chintamani", nameEn: "Chintamani", nameKn: "ಚಿಂತಾಮಣಿ", lat: 13.4019, lon: 78.0551 },
      { id: "gowribidanur", nameEn: "Gowribidanur", nameKn: "ಗೌರಿಬಿದನೂರು", lat: 13.6109, lon: 77.5169 },
      { id: "sidlaghatta", nameEn: "Sidlaghatta", nameKn: "ಶಿಡ್ಲಘಟ್ಟ", lat: 13.3905, lon: 77.8617 },
    ],
  },
  {
    id: "chamarajanagara",
    nameEn: "Chamarajanagara",
    nameKn: "ಚಾಮರಾಜನಗರ",
    taluks: [
      { id: "chamarajanagara", nameEn: "Chamarajanagara", nameKn: "ಚಾಮರಾಜನಗರ", lat: 11.9261, lon: 76.9437 },
      { id: "kollegal", nameEn: "Kollegal", nameKn: "ಕೊಳ್ಳೇಗಾಲ", lat: 12.1544, lon: 77.1086 },
      { id: "gundlupet", nameEn: "Gundlupet", nameKn: "ಗುಂಡ್ಲುಪೇಟೆ", lat: 11.8075, lon: 76.6911 },
    ],
  },
  {
    id: "kodagu",
    nameEn: "Kodagu",
    nameKn: "ಕೊಡಗು",
    taluks: [
      { id: "madikeri", nameEn: "Madikeri", nameKn: "ಮಡಿಕೇರಿ", lat: 12.4244, lon: 75.7382 },
      { id: "somwarpet", nameEn: "Somwarpet", nameKn: "ಸೋಮವಾರಪೇಟೆ", lat: 12.5978, lon: 75.8495 },
      { id: "virajpet", nameEn: "Virajpet", nameKn: "ವಿರಾಜಪೇಟೆ", lat: 12.1945, lon: 75.8045 },
    ],
  },
  {
    id: "chikkamagaluru",
    nameEn: "Chikkamagaluru",
    nameKn: "ಚಿಕ್ಕಮಗಳೂರು",
    taluks: [
      { id: "chikkamagaluru", nameEn: "Chikkamagaluru", nameKn: "ಚಿಕ್ಕಮಗಳೂರು", lat: 13.3161, lon: 75.772 },
      { id: "kadur", nameEn: "Kadur", nameKn: "ಕಡೂರು", lat: 13.5539, lon: 76.0124 },
      { id: "tarikere", nameEn: "Tarikere", nameKn: "ತರೀಕೆರೆ", lat: 13.7115, lon: 75.8141 },
      { id: "mudigere", nameEn: "Mudigere", nameKn: "ಮೂಡಿಗೆರೆ", lat: 13.1361, lon: 75.6406 },
    ],
  },
  {
    id: "chitradurga",
    nameEn: "Chitradurga",
    nameKn: "ಚಿತ್ರದುರ್ಗ",
    taluks: [
      { id: "chitradurga", nameEn: "Chitradurga", nameKn: "ಚಿತ್ರದುರ್ಗ", lat: 14.2251, lon: 76.398 },
      { id: "hiriyur", nameEn: "Hiriyur", nameKn: "ಹಿರಿಯೂರು", lat: 13.9434, lon: 76.6156 },
      { id: "challakere", nameEn: "Challakere", nameKn: "ಚಳ್ಳಕೆರೆ", lat: 14.3163, lon: 76.651 },
      { id: "hosadurga", nameEn: "Hosadurga", nameKn: "ಹೊಸದುರ್ಗ", lat: 13.7975, lon: 76.2869 },
    ],
  },
  {
    id: "davanagere",
    nameEn: "Davanagere",
    nameKn: "ದಾವಣಗೆರೆ",
    taluks: [
      { id: "davanagere", nameEn: "Davanagere", nameKn: "ದಾವಣಗೆರೆ", lat: 14.4644, lon: 75.9218 },
      { id: "harihara", nameEn: "Harihara", nameKn: "ಹರಿಹರ", lat: 14.5133, lon: 75.805 },
      { id: "channagiri", nameEn: "Channagiri", nameKn: "ಚನ್ನಗಿರಿ", lat: 14.023, lon: 75.9261 },
      { id: "honnali", nameEn: "Honnali", nameKn: "ಹೊನ್ನಾಳಿ", lat: 14.2442, lon: 75.6448 },
    ],
  },
  {
    id: "shivamogga",
    nameEn: "Shivamogga",
    nameKn: "ಶಿವಮೊಗ್ಗ",
    taluks: [
      { id: "shivamogga", nameEn: "Shivamogga", nameKn: "ಶಿವಮೊಗ್ಗ", lat: 13.9299, lon: 75.5681 },
      { id: "bhadravati", nameEn: "Bhadravati", nameKn: "ಭದ್ರಾವತಿ", lat: 13.8485, lon: 75.705 },
      { id: "sagara", nameEn: "Sagara", nameKn: "ಸಾಗರ", lat: 14.167, lon: 75.0403 },
      { id: "shikaripura", nameEn: "Shikaripura", nameKn: "ಶಿಕಾರಿಪುರ", lat: 14.2683, lon: 75.3578 },
    ],
  },
  {
    id: "dakshina-kannada",
    nameEn: "Dakshina Kannada",
    nameKn: "ದಕ್ಷಿಣ ಕನ್ನಡ",
    taluks: [
      { id: "mangaluru", nameEn: "Mangaluru", nameKn: "ಮಂಗಳೂರು", lat: 12.9141, lon: 74.856 },
      { id: "puttur", nameEn: "Puttur", nameKn: "ಪುತ್ತೂರು", lat: 12.7598, lon: 75.2022 },
      { id: "bantwal", nameEn: "Bantwal", nameKn: "ಬಂಟ್ವಾಳ", lat: 12.8906, lon: 75.0349 },
      { id: "belthangady", nameEn: "Belthangady", nameKn: "ಬೆಳ್ತಂಗಡಿ", lat: 12.9881, lon: 75.2768 },
    ],
  },
  {
    id: "udupi",
    nameEn: "Udupi",
    nameKn: "ಉಡುಪಿ",
    taluks: [
      { id: "udupi", nameEn: "Udupi", nameKn: "ಉಡುಪಿ", lat: 13.3409, lon: 74.7421 },
      { id: "kundapura", nameEn: "Kundapura", nameKn: "ಕುಂದಾಪುರ", lat: 13.6214, lon: 74.6919 },
      { id: "karkala", nameEn: "Karkala", nameKn: "ಕಾರ್ಕಳ", lat: 13.2151, lon: 74.9963 },
    ],
  },
  {
    id: "uttara-kannada",
    nameEn: "Uttara Kannada",
    nameKn: "ಉತ್ತರ ಕನ್ನಡ",
    taluks: [
      { id: "sirsi", nameEn: "Sirsi", nameKn: "ಶಿರಸಿ", lat: 14.6196, lon: 74.8354 },
      { id: "karwar", nameEn: "Karwar", nameKn: "ಕಾರವಾರ", lat: 14.8136, lon: 74.1297 },
      { id: "kumta", nameEn: "Kumta", nameKn: "ಕುಮಟಾ", lat: 14.4285, lon: 74.4189 },
    ],
  },
  {
    id: "haveri",
    nameEn: "Haveri",
    nameKn: "ಹಾವೇರಿ",
    taluks: [
      { id: "haveri", nameEn: "Haveri", nameKn: "ಹಾವೇರಿ", lat: 14.7951, lon: 75.3991 },
      { id: "byadgi", nameEn: "Byadgi", nameKn: "ಬ್ಯಾಡಗಿ", lat: 14.6778, lon: 75.4896 },
      { id: "ranebennur", nameEn: "Ranebennur", nameKn: "ರಾಣೇಬೆನ್ನೂರು", lat: 14.6203, lon: 75.6295 },
    ],
  },
  {
    id: "dharwad",
    nameEn: "Dharwad",
    nameKn: "ಧಾರವಾಡ",
    taluks: [
      { id: "hubballi", nameEn: "Hubballi", nameKn: "ಹುಬ್ಬಳ್ಳಿ", lat: 15.3647, lon: 75.124 },
      { id: "dharwad", nameEn: "Dharwad", nameKn: "ಧಾರವಾಡ", lat: 15.4589, lon: 75.0078 },
      { id: "kalghatgi", nameEn: "Kalghatgi", nameKn: "ಕಲಘಟಗಿ", lat: 15.184, lon: 74.9718 },
    ],
  },
  {
    id: "gadag",
    nameEn: "Gadag",
    nameKn: "ಗದಗ",
    taluks: [
      { id: "gadag", nameEn: "Gadag", nameKn: "ಗದಗ", lat: 15.4315, lon: 75.635 },
      { id: "laxmeshwar", nameEn: "Laxmeshwar", nameKn: "ಲಕ್ಷ್ಮೇಶ್ವರ", lat: 15.1292, lon: 75.4716 },
      { id: "ron", nameEn: "Ron", nameKn: "ರೋಣ", lat: 15.6987, lon: 75.734 },
    ],
  },
  {
    id: "belagavi",
    nameEn: "Belagavi",
    nameKn: "ಬೆಳಗಾವಿ",
    taluks: [
      { id: "belagavi", nameEn: "Belagavi", nameKn: "ಬೆಳಗಾವಿ", lat: 15.8497, lon: 74.4977 },
      { id: "bailhongal", nameEn: "Bailhongal", nameKn: "ಬೈಲಹೊಂಗಲ", lat: 15.8136, lon: 74.8617 },
      { id: "gokak", nameEn: "Gokak", nameKn: "ಗೋಕಾಕ್", lat: 16.1691, lon: 74.8239 },
      { id: "athani", nameEn: "Athani", nameKn: "ಅಥಣಿ", lat: 16.7294, lon: 75.0617 },
      { id: "saundatti", nameEn: "Saundatti", nameKn: "ಸವದತ್ತಿ", lat: 15.774, lon: 75.1186 },
    ],
  },
  {
    id: "bagalkote",
    nameEn: "Bagalkote",
    nameKn: "ಬಾಗಲಕೋಟೆ",
    taluks: [
      { id: "bagalkote", nameEn: "Bagalkote", nameKn: "ಬಾಗಲಕೋಟೆ", lat: 16.185, lon: 75.6961 },
      { id: "jamkhandi", nameEn: "Jamkhandi", nameKn: "ಜಮಖಂಡಿ", lat: 16.5044, lon: 75.2913 },
      { id: "mudhol", nameEn: "Mudhol", nameKn: "ಮುಧೋಳ", lat: 16.3324, lon: 75.2856 },
    ],
  },
  {
    id: "vijayapura",
    nameEn: "Vijayapura",
    nameKn: "ವಿಜಯಪುರ",
    taluks: [
      { id: "vijayapura", nameEn: "Vijayapura", nameKn: "ವಿಜಯಪುರ", lat: 16.8302, lon: 75.71 },
      { id: "indi", nameEn: "Indi", nameKn: "ಇಂಡಿ", lat: 17.1755, lon: 75.9598 },
      { id: "sindagi", nameEn: "Sindagi", nameKn: "ಸಿಂದಗಿ", lat: 16.9154, lon: 76.2314 },
    ],
  },
  {
    id: "ballari",
    nameEn: "Ballari",
    nameKn: "ಬಳ್ಳಾರಿ",
    taluks: [
      { id: "ballari", nameEn: "Ballari", nameKn: "ಬಳ್ಳಾರಿ", lat: 15.1394, lon: 76.9214 },
      { id: "siruguppa", nameEn: "Siruguppa", nameKn: "ಸಿರುಗುಪ್ಪ", lat: 15.6352, lon: 76.8986 },
      { id: "sandur", nameEn: "Sandur", nameKn: "ಸಂಡೂರು", lat: 15.0875, lon: 76.5446 },
    ],
  },
  {
    id: "vijayanagara",
    nameEn: "Vijayanagara",
    nameKn: "ವಿಜಯನಗರ",
    taluks: [
      { id: "hosapete", nameEn: "Hosapete", nameKn: "ಹೊಸಪೇಟೆ", lat: 15.2689, lon: 76.3909 },
      { id: "harapanahalli", nameEn: "Harapanahalli", nameKn: "ಹರಪನಹಳ್ಳಿ", lat: 14.7876, lon: 75.9866 },
      { id: "kudligi", nameEn: "Kudligi", nameKn: "ಕೂಡ್ಲಿಗಿ", lat: 14.9016, lon: 76.3852 },
    ],
  },
  {
    id: "koppal",
    nameEn: "Koppal",
    nameKn: "ಕೊಪ್ಪಳ",
    taluks: [
      { id: "koppal", nameEn: "Koppal", nameKn: "ಕೊಪ್ಪಳ", lat: 15.3547, lon: 76.1548 },
      { id: "gangavathi", nameEn: "Gangavathi", nameKn: "ಗಂಗಾವತಿ", lat: 15.4319, lon: 76.5282 },
      { id: "kushtagi", nameEn: "Kushtagi", nameKn: "ಕುಷ್ಟಗಿ", lat: 15.7549, lon: 76.1972 },
    ],
  },
  {
    id: "raichur",
    nameEn: "Raichur",
    nameKn: "ರಾಯಚೂರು",
    taluks: [
      { id: "raichur", nameEn: "Raichur", nameKn: "ರಾಯಚೂರು", lat: 16.212, lon: 77.3439 },
      { id: "sindhanur", nameEn: "Sindhanur", nameKn: "ಸಿಂಧನೂರು", lat: 15.7764, lon: 76.7575 },
      { id: "manvi", nameEn: "Manvi", nameKn: "ಮಾನ್ವಿ", lat: 15.9951, lon: 77.0498 },
    ],
  },
  {
    id: "kalaburagi",
    nameEn: "Kalaburagi",
    nameKn: "ಕಲಬುರಗಿ",
    taluks: [
      { id: "kalaburagi", nameEn: "Kalaburagi", nameKn: "ಕಲಬುರಗಿ", lat: 17.3297, lon: 76.8343 },
      { id: "sedam", nameEn: "Sedam", nameKn: "ಸೇಡಂ", lat: 17.1795, lon: 77.289 },
      { id: "aland", nameEn: "Aland", nameKn: "ಆಳಂದ", lat: 17.5653, lon: 76.5678 },
    ],
  },
  {
    id: "yadgir",
    nameEn: "Yadgir",
    nameKn: "ಯಾದಗಿರಿ",
    taluks: [
      { id: "yadgir", nameEn: "Yadgir", nameKn: "ಯಾದಗಿರಿ", lat: 16.7702, lon: 77.1376 },
      { id: "shahapur", nameEn: "Shahapur", nameKn: "ಶಹಾಪುರ", lat: 16.6951, lon: 76.8432 },
      { id: "surpur", nameEn: "Surpur", nameKn: "ಸುರಪುರ", lat: 16.521, lon: 76.7578 },
    ],
  },
  {
    id: "bidar",
    nameEn: "Bidar",
    nameKn: "ಬೀದರ್",
    taluks: [
      { id: "bidar", nameEn: "Bidar", nameKn: "ಬೀದರ್", lat: 17.9104, lon: 77.5199 },
      { id: "bhalki", nameEn: "Bhalki", nameKn: "ಭಾಲ್ಕಿ", lat: 18.0468, lon: 77.2116 },
      { id: "basavakalyan", nameEn: "Basavakalyan", nameKn: "ಬಸವಕಲ್ಯಾಣ", lat: 17.875, lon: 76.9498 },
    ],
  },
];

export const DEFAULT_ORIGIN_DISTRICT = KARNATAKA_DISTRICTS[0];
export const DEFAULT_ORIGIN_TALUK = DEFAULT_ORIGIN_DISTRICT.taluks[0];
