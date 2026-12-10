import pandas as pd

data = pd.read_csv("clean_data.csv", parse_dates=["arrival_date"])

# Approx. distance from Mandya town (km).
distance = {
    "Mandya APMC": 0,
    "Maddur APMC": 25,
    "Srirangapattana APMC": 30,
    "Pandavapura APMC": 30,
    "Malavalli APMC": 50,
    "K.R. Pet APMC": 50,
    "Nagamangala APMC": 60,
    "Kunigal APMC": 85,
    "Channarayapatna APMC": 100,
    "Turvekere APMC": 105,
    "Hassan APMC": 110,
    "Gubbi APMC": 115,
    "Tiptur APMC": 125,
    "Tumakuru APMC": 130,
    "Belur APMC": 150,
    "Arasikere APMC": 160,
    "Huliyar APMC": 165,
    "Madhugiri APMC": 170,
    "Sira APMC": 180,
}

RATE = 0.30  # Rs per quintal per km


def best_market(crop: str) -> pd.DataFrame:
    df = data[data["commodity"] == crop].copy()
    cutoff = data["arrival_date"].max() - pd.Timedelta(days=10)
    df = df[df["arrival_date"] >= cutoff]
    latest = (
        df.sort_values("arrival_date")
        .groupby(["market", "variety"])
        .last()
        .reset_index()
    )
    latest["distance_km"] = latest["market"].map(distance).fillna(95)
    latest["transport"] = latest["distance_km"] * RATE
    latest["net_profit"] = latest["modal_price"] - latest["transport"]
    cols = [
        "market",
        "variety",
        "arrival_date",
        "modal_price",
        "distance_km",
        "net_profit",
    ]
    return latest.sort_values(
        ["variety", "net_profit"], ascending=[True, False]
    )[cols]


if __name__ == "__main__":
    for crop in sorted(data["commodity"].unique()):
        print(f"\n==== {crop} ====")
        print(best_market(crop).to_string(index=False))
