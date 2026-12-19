/**
 * All-Karnataka AGMARKNET -> Supabase Sync Pipeline (Prices + APMC Distances)
 *
 * 1. Fetches all Karnataka daily mandi records from data.gov.in:
 *    - Primary live feed: resource 9ef84268-d588-465a-a308-a864a43d0070 (filters[state]=Karnataka)
 *    - Recent-days AGMARKNET feed: resource 35985678-0d79-46b4-9ed6-6f13308a1d24
 *      (filters[State]=Karnataka across today + the past 3 IST days) so all
 *      Karnataka districts and commodities stay fresh even early in the morning
 *      before the single-day live feed updates.
 * 2. Upserts ALL Karnataka commodities (no 16-crop cap) into `public.mandi_prices`
 *    (onConflict: market,commodity,variety,arrival_date).
 * 3. Extracts every unique Karnataka (market, district) pair from BOTH the fetched
 *    API rows and existing `public.mandi_prices` rows, resolves coordinates, and
 *    upserts every Karnataka APMC into `public.mandi_distances`.
 *
 * Usage:
 *   node scripts/sync_prices.mjs
 */

import fs from "node:fs";
import path from "node:path";

const LIVE_RESOURCE_ENDPOINT =
  "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
const HISTORICAL_RESOURCE_ENDPOINT =
  "https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24";

const PAGE_LIMIT = 1000;
const UPSERT_BATCH_SIZE = 200;
const REQUEST_TIMEOUT_MS = 60000;
const MAX_RETRIES = 3;
const RETRY_BACKOFF_MS = 4000;
const MANDYA_REF = { lat: 12.5218, lon: 76.8951 };

const COMMODITY_ALIASES = {
  banana: "Banana",
  "banana - green": "Banana",
  beans: "Beans",
  "french beans (frasbean)": "Beans",
  copra: "Copra",
  "coriander(leaves)": "Coriander(Leaves)",
  "coriander (leaves)": "Coriander(Leaves)",
  cotton: "Cotton",
  "ground nut seed": "Ground Nut Seed",
  groundnut: "Ground Nut Seed",
  maize: "Maize",
  onion: "Onion",
  "paddy(common)": "Paddy(Common)",
  "paddy(dhan)(common)": "Paddy(Common)",
  "paddy(dhan)(basmati)": "Paddy(Common)",
  paddy: "Paddy(Common)",
  "ragi(finger millet)": "Ragi(Finger Millet)",
  "ragi (finger millet)": "Ragi(Finger Millet)",
  "red gram/arhar/tur(whole)": "Red gram/Arhar/Tur(whole)",
  "arhar (tur/red gram)(whole)": "Red gram/Arhar/Tur(whole)",
  "arhar(tur/red gram)(whole)": "Red gram/Arhar/Tur(whole)",
  rice: "Rice",
  "sesamum(sesame,gingelly,til)": "Sesamum(Sesame,Gingelly,Til)",
  sesame: "Sesamum(Sesame,Gingelly,Til)",
  "tamarind fruit": "Tamarind Fruit",
  tomato: "Tomato",
  wheat: "Wheat",
};

const KARNATAKA_PLACE_COORDS = {
  // Mandya
  mandya: [12.5218, 76.8951],
  maddur: [12.5842, 77.0439],
  malavalli: [12.3866, 77.0586],
  pandavapura: [12.495, 76.67],
  srirangapattana: [12.4237, 76.6829],
  srirangapatna: [12.4237, 76.6829],
  "k.r. pet": [12.6602, 76.491],
  "kr pet": [12.6602, 76.491],
  "k r pet": [12.6602, 76.491],
  krishnarajapet: [12.6602, 76.491],
  nagamangala: [12.8213, 76.7544],

  // Hassan
  hassan: [13.0033, 76.1004],
  channarayapatna: [12.9056, 76.3887],
  arasikere: [13.3131, 76.2561],
  arsikere: [13.3131, 76.2561],
  belur: [13.1656, 75.8658],
  holenarasipura: [12.7851, 76.2449],
  holenersipura: [12.7851, 76.2449],
  arkalgud: [12.7654, 76.0575],
  sakleshpura: [12.9442, 75.7866],
  sakaleshpura: [12.9442, 75.7866],
  alur: [12.9765, 75.9936],

  // Tumakuru
  tumakuru: [13.3379, 77.1173],
  tumkur: [13.3379, 77.1173],
  tiptur: [13.2564, 76.4776],
  kunigal: [13.0252, 77.0249],
  gubbi: [13.3118, 76.9422],
  turvekere: [13.1642, 76.6664],
  huliyar: [13.5843, 76.5396],
  sira: [13.7412, 76.9041],
  madhugiri: [13.6615, 77.2116],
  chikkanayakanahalli: [13.4176, 76.6186],
  pavagada: [14.1003, 77.2799],
  koratagere: [13.5245, 77.2371],

  // Mysuru
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  nanjangud: [12.119, 76.6815],
  nanjangudu: [12.119, 76.6815],
  hunsur: [12.3075, 76.2869],
  "k.r. nagar": [12.4398, 76.3827],
  "kr nagar": [12.4398, 76.3827],
  krishnarajanagar: [12.4398, 76.3827],
  "t. narasipura": [12.2102, 76.903],
  "t narasipura": [12.2102, 76.903],
  periyapatna: [12.3367, 76.1004],

  // Ramanagara & Bengaluru
  ramanagara: [12.7209, 77.2799],
  ramanagar: [12.7209, 77.2799],
  channapatna: [12.6518, 77.2067],
  kanakapura: [12.5462, 77.4199],
  magadi: [12.9571, 77.2267],
  bengaluru: [13.0258, 77.5489],
  bangalore: [13.0258, 77.5489],
  "bengaluru urban": [13.0258, 77.5489],
  "bangalore urban": [13.0258, 77.5489],
  "bengaluru rural": [13.2957, 77.5378],
  "bangalore rural": [13.2957, 77.5378],
  "bengaluru south": [12.9073, 77.482],
  yeshwanthpur: [13.0258, 77.5489],
  yeshwantpur: [13.0258, 77.5489],
  binny: [12.9716, 77.5646],
  "kr puram": [13.0012, 77.696],
  kengeri: [12.9073, 77.482],
  anekal: [12.7109, 77.6956],
  doddaballapura: [13.2957, 77.5378],
  doddaballapur: [13.2957, 77.5378],
  devanahalli: [13.2473, 77.7125],
  hosakote: [13.0706, 77.7982],
  hoskote: [13.0706, 77.7982],
  nelamangala: [13.0998, 77.3935],

  // Kolar & Chikkaballapura
  kolar: [13.1367, 78.1292],
  malur: [13.0037, 77.9383],
  mulbagal: [13.1642, 78.3976],
  bangarapet: [12.9906, 78.1779],
  srinivaspur: [13.3389, 78.2156],
  srinivasapura: [13.3389, 78.2156],
  chikkaballapura: [13.4355, 77.7315],
  chikkaballapur: [13.4355, 77.7315],
  chintamani: [13.4019, 78.0551],
  gowribidanur: [13.6109, 77.5169],
  sidlaghatta: [13.3905, 77.8617],

  // Chamarajanagara & Kodagu
  chamarajanagara: [11.9261, 76.9437],
  chamarajanagar: [11.9261, 76.9437],
  chamrajnagar: [11.9261, 76.9437],
  kollegal: [12.1544, 77.1086],
  gundlupet: [11.8075, 76.6911],
  kodagu: [12.4244, 75.7382],
  madikeri: [12.4244, 75.7382],
  somwarpet: [12.5978, 75.8495],
  virajpet: [12.1945, 75.8045],
  kushalnagar: [12.4601, 75.9597],

  // Chikkamagaluru, Chitradurga, Davanagere, Shivamogga
  chikkamagaluru: [13.3161, 75.772],
  chikmagalur: [13.3161, 75.772],
  kadur: [13.5539, 76.0124],
  birur: [13.5977, 75.9737],
  tarikere: [13.7115, 75.8141],
  mudigere: [13.1361, 75.6406],
  koppa: [13.5364, 75.3578],
  sringeri: [13.4167, 75.2528],
  chitradurga: [14.2251, 76.398],
  hiriyur: [13.9434, 76.6156],
  challakere: [14.3163, 76.651],
  hosadurga: [13.7975, 76.2869],
  holalkere: [14.0419, 76.1856],
  davanagere: [14.4644, 75.9218],
  davangere: [14.4644, 75.9218],
  harihara: [14.5133, 75.805],
  harihar: [14.5133, 75.805],
  channagiri: [14.023, 75.9261],
  honnali: [14.2442, 75.6448],
  jagalur: [14.5214, 76.3388],
  shivamogga: [13.9299, 75.5681],
  shimoga: [13.9299, 75.5681],
  bhadravati: [13.8485, 75.705],
  bhadravathi: [13.8485, 75.705],
  sagara: [14.167, 75.0403],
  sagar: [14.167, 75.0403],
  shikaripura: [14.2683, 75.3578],
  soraba: [14.3797, 75.0913],
  thirthahalli: [13.6889, 75.2443],

  // Coastal & Malnad
  "dakshina kannada": [12.9141, 74.856],
  mangaluru: [12.9141, 74.856],
  mangalore: [12.9141, 74.856],
  puttur: [12.7598, 75.2022],
  bantwal: [12.8906, 75.0349],
  belthangady: [12.9881, 75.2768],
  sulya: [12.5612, 75.3886],
  sullia: [12.5612, 75.3886],
  udupi: [13.3409, 74.7421],
  kundapura: [13.6214, 74.6919],
  karkala: [13.2151, 74.9963],
  "uttara kannada": [14.6196, 74.8354],
  sirsi: [14.6196, 74.8354],
  karwar: [14.8136, 74.1297],
  kumta: [14.4285, 74.4189],
  siddapura: [14.3435, 74.8926],
  yellapur: [14.9628, 74.7115],
  haliyal: [15.3292, 74.7568],
  mundgod: [14.9711, 75.0352],

  // North Karnataka
  haveri: [14.7951, 75.3991],
  byadgi: [14.6778, 75.4896],
  ranebennur: [14.6203, 75.6295],
  hangal: [14.7697, 75.1286],
  hirekerur: [14.4556, 75.3911],
  savanur: [14.9739, 75.3356],
  dharwad: [15.4589, 75.0078],
  hubballi: [15.3647, 75.124],
  hubli: [15.3647, 75.124],
  kalghatgi: [15.184, 74.9718],
  kundgol: [15.2581, 75.2478],
  navalgund: [15.5579, 75.3578],
  gadag: [15.4315, 75.635],
  laxmeshwar: [15.1292, 75.4716],
  ron: [15.6987, 75.734],
  mundargi: [15.2072, 75.8825],
  nargund: [15.7224, 75.3863],
  belagavi: [15.8497, 74.4977],
  belgaum: [15.8497, 74.4977],
  bailhongal: [15.8136, 74.8617],
  gokak: [16.1691, 74.8239],
  athani: [16.7294, 75.0617],
  saundatti: [15.774, 75.1186],
  chikodi: [16.4295, 74.5858],
  nipani: [16.3983, 74.3794],
  sankeshwar: [16.2597, 74.4828],
  ramdurg: [15.9469, 75.2974],
  bagalkote: [16.185, 75.6961],
  bagalkot: [16.185, 75.6961],
  jamkhandi: [16.5044, 75.2913],
  mudhol: [16.3324, 75.2856],
  badami: [15.9189, 75.6806],
  ilkal: [15.9596, 76.1208],
  vijayapura: [16.8302, 75.71],
  bijapur: [16.8302, 75.71],
  indi: [17.1755, 75.9598],
  sindagi: [16.9154, 76.2314],
  talikoti: [16.4774, 76.3106],
  ballari: [15.1394, 76.9214],
  bellary: [15.1394, 76.9214],
  siruguppa: [15.6352, 76.8986],
  sandur: [15.0875, 76.5446],
  vijayanagara: [15.2689, 76.3909],
  hosapete: [15.2689, 76.3909],
  hospet: [15.2689, 76.3909],
  harapanahalli: [14.7876, 75.9866],
  kudligi: [14.9016, 76.3852],
  hagaribommanahalli: [15.0419, 76.2089],
  koppal: [15.3547, 76.1548],
  gangavathi: [15.4319, 76.5282],
  gangavati: [15.4319, 76.5282],
  kushtagi: [15.7549, 76.1972],
  yelburga: [15.6227, 76.0176],
  raichur: [16.212, 77.3439],
  sindhanur: [15.7764, 76.7575],
  manvi: [15.9951, 77.0498],
  lingasugur: [16.1575, 76.5214],
  devadurga: [16.4227, 76.9355],
  kalaburagi: [17.3297, 76.8343],
  gulbarga: [17.3297, 76.8343],
  sedam: [17.1795, 77.289],
  aland: [17.5653, 76.5678],
  chittapur: [17.1157, 77.0811],
  yadgir: [16.7702, 77.1376],
  yadgiri: [16.7702, 77.1376],
  shahapur: [16.6951, 76.8432],
  surpur: [16.521, 76.7578],
  shorapur: [16.521, 76.7578],
  bidar: [17.9104, 77.5199],
  bhalki: [18.0468, 77.2116],
  basavakalyan: [17.875, 76.9498],
  humnabad: [17.7709, 77.1304],
  aurad: [18.2485, 77.4193],
};

function loadLocalEnv() {
  const root = process.cwd();
  for (const envName of [".env.local", ".env"]) {
    const filePath = path.resolve(root, envName);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#") || !line.includes("=")) continue;
      const idx = line.indexOf("=");
      const key = line.slice(0, idx).trim();
      const val = line
        .slice(idx + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanText(raw) {
  return String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
}

function canonicalCommodity(raw) {
  const cleaned = cleanText(raw);
  if (!cleaned) return null;
  return COMMODITY_ALIASES[cleaned.toLowerCase()] || cleaned;
}

function normalizeMarketName(raw) {
  const text = cleanText(raw);
  if (!text) return "";
  if (/\bAPMC$/i.test(text)) {
    return text.replace(/\bapmc$/i, "APMC");
  }
  return `${text} APMC`;
}

function parseArrivalDate(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;

  const isoMatch = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(text);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const dmyMatch = /^(\d{2})[-/](\d{2})[-/](\d{4})/.exec(text);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }

  return null;
}

function parsePrice(raw) {
  const text = String(raw ?? "")
    .replace(/,/g, "")
    .trim();
  if (!text || text === "-") return null;
  const val = Number.parseFloat(text);
  if (!Number.isFinite(val) || val <= 0) return null;
  return Math.round(val * 100) / 100;
}

function getRecentIstDatesDDMMYYYY(daysBack) {
  const out = [];
  const now = new Date();
  for (let i = 0; i <= daysBack; i += 1) {
    const target = new Date(now.getTime() - i * 86400000);
    const iso = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(target);
    const [y, m, d] = iso.split("-");
    out.push(`${d}/${m}/${y}`);
  }
  return out;
}

function haversineRoadKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const straightKm = 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  if (straightKm < 0.4) return 0;
  return Math.max(1, Math.round(straightKm * 1.25));
}

function lookupLocalPlaceCoords(name) {
  const cleaned = cleanText(name)
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\s+APMC$/i, "")
    .replace(/\s+district$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!cleaned) return null;
  if (KARNATAKA_PLACE_COORDS[cleaned]) {
    return KARNATAKA_PLACE_COORDS[cleaned];
  }

  const firstToken = cleaned.split(/[-,/]/)[0]?.trim();
  if (firstToken && KARNATAKA_PLACE_COORDS[firstToken]) {
    return KARNATAKA_PLACE_COORDS[firstToken];
  }

  return null;
}

async function geocodeKarnatakaApmcOnce(market, district) {
  const place = cleanText(market)
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\s+APMC$/i, "")
    .trim();
  const cleanDistrict = cleanText(district);
  if (!place) return null;

  const queries = [
    `${place}, ${cleanDistrict}, Karnataka, India`,
    `${place}, Karnataka, India`,
  ];

  for (const query of queries) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(
        query
      )}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "KisanBhavSync/1.0 (+https://kishanbhav.vercel.app)",
          Accept: "application/json",
        },
      });
      if (!res.ok) continue;
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0) {
        const lat = Number.parseFloat(list[0].lat);
        const lon = Number.parseFloat(list[0].lon);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          lat >= 11.4 &&
          lat <= 18.6 &&
          lon >= 74.0 &&
          lon <= 78.7
        ) {
          return [
            Math.round(lat * 10000) / 10000,
            Math.round(lon * 10000) / 10000,
          ];
        }
      }
    } catch {
      // Fall through cleanly
    } finally {
      clearTimeout(timer);
    }
    await sleep(1100);
  }

  return null;
}

async function fetchPaginatedEndpoint(endpoint, apiKey, filterParams) {
  const allRecords = [];
  let offset = 0;

  while (true) {
    const url = new URL(endpoint);
    url.searchParams.set("api-key", apiKey);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", String(PAGE_LIMIT));
    url.searchParams.set("offset", String(offset));
    for (const [k, v] of Object.entries(filterParams)) {
      url.searchParams.set(k, v);
    }

    let payload = null;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(url.toString(), {
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; KisanBhavSync/1.0; +https://kishanbhav.vercel.app)",
            Accept: "application/json",
          },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }
        payload = await response.json();
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(
          `Attempt ${attempt}/${MAX_RETRIES} failed at offset=${offset}: ${msg}`
        );
        if (attempt < MAX_RETRIES) {
          await sleep(RETRY_BACKOFF_MS);
        }
      } finally {
        clearTimeout(timer);
      }
    }

    if (!payload) {
      return { records: allRecords, complete: false };
    }

    const batch = Array.isArray(payload.records) ? payload.records : [];
    if (batch.length === 0) {
      break;
    }

    allRecords.push(...batch);

    const totalReported = Number.parseInt(String(payload.total || "0"), 10);
    if (Number.isFinite(totalReported) && totalReported > 0) {
      if (offset + batch.length >= totalReported) {
        break;
      }
    } else if (batch.length < PAGE_LIMIT) {
      break;
    }

    offset += batch.length;
  }

  return { records: allRecords, complete: true };
}

function normalizePriceRows(rawRecords) {
  const deduped = new Map();

  for (const row of rawRecords) {
    const commodity = canonicalCommodity(row.commodity ?? row.Commodity);
    const arrivalDate = parseArrivalDate(row.arrival_date ?? row.Arrival_Date);
    const market = normalizeMarketName(row.market ?? row.Market);
    const district = cleanText(row.district ?? row.District) || "Karnataka";
    const state = cleanText(row.state ?? row.State) || "Karnataka";
    const variety = cleanText(row.variety ?? row.Variety) || "Standard";
    const grade = cleanText(row.grade ?? row.Grade) || "FAQ";
    const modalPrice = parsePrice(row.modal_price ?? row.Modal_Price);

    if (!commodity || !arrivalDate || !market || modalPrice === null) {
      continue;
    }

    const minPrice =
      parsePrice(row.min_price ?? row.Min_Price) ?? modalPrice;
    const maxPrice =
      parsePrice(row.max_price ?? row.Max_Price) ?? modalPrice;
    const key = `${market}::${commodity}::${variety}::${arrivalDate}`;

    const candidate = {
      state,
      district,
      market,
      commodity,
      variety,
      grade,
      min_price: minPrice,
      max_price: maxPrice,
      modal_price: modalPrice,
      arrival_date: arrivalDate,
    };

    const existing = deduped.get(key);
    if (!existing || candidate.modal_price > existing.modal_price) {
      deduped.set(key, candidate);
    }
  }

  return Array.from(deduped.values());
}

async function fetchExistingMandiMarketsFromPrices(supabaseUrl, serviceKey) {
  const markets = new Map();
  let offset = 0;

  while (true) {
    const url = `${supabaseUrl.replace(
      /\/$/,
      ""
    )}/rest/v1/mandi_prices?select=market,district&order=id.asc&limit=1000&offset=${offset}`;
    try {
      const res = await fetch(url, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: "application/json",
        },
      });
      if (!res.ok) break;
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const r of rows) {
        const mkt = cleanText(r.market);
        const dist = cleanText(r.district);
        if (mkt && !markets.has(mkt)) {
          markets.set(mkt, dist || "Karnataka");
        }
      }
      if (rows.length < 1000) break;
      offset += 1000;
    } catch {
      break;
    }
  }

  return markets;
}

async function fetchExistingMandiDistances(supabaseUrl, serviceKey) {
  const byMarket = new Map();
  const baseUrl = `${supabaseUrl.replace(
    /\/$/,
    ""
  )}/rest/v1/mandi_distances?select=*`;
  try {
    const res = await fetch(baseUrl, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) return byMarket;
    const rows = await res.json();
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row.market) {
          byMarket.set(String(row.market).trim(), row);
        }
      }
    }
  } catch {
    // Non-fatal
  }
  return byMarket;
}

async function supabaseUpsertBatch({
  supabaseUrl,
  serviceKey,
  table,
  onConflict,
  rows,
}) {
  const endpoint = `${supabaseUrl.replace(
    /\/$/,
    ""
  )}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${table} upsert HTTP ${res.status}: ${errText}`);
  }
}

async function buildAndUpsertMandiDistances({
  supabaseUrl,
  serviceKey,
  priceRows,
}) {
  const [existingDistances, existingPriceMarkets] = await Promise.all([
    fetchExistingMandiDistances(supabaseUrl, serviceKey),
    fetchExistingMandiMarketsFromPrices(supabaseUrl, serviceKey),
  ]);

  const uniqueMarkets = new Map(existingPriceMarkets);
  for (const row of priceRows) {
    if (!uniqueMarkets.has(row.market)) {
      uniqueMarkets.set(row.market, row.district);
    }
  }

  let matchedLocal = 0;
  let reusedCached = 0;
  let geocodedNominatim = 0;
  let districtFallback = 0;
  let geocodeAttempts = 0;

  const distanceRows = [];

  for (const [market, district] of uniqueMarkets.entries()) {
    const cached = existingDistances.get(market);
    let coords = null;

    if (
      cached &&
      typeof cached.latitude === "number" &&
      typeof cached.longitude === "number"
    ) {
      coords = [cached.latitude, cached.longitude];
      reusedCached += 1;
    } else {
      coords = lookupLocalPlaceCoords(market);
      if (coords) {
        matchedLocal += 1;
      } else {
        if (geocodeAttempts < 25) {
          geocodeAttempts += 1;
          coords = await geocodeKarnatakaApmcOnce(market, district);
          if (coords) {
            geocodedNominatim += 1;
          }
        }
        if (!coords) {
          coords =
            lookupLocalPlaceCoords(district) || [MANDYA_REF.lat, MANDYA_REF.lon];
          districtFallback += 1;
        }
      }
    }

    const [lat, lon] = coords;
    const distanceKm =
      market.toLowerCase() === "mandya apmc"
        ? 0
        : haversineRoadKm(MANDYA_REF.lat, MANDYA_REF.lon, lat, lon);

    distanceRows.push({
      market,
      district,
      distance_km: distanceKm,
      latitude: lat,
      longitude: lon,
    });
  }

  let upsertedDistances = 0;
  for (let start = 0; start < distanceRows.length; start += UPSERT_BATCH_SIZE) {
    const batch = distanceRows.slice(start, start + UPSERT_BATCH_SIZE);
    try {
      await supabaseUpsertBatch({
        supabaseUrl,
        serviceKey,
        table: "mandi_distances",
        onConflict: "market",
        rows: batch,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (
        msg.includes("latitude") ||
        msg.includes("longitude") ||
        msg.includes("schema cache")
      ) {
        const strippedBatch = batch.map(({ market, district, distance_km }) => ({
          market,
          district,
          distance_km,
        }));
        await supabaseUpsertBatch({
          supabaseUrl,
          serviceKey,
          table: "mandi_distances",
          onConflict: "market",
          rows: strippedBatch,
        });
      } else {
        throw err;
      }
    }
    upsertedDistances += batch.length;
  }

  return {
    upsertedDistances,
    matchedLocal,
    reusedCached,
    geocodedNominatim,
    districtFallback,
    totalMarkets: uniqueMarkets.size,
  };
}

async function upsertMandiPrices({ supabaseUrl, serviceKey, priceRows }) {
  let upsertedPrices = 0;
  for (let start = 0; start < priceRows.length; start += UPSERT_BATCH_SIZE) {
    const batch = priceRows.slice(start, start + UPSERT_BATCH_SIZE);
    try {
      await supabaseUpsertBatch({
        supabaseUrl,
        serviceKey,
        table: "mandi_prices",
        onConflict: "market,commodity,variety,arrival_date",
        rows: batch,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (
        msg.includes("state") ||
        msg.includes("grade") ||
        msg.includes("schema cache")
      ) {
        const stripped = batch.map((r) => ({
          arrival_date: r.arrival_date,
          district: r.district,
          market: r.market,
          commodity: r.commodity,
          variety: r.variety,
          min_price: r.min_price,
          max_price: r.max_price,
          modal_price: r.modal_price,
        }));
        await supabaseUpsertBatch({
          supabaseUrl,
          serviceKey,
          table: "mandi_prices",
          onConflict: "market,commodity,variety,arrival_date",
          rows: stripped,
        });
      } else {
        throw err;
      }
    }
    upsertedPrices += batch.length;
  }
  return upsertedPrices;
}

async function fetchTotalSupabaseCounts(supabaseUrl, serviceKey) {
  const districts = new Set();
  const commodities = new Set();
  const markets = new Set();
  let totalRows = 0;
  let offset = 0;

  while (true) {
    const url = `${supabaseUrl.replace(
      /\/$/,
      ""
    )}/rest/v1/mandi_prices?select=district,commodity,market&order=id.asc&limit=1000&offset=${offset}`;
    const res = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) break;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    totalRows += rows.length;
    for (const r of rows) {
      if (r.district) districts.add(r.district);
      if (r.commodity) commodities.add(r.commodity);
      if (r.market) markets.add(r.market);
    }
    if (rows.length < 1000) break;
    offset += 1000;
  }

  return {
    totalRows,
    districts: Array.from(districts).sort(),
    commodities: Array.from(commodities).sort(),
    markets: Array.from(markets).sort(),
  };
}

async function main() {
  loadLocalEnv();

  const apiKey = (process.env.DATA_GOV_API_KEY || "").trim();
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const missing = [];
  if (!apiKey) missing.push("DATA_GOV_API_KEY");
  if (!supabaseUrl) missing.push("SUPABASE_URL");
  if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");

  if (missing.length > 0) {
    console.error(
      `Missing required environment variable(s): ${missing.join(", ")}`
    );
    process.exitCode = 1;
    return;
  }

  console.log("Fetching all Karnataka AGMARKNET records from data.gov.in...");
  const liveResult = await fetchPaginatedEndpoint(
    LIVE_RESOURCE_ENDPOINT,
    apiKey,
    { "filters[state]": "Karnataka" }
  );

  const combinedRaw = [...liveResult.records];
  const recentDates = getRecentIstDatesDDMMYYYY(3);

  for (const dt of recentDates) {
    const histResult = await fetchPaginatedEndpoint(
      HISTORICAL_RESOURCE_ENDPOINT,
      apiKey,
      {
        "filters[State]": "Karnataka",
        "filters[Arrival_Date]": dt,
      }
    );
    if (histResult.records.length > 0) {
      console.log(
        `  Fetched ${histResult.records.length} Karnataka records for ${dt} from AGMARKNET.`
      );
      combinedRaw.push(...histResult.records);
    }
  }

  const normalized = normalizePriceRows(combinedRaw);
  let upsertedPrices = 0;

  if (normalized.length > 0) {
    upsertedPrices = await upsertMandiPrices({
      supabaseUrl,
      serviceKey,
      priceRows: normalized,
    });
  } else {
    console.warn(
      "Warning: No new Karnataka rows returned by data.gov.in right now — refreshing mandi_distances from existing mandi_prices."
    );
  }

  const distStats = await buildAndUpsertMandiDistances({
    supabaseUrl,
    serviceKey,
    priceRows: normalized,
  });

  const sbTotals = await fetchTotalSupabaseCounts(supabaseUrl, serviceKey);

  console.log("=== KisanBhav All-Karnataka Sync Summary ===");
  console.log(`API records fetched (live+recent): ${combinedRaw.length}`);
  console.log(`Normalized price rows upserted   : ${upsertedPrices}`);
  console.log(`APMCs upserted to mandi_distances: ${distStats.upsertedDistances}`);
  console.log(
    `  (local: ${distStats.matchedLocal}, cached: ${distStats.reusedCached}, geocoded: ${distStats.geocodedNominatim}, district fallback: ${distStats.districtFallback})`
  );
  console.log("--- Current Supabase Totals ---");
  console.log(`Total mandi_prices rows          : ${sbTotals.totalRows}`);
  console.log(`Total Karnataka APMCs            : ${sbTotals.markets.length}`);
  console.log(
    `Total Karnataka districts (${sbTotals.districts.length})   : ${sbTotals.districts.join(", ")}`
  );
  console.log(
    `Total distinct commodities (${sbTotals.commodities.length}) : ${sbTotals.commodities.join(", ")}`
  );
}

main().catch((err) => {
  console.error("Sync failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
