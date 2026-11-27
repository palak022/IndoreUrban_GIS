// Category color palette
const CATEGORY_COLORS = {
  "Healthcare": "#dc2626",
  "Transit": "#1d4ed8",
  "Commercial": "#0f766e",
  "Cultural & Crowd Zone": "#d97706",
  "Green & Environmental": "#15803d"
};

// Initialize Map centered on Indore
const map = L.map("map", {
  center: [22.7240, 75.8700],
  zoom: 12
});

// Base Tile Layers (Street, Satellite Imagery, Light Carto)
const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors"
});

const lightLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
  attribution: "&copy; OpenStreetMap &copy; CARTO"
});

const satelliteLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
});

lightLayer.addTo(map);

// Layer Groups
const markerLayerGroup = L.layerGroup().addTo(map);
const bufferLayerGroup = L.layerGroup().addTo(map);
const measureLayerGroup = L.layerGroup().addTo(map);

let showBuffers = true;
let showHeatmap = false;
let heatLayer = null;
let selectedCategories = new Set(Object.keys(CATEGORY_COLORS));
let measurePoints = [];

// Haversine formula (km)
function calculateHaversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2);
}

// Render markers, buffers, heatmap, KPIs, and sidebar list
function renderGISLayers() {
  markerLayerGroup.clearLayers();
  bufferLayerGroup.clearLayers();
  if (heatLayer) {
    map.removeLayer(heatLayer);
    heatLayer = null;
  }

  const filtered = INDORE_GEOJSON.features.filter(f =>
    selectedCategories.has(f.properties.category)
  );

  let totalFootfall = 0;
  let totalCapacity = 0;
  const heatPoints = [];
  const listContainer = document.getElementById("facility-list");
  listContainer.innerHTML = "";

  filtered.forEach(feature => {
    const props = feature.properties;
    const [lon, lat] = feature.geometry.coordinates;
    const color = CATEGORY_COLORS[props.category] || "#334155";

    totalFootfall += props.daily_footfall;
    totalCapacity += props.capacity_index;
    heatPoints.push([lat, lon, props.daily_footfall / 20000]);

    // Custom circle marker
    const marker = L.circleMarker([lat, lon], {
      radius: 8,
      fillColor: color,
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.92
    });

    const popupHtml = `
      <div style="font-family: sans-serif; min-width: 210px;">
        <div style="font-size: 11px; font-weight: 700; color: ${color}; text-transform: uppercase;">${props.category}</div>
        <div style="font-size: 14px; font-weight: 700; margin: 3px 0 6px;">${props.name}</div>
        <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
          <tr><td style="color:#64748b;">Zone:</td><td style="font-weight:600;">${props.zone}</td></tr>
          <tr><td style="color:#64748b;">Daily Footfall:</td><td style="font-weight:600;">${props.daily_footfall.toLocaleString()}</td></tr>
          <tr><td style="color:#64748b;">Service Buffer:</td><td style="font-weight:600;">${props.buffer_km} km</td></tr>
          <tr><td style="color:#64748b;">Coordinates:</td><td style="font-family:monospace;">${lat.toFixed(4)}, ${lon.toFixed(4)}</td></tr>
        </table>
        <div style="margin-top: 6px; font-size: 11px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 5px;">
          ${props.notes}
        </div>
      </div>
    `;
    marker.bindPopup(popupHtml);
    marker.addTo(markerLayerGroup);

    // Spatial Proximity Buffer (in meters)
    if (showBuffers) {
      L.circle([lat, lon], {
        radius: props.buffer_km * 1000,
        color: color,
        weight: 1.2,
        fillColor: color,
        fillOpacity: 0.1
      }).addTo(bufferLayerGroup);
    }

    // Sidebar list item
    const item = document.createElement("div");
    item.className = "facility-item";
    item.innerHTML = `
      <div class="facility-name">${props.name}</div>
      <div class="facility-meta">${props.category} • Footfall: ${props.daily_footfall.toLocaleString()}/day</div>
    `;
    item.onclick = () => {
      map.flyTo([lat, lon], 14, { duration: 0.8 });
      marker.openPopup();
    };
    listContainer.appendChild(item);
  });

  // Heatmap Layer
  if (showHeatmap && heatPoints.length > 0) {
    heatLayer = L.heatLayer(heatPoints, {
      radius: 32,
      blur: 22,
      maxZoom: 14
    }).addTo(map);
  }

  // Update KPI Cards
  document.getElementById("kpi-count").textContent = filtered.length;
  document.getElementById("kpi-footfall").textContent = totalFootfall.toLocaleString();
  document.getElementById("kpi-buffer").textContent = showBuffers ? "Active" : "Hidden";
  document.getElementById("kpi-capacity").textContent = filtered.length
    ? Math.round(totalCapacity / filtered.length) + "%"
    : "0%";
}

// Build Category Filter Checkboxes
function initCategoryFilters() {
  const container = document.getElementById("category-filters");
  Object.entries(CATEGORY_COLORS).forEach(([cat, color]) => {
    const count = INDORE_GEOJSON.features.filter(f => f.properties.category === cat).length;
    const label = document.createElement("label");
    label.className = "checkbox-row";
    label.innerHTML = `
      <span class="checkbox-left">
        <input type="checkbox" checked value="${cat}" />
        <span class="dot" style="background:${color};"></span>
        <span>${cat}</span>
      </span>
      <span style="font-size:11px; color:#64748b;">(${count})</span>
    `;
    label.querySelector("input").addEventListener("change", (e) => {
      if (e.target.checked) {
        selectedCategories.add(cat);
      } else {
        selectedCategories.delete(cat);
      }
      renderGISLayers();
    });
    container.appendChild(label);
  });
}

// Basemap Switcher
document.getElementById("basemap-select").addEventListener("change", (e) => {
  map.removeLayer(lightLayer);
  map.removeLayer(streetLayer);
  map.removeLayer(satelliteLayer);

  if (e.target.value === "satellite") satelliteLayer.addTo(map);
  else if (e.target.value === "street") streetLayer.addTo(map);
  else lightLayer.addTo(map);
});

// Toggle Proximity Buffers
const btnBuffer = document.getElementById("btn-buffer");
btnBuffer.addEventListener("click", () => {
  showBuffers = !showBuffers;
  btnBuffer.classList.toggle("active", showBuffers);
  btnBuffer.querySelector("span:last-child").textContent = showBuffers ? "ON" : "OFF";
  renderGISLayers();
});

// Toggle Heatmap
const btnHeatmap = document.getElementById("btn-heatmap");
btnHeatmap.addEventListener("click", () => {
  showHeatmap = !showHeatmap;
  btnHeatmap.classList.toggle("active", showHeatmap);
  btnHeatmap.querySelector("span:last-child").textContent = showHeatmap ? "ON" : "OFF";
  renderGISLayers();
});

// Live Coordinate Readout on Mouse Move
map.on("mousemove", (e) => {
  document.getElementById("coord-readout").textContent =
    `WGS84 (EPSG:4326) | Lat: ${e.latlng.lat.toFixed(5)}° N, Lon: ${e.latlng.lng.toFixed(5)}° E`;
});

// Click-to-Measure Distance Tool (Spatial Geodesic Distance)
map.on("click", (e) => {
  if (measurePoints.length >= 2) {
    measurePoints = [];
    measureLayerGroup.clearLayers();
  }
  measurePoints.push([e.latlng.lat, e.latlng.lng]);
  L.circleMarker([e.latlng.lat, e.latlng.lng], {
    radius: 5,
    color: "#111827",
    fillColor: "#facc15",
    fillOpacity: 1
  }).addTo(measureLayerGroup);

  if (measurePoints.length === 2) {
    const [p1, p2] = measurePoints;
    const dist = calculateHaversine(p1[0], p1[1], p2[0], p2[1]);
    L.polyline([p1, p2], { color: "#111827", weight: 2, dashArray: "5, 5" }).addTo(measureLayerGroup);
    document.getElementById("measure-output").innerHTML =
      `<strong>Measured Geodesic Distance:</strong> ${dist} km<br><span style="font-size:11px;">Click anywhere on map to start a new measurement.</span>`;
  } else {
    document.getElementById("measure-output").innerHTML =
      `Point 1 set (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}). Click a second point to calculate distance.`;
  }
});

// Initialize Dashboard
initCategoryFilters();
renderGISLayers();
