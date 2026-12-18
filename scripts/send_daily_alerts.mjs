/**
 * Automated Daily 8:00 AM IST Email (Resend) & SMS (Twilio) Alerts for KisanBhav.
 *
 * Uses Node.js built-in fetch with zero external package dependencies:
 * - Queries `public.farmer_profiles` where `daily_alerts_enabled = true`
 * - Matches latest today's prices (or freshest recent arrival) in `public.mandi_prices`
 * - Formats bilingual Kannada + English morning APMC summaries
 * - Dispatches Twilio SMS and/or Resend Email safely per farmer
 */

import fs from "node:fs";
import path from "node:path";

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

function normalizePhoneE164(rawPhone) {
  if (!rawPhone) return null;
  const trimmed = String(rawPhone).trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("+")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return `+${digits}`;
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

async function fetchAuthUserFallback(supabaseUrl, serviceKey, userId) {
  try {
    const user = await supabaseGetJson(
      supabaseUrl,
      serviceKey,
      `/auth/v1/admin/users/${encodeURIComponent(userId)}`
    );
    return {
      email: user?.email || null,
      phone: user?.phone || null,
    };
  } catch {
    return { email: null, phone: null };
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

function pickTopRatesForFarmer(farmer, allRows, todayIso) {
  const preferredDistrict = (farmer.preferred_district || "").trim().toLowerCase();
  const commodities =
    Array.isArray(farmer.preferred_commodities) &&
    farmer.preferred_commodities.length > 0
      ? farmer.preferred_commodities
      : ["Rice", "Tomato", "Copra"];

  const highlights = [];

  for (const commodity of commodities) {
    const cropRows = allRows.filter(
      (r) => String(r.commodity || "").trim() === commodity
    );
    if (cropRows.length === 0) continue;

    const districtRows = preferredDistrict
      ? cropRows.filter(
          (r) =>
            String(r.district || "").trim().toLowerCase() === preferredDistrict
        )
      : cropRows;

    const pool = districtRows.length > 0 ? districtRows : cropRows;

    // Prefer today's IST prices first, otherwise take the freshest arrival_date available
    const todayPool = pool.filter(
      (r) => String(r.arrival_date || "").slice(0, 10) === todayIso
    );
    const activePool = todayPool.length > 0 ? todayPool : pool;

    let bestRow = null;
    for (const row of activePool) {
      const dateStr = String(row.arrival_date || "").slice(0, 10);
      const modal = Number(row.modal_price || 0);
      if (!bestRow) {
        bestRow = { ...row, arrival_date: dateStr, modal_price: modal };
        continue;
      }
      if (
        dateStr > bestRow.arrival_date ||
        (dateStr === bestRow.arrival_date && modal > bestRow.modal_price)
      ) {
        bestRow = { ...row, arrival_date: dateStr, modal_price: modal };
      }
    }

    if (bestRow) {
      highlights.push({
        commodity,
        commodityKn: CROP_KANNADA_NAMES[commodity] || commodity,
        market: bestRow.market,
        district: bestRow.district,
        modalPrice: bestRow.modal_price,
        arrivalDate: bestRow.arrival_date,
        matchedHomeDistrict: districtRows.length > 0,
      });
    }
  }

  return highlights;
}

function buildBilingualAlertMessages(farmer, highlights, fallbackDate) {
  const districtLabel = farmer.preferred_district || "Karnataka";
  const nameGreetingEn = farmer.full_name ? `Namaskara ${farmer.full_name},` : "Namaskara Farmer,";
  const nameGreetingKn = farmer.full_name ? `ನಮಸ್ಕಾರ ${farmer.full_name},` : "ನಮಸ್ಕಾರ ರೈತ ಬಾಂಧವರೇ,";
  const refDate = highlights[0]?.arrivalDate || fallbackDate;

  const smsLines = [
    `ಕಿಸಾನ್‌ಭಾವ್ / KisanBhav (${districtLabel} • ${refDate})`,
    ...highlights.slice(0, 4).map(
      (h) =>
        `• ${h.commodityKn} (${h.commodity}): ${h.market} ${formatINR(h.modalPrice)}/Qtl`
    ),
    "Compare net profit: KisanBhav",
  ];
  const smsBody = smsLines.join("\n");

  const subject = `KisanBhav ${refDate}: Top APMC Rates (${districtLabel}) • ಬೆಳಗಿನ ಮಂಡಿ ದರ`;

  const textLines = [
    nameGreetingKn,
    nameGreetingEn,
    "",
    `ಬೆಳಗಿನ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರ (${districtLabel} • ${refDate}):`,
    `Morning APMC Top Prices (${districtLabel} • ${refDate}):`,
    "",
    ...highlights.map(
      (h) =>
        `- ${h.commodityKn} (${h.commodity}): ${h.market} (${h.district}) — ${formatINR(
          h.modalPrice
        )}/Qtl [${h.arrivalDate}]`
    ),
    "",
    "ಸಾಗಣೆ ಮತ್ತು ಹಮಾಲಿ ವೆಚ್ಚ ಕಳೆದು ನಿವ್ವಳ ಲಾಭ ನೋಡಲು ಕಿಸಾನ್‌ಭಾವ್ ತೆರೆಯಿರಿ.",
    "Open KisanBhav to calculate net take-home profit after transport & hamali.",
  ];
  const textBody = textLines.join("\n");

  const rowsHtml = highlights
    .map(
      (h) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;font-weight:700;color:#111827;">
          ${h.commodityKn} <span style="font-weight:500;color:#57534e;">(${h.commodity})</span>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;color:#1f2937;">
          ${h.market} <span style="font-size:12px;color:#78716c;">(${h.district})</span>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;font-weight:800;color:#0d9488;text-align:right;">
          ${formatINR(h.modalPrice)}/Qtl
        </td>
      </tr>`
    )
    .join("");

  const htmlBody = `
  <div style="font-family:Arial,sans-serif;background:#F7F2EA;padding:24px;color:#111827;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e7e5e4;overflow:hidden;">
      <div style="background:linear-gradient(90deg,#f59e0b,#fb923c);padding:18px 22px;color:#111827;">
        <h2 style="margin:0;font-size:20px;font-weight:800;">ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav Morning Mandi Alert</h2>
        <p style="margin:4px 0 0;font-size:13px;font-weight:600;">${districtLabel} • ${refDate}</p>
      </div>
      <div style="padding:20px 22px;">
        <p style="margin:0 0 6px;font-size:14px;font-weight:700;">${nameGreetingKn}</p>
        <p style="margin:0 0 16px;font-size:13px;color:#57534e;">${nameGreetingEn}</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead>
            <tr style="background:#FAF7F0;text-align:left;">
              <th style="padding:10px 12px;border-bottom:2px solid #f59e0b;">Crop • ಬೆಳೆ</th>
              <th style="padding:10px 12px;border-bottom:2px solid #f59e0b;">Top APMC • ಮಂಡಿ</th>
              <th style="padding:10px 12px;border-bottom:2px solid #f59e0b;text-align:right;">Modal • ದರ</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p style="margin:18px 0 0;font-size:12px;color:#57534e;">
          ಸಾಗಣೆ ಮತ್ತು ಹಮಾಲಿ ವೆಚ್ಚ ಕಳೆದು ನಿವ್ವಳ ಲಾಭ ನೋಡಲು ಕಿಸಾನ್‌ಭಾವ್ ಬಳಸಿ.<br/>
          Open KisanBhav to compare net take-home profit after road distance &amp; hamali deductions.
        </p>
      </div>
    </div>
  </div>`;

  return { subject, smsBody, textBody, htmlBody };
}

async function sendTwilioSms({ accountSid, authToken, fromNumber, toNumber, body }) {
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    accountSid
  )}/Messages.json`;
  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const form = new URLSearchParams({
    To: toNumber,
    From: fromNumber,
    Body: body,
  });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Twilio API error (${response.status}): ${errText}`);
  }
  return response.json();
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

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Exiting daily alerts."
    );
    process.exit(1);
  }

  const twilioSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const twilioToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const twilioFrom = (process.env.TWILIO_FROM_NUMBER || "").trim();
  const twilioEnabled = Boolean(twilioSid && twilioToken && twilioFrom);

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const resendFrom =
    (process.env.RESEND_FROM_EMAIL || "").trim() ||
    "KisanBhav <onboarding@resend.dev>";
  const resendEnabled = Boolean(resendApiKey);

  if (!twilioEnabled && !resendEnabled) {
    console.log(
      "Neither Twilio nor Resend credentials are configured. Skipping alert dispatch."
    );
    return;
  }

  const todayIso = getTodayIsoIST();
  const farmers = await supabaseGetJson(
    supabaseUrl,
    serviceRoleKey,
    "/rest/v1/farmer_profiles?daily_alerts_enabled=eq.true&select=id,phone,email,full_name,preferred_district,preferred_commodities,preferred_language"
  );

  if (!Array.isArray(farmers) || farmers.length === 0) {
    console.log("No farmers opted in for daily alerts (daily_alerts_enabled=true).");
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

  let smsSent = 0;
  let smsFailed = 0;
  let emailsSent = 0;
  let emailsFailed = 0;

  for (const farmer of farmers) {
    try {
      let phone = farmer.phone;
      let email = farmer.email;

      if (!phone || !email) {
        const authFallback = await fetchAuthUserFallback(
          supabaseUrl,
          serviceRoleKey,
          farmer.id
        );
        phone = phone || authFallback.phone;
        email = email || authFallback.email;
      }

      const highlights = pickTopRatesForFarmer(farmer, allRows, todayIso);
      if (highlights.length === 0) {
        console.log(
          `Skipping farmer ${farmer.id}: no matching mandi prices for selected crops.`
        );
        continue;
      }

      const { subject, smsBody, textBody, htmlBody } =
        buildBilingualAlertMessages(farmer, highlights, latestDate);

      const normalizedPhone = normalizePhoneE164(phone);
      if (normalizedPhone && twilioEnabled) {
        try {
          await sendTwilioSms({
            accountSid: twilioSid,
            authToken: twilioToken,
            fromNumber: twilioFrom,
            toNumber: normalizedPhone,
            body: smsBody,
          });
          smsSent += 1;
        } catch (smsErr) {
          smsFailed += 1;
          console.error(
            `SMS failed for farmer ${farmer.id}:`,
            smsErr instanceof Error ? smsErr.message : smsErr
          );
        }
      }

      const trimmedEmail = typeof email === "string" ? email.trim() : "";
      if (trimmedEmail && resendEnabled) {
        try {
          await sendResendEmail({
            apiKey: resendApiKey,
            fromEmail: resendFrom,
            toEmail: trimmedEmail,
            subject,
            text: textBody,
            html: htmlBody,
          });
          emailsSent += 1;
        } catch (emailErr) {
          emailsFailed += 1;
          console.error(
            `Email failed for farmer ${farmer.id}:`,
            emailErr instanceof Error ? emailErr.message : emailErr
          );
        }
      }
    } catch (farmerErr) {
      console.error(
        `Unexpected error processing farmer ${farmer.id}:`,
        farmerErr instanceof Error ? farmerErr.message : farmerErr
      );
    }
  }

  console.log("=== KisanBhav Daily 8:00 AM IST Alert Dispatch Summary ===");
  console.log(`Opted-in farmers : ${farmers.length}`);
  console.log(`SMS sent/failed  : ${smsSent} / ${smsFailed}`);
  console.log(`Email sent/failed: ${emailsSent} / ${emailsFailed}`);
}

main().catch((err) => {
  console.error("Fatal daily alert error:", err);
  process.exit(1);
});
