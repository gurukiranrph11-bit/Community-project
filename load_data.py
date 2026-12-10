import glob
import os
import re
import pandas as pd

TARGET_COLUMNS = [
    "arrival_date",
    "district",
    "market",
    "commodity",
    "variety",
    "min_price",
    "max_price",
    "modal_price",
]


def _clean_number(val: object) -> float | None:
    if pd.isna(val):
        return None
    s = str(val).replace(",", "").strip()
    if not s or s == "-":
        return None
    try:
        num = float(s)
        return num if num > 0 else None
    except ValueError:
        return None


def _load_daily_reports() -> list[pd.DataFrame]:
    frames: list[pd.DataFrame] = []
    for path in sorted(glob.glob("Daily Price Arrival Report-*.csv")):
        df = pd.read_csv(path, header=1, thousands=",")
        if df.empty or "Commodity" not in df.columns:
            continue

        out = pd.DataFrame(
            {
                "arrival_date": pd.to_datetime(
                    df["Arrival Date"].astype(str).str.strip(),
                    dayfirst=True,
                    errors="coerce",
                ),
                "district": df["District"].astype(str).str.strip(),
                "market": df["Market"].astype(str).str.strip(),
                "commodity": df["Commodity"].astype(str).str.strip(),
                "variety": df["Variety"].astype(str).str.strip(),
                "min_price": df["Min Price"].apply(_clean_number),
                "max_price": df["Max Price"].apply(_clean_number),
                "modal_price": df["Modal Price"].apply(_clean_number),
            }
        )
        frames.append(out)
    return frames


def _load_market_wise_reports() -> list[pd.DataFrame]:
    frames: list[pd.DataFrame] = []
    for path in sorted(glob.glob("Market_Wise_Price_Arrival_*.csv")):
        df = pd.read_csv(path, header=2, thousands=",")
        if df.empty or "Commodity" not in df.columns:
            continue

        price_cols = [c for c in df.columns if str(c).startswith("Price on ")]
        rows: list[dict[str, object]] = []
        for _, row in df.iterrows():
            commodity = str(row.get("Commodity", "")).strip()
            if not commodity or commodity.lower() == "nan":
                continue

            for col in price_cols:
                price = _clean_number(row.get(col))
                if price is None:
                    continue
                match = re.search(r"Price on (.+)", str(col))
                date_val = (
                    pd.to_datetime(match.group(1), errors="coerce")
                    if match
                    else pd.NaT
                )
                if pd.isna(date_val):
                    continue
                rows.append(
                    {
                        "arrival_date": date_val,
                        "district": "Mandya",
                        "market": "Mandya APMC",
                        "commodity": commodity,
                        "variety": "Common",
                        "min_price": price,
                        "max_price": price,
                        "modal_price": price,
                    }
                )
        if rows:
            frames.append(pd.DataFrame(rows))
    return frames


def _load_crop_season_reports() -> list[pd.DataFrame]:
    frames: list[pd.DataFrame] = []
    for path in sorted(glob.glob("Crop_Season_Wise_Price_Arriv*.csv")):
        df = pd.read_csv(path, header=2, thousands=",")
        if df.empty or "Commodity" not in df.columns:
            continue

        date_match = re.search(r"(\d{2}-\d{2}-\d{4})", os.path.basename(path))
        report_date = (
            pd.to_datetime(date_match.group(1), dayfirst=True, errors="coerce")
            if date_match
            else pd.Timestamp("2026-12-03")
        )

        rows: list[dict[str, object]] = []
        for _, row in df.iterrows():
            commodity = str(row.get("Commodity", "")).strip()
            if not commodity or commodity.lower() == "nan":
                continue

            for col_name, season_label in [
                ("Kharif Marketing Season Price (Rs./Quintal)", "Kharif"),
                ("Rabi Marketing Season Price (Rs./Quintal)", "Rabi"),
            ]:
                if col_name not in df.columns:
                    continue
                price = _clean_number(row.get(col_name))
                if price is None:
                    continue
                rows.append(
                    {
                        "arrival_date": report_date,
                        "district": "Mandya",
                        "market": "Mandya APMC",
                        "commodity": commodity,
                        "variety": season_label,
                        "min_price": price,
                        "max_price": price,
                        "modal_price": price,
                    }
                )
        if rows:
            frames.append(pd.DataFrame(rows))
    return frames


def main() -> None:
    frames = [
        *_load_daily_reports(),
        *_load_market_wise_reports(),
        *_load_crop_season_reports(),
    ]

    if not frames:
        raise RuntimeError("No raw Agmarknet CSV files found.")

    data = pd.concat(frames, ignore_index=True)

    for col in ["district", "market", "commodity", "variety"]:
        data[col] = (
            data[col]
            .fillna("")
            .astype(str)
            .str.replace(r"\s+", " ", regex=True)
            .str.strip()
        )

    data["variety"] = data["variety"].replace({"": "Standard", "nan": "Standard"})
    data = data.dropna(subset=["arrival_date", "modal_price"])
    data = data[
        (data["commodity"] != "")
        & (data["market"] != "")
        & (data["modal_price"] > 0)
    ]

    data["min_price"] = data["min_price"].fillna(data["modal_price"])
    data["max_price"] = data["max_price"].fillna(data["modal_price"])
    data["arrival_date"] = data["arrival_date"].dt.strftime("%Y-%m-%d")

    data = data.drop_duplicates(
        subset=["arrival_date", "market", "commodity", "variety"],
        keep="last",
    )
    data = data.sort_values(
        ["commodity", "market", "arrival_date", "variety"]
    ).reset_index(drop=True)[TARGET_COLUMNS]

    data.to_csv("clean_data.csv", index=False)

    print(f"Total cleaned rows: {len(data)}")
    print(
        f"Date range: {data['arrival_date'].min()} to {data['arrival_date'].max()}"
    )
    print(f"Distinct commodities ({data['commodity'].nunique()}):")
    print(data.groupby("commodity").size().to_string())


if __name__ == "__main__":
    main()
