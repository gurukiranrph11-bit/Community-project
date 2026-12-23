/**
 * Automated Daily 8:00 AM IST Morning Mandi Email Alerts for KisanBhav.
 *
 * Uses Node.js built-in fetch (zero external package dependencies):
 * - Fetches all authenticated Google/Email users with a valid email via
 *   Supabase Auth Admin API (`/auth/v1/admin/users`) merged with
 *   `public.farmer_profiles` preferences (respecting `daily_alerts_enabled = false`)
 * - Computes top net-profit Karnataka APMC and modal price from `public.mandi_prices`
 * - Dispatches a mobile-friendly bilingual Kannada + English summary via Resend
 * - Links back to https://kishanbhav.vercel.app and always exits with code 0
 */

import fs from "node:fs";
import path from "node:path";

const DASHBOARD_URL = "https://kishanbhav.vercel.app";
const DEFAULT_FROM_EMAIL = "KisanBhav Alerts <alerts@kishanbhav.online>";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeIsoDate(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim().slice(0, 10);
  return ISO_DATE_RE.test(candidate) ? candidate : null;
}

function resolveValidatedFromEmail() {
  const candidate = (
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM_EMAIL ||
    DEFAULT_FROM_EMAIL
  ).trim();
  if (!candidate || /[\r\n]/.test(candidate) || !candidate.includes("@")) {
    throw new Error("EMAIL_FROM is invalid. Provide a valid sender address.");
  }
  return candidate;
}

const CROP_KANNADA_NAMES = {
  Banana: "ಬಾಳೆಹಣ್ಣು",
  Beans: "ಬೀನ್ಸ್",
  Copra: "ಕೊಬ್ಬರಿ",
  "Coriander(Leaves)": "ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು",
  Cotton: "ಹತ್ತಿ",
  "Ground Nut Seed": "ಕಡಲೆಕಾಯಿ",
  Maize: "ಮೆಕ್ಕೆಜೋಳ",
  Onion: "ಈರುಳ್ಳಿ",
  "Paddy(Common)": "ಭತ್ತ",
  "Ragi(Finger Millet)": "ರಾಗಿ",
  "Red gram/Arhar/Tur(whole)": "ತೊಗರಿ ಬೇಳೆ",
  Rice: "ಅಕ್ಕಿ",
  "Sesamum(Sesame,Gingelly,Til)": "ಎಳ್ಳು",
  "Tamarind Fruit": "ಹುಣಸೆಹಣ್ಣು",
  Tomato: "ಟೊಮ್ಯಾಟೊ",
  Wheat: "ಗೋಧಿ",
};

const DISTRICT_COORDINATES = {
  Mandya: [12.5218, 76.8951],
  Hassan: [13.0033, 76.1004],
  Tumakuru: [13.3379, 77.1173],
  Mysuru: [12.2958, 76.6394],
  Ramanagara: [12.7209, 77.2799],
  "Bengaluru Rural": [13.2957, 77.5378],
  "Bengaluru Urban": [13.0258, 77.5489],
  Kolar: [13.1367, 78.1292],
  Chikkaballapura: [13.4355, 77.7315],
  Chamarajanagara: [11.9261, 76.9437],
  Kodagu: [12.4244, 75.7382],
  Chikkamagaluru: [13.3161, 75.772],
  Chitradurga: [14.2251, 76.398],
  Davanagere: [14.4644, 75.9218],
  Shivamogga: [13.9299, 75.5681],
  Belagavi: [15.8497, 74.4977],
  Dharwad: [15.4589, 75.0078],
  Ballari: [15.1394, 76.9214],
  Raichur: [16.212, 77.3439],
  Kalaburagi: [17.3297, 76.8343],
  Vijayapura: [16.8302, 75.71],
  Bagalkote: [16.1691, 75.6615],
  Bidar: [17.9104, 77.5199],
  Gadag: [15.4315, 75.6355],
  Haveri: [14.7951, 75.3991],
  Koppal: [15.35, 76.1548],
  Yadgir: [16.7702, 77.1376],
  Udupi: [13.3409, 74.7421],
  "Dakshina Kannada": [12.9141, 74.856],
  "Uttara Kannada": [14.8126, 74.1292],
  Vijayanagara: [15.2689, 76.3909],
};

function normalizeDistrictName(raw) {
  const cleaned = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+district$/, "")
    .replace(/\s+/g, " ");
  const aliases = {
    bangalore: "bengaluru urban",
    bengaluru: "bengaluru urban",
    "bangalore urban": "bengaluru urban",
    "bangalore rural": "bengaluru rural",
    "bengaluru south": "ramanagara",
    mysore: "mysuru",
    belgaum: "belagavi",
    bellary: "ballari",
    gulbarga: "kalaburagi",
    bijapur: "vijayapura",
    bagalkot: "bagalkote",
    shimoga: "shivamogga",
    tumkur: "tumakuru",
    chikmagalur: "chikkamagaluru",
    davangere: "davanagere",
    chikkaballapur: "chikkaballapura",
    chamarajnagar: "chamarajanagara",
    ramanagar: "ramanagara",
    yadgiri: "yadgir",
  };
  return aliases[cleaned] || cleaned;
}

function getDistrictCoords(rawDistrict) {
  const key = normalizeDistrictName(rawDistrict);
  if (!key) return null;
  for (const [name, coords] of Object.entries(DISTRICT_COORDINATES)) {
    if (normalizeDistrictName(name) === key) return coords;
  }
  return null;
}

function loadLocalEnv() {
  for (const envName of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), envName);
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

function getTodayIsoIST() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function subtractDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - days);
  return dt.toISOString().slice(0, 10);
}

function formatINR(amount) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function haversineRoadKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const straight = 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return straight < 0.4 ? 0 : Math.max(1, Math.round(straight * 1.25));
}

async function supabaseGetJson(supabaseUrl, serviceKey, pathWithQuery) {
  const url = `${supabaseUrl.replace(/\/$/, "")}${pathWithQuery}`;
  const response = await fetch(url, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase GET ${pathWithQuery} failed (${response.status}): ${text}`);
  }
  return response.json();
}

async function fetchAllAuthUsers(supabaseUrl, serviceKey) {
  const users = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const payload = await supabaseGetJson(
      supabaseUrl,
      serviceKey,
      `/auth/v1/admin/users?page=${page}&per_page=${perPage}`
    );
    const batch = Array.isArray(payload?.users) ? payload.users : [];
    if (batch.length === 0) break;
    users.push(...batch);
    if (batch.length < perPage) break;
    page += 1;
  }

  return users;
}

async function supabaseUpsertLastEmailedDate(
  supabaseUrl,
  serviceKey,
  recipient,
  latestDataDate
) {
  const baseUrl = supabaseUrl.replace(/\/$/, "");
  if (recipient.hasProfile) {
    const response = await fetch(
      `${baseUrl}/rest/v1/farmer_profiles?id=eq.${encodeURIComponent(recipient.id)}`,
      {
        method: "PATCH",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ last_emailed_date: latestDataDate }),
      }
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Supabase PATCH farmer_profiles failed (${response.status}): ${text}`
      );
    }
    return;
  }

  const response = await fetch(
    `${baseUrl}/rest/v1/farmer_profiles?on_conflict=id`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: recipient.id,
        email: recipient.email,
        full_name: recipient.full_name,
        preferred_district: recipient.preferred_district,
        preferred_language: recipient.preferred_language,
        last_emailed_date: latestDataDate,
      }),
    }
  );
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Supabase POST farmer_profiles failed (${response.status}): ${text}`
    );
  }
}

async function fetchFarmerProfilesMap(supabaseUrl, serviceKey) {
  const fullWithTargetsSelect =
    "/rest/v1/farmer_profiles?select=id,email,full_name,preferred_district,preferred_commodities,daily_email_alerts,daily_alerts_enabled,preferred_language,last_emailed_date,last_searched_crop,alert_crops,target_alerts";
  const fullSelect =
    "/rest/v1/farmer_profiles?select=id,email,full_name,preferred_district,preferred_commodities,daily_email_alerts,daily_alerts_enabled,preferred_language,last_emailed_date,last_searched_crop,alert_crops";
  const midSelect =
    "/rest/v1/farmer_profiles?select=id,email,full_name,preferred_district,preferred_commodities,daily_email_alerts,daily_alerts_enabled,preferred_language,last_emailed_date";
  const legacySelect =
    "/rest/v1/farmer_profiles?select=id,email,full_name,preferred_district,preferred_commodities,daily_alerts_enabled,preferred_language";

  const toMap = (rows) => {
    const map = new Map();
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row?.id) map.set(row.id, row);
      }
    }
    return map;
  };

  try {
    const rows = await supabaseGetJson(
      supabaseUrl,
      serviceKey,
      fullWithTargetsSelect
    );
    return {
      map: toMap(rows),
      supportsLastEmailedDate: true,
      supportsTargetAlerts: true,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(
      "Could not query target_alerts column (retrying without target_alerts):",
      msg
    );
    try {
      const rows = await supabaseGetJson(supabaseUrl, serviceKey, fullSelect);
      return {
        map: toMap(rows),
        supportsLastEmailedDate: true,
        supportsTargetAlerts: false,
      };
    } catch (innerErr) {
      const innerMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
      console.warn(
        "Could not query full farmer_profiles columns (retrying without crop-alert columns):",
        innerMsg
      );
      try {
        const rows = await supabaseGetJson(supabaseUrl, serviceKey, midSelect);
        return {
          map: toMap(rows),
          supportsLastEmailedDate: true,
          supportsTargetAlerts: false,
        };
      } catch (midErr) {
        const midMsg = midErr instanceof Error ? midErr.message : String(midErr);
        console.warn(
          "Could not query last_emailed_date column (retrying legacy schema):",
          midMsg
        );
        try {
          const rows = await supabaseGetJson(
            supabaseUrl,
            serviceKey,
            legacySelect
          );
          return {
            map: toMap(rows),
            supportsLastEmailedDate: !midMsg
              .toLowerCase()
              .includes("last_emailed_date"),
            supportsTargetAlerts: false,
          };
        } catch (legacyErr) {
          console.warn(
            "Could not query farmer_profiles (continuing with auth.users):",
            legacyErr instanceof Error ? legacyErr.message : legacyErr
          );
          return {
            map: new Map(),
            supportsLastEmailedDate: false,
            supportsTargetAlerts: false,
          };
        }
      }
    }
  }
}

async function fetchRecentMandiPrices(supabaseUrl, serviceKey, todayIso) {
  const latestRows = await supabaseGetJson(
    supabaseUrl,
    serviceKey,
    "/rest/v1/mandi_prices?select=arrival_date&order=arrival_date.desc&limit=1"
  );
  const latestDate = latestRows?.[0]?.arrival_date?.slice(0, 10) || todayIso;
  const windowAnchor = latestDate < todayIso ? latestDate : todayIso;
  const cutoffIso = subtractDaysIso(windowAnchor, 10);

  const allRows = [];
  let offset = 0;
  const pageSize = 1000;

  while (true) {
    const batch = await supabaseGetJson(
      supabaseUrl,
      serviceKey,
      `/rest/v1/mandi_prices?select=arrival_date,district,market,commodity,variety,modal_price&arrival_date=gte.${encodeURIComponent(
        cutoffIso
      )}&order=arrival_date.desc,modal_price.desc&limit=${pageSize}&offset=${offset}`
    );
    if (!Array.isArray(batch) || batch.length === 0) break;
    allRows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return { allRows, latestDate };
}

function resolveTargetCommodities(recipient) {
  // Priority 1: explicit alert_crops if non-empty
  if (Array.isArray(recipient.alert_crops)) {
    const explicit = Array.from(
      new Set(
        recipient.alert_crops
          .map((c) => (typeof c === "string" ? c.trim() : ""))
          .filter(Boolean)
      )
    );
    if (explicit.length > 0) return explicit;
  }

  // Priority 2: last_searched_crop if set
  if (
    typeof recipient.last_searched_crop === "string" &&
    recipient.last_searched_crop.trim()
  ) {
    return [recipient.last_searched_crop.trim()];
  }

  // Priority 3: existing default fallback
  if (
    Array.isArray(recipient.preferred_commodities) &&
    recipient.preferred_commodities.length > 0
  ) {
    return recipient.preferred_commodities;
  }
  return ["Rice", "Tomato", "Copra"];
}

function pickTopNetProfitMandis(recipient, allRows, todayIso) {
  const originDistrict = recipient.preferred_district || "";
  const originDistrictKey = normalizeDistrictName(originDistrict);
  const originCoords = getDistrictCoords(originDistrict);

  const commodities = resolveTargetCommodities(recipient);
  const commodityKeys = new Set(commodities.map((c) => c.trim().toLowerCase()));
  const filteredRows = allRows.filter((r) =>
    commodityKeys.has(String(r.commodity || "").trim().toLowerCase())
  );

  const highlights = [];
  const defaultQty = 10;
  const defaultRatePerKm = 15;
  const defaultHamaliPerQtl = 25;

  for (const commodity of commodities) {
    const targetLower = commodity.trim().toLowerCase();
    const cropRows = filteredRows.filter(
      (r) => String(r.commodity || "").trim().toLowerCase() === targetLower
    );
    if (cropRows.length === 0) continue;

    const todayPool = cropRows.filter(
      (r) => String(r.arrival_date || "").slice(0, 10) === todayIso
    );
    const activePool = todayPool.length > 0 ? todayPool : cropRows;

    let bestRow = null;
    for (const row of activePool) {
      const dateStr = String(row.arrival_date || "").slice(0, 10);
      const modal = Number(row.modal_price || 0);
      const rowDistrictKey = normalizeDistrictName(row.district);
      let distKm = 95;
      if (originDistrictKey && rowDistrictKey && originDistrictKey === rowDistrictKey) {
        distKm = 14;
      } else {
        const mktCoords = getDistrictCoords(row.district);
        if (originCoords && mktCoords) {
          distKm = haversineRoadKm(
            originCoords[0],
            originCoords[1],
            mktCoords[0],
            mktCoords[1]
          );
        }
      }
      const gross = modal * defaultQty;
      const deductions = distKm * defaultRatePerKm + defaultQty * defaultHamaliPerQtl;
      const netPerQtl = Math.round((gross - deductions) / defaultQty);

      if (
        !bestRow ||
        netPerQtl > bestRow.netPerQtl ||
        (netPerQtl === bestRow.netPerQtl && dateStr > bestRow.arrivalDate)
      ) {
        bestRow = {
          commodity,
          commodityKn: CROP_KANNADA_NAMES[commodity] || commodity,
          market: row.market,
          district: row.district,
          modalPrice: modal,
          netPerQtl,
          arrivalDate: dateStr,
        };
      }
    }

    if (bestRow) {
      highlights.push(bestRow);
    }
  }

  highlights.sort((a, b) => b.netPerQtl - a.netPerQtl);
  return highlights;
}

function buildMorningEmail(recipient, highlights, fallbackDate) {
  const districtLabel = recipient.preferred_district || "Karnataka";
  const nameGreetingEn = recipient.full_name
    ? `Namaskara ${recipient.full_name},`
    : "Namaskara Farmer,";
  const nameGreetingKn = recipient.full_name
    ? `ನಮಸ್ಕಾರ ${recipient.full_name},`
    : "ನಮಸ್ಕಾರ ರೈತ ಬಾಂಧವರೇ,";
  const topHighlight = highlights[0];
  const refDate = topHighlight?.arrivalDate || fallbackDate;

  const subject = `KisanBhav ${refDate}: Top Net-Profit Mandi (${topHighlight.market}) • ಬೆಳಗಿನ ಮಂಡಿ ದರ`;

  const textLines = [
    nameGreetingKn,
    nameGreetingEn,
    "",
    `ಬೆಳಗಿನ ಪ್ರಮುಖ ಮಂಡಿ ನಿವ್ವಳ ಲಾಭ ಸಾರಾಂಶ (${districtLabel} • ${refDate}):`,
    `Morning Top Net-Profit Mandi Summary (${districtLabel} • ${refDate}):`,
    "",
    ...highlights.map(
      (h) =>
        `- ${h.commodityKn} (${h.commodity}): ${h.market} (${h.district}) — Modal ${formatINR(
          h.modalPrice
        )}/Qtl | Est. Net ${formatINR(h.netPerQtl)}/Qtl [${h.arrivalDate}]`
    ),
    "",
    `Open KisanBhav Dashboard: ${DASHBOARD_URL}`,
  ];

  const rowsHtml = highlights
    .map(
      (h, idx) => `
      <tr style="${idx === 0 ? "background:#FFFBEB;" : ""}">
        <td style="padding:12px 10px;border-bottom:1px solid #e7e5e4;font-weight:700;color:#111827;">
          ${idx === 0 ? "🏆 " : ""}${h.commodityKn}
          <div style="font-size:12px;font-weight:500;color:#57534e;">${h.commodity}</div>
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e7e5e4;color:#1f2937;">
          <div style="font-weight:700;">${h.market}</div>
          <div style="font-size:12px;color:#78716c;">${h.district} • ${h.arrivalDate}</div>
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e7e5e4;text-align:right;white-space:nowrap;">
          <div style="font-weight:800;color:#0d9488;">${formatINR(h.modalPrice)}/Qtl</div>
          <div style="font-size:11px;font-weight:700;color:#b45309;">Net ~${formatINR(h.netPerQtl)}/Qtl</div>
        </td>
      </tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Arial,sans-serif;background:#F7F2EA;padding:16px;color:#111827;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e7e5e4;overflow:hidden;">
      <div style="background:linear-gradient(90deg,#f59e0b,#fb923c);padding:18px 20px;color:#111827;">
        <h2 style="margin:0;font-size:19px;font-weight:800;">ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav Morning Mandi Summary</h2>
        <p style="margin:4px 0 0;font-size:13px;font-weight:600;">${districtLabel} Origin • ${refDate}</p>
      </div>
      <div style="padding:18px 20px;">
        <p style="margin:0 0 4px;font-size:14px;font-weight:700;">${nameGreetingKn}</p>
        <p style="margin:0 0 14px;font-size:13px;color:#57534e;">${nameGreetingEn}</p>

        <div style="margin:0 0 16px;padding:12px 14px;border-radius:12px;border:1px solid #fcd34d;background:#FFFDF7;">
          <div style="font-size:11px;font-weight:700;color:#b45309;text-transform:uppercase;">
            Top Karnataka Mandi Today • ಇಂದಿನ ಅತ್ಯುತ್ತಮ ಮಂಡಿ
          </div>
          <div style="margin-top:4px;font-size:16px;font-weight:800;color:#111827;">
            ${topHighlight.market} (${topHighlight.commodityKn} / ${topHighlight.commodity})
          </div>
          <div style="margin-top:2px;font-size:13px;font-weight:700;color:#0d9488;">
            Modal: ${formatINR(topHighlight.modalPrice)}/Qtl • Est. Net Profit: ${formatINR(topHighlight.netPerQtl)}/Qtl
          </div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#FAF7F0;text-align:left;">
              <th style="padding:10px;border-bottom:2px solid #f59e0b;">Crop • ಬೆಳೆ</th>
              <th style="padding:10px;border-bottom:2px solid #f59e0b;">Top APMC • ಮಂಡಿ</th>
              <th style="padding:10px;border-bottom:2px solid #f59e0b;text-align:right;">Price • ದರ</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div style="margin:22px 0 10px;text-align:center;">
          <a href="${DASHBOARD_URL}" style="display:inline-block;background:#f59e0b;color:#111827;text-decoration:none;font-weight:800;font-size:14px;padding:12px 22px;border-radius:999px;">
            Open KisanBhav Dashboard • ಮಂಡಿ ದರ ಹೋಲಿಸಿ →
          </a>
        </div>

        <p style="margin:14px 0 0;font-size:11px;color:#78716c;text-align:center;">
          ${DASHBOARD_URL}
        </p>
      </div>
    </div>
  </div>`;

  return { subject, text: textLines.join("\n"), html };
}

async function sendResendEmail({ apiKey, fromEmail, toEmail, subject, text, html }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Resend API error (${response.status}): ${errText}`);
  }
  return response.json();
}

async function main() {
  loadLocalEnv();

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const resendFrom = resolveValidatedFromEmail();

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Skipping daily email alerts."
    );
    console.log(
      JSON.stringify({ sent: 0, skipped: 0, failed: 0, latestDataDate: null })
    );
    return;
  }

  if (!resendApiKey || /[\r\n]/.test(resendApiKey)) {
    console.warn(
      "RESEND_API_KEY is not configured or invalid. Skipping daily email alerts."
    );
    console.log(
      JSON.stringify({ sent: 0, skipped: 0, failed: 0, latestDataDate: null })
    );
    return;
  }

  const todayIso = getTodayIsoIST();

  const [authUsers, profilesResult] = await Promise.all([
    fetchAllAuthUsers(supabaseUrl, serviceRoleKey),
    fetchFarmerProfilesMap(supabaseUrl, serviceRoleKey),
  ]);
  const {
    map: profilesMap,
    supportsLastEmailedDate,
    supportsTargetAlerts,
  } = profilesResult;

  const recipientsMap = new Map();

  for (const authUser of authUsers) {
    const profile = profilesMap.get(authUser.id);
    if (
      profile &&
      (profile.daily_email_alerts === false ||
        profile.daily_alerts_enabled === false)
    ) {
      continue;
    }

    const email = (profile?.email || authUser.email || "").trim();
    if (!email) continue;

    const normalizedEmailKey = email.toLowerCase();
    if (recipientsMap.has(normalizedEmailKey)) continue;

    recipientsMap.set(normalizedEmailKey, {
      id: authUser.id,
      email,
      full_name:
        profile?.full_name ||
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        null,
      preferred_district:
        profile?.preferred_district ||
        authUser.user_metadata?.district ||
        "Mandya",
      preferred_commodities: profile?.preferred_commodities || [],
      last_searched_crop:
        typeof profile?.last_searched_crop === "string"
          ? profile.last_searched_crop
          : null,
      alert_crops: Array.isArray(profile?.alert_crops)
        ? profile.alert_crops
        : null,
      target_alerts: Array.isArray(profile?.target_alerts)
        ? profile.target_alerts
        : [],
      preferred_language: profile?.preferred_language || "kn",
      last_emailed_date:
        typeof profile?.last_emailed_date === "string"
          ? profile.last_emailed_date.slice(0, 10)
          : null,
      hasProfile: Boolean(profile),
    });
  }

  for (const [id, profile] of profilesMap.entries()) {
    if (
      profile.daily_email_alerts === false ||
      profile.daily_alerts_enabled === false
    ) {
      continue;
    }
    const email = (profile.email || "").trim();
    if (!email) continue;
    const normalizedEmailKey = email.toLowerCase();
    if (recipientsMap.has(normalizedEmailKey)) continue;

    recipientsMap.set(normalizedEmailKey, {
      id,
      email,
      full_name: profile.full_name || null,
      preferred_district: profile.preferred_district || "Mandya",
      preferred_commodities: profile.preferred_commodities || [],
      last_searched_crop:
        typeof profile.last_searched_crop === "string"
          ? profile.last_searched_crop
          : null,
      alert_crops: Array.isArray(profile.alert_crops)
        ? profile.alert_crops
        : null,
      target_alerts: Array.isArray(profile.target_alerts)
        ? profile.target_alerts
        : [],
      preferred_language: profile.preferred_language || "kn",
      last_emailed_date:
        typeof profile.last_emailed_date === "string"
          ? profile.last_emailed_date.slice(0, 10)
          : null,
      hasProfile: true,
    });
  }

  const recipients = Array.from(recipientsMap.values());
  if (recipients.length === 0) {
    console.log("No authenticated email subscribers found. Exiting cleanly.");
    return;
  }

  const { allRows, latestDate } = await fetchRecentMandiPrices(
    supabaseUrl,
    serviceRoleKey,
    todayIso
  );

  if (allRows.length === 0) {
    console.log("No recent mandi_prices rows found to compose alerts.");
    return;
  }

  const latestDataDate = normalizeIsoDate(String(latestDate));
  if (!latestDataDate) {
    console.warn("Latest mandi_prices arrival_date is missing or invalid.");
    console.log(
      JSON.stringify({ sent: 0, skipped: 0, failed: 0, latestDataDate: null })
    );
    return;
  }

  let emailsSent = 0;
  let emailsSkipped = 0;
  let emailsFailed = 0;

  for (const recipient of recipients) {
    const lastEmailedDate = normalizeIsoDate(recipient.last_emailed_date);
    if (lastEmailedDate && lastEmailedDate >= latestDataDate) {
      emailsSkipped += 1;
      console.log(
        `Skipped: stale/already emailed date ${latestDataDate} (userId=${recipient.id}, last_emailed_date=${lastEmailedDate})`
      );
      continue;
    }

    try {
      const highlights = pickTopNetProfitMandis(recipient, allRows, todayIso);
      if (highlights.length === 0) {
        emailsSkipped += 1;
        console.log(
          `Skipped: no matching mandi prices for tracked crops (userId=${recipient.id}).`
        );
        continue;
      }

      const subscriberDataDate = highlights.reduce(
        (latest, h) => {
          const d = normalizeIsoDate(String(h.arrivalDate || ""));
          return d && d > latest ? d : latest;
        },
        normalizeIsoDate(String(highlights[0].arrivalDate || "")) ||
          latestDataDate
      );

      if (lastEmailedDate && lastEmailedDate >= subscriberDataDate) {
        emailsSkipped += 1;
        console.log(
          `Skipped: stale/already emailed date ${subscriberDataDate} (userId=${recipient.id}, last_emailed_date=${lastEmailedDate})`
        );
        continue;
      }

      const { subject, text, html } = buildMorningEmail(
        recipient,
        highlights,
        subscriberDataDate
      );

      await sendResendEmail({
        apiKey: resendApiKey,
        fromEmail: resendFrom,
        toEmail: recipient.email,
        subject,
        text,
        html,
      });

      if (supportsLastEmailedDate) {
        try {
          await supabaseUpsertLastEmailedDate(
            supabaseUrl,
            serviceRoleKey,
            recipient,
            subscriberDataDate
          );
        } catch (updateErr) {
          console.warn(
            `Email sent to ${recipient.email}, but failed updating last_emailed_date:`,
            updateErr instanceof Error ? updateErr.message : updateErr
          );
        }
      }

      emailsSent += 1;
    } catch (err) {
      emailsFailed += 1;
      console.error(
        `Email failed for ${recipient.email}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  // Optional Target Price Trigger check on latestDataDate
  let targetTriggersSent = 0;
  if (supportsTargetAlerts) {
    const bestLatestByCrop = new Map();
    for (const row of allRows) {
      if (String(row.arrival_date || "").slice(0, 10) !== latestDataDate) {
        continue;
      }
      const key = String(row.commodity || "").trim().toLowerCase();
      const modal = Number(row.modal_price || 0);
      if (!key || !Number.isFinite(modal) || modal <= 0) continue;
      const existing = bestLatestByCrop.get(key);
      if (!existing || modal > Number(existing.modal_price || 0)) {
        bestLatestByCrop.set(key, row);
      }
    }

    for (const recipient of recipients) {
      if (!Array.isArray(recipient.target_alerts) || recipient.target_alerts.length === 0) {
        continue;
      }
      const nextTargets = recipient.target_alerts.map((t) => ({ ...t }));
      let updatedAny = false;

      for (let i = 0; i < nextTargets.length; i += 1) {
        const entry = nextTargets[i];
        const cropName = typeof entry?.crop === "string" ? entry.crop.trim() : "";
        const targetPrice = Number(entry?.target_price_per_qtl || 0);
        if (!cropName || !Number.isFinite(targetPrice) || targetPrice <= 0) {
          continue;
        }
        if (entry?.last_triggered_date === latestDataDate) continue;

        const match = bestLatestByCrop.get(cropName.toLowerCase());
        const modal = Number(match?.modal_price || 0);
        if (!match || modal < targetPrice) continue;

        const cropKn = CROP_KANNADA_NAMES[match.commodity] || match.commodity;
        const subject = `KisanBhav Target Price Hit! ${match.commodity} reached ${formatINR(modal)}/Qtl (${match.market})`;
        const text = [
          `ನಮಸ್ಕಾರ ${recipient.full_name || "Farmer"} / Hello ${recipient.full_name || "Farmer"},`,
          "",
          "🎯 ಗುರಿ ಬೆಲೆ ತಲುಪಿದೆ! / Target Price Triggered!",
          `Crop: ${cropKn} (${match.commodity})`,
          `Target: ${formatINR(targetPrice)}/Qtl`,
          `Modal Price: ${formatINR(modal)}/Qtl`,
          `Market: ${match.market} (${match.district})`,
          `Date: ${latestDataDate}`,
          "",
          `Open KisanBhav Dashboard: ${DASHBOARD_URL}`,
        ].join("\n");
        const escapeHtmlText = (v) =>
          String(v ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
        const html = `<div style="font-family:Arial,sans-serif;background:#FAF7F0;padding:16px;color:#1F2937;"><div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:2px solid #10B981;border-radius:16px;padding:18px 20px;"><p style="margin:0;font-size:12px;font-weight:700;color:#047857;">🎯 ಗುರಿ ಬೆಲೆ ತಲುಪಿದೆ • Target Price Hit</p><h2 style="margin:6px 0 10px;font-size:19px;">${escapeHtmlText(cropKn)} (${escapeHtmlText(match.commodity)}) — ${escapeHtmlText(formatINR(modal))}/Qtl</h2><p style="margin:4px 0;font-size:13px;"><strong>Target:</strong> ${escapeHtmlText(formatINR(targetPrice))}/Qtl • <strong>Market:</strong> ${escapeHtmlText(match.market)} (${escapeHtmlText(match.district)})</p><p style="margin:4px 0 14px;font-size:13px;"><strong>Date:</strong> ${escapeHtmlText(latestDataDate)}</p><a href="${DASHBOARD_URL}" style="display:inline-block;background:#F59E0B;color:#111827;text-decoration:none;font-weight:800;font-size:13px;padding:10px 18px;border-radius:999px;">Open KisanBhav Dashboard →</a></div></div>`;

        try {
          await sendResendEmail({
            apiKey: resendApiKey,
            fromEmail: resendFrom,
            toEmail: recipient.email,
            subject,
            text,
            html,
          });
          nextTargets[i] = { ...entry, last_triggered_date: latestDataDate };
          updatedAny = true;
          targetTriggersSent += 1;
        } catch (err) {
          emailsFailed += 1;
          console.error(
            `Target trigger email failed for ${recipient.email} (${cropName}):`,
            err instanceof Error ? err.message : err
          );
        }
      }

      if (updatedAny) {
        try {
          const baseUrl = supabaseUrl.replace(/\/$/, "");
          const res = await fetch(
            `${baseUrl}/rest/v1/farmer_profiles?id=eq.${encodeURIComponent(recipient.id)}`,
            {
              method: "PATCH",
              headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
                "Content-Type": "application/json",
                Prefer: "return=minimal",
              },
              body: JSON.stringify({ target_alerts: nextTargets }),
            }
          );
          if (!res.ok) {
            throw new Error(`PATCH status ${res.status}`);
          }
        } catch (updateErr) {
          console.warn(
            `Target email sent for ${recipient.email}, but failed updating target_alerts:`,
            updateErr instanceof Error ? updateErr.message : updateErr
          );
        }
      }
    }
  }

  console.log("=== KisanBhav Daily 8:00 AM IST Email Dispatch Summary ===");
  console.log(
    JSON.stringify({
      sent: emailsSent,
      skipped: emailsSkipped,
      failed: emailsFailed,
      targetTriggersSent,
      latestDataDate,
    })
  );
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error("Daily email alert warning:", err instanceof Error ? err.message : err);
    process.exit(0);
  });
