import fs from "node:fs";
import path from "node:path";
import { parseMandiCsv, type MandiPriceRow } from "@/lib/mandi-data";

/**
 * Loads APMC mandi rows from clean_data.csv on the server as instant initial
 * data and offline fallback when Supabase env vars are not set.
 */
export function loadMandiDataFromCsv(): MandiPriceRow[] {
  try {
    const csvPath = path.join(process.cwd(), "clean_data.csv");
    const csvText = fs.readFileSync(csvPath, "utf8");
    return parseMandiCsv(csvText);
  } catch {
    return [];
  }
}
