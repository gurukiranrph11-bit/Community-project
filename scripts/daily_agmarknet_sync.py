"""Daily All-Karnataka AGMARKNET -> Supabase PostgreSQL ETL sync script.

Fetches all Karnataka daily mandi price arrival records from data.gov.in
using offset pagination (limit=1000), normalizes KisanBhav's 16 target
commodities, converts DD/MM/YYYY arrival dates to YYYY-MM-DD, and batch-upserts
into public.mandi_prices without duplicates.
"""

from __future__ import annotations

import os
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any

# Prevent local ./supabase migrations directory from shadowing supabase-py
_PROJECT_ROOT = str(Path(__file__).resolve().parent.parent)
sys.path = [p for p in sys.path if os.path.abspath(p or ".") != _PROJECT_ROOT]

import requests
from supabase import create_client

DATA_GOV_ENDPOINT = (
    "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
)
PAGE_LIMIT = 1000
BATCH_SIZE = 200
REQUEST_TIMEOUT_SECONDS = 60
MAX_RETRIES = 3
RETRY_BACKOFF_SECONDS = 5
REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36 KisanBhavSync/1.0"
    ),
    "Accept": "application/json",
}

# Canonical 16 crops supported across KisanBhav UI & historical dataset
TARGET_COMMODITIES: set[str] = {
    "Banana",
    "Beans",
    "Copra",
    "Coriander(Leaves)",
    "Cotton",
    "Ground Nut Seed",
    "Maize",
    "Onion",
    "Paddy(Common)",
    "Ragi(Finger Millet)",
    "Red gram/Arhar/Tur(whole)",
    "Rice",
    "Sesamum(Sesame,Gingelly,Til)",
    "Tamarind Fruit",
    "Tomato",
    "Wheat",
}

# Common AGMARKNET API commodity string variants mapped to canonical KisanBhav names
COMMODITY_ALIASES: dict[str, str] = {
    "banana": "Banana",
    "banana - green": "Banana",
    "beans": "Beans",
    "french beans (frasbean)": "Beans",
    "copra": "Copra",
    "coriander(leaves)": "Coriander(Leaves)",
    "coriander (leaves)": "Coriander(Leaves)",
    "cotton": "Cotton",
    "ground nut seed": "Ground Nut Seed",
    "groundnut": "Ground Nut Seed",
    "maize": "Maize",
    "onion": "Onion",
    "paddy(common)": "Paddy(Common)",
    "paddy(dhan)(common)": "Paddy(Common)",
    "paddy(dhan)(basmati)": "Paddy(Common)",
    "paddy": "Paddy(Common)",
    "ragi(finger millet)": "Ragi(Finger Millet)",
    "ragi (finger millet)": "Ragi(Finger Millet)",
    "red gram/arhar/tur(whole)": "Red gram/Arhar/Tur(whole)",
    "arhar (tur/red gram)(whole)": "Red gram/Arhar/Tur(whole)",
    "arhar(tur/red gram)(whole)": "Red gram/Arhar/Tur(whole)",
    "rice": "Rice",
    "sesamum(sesame,gingelly,til)": "Sesamum(Sesame,Gingelly,Til)",
    "sesame": "Sesamum(Sesame,Gingelly,Til)",
    "tamarind fruit": "Tamarind Fruit",
    "tomato": "Tomato",
    "wheat": "Wheat",
}


def _load_env_file() -> None:
    """Loads .env.local or .env when running locally outside GitHub Actions."""
    root = Path(_PROJECT_ROOT)
    for env_name in (".env.local", ".env"):
        env_path = root / env_name
        if not env_path.exists():
            continue
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


def _canonical_commodity(raw: Any) -> str | None:
    cleaned = " ".join(str(raw or "").split())
    if not cleaned:
        return None
    if cleaned in TARGET_COMMODITIES:
        return cleaned
    return COMMODITY_ALIASES.get(cleaned.lower())


def _parse_arrival_date(raw: Any) -> str | None:
    text = str(raw or "").strip()
    if not text:
        return None
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(text[:10], fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_price(raw: Any) -> float | None:
    text = str(raw or "").replace(",", "").strip()
    if not text or text == "-":
        return None
    try:
        val = float(text)
        return round(val, 2) if val > 0 else None
    except ValueError:
        return None


def _normalize_market_name(raw: Any) -> str:
    text = " ".join(str(raw or "").split())
    if not text:
        return ""
    if text.upper().endswith("APMC"):
        return text
    return f"{text} APMC"


def _fetch_page_with_retries(
    api_key: str, offset: int
) -> dict[str, Any] | None:
    """Fetches one paginated page from data.gov.in with 60s timeout and 3 retries."""
    params = {
        "api-key": api_key,
        "format": "json",
        "limit": PAGE_LIMIT,
        "offset": offset,
        "filters[state]": "Karnataka",
    }

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = requests.get(
                DATA_GOV_ENDPOINT,
                params=params,
                headers=REQUEST_HEADERS,
                timeout=REQUEST_TIMEOUT_SECONDS,
            )
            response.raise_for_status()
            return response.json()
        except (requests.exceptions.Timeout, requests.exceptions.RequestException, ValueError) as exc:
            print(
                f"Attempt {attempt}/{MAX_RETRIES} failed at offset={offset}: {exc}"
            )
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_BACKOFF_SECONDS)

    print(
        "Warning: api.data.gov.in unreachable after 3 attempts — keeping existing mandi_prices."
    )
    return None


def fetch_all_karnataka_records(api_key: str) -> tuple[list[dict[str, Any]], bool]:
    """Paginates through data.gov.in AGMARKNET records for all of Karnataka."""
    all_records: list[dict[str, Any]] = []
    offset = 0

    while True:
        payload = _fetch_page_with_retries(api_key, offset)
        if payload is None:
            return all_records, False

        batch = payload.get("records") or []
        if not isinstance(batch, list) or not batch:
            break

        all_records.extend(batch)
        if len(batch) < PAGE_LIMIT:
            break
        offset += PAGE_LIMIT

    return all_records, True


def normalize_records(raw_records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Filters to KisanBhav's 16 target commodities and deduplicates by unique key."""
    deduped: dict[tuple[str, str, str, str], dict[str, Any]] = {}

    for row in raw_records:
        commodity = _canonical_commodity(row.get("commodity"))
        if not commodity:
            continue

        arrival_date = _parse_arrival_date(row.get("arrival_date"))
        market = _normalize_market_name(row.get("market"))
        district = " ".join(str(row.get("district") or "").split()) or "Karnataka"
        state = " ".join(str(row.get("state") or "").split()) or "Karnataka"
        variety = " ".join(str(row.get("variety") or "").split()) or "Standard"
        grade = " ".join(str(row.get("grade") or "").split()) or "FAQ"

        modal_price = _parse_price(row.get("modal_price"))
        if not arrival_date or not market or modal_price is None:
            continue

        min_price = _parse_price(row.get("min_price")) or modal_price
        max_price = _parse_price(row.get("max_price")) or modal_price

        key = (market, commodity, variety, arrival_date)
        candidate = {
            "state": state,
            "district": district,
            "market": market,
            "commodity": commodity,
            "variety": variety,
            "grade": grade,
            "min_price": min_price,
            "max_price": max_price,
            "modal_price": modal_price,
            "arrival_date": arrival_date,
        }

        existing = deduped.get(key)
        if existing is None or candidate["modal_price"] > existing["modal_price"]:
            deduped[key] = candidate

    return list(deduped.values())


def main() -> None:
    _load_env_file()

    api_key = os.environ.get("DATA_GOV_API_KEY", "").strip()
    supabase_url = (
        os.environ.get("SUPABASE_URL")
        or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
        or ""
    ).strip()
    service_role_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()

    missing = [
        name
        for name, val in (
            ("DATA_GOV_API_KEY", api_key),
            ("SUPABASE_URL", supabase_url),
            ("SUPABASE_SERVICE_ROLE_KEY", service_role_key),
        )
        if not val
    ]
    if missing:
        raise SystemExit(
            f"Missing required environment variable(s): {', '.join(missing)}"
        )

    try:
        raw_records, fetch_ok = fetch_all_karnataka_records(api_key)
    except requests.exceptions.RequestException as exc:
        print(
            f"Warning: api.data.gov.in unreachable — keeping existing mandi_prices ({exc})"
        )
        return

    if not fetch_ok and not raw_records:
        print(
            "Sync Summary: api.data.gov.in unreachable — keeping existing mandi_prices "
            "and exiting cleanly (code 0) so downstream daily alerts still run."
        )
        return

    normalized = normalize_records(raw_records)

    unique_districts = sorted({r["district"] for r in normalized})
    unique_markets = sorted({r["market"] for r in normalized})
    unique_crops = sorted({r["commodity"] for r in normalized})

    if not normalized:
        print(
            f"Sync Summary: fetched={len(raw_records)} Karnataka records, "
            "matched_16_crops=0, upserted=0 (nothing to upsert)."
        )
        return

    client = create_client(supabase_url, service_role_key)

    upserted_count = 0
    for start in range(0, len(normalized), BATCH_SIZE):
        batch = normalized[start : start + BATCH_SIZE]
        client.table("mandi_prices").upsert(
            batch,
            on_conflict="market,commodity,variety,arrival_date",
        ).execute()
        upserted_count += len(batch)

    print("=== KisanBhav Daily Karnataka AGMARKNET Sync Summary ===")
    print(f"Total Karnataka rows fetched : {len(raw_records)}")
    print(f"Matched & deduplicated rows  : {len(normalized)}")
    print(f"Unique districts covered     : {len(unique_districts)} ({', '.join(unique_districts)})")
    print(f"Unique APMCs covered         : {len(unique_markets)}")
    print(f"Target crops synced          : {len(unique_crops)} ({', '.join(unique_crops)})")
    print(f"Rows upserted to Supabase    : {upserted_count}")


if __name__ == "__main__":
    main()
