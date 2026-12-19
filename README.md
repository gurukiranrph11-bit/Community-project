# KisanBhav (ಕಿಸಾನ್‌ಭಾವ್) — All-Karnataka APMC Net-Profit Intelligence

**KisanBhav** is a bilingual (**Kannada `ಕನ್ನಡ` / English**) Next.js App Router + Supabase web application that helps Karnataka farmers find the **highest net-profit APMC market** after accounting for real road transport distance and *hamali* (loading/unloading) charges.

> **Net Take-Home Profit Formula**
>
> `Net Profit = (Modal Price × Quantity) − [(Road Distance km × Transport ₹/km) + (Quantity × Hamali ₹/Qtl)]`

---

## Key Features

- **All-Karnataka AGMARKNET Coverage:** Dynamically loads all distinct Karnataka districts, APMCs, and commodities from Supabase `mandi_prices` and `mandi_distances` (paginated beyond PostgREST's 1,000-row default cap in `lib/mandi-data.ts`), with live daily freshness indicators (`Updated Today` vs. rate date).
- **Automated Daily Sync & Distance Caching (`scripts/sync_prices.mjs`):**
  - Paginates `data.gov.in` AGMARKNET feeds (`9ef84268-d588-465a-a308-a864a43d0070` live feed + `35985678-0d79-46b4-9ed6-6f13308a1d24` daily variety-wise feed) across all Karnataka districts and commodities with zero 16-crop cap.
  - Upserts normalized arrival prices into `public.mandi_prices` (`onConflict: market,commodity,variety,arrival_date`) and auto-populates `public.mandi_distances` with resolved Karnataka coordinates.
- **Smart Origin Selector & OSRM Road Routing (`lib/distanceEngine.ts`):**
  - Searchable bilingual **District → Taluk** selector across all 31 Karnataka districts (`data/karnatakaLocations.ts`), merged with live districts from Supabase.
  - **Google Sign-In Gated GPS Detection:** Clicking **Use My Current Location** verifies `supabase.auth.getUser()` first (prompting unauthenticated visitors with a bilingual Google Sign-In modal), uses a fast `3000ms` geolocation lock (`enableHighAccuracy: false`), refines the exact locality via OpenStreetMap Nominatim (`2500ms` non-blocking timeout), and persists/auto-loads the farmer's `latitude`, `longitude`, `district`, `taluk`, and `locality` in `public.farmer_profiles`.
  - Computes real driving distances via batch-chunked OSRM Table API with automatic Haversine × `1.25` fallback and per-market custom distance overrides.
- **Interactive Top-3 Mandi Comparison & Independent Scroll Dashboard:**
  - Automatically targets the `#1` highest net-profit APMC whenever crop, variety, quantity, transport/hamali costs, or origin changes.
  - `#1`, `#2`, and `#3` mandi cards are interactive buttons so farmers can inspect and save any top APMC breakdown.
  - Desktop workspace (`lg:`) supports independent vertical scrolling for left inputs and right APMC results.
- **Bilingual Voice Readout (`Listen / ಕೇಳಿ`):** Uses the browser's Web Speech API (`kn-IN` with automatic `en-IN` fallback) to announce the origin taluk, recommended APMC, and net profit per quintal.
- **Google Auth, Saved Calculations & Daily 8:00 AM IST Email Alerts:**
  - Supabase Google OAuth (`app/login/page.tsx`), RLS-protected `saved_calculations` drawer (`components/SavedCalculationsDrawer.tsx`), farmer preferences (`app/profile/page.tsx`), and automated morning email summaries via **Resend** (`scripts/send_daily_alerts.mjs`, scheduled in `.github/workflows/daily-sync.yml` at `02:30 UTC` / `08:00 AM IST`).

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Typography:** `Noto Sans Kannada` & `Plus Jakarta Sans` (`next/font/google`)
- **Backend & Auth:** Supabase PostgreSQL (RLS enabled) + Supabase Google OAuth
- **Routing & Geocoding:** OSRM Driving Table API, OpenStreetMap Nominatim, Haversine × `1.25` fallback
- **Automation & Alerts:** GitHub Actions (`.github/workflows/daily-sync.yml`), Node.js ETL (`scripts/sync_prices.mjs`), Resend API (`scripts/send_daily_alerts.mjs`)

---

## Project Structure

```text
app/
  layout.tsx            # Bilingual fonts, metadata, providers, navbar
  page.tsx              # Home workspace + legal footer
  login/page.tsx        # Live Mandi Command Gateway & Google OAuth
  profile/page.tsx      # Farmer preferences, district, tracked crops, alert opt-in
  privacy/ & terms/     # Bilingual Privacy Policy & Terms of Service pages
components/
  KisanBhavWorkspace.tsx      # Main 12-col calculator, voice readout, crop/district filters
  OriginDestinationPanel.tsx  # GPS gate, District/Taluk origin, interactive #1/#2/#3 cards
  PinnedScrollHero.tsx        # Scroll-scrubbed canvas hero story
  AuthAndSavedProvider.tsx    # Verified Supabase session, profile, and saved drawer state
  Navbar.tsx                  # Sticky header with region tag, auth controls, kn/en toggle
lib/
  mandi-data.ts         # Paginated Supabase queries & net-profit ranking engine
  distanceEngine.ts     # Nominatim reverse-geocode, OSRM routing, Haversine fallback
  farmer-profile.ts     # Farmer profile fetch/upsert with GPS location columns
  i18n.ts               # Full Kannada (kn) & English (en) translation dictionary
scripts/
  sync_prices.mjs       # All-Karnataka AGMARKNET -> mandi_prices & mandi_distances sync
  send_daily_alerts.mjs # Daily 8:00 AM IST Resend morning email dispatcher
supabase/migrations/    # PostgreSQL table & RLS SQL migrations
```

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key

# Used by sync & alert scripts (keep private, never expose in client bundles)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
DATA_GOV_API_KEY=your-data-gov-in-api-key
RESEND_API_KEY=your-resend-api-key
RESEND_FROM_EMAIL=KisanBhav Alerts <alerts@yourdomain.com>
```

### 3. Apply Supabase SQL Migrations

Run the SQL migrations in `supabase/migrations/` in order inside your Supabase SQL Editor:
1. `20261210000000_mandi_prices.sql`
2. `mandi_prices_unique.sql`
3. `add_coordinates_to_mandi_distances.sql`
4. `20261210000001_saved_calculations.sql`
5. `farmer_profiles.sql`
6. `add_email_to_farmer_profiles.sql`
7. `add_location_to_farmer_profiles.sql`

### 4. Sync All-Karnataka Mandi Prices & Distances

```bash
node scripts/sync_prices.mjs
```

### 5. Run Development Server or Production Build

```bash
npm run dev
# or verify production build:
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to view KisanBhav locally.
