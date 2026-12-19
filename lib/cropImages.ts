import cropImageCatalog from "@/data/cropImageCatalog.json";
import cropImageManifest from "@/data/cropImageManifest.json";

export interface CropImageAsset {
  slug: string;
  src: string;
  isFallback: boolean;
}

interface ManifestEntry {
  commodity: string;
  src: string;
  sourceTitle?: string;
  sha256?: string;
}

const manifestCrops = cropImageManifest.crops as Record<string, ManifestEntry>;
const DEFAULT_CROP_IMAGE_SRC =
  cropImageManifest.defaultSrc || "/images/crops/default-crop.jpg";

function normalizeCommodityKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const KANNADA_ALIAS_TO_SLUG: Record<string, string> = {
  "ಅಕ್ಕಿ": "rice",
  "ಭತ್ತ": "paddy",
  "ಟೊಮ್ಯಾಟೊ": "tomato",
  "ರಾಗಿ": "ragi-finger-millet",
  "ಮೆಕ್ಕೆಜೋಳ": "maize",
  "ಕೊಬ್ಬರಿ": "copra",
  "ತೆಂಗಿನಕಾಯಿ": "coconut",
  "ಈರುಳ್ಳಿ": "onion",
  "ಆಲೂಗಡ್ಡೆ": "potato",
  "ಬಾಳೆಹಣ್ಣು": "banana",
  "ಬೆಲ್ಲ": "jaggery",
  "ಕಡಲೆಕಾಯಿ": "groundnut",
  "ಅರಿಶಿನ": "turmeric",
  "ಹಸಿ ಮೆಣಸಿನಕಾಯಿ": "green-chilli",
  "ಒಣ ಮೆಣಸಿನಕಾಯಿ": "dry-chillies",
  "ಕಬ್ಬು": "sugarcane",
  "ಗೋಧಿ": "wheat",
  "ಹತ್ತಿ": "cotton",
  "ಹುರುಳಿಕಾಯಿ": "beans",
  "ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು": "coriander-leaves",
  "ತೊಗರಿ ಬೇಳೆ": "red-gram-dal",
  "ಎಳ್ಳು": "sesamum",
  "ಹುಣಸೆಹಣ್ಣು": "tamarind-fruit",
  "ಅಡಿಕೆ": "arecanut",
  "ಬೂದುಗುಂಬಳಕಾಯಿ": "white-pumpkin",
  "ಸಿಹಿ ಕುಂಬಳಕಾಯಿ": "sweet-pumpkin",
};

const exactAliasToSlug = new Map<string, string>();
const sortedSubstringAliases: Array<{ alias: string; slug: string }> = [];

for (const item of cropImageCatalog) {
  const keys = [item.commodity, ...(item.aliases || [])];
  for (const rawKey of keys) {
    const key = normalizeCommodityKey(rawKey);
    if (!key) continue;
    if (!exactAliasToSlug.has(key)) {
      exactAliasToSlug.set(key, item.slug);
    }
    sortedSubstringAliases.push({ alias: key, slug: item.slug });
  }
}

for (const [knAlias, slug] of Object.entries(KANNADA_ALIAS_TO_SLUG)) {
  const key = normalizeCommodityKey(knAlias);
  if (!exactAliasToSlug.has(key)) {
    exactAliasToSlug.set(key, slug);
  }
  sortedSubstringAliases.push({ alias: key, slug });
}

// Match longer, more specific commodity phrases before shorter terms
// (e.g. "white pumpkin" before "pumpkin", "tamarind seed" before "tamarind").
sortedSubstringAliases.sort((a, b) => b.alias.length - a.alias.length);

/**
 * Resolves any APMC commodity name (or Kannada/English alias) to its unique
 * locally hosted photograph in `/images/crops/...`, falling back to
 * `/images/crops/default-crop.jpg` only for unseen future commodities.
 */
export function getCropImage(commodity: string): CropImageAsset {
  const normalized = normalizeCommodityKey(commodity);
  if (!normalized) {
    return {
      slug: "default-crop",
      src: DEFAULT_CROP_IMAGE_SRC,
      isFallback: true,
    };
  }

  let matchedSlug = exactAliasToSlug.get(normalized);

  if (!matchedSlug) {
    const found = sortedSubstringAliases.find(
      ({ alias }) => normalized.includes(alias) || alias.includes(normalized)
    );
    matchedSlug = found?.slug;
  }

  if (matchedSlug && manifestCrops[matchedSlug]?.src) {
    return {
      slug: matchedSlug,
      src: manifestCrops[matchedSlug].src,
      isFallback: false,
    };
  }

  return {
    slug: "default-crop",
    src: DEFAULT_CROP_IMAGE_SRC,
    isFallback: true,
  };
}

export function getCropImageSrc(commodity: string): string {
  return getCropImage(commodity).src;
}
