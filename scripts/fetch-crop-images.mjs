#!/usr/bin/env node
/**
 * Fetches unique, freely licensed photographs for all Karnataka APMC crops
 * from Wikipedia PageImages + Wikimedia Commons API into
 * `public/images/crops/<slug>.<ext>` and writes `data/cropImageManifest.json`.
 *
 * Usage:
 *   node scripts/fetch-crop-images.mjs            # Fetch missing crops (resumable)
 *   node scripts/fetch-crop-images.mjs --force    # Re-fetch all crops cleanly
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const CATALOG_PATH = path.join(ROOT_DIR, "data", "cropImageCatalog.json");
const MANIFEST_PATH = path.join(ROOT_DIR, "data", "cropImageManifest.json");
const OUTPUT_DIR = path.join(ROOT_DIR, "public", "images", "crops");

const USER_AGENT =
  "KisanBhav/1.0 (https://kishanbhav.vercel.app; gurukiranlm10@gmail.com)";

const BAD_TITLE_WORDS = [
  "map",
  "range",
  "distribution",
  "diagram",
  "flag",
  "logo",
  "icon",
  "stamp",
  "herbarium",
  "sketch",
  "drawing",
  "illustration",
  "chemical",
  "structure",
  "botanical",
  "plate",
  "woodcut",
  "lithograph",
  "chart",
  "graph",
  "emblem",
  "coat of arms",
  "silhouette",
  "vector",
  "köhler",
  "koehler",
  "thomé",
  "curtis",
  "blanche",
  "book",
  "manuscript",
  "qr",
  "karyotype",
  "curry",
  "soup",
  "oatmeal",
  "dip",
  "hotel",
  "poster",
  "catalogue",
  "salad",
  "osseworst",
  "fried",
  "fry",
  "pulav",
  "heraldry",
  "pakodas",
  "masala",
  "inflorescence",
];

const FORCE = process.argv.includes("--force");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function extensionFromMimeOrUrl(mime, url) {
  const m = String(mime || "").toLowerCase();
  if (m.includes("png")) return "png";
  if (m.includes("webp")) return "webp";
  if (m.includes("jpeg") || m.includes("jpg")) return "jpg";
  const lowerUrl = String(url || "").toLowerCase();
  if (lowerUrl.endsWith(".png")) return "png";
  if (lowerUrl.endsWith(".webp")) return "webp";
  return "jpg";
}

function isBadTitleOrFilename(name) {
  const lower = String(name || "").toLowerCase();
  if (
    lower.endsWith(".svg") ||
    lower.endsWith(".pdf") ||
    lower.endsWith(".tif") ||
    lower.endsWith(".tiff") ||
    lower.endsWith(".gif") ||
    lower.endsWith(".ogv") ||
    lower.endsWith(".webm")
  ) {
    return true;
  }
  for (const word of BAD_TITLE_WORDS) {
    if (lower.includes(word)) return true;
  }
  return false;
}

function isCleanCommonsCandidate(page) {
  const title = String(page.title || "").toLowerCase();
  if (!title.startsWith("file:")) return false;
  if (isBadTitleOrFilename(title)) return false;

  const info = Array.isArray(page.imageinfo) ? page.imageinfo[0] : null;
  if (!info) return false;

  const mime = String(info.thumbmime || info.mime || "").toLowerCase();
  if (
    !mime.includes("jpeg") &&
    !mime.includes("jpg") &&
    !mime.includes("png") &&
    !mime.includes("webp")
  ) {
    return false;
  }

  const width = Number(info.thumbwidth || info.width || 0);
  const height = Number(info.thumbheight || info.height || 0);
  if (width < 120 || height < 90) return false;

  const ratio = width / height;
  if (ratio > 3.0 || ratio < 0.35) return false;

  return Boolean(info.thumburl || info.url);
}

async function fetchJsonWithRetry(url, attempts = 5) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(1500 * (i + 1));
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      await sleep(1000 * (i + 1));
    }
  }
  throw lastErr || new Error("Request failed");
}

async function fetchBufferWithRetry(url, attempts = 5) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "image/webp,image/png,image/jpeg,image/*;q=0.8",
        },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(1800 * (i + 1));
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length < 1500) {
        throw new Error(`Image too small (${buf.length} bytes)`);
      }
      return {
        buffer: buf,
        contentType: res.headers.get("content-type") || "",
      };
    } catch (err) {
      lastErr = err;
      await sleep(1000 * (i + 1));
    }
  }
  throw lastErr || new Error("Image download failed");
}

async function fetchWikipediaLeadImages(catalogItems) {
  const allTitles = [];
  for (const item of catalogItems) {
    for (const title of item.wikiTitles || []) {
      if (title && !allTitles.includes(title)) allTitles.push(title);
    }
  }

  const titleToImage = new Map();
  const BATCH = 25;

  for (let i = 0; i < allTitles.length; i += BATCH) {
    const slice = allTitles.slice(i, i + BATCH);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "pageimages",
      piprop: "thumbnail|name",
      pithumbsize: "400",
      redirects: "1",
      titles: slice.join("|"),
    });

    const url = `https://en.wikipedia.org/w/api.php?${params.toString()}`;
    const json = await fetchJsonWithRetry(url);
    const redirects = json?.query?.redirects || [];
    const normalized = json?.query?.normalized || [];

    const normMap = new Map();
    for (const n of normalized) normMap.set(n.from, n.to);
    const redirMap = new Map();
    for (const r of redirects) redirMap.set(r.from, r.to);

    const pagesByTitle = new Map();
    for (const page of Object.values(json?.query?.pages || {})) {
      if (page?.title) pagesByTitle.set(page.title, page);
    }

    for (const originalTitle of slice) {
      const step1 = normMap.get(originalTitle) || originalTitle;
      const step2 = redirMap.get(step1) || step1;
      const page = pagesByTitle.get(step2);
      if (
        page?.thumbnail?.source &&
        page?.pageimage &&
        !isBadTitleOrFilename(page.pageimage)
      ) {
        titleToImage.set(originalTitle, {
          sourceTitle: `File:${page.pageimage}`,
          url: page.thumbnail.source,
        });
      }
    }

    await sleep(150);
  }

  return titleToImage;
}

async function searchWikimediaCommons(query) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "15",
    gsrsearch: `${query} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|size",
    iiurlwidth: "400",
  });

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const json = await fetchJsonWithRetry(url);
  const pagesObj = json?.query?.pages;
  if (!pagesObj) return [];

  const pages = Object.values(pagesObj).sort(
    (a, b) => Number(a.index || 999) - Number(b.index || 999)
  );
  return pages.filter(isCleanCommonsCandidate);
}

function removeExistingSlugFiles(slug) {
  if (!fs.existsSync(OUTPUT_DIR)) return;
  for (const file of fs.readdirSync(OUTPUT_DIR)) {
    const parsed = path.parse(file);
    if (parsed.name === slug) {
      fs.unlinkSync(path.join(OUTPUT_DIR, file));
    }
  }
}

async function saveCandidateIfUnique(slug, sourceTitle, downloadUrl, mimeHint, usedTitles, usedHashes) {
  const titleKey = String(sourceTitle || "").trim().toLowerCase();
  if (!titleKey || usedTitles.has(titleKey)) return null;

  const { buffer, contentType } = await fetchBufferWithRetry(downloadUrl);
  const hash = sha256(buffer);
  if (usedHashes.has(hash)) return null;

  const ext = extensionFromMimeOrUrl(contentType || mimeHint, downloadUrl);
  removeExistingSlugFiles(slug);
  const filename = `${slug}.${ext}`;
  const destPath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(destPath, buffer);

  usedTitles.add(titleKey);
  usedHashes.add(hash);

  return {
    src: `/images/crops/${filename}`,
    sourceTitle,
    sha256: hash,
  };
}

async function fetchSingleCropImage(item, wikiMap, usedTitles, usedHashes) {
  // 1) Try human-curated Wikipedia PageImages first
  for (const wikiTitle of item.wikiTitles || []) {
    const match = wikiMap.get(wikiTitle);
    if (!match) continue;
    try {
      const saved = await saveCandidateIfUnique(
        item.slug,
        match.sourceTitle,
        match.url,
        "",
        usedTitles,
        usedHashes
      );
      if (saved) return saved;
    } catch {
      await sleep(250);
    }
  }

  // 2) Fallback to targeted Wikimedia Commons searches (intitle + clean queries)
  for (const query of item.queries || []) {
    const candidates = await searchWikimediaCommons(query);
    await sleep(160);

    for (const candidate of candidates) {
      const info = candidate.imageinfo[0];
      const downloadUrl = info.thumburl || info.url;
      if (!downloadUrl) continue;
      try {
        const saved = await saveCandidateIfUnique(
          item.slug,
          candidate.title,
          downloadUrl,
          info.thumbmime || info.mime,
          usedTitles,
          usedHashes
        );
        if (saved) return saved;
      } catch {
        await sleep(250);
      }
    }
  }

  return null;
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  let existingManifest = { defaultSrc: "/images/crops/default-crop.jpg", crops: {} };
  if (!FORCE && fs.existsSync(MANIFEST_PATH)) {
    try {
      existingManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
    } catch {
      existingManifest = { defaultSrc: "/images/crops/default-crop.jpg", crops: {} };
    }
  }

  const nextManifest = {
    generatedAt: new Date().toISOString(),
    defaultSrc: existingManifest.defaultSrc || "/images/crops/default-crop.jpg",
    crops: {},
  };

  const usedTitles = new Set();
  const usedHashes = new Set();
  const pending = [];

  for (const item of catalog) {
    const existing = existingManifest.crops?.[item.slug];
    const relPath = existing?.src ? existing.src.replace(/^\/+/, "") : "";
    const absPath = relPath ? path.join(ROOT_DIR, "public", relPath) : "";

    if (
      !FORCE &&
      existing?.src &&
      absPath &&
      fs.existsSync(absPath) &&
      !isBadTitleOrFilename(existing.sourceTitle || "")
    ) {
      const buf = fs.readFileSync(absPath);
      const hash = sha256(buf);
      const titleKey = String(existing.sourceTitle || "").trim().toLowerCase();
      if (!usedHashes.has(hash) && (!titleKey || !usedTitles.has(titleKey))) {
        usedHashes.add(hash);
        if (titleKey) usedTitles.add(titleKey);
        nextManifest.crops[item.slug] = existing;
        continue;
      }
    }
    pending.push(item);
  }

  console.log(
    `Catalog: ${catalog.length} crops | Preserved: ${Object.keys(nextManifest.crops).length} | To fetch: ${pending.length}`
  );

  const wikiMap =
    pending.length > 0 ? await fetchWikipediaLeadImages(pending) : new Map();

  const failed = [];
  for (let i = 0; i < pending.length; i += 1) {
    const item = pending[i];
    process.stdout.write(
      `[${i + 1}/${pending.length}] Fetching ${item.commodity} (${item.slug})... `
    );
    const result = await fetchSingleCropImage(
      item,
      wikiMap,
      usedTitles,
      usedHashes
    );
    if (result) {
      nextManifest.crops[item.slug] = {
        commodity: item.commodity,
        src: result.src,
        sourceTitle: result.sourceTitle,
        sha256: result.sha256,
      };
      console.log(`OK -> ${result.src} (${result.sourceTitle})`);
    } else {
      failed.push(item);
      console.log("FAILED");
    }
    await sleep(160);
  }

  // Ensure default fallback photo exists
  const defaultRel = nextManifest.defaultSrc.replace(/^\/+/, "");
  const defaultAbs = path.join(ROOT_DIR, "public", defaultRel);
  if (FORCE || !fs.existsSync(defaultAbs)) {
    const fallbackItem = {
      slug: "default-crop",
      wikiTitles: ["Agriculture in India"],
      queries: ["indian vegetable market harvest", "fresh harvest basket"],
    };
    const fallbackWiki = await fetchWikipediaLeadImages([fallbackItem]);
    const defaultRes = await fetchSingleCropImage(
      fallbackItem,
      fallbackWiki,
      usedTitles,
      usedHashes
    );
    if (defaultRes) {
      nextManifest.defaultSrc = defaultRes.src;
      console.log(`Default fallback image -> ${defaultRes.src}`);
    }
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");

  console.log("\n=== SUMMARY ===");
  console.log(`Total catalog crops: ${catalog.length}`);
  console.log(`Downloaded/ready:    ${Object.keys(nextManifest.crops).length}`);
  console.log(`Unique SHA-256 hashes: ${usedHashes.size}`);
  console.log(`Failed:              ${failed.length}`);
  if (failed.length > 0) {
    console.log("Failed crops:");
    for (const item of failed) {
      console.log(` - ${item.commodity} (${item.slug})`);
    }
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
