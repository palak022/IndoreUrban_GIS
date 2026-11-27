import os
import json
import math
import pandas as pd

def haversine_km(lat1, lon1, lat2, lon2):
    """Calculate great-circle distance between two WGS84 coordinates in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)

def run_spatial_analysis():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    csv_path = os.path.join(base_dir, "data", "indore_spatial_facilities.csv")
    df = pd.read_csv(csv_path)

    # Calculate distance from city center (Rajwada Palace: 22.7186, 75.8557)
    center_lat, center_lon = 22.7186, 75.8557
    df["dist_from_center_km"] = df.apply(
        lambda r: haversine_km(center_lat, center_lon, r["lat"], r["lon"]), axis=1
    )

    # Summarize by category
    summary = df.groupby("category").agg(
        facility_count=("id", "count"),
        total_daily_footfall=("daily_footfall", "sum"),
        avg_capacity_index=("capacity_index", "mean"),
        avg_dist_center_km=("dist_from_center_km", "mean")
    ).reset_index()

    print("=== INDORE SPATIAL FACILITY SUMMARY (EPSG:4326) ===")
    print(summary.to_string(index=False))

    # Optional Folium map build if folium is installed
    try:
        import folium
        from folium.plugins import HeatMap

        m = folium.Map(location=[22.7240, 75.8700], zoom_start=12, tiles="CartoDB positron")
        color_map = {
            "Healthcare": "red",
            "Transit": "blue",
            "Commercial": "green",
            "Cultural & Crowd Zone": "orange",
            "Green & Environmental": "darkgreen"
        }
        for _, row in df.iterrows():
            folium.Marker(
                location=[row["lat"], row["lon"]],
                popup=f"<b>{row['name']}</b><br>Category: {row['category']}<br>Footfall: {row['daily_footfall']:,}<br>Distance from Center: {row['dist_from_center_km']} km",
                tooltip=row["name"],
                icon=folium.Icon(color=color_map.get(row["category"], "gray"))
            ).add_to(m)
            folium.Circle(
                location=[row["lat"], row["lon"]],
                radius=row["buffer_km"] * 1000,
                color=color_map.get(row["category"], "gray"),
                fill=True,
                fill_opacity=0.12
            ).add_to(m)

        heat_data = [[r["lat"], r["lon"], r["daily_footfall"]] for _, r in df.iterrows()]
        HeatMap(heat_data, radius=28, blur=18).add_to(m)
        out_html = os.path.join(base_dir, "folium_output_map.html")
        m.save(out_html)
        print(f"\nSaved Folium map to: {out_html}")
    except ImportError:
        print("\nNote: Open index.html directly in VS Code Live Preview for the full interactive GIS dashboard (no Python packages needed).")

if __name__ == "__main__":
    run_spatial_analysis()
