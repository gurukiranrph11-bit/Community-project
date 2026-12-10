import os
import sys
from pathlib import Path

# Prevent local ./supabase migrations directory from shadowing the supabase-py package
_PROJECT_ROOT = str(Path(__file__).resolve().parent)
sys.path = [p for p in sys.path if os.path.abspath(p or ".") != _PROJECT_ROOT]

import pandas as pd
from supabase import create_client

# Approximate road distances (km) from Mandya town across all 19 Karnataka APMCs
MARKET_DISTANCES_KM: dict[str, tuple[str, int]] = {
    "Mandya APMC": ("Mandya", 0),
    "Maddur APMC": ("Mandya", 25),
    "Srirangapattana APMC": ("Mandya", 30),
    "Pandavapura APMC": ("Mandya", 30),
    "Malavalli APMC": ("Mandya", 50),
    "K.R. Pet APMC": ("Mandya", 50),
    "Nagamangala APMC": ("Mandya", 60),
    "Kunigal APMC": ("Tumakuru", 85),
    "Channarayapatna APMC": ("Hassan", 100),
    "Turvekere APMC": ("Tumakuru", 105),
    "Hassan APMC": ("Hassan", 110),
    "Gubbi APMC": ("Tumakuru", 115),
    "Tiptur APMC": ("Tumakuru", 125),
    "Tumakuru APMC": ("Tumakuru", 130),
    "Belur APMC": ("Hassan", 150),
    "Arasikere APMC": ("Hassan", 160),
    "Huliyar APMC": ("Tumakuru", 165),
    "Madhugiri APMC": ("Tumakuru", 170),
    "Sira APMC": ("Tumakuru", 180),
}

DEFAULT_FALLBACK_DISTANCE_KM = 95
DEFAULT_SUPABASE_URL = "https://dizvrwjwlvviuxuwbkyp.supabase.co"
DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_w-m-9irllAzYvUukj6Pi-g_ONwDtfNe"


def _load_env_file() -> None:
    for env_name in (".env.local", ".env"):
        env_path = Path(env_name)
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


def main() -> None:
    _load_env_file()

    url = (
        os.environ.get("SUPABASE_URL")
        or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
        or DEFAULT_SUPABASE_URL
    )
    key = (
        os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        or os.environ.get("SUPABASE_KEY")
        or os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        or DEFAULT_SUPABASE_ANON_KEY
    )

    if not url or not key:
        raise SystemExit(
            "Missing SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL or "
            "SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY in environment or .env.local."
        )

    df = pd.read_csv("clean_data.csv")
    client = create_client(url, key)

    # 1. Upsert all APMC market distances (including any new markets with graceful fallback)
    distance_records: list[dict[str, object]] = []
    seen_markets: set[str] = set()

    for market, (district, km) in MARKET_DISTANCES_KM.items():
        seen_markets.add(market)
        distance_records.append(
            {"market": market, "district": district, "distance_km": km}
        )

    for _, row in df[["market", "district"]].drop_duplicates().iterrows():
        mkt = str(row["market"]).strip()
        if mkt and mkt not in seen_markets:
            seen_markets.add(mkt)
            distance_records.append(
                {
                    "market": mkt,
                    "district": str(row["district"]).strip() or "Karnataka",
                    "distance_km": DEFAULT_FALLBACK_DISTANCE_KM,
                }
            )

    client.table("mandi_distances").upsert(
        distance_records, on_conflict="market"
    ).execute()
    print(f"Upserted {len(distance_records)} markets into mandi_distances.")

    # 2. Upsert all cleaned rows into mandi_prices in batches
    records = df.to_dict(orient="records")
    batch_size = 200
    for start in range(0, len(records), batch_size):
        batch = records[start : start + batch_size]
        client.table("mandi_prices").upsert(
            batch,
            on_conflict="arrival_date,market,commodity,variety",
        ).execute()

    print(
        f"Upserted {len(records)} rows ({df['commodity'].nunique()} crops) into mandi_prices."
    )


if __name__ == "__main__":
    main()
