# Indore Urban Infrastructure & Crowd Hotspot GIS

An end-to-end interactive **Geographic Information Systems (GIS)** web application and spatial data pipeline built using **HTML, CSS, JavaScript (Leaflet.js), GeoJSON, and Python (Pandas)**.

## Quick Start in VS Code (Zero Setup Required)
1. Extract this ZIP folder and open the `indore-gis-analytics` folder in **VS Code**.
2. Click on `index.html` in the Explorer panel.
3. Click **Show Preview** (Live Preview) in the top-right editor toolbar—or right-click `index.html` and select **Open with Live Server** / **Show Preview**.

## Features Included
- **Multi-Layer Base Maps:** Switch between *CartoDB Light*, *OpenStreetMap Street Network*, and *Esri Satellite Imagery* (remote sensing view).
- **Spatial Proximity Buffers:** Visualizes service coverage zones (`0.8 km` to `2.0 km` radius) around healthcare, transit, commercial, and environmental nodes.
- **Crowd & Footfall Density Heatmap:** Weighted spatial heatmap highlighting high-density crowd zones across Indore.
- **Interactive Haversine Distance Tool:** Click any two coordinates on the map to compute straight-line geodesic distance in kilometers.
- **Standard GIS Formats:** Includes both tabular spatial data (`data/indore_spatial_facilities.csv`) and OGC-compliant GeoJSON (`data/indore_facilities.geojson`) ready to import directly into **QGIS** or **ArcGIS**.

## Project Structure
```text
indore-gis-analytics/
├── index.html                        # Main GIS Web Application (Open in VS Code Preview)
├── README.md                         # Project documentation & usage guide
├── assets/
│   ├── style.css                     # Clean light-themed industrial dashboard styling
│   ├── app.js                        # Leaflet GIS mapping, buffers, heatmap & distance logic
│   └── spatial_data.js               # GeoJSON dataset preloaded for zero-CORS local preview
├── data/
│   ├── indore_spatial_facilities.csv # Tabular dataset with WGS84 Latitude/Longitude
│   └── indore_facilities.geojson     # Standard GeoJSON FeatureCollection (for QGIS/ArcGIS)
└── scripts/
    └── spatial_analysis.py           # Python script for Haversine calculations & Folium export
```

## Optional: Running the Python Spatial Script
If you also want to run the backend Python script:
```bash
pip install pandas folium
python scripts/spatial_analysis.py
```
