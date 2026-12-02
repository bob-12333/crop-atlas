"use strict";

// ============================================================================
// Crop Atlas — Farmer-First Standalone Application Logic (Zero Backend)
// ============================================================================

const $ = id => document.getElementById(id);
const i18n = window.CropAtlasI18n;

const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"
];
const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CATALOG_URL = "https://raw.githubusercontent.com/OpenCLIM/ecocrop/main/EcoCrop_DB.csv";

let viewer = null;
let marker = null;
let terrainEnabled = false;

let selectedLocation = null;
let selectedCrop = null;
let climate = null;
let climateVersion = 0;
let climateRequest = null;

let soilData = null;
let soilState = "idle";
let soilVersion = 0;
let soilRequest = null;

let activeView = "home";
let mobileTab = "home";
let activeCropTab = "all";
let activeCropCat = "all";
let selectedPreviousCropIds = new Set();
let rotationWater = "unknown";
let rotationGoal = "explore";
let lastRotationCandidates = [];
let photoVersion = 0;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function cleanText(value) {
  const text = String(value || "").trim();
  if (text === "NA") return "";
  const parsed = new DOMParser().parseFromString(text, "text/html");
  return (parsed.body.textContent || "").replace(/\s+/g, " ").trim();
}

function num(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n !== -999 ? n : null;
}

function formatNum(value, unit = "", decimals = 1) {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, { maximumFractionDigits: decimals }) + (unit ? ` ${unit}` : "");
}

function rangeText(min, max, unit = "") {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return "—";
  return `${min}–${max}${unit ? " " + unit : ""}`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function readStorage(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let savedCrops = readStorage("cropAtlasSaved");
let recentCrops = readStorage("cropAtlasRecent");

function saveStorage() {
  try {
    localStorage.setItem("cropAtlasSaved", JSON.stringify(savedCrops));
    localStorage.setItem("cropAtlasRecent", JSON.stringify(recentCrops));
  } catch {}
}

function showMapMessage(message) {
  const el = $("mapMessage");
  if (!el) return;
  el.textContent = message || "";
  el.hidden = !message;
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 860px)").matches;
}

function showToast(title, message, type = "info") {
  const region = $("userNotificationRegion");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = "user-toast";
  toast.dataset.type = type;
  toast.innerHTML = `
    <div class="user-toast-header">
      <strong>${escapeHTML(title)}</strong>
      <button type="button" class="btn-sm ghost" aria-label="Dismiss" style="min-height:28px;padding:2px 8px;">✕</button>
    </div>
    ${message ? `<div>${escapeHTML(message)}</div>` : ""}
  `;
  toast.querySelector("button").onclick = () => toast.remove();
  region.appendChild(toast);
  setTimeout(() => { if (toast.isConnected) toast.remove(); }, 4200);
}

function openGlossary(termKey) {
  const entry = i18n.getGlossaryEntry(termKey);
  $("glossaryHeading").textContent = entry.title;
  $("glossaryBody").textContent = entry.body;
  $("glossaryExample").textContent = entry.example;
  $("glossaryDialog").showModal();
}

document.addEventListener("click", event => {
  const helpBtn = event.target.closest("[data-glossary]");
  if (helpBtn) {
    event.preventDefault();
    event.stopPropagation();
    openGlossary(helpBtn.getAttribute("data-glossary"));
  }
});

// ============================================================================
// CROP CATALOG
// ============================================================================

function starter(id, name, scientific, icon, family, category, values) {
  const [tmin, toptmin, toptmax, tmax, rmin, roptmin, roptmax, rmax, gmin, gmax] = values;
  return {
    id, name, scientific, icon, family, category,
    tmin, toptmin, toptmax, tmax,
    rmin, roptmin, roptmax, rmax,
    gmin, gmax,
    phmin: 5.0, phoptmin: 5.5, phoptmax: 7.0, phmax: 8.0,
    texture: "medium", drainage: "", lifespan: "Annual", aliases: name
  };
}

let crops = [
  starter("rice", "Rice", "Oryza sativa", "🌾", "Poaceae", "cereals", [10, 20, 30, 36, 1000, 1500, 2000, 4000, 80, 180]),
  starter("maize", "Maize", "Zea mays", "🌽", "Poaceae", "cereals", [10, 18, 33, 47, 400, 600, 1200, 1800, 65, 365]),
  starter("cassava", "Cassava", "Manihot esculenta", "🌿", "Euphorbiaceae", "roots/tubers", [10, 20, 29, 35, 500, 1000, 1500, 5000, 180, 365]),
  starter("soybean", "Soybean", "Glycine max", "🌱", "Fabaceae", "pulses", [10, 20, 33, 38, 450, 600, 1500, 1800, 75, 180]),
  starter("potato", "Potato", "Solanum tuberosum", "🥔", "Solanaceae", "roots/tubers", [7, 15, 25, 30, 250, 500, 800, 2000, 90, 160]),
  starter("coffee", "Arabica coffee", "Coffea arabica", "☕", "Rubiaceae", "beverages", [10, 14, 28, 34, 750, 1400, 2300, 4200, 210, 330]),
  starter("wheat", "Wheat", "Triticum aestivum", "🌾", "Poaceae", "cereals", [5, 15, 23, 27, 300, 750, 900, 1600, 90, 250]),
  starter("sunflower", "Sunflower", "Helianthus annuus", "🌻", "Asteraceae", "vegetables", [5, 17, 34, 45, 300, 600, 1000, 1600, 70, 200])
];

const STARTER_IDS = new Set(crops.map(c => c.id));
const startersByScientific = new Map(crops.map(c => [c.scientific, c]));

const preferredNames = {
  "Abelmoschus esculentus": "Okra", "Allium cepa": "Onion", "Allium sativum": "Garlic",
  "Ananas comosus": "Pineapple", "Arachis hypogaea": "Peanut", "Carica papaya": "Papaya",
  "Cicer arietinum": "Chickpea", "Citrullus lanatus": "Watermelon", "Cocos nucifera": "Coconut",
  "Cucumis sativus": "Cucumber", "Daucus carota": "Carrot", "Durio zibethinus": "Durian",
  "Ipomoea batatas": "Sweet potato", "Lactuca sativa": "Lettuce", "Lens culinaris": "Lentil",
  "Lycopersicon esculentum": "Tomato", "Solanum lycopersicum": "Tomato",
  "Mangifera indica": "Mango", "Persea americana": "Avocado", "Phaseolus vulgaris": "Common bean",
  "Pisum sativum": "Pea", "Saccharum officinarum": "Sugarcane", "Solanum melongena": "Eggplant",
  "Sorghum bicolor": "Sorghum", "Theobroma cacao": "Cacao", "Vigna radiata": "Mung bean",
  "Vigna unguiculata": "Cowpea", "Vitis vinifera": "Grape", "Zingiber officinale": "Ginger"
};

function categoryEmoji(cat) {
  const s = String(cat || "").toLowerCase();
  if (s.includes("cereal")) return "🌾";
  if (s.includes("fruit")) return "🍎";
  if (s.includes("vegetable")) return "🥬";
  if (s.includes("pulse")) return "🫘";
  if (s.includes("root") || s.includes("tuber")) return "🥔";
  if (s.includes("beverage") || s.includes("spice")) return "☕";
  return "🌱";
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      row.push(cell); cell = "";
    } else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some(v => v !== "")) rows.push(row);
      row = []; cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some(v => v !== "")) rows.push(row);
  const headers = (rows.shift() || []).map(v => v.replace(/^\uFEFF/, "").trim());
  return rows.map(vals => Object.fromEntries(headers.map((k, idx) => [k, vals[idx] || ""])));
}

async function loadCatalog() {
  $("catalogStatus").textContent = "Loading crops…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(CATALOG_URL, { signal: controller.signal });
    if (!res.ok) throw new Error("Catalog request failed");
    const buf = await res.arrayBuffer();
    const records = parseCSV(new TextDecoder("windows-1252").decode(buf));
    const merged = new Map(crops.map(c => [c.scientific, c]));

    for (const r of records) {
      const scientific = cleanText(r.ScientificName);
      const category = cleanText(r.CAT);
      const orig = startersByScientific.get(scientific);
      const isFood = /vegetables|fruits|cereals|pulses|roots\/tubers|beverages|spices/i.test(category);
      if (!scientific || (!isFood && !orig)) continue;

      const aliases = cleanText(r.COMNAME);
      const firstName = aliases.split(",")[0].trim();

      merged.set(scientific, {
        id: orig?.id || `eco-${r.EcoPortCode || scientific}`,
        name: orig?.name || preferredNames[scientific] || firstName || scientific,
        scientific,
        icon: orig?.icon || categoryEmoji(category),
        aliases, category,
        family: cleanText(r.FAMNAME).split(":").pop() || orig?.family || "",
        lifespan: cleanText(r.LISPA),
        tmin: num(r.TMIN), toptmin: num(r.TOPMN), toptmax: num(r.TOPMX), tmax: num(r.TMAX),
        rmin: num(r.RMIN), roptmin: num(r.ROPMN), roptmax: num(r.ROPMX), rmax: num(r.RMAX),
        phmin: num(r.PHMIN), phmax: num(r.PHMAX), phoptmin: num(r.PHOPMN), phoptmax: num(r.PHOPMX),
        gmin: num(r.GMIN), gmax: num(r.GMAX),
        texture: cleanText(r.TEXT), drainage: cleanText(r.DRA)
      });
    }

    crops = [...merged.values()].sort((a, b) => {
      const first = startersByScientific.has(a.scientific);
      const second = startersByScientific.has(b.scientific);
      return first !== second ? (first ? -1 : 1) : a.name.localeCompare(b.name);
    });
    if (selectedCrop) selectedCrop = crops.find(c => c.id === selectedCrop.id) || selectedCrop;
    $("catalogStatus").textContent = `${crops.length.toLocaleString()} crops`;
    renderHomeStarterChips();
    renderCropLibrary();
    refreshCheckup();
  } catch {
    $("catalogStatus").textContent = `${crops.length} starter crops`;
  } finally {
    clearTimeout(timeout);
  }
}

// ============================================================================
// NAVIGATION
// ============================================================================

function closeMobileDrawer() {
  $("mobileNavDrawer").hidden = true;
  $("mobileMenuBtn").setAttribute("aria-expanded", "false");
}

function navigateTo(view, subMobileTab = null) {
  closeMobileDrawer();
  activeView = view;

  $("homeView").hidden = view !== "home";
  $("explorerView").hidden = view !== "explorer";
  $("cropsView").hidden = view !== "crops";
  $("rotationView").hidden = view !== "rotation";

  document.querySelectorAll(".header-nav button[data-view]").forEach(btn => {
    btn.classList.toggle("active-view", btn.dataset.view === view);
  });

  if (view === "explorer") {
    mobileTab = subMobileTab || (mobileTab === "checkup" ? "checkup" : "map");
    $("mapPane").classList.toggle("mobile-pane-active", mobileTab === "map");
    $("checkupPane").classList.toggle("mobile-pane-active", mobileTab === "checkup");
    if (viewer) {
      requestAnimationFrame(() => viewer.resize());
      setTimeout(() => viewer && viewer.resize(), 180);
    }
  } else if (view === "home") {
    mobileTab = "home";
    renderHomeView();
  } else if (view === "crops") {
    mobileTab = "crops";
    renderCropLibrary();
  } else if (view === "rotation") {
    renderRotationHeader();
    renderPreviousCropPicker();
  }

  document.querySelectorAll("#mobileBottomNav button[data-mobile-tab]").forEach(btn => {
    btn.classList.toggle("active-mobile-tab", btn.dataset.mobileTab === mobileTab);
  });
}

// ============================================================================
// 3D GLOBE, SEARCH & GPS
// ============================================================================

async function initializeGlobe() {
  try {
    if (!window.Cesium) throw new Error("CesiumJS did not load");
    viewer = new Cesium.Viewer("globe", {
      baseLayer: false, baseLayerPicker: false, animation: false, timeline: false,
      geocoder: false, homeButton: false, sceneModePicker: false,
      navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false
    });

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(100.5, 15.2, 6500000),
      orientation: { heading: 0, pitch: -Math.PI / 2, roll: 0 }
    });

    const controls = viewer.scene.screenSpaceCameraController;
    controls.zoomFactor = 2;
    controls.inertiaZoom = 0.55;
    controls.maximumZoomDistance = 30000000;
    controls.minimumZoomDistance = 30;
    controls.rotateEventTypes = [Cesium.CameraEventType.LEFT_DRAG];
    controls.tiltEventTypes = [Cesium.CameraEventType.RIGHT_DRAG];
    controls.zoomEventTypes = [Cesium.CameraEventType.WHEEL, Cesium.CameraEventType.PINCH];

    viewer.canvas.addEventListener("contextmenu", e => e.preventDefault());
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    const imagery = await Cesium.ArcGisMapServerImageryProvider.fromUrl(
      "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer"
    );
    viewer.imageryLayers.addImageryProvider(imagery);

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
    handler.setInputAction(click => {
      const ray = viewer.camera.getPickRay(click.position);
      const earthPos = viewer.scene.globe.pick(ray, viewer.scene) || viewer.camera.pickEllipsoid(click.position);
      if (!earthPos) return;
      const carto = Cesium.Cartographic.fromCartesian(earthPos);
      const lat = Cesium.Math.toDegrees(carto.latitude);
      const lon = Cesium.Math.toDegrees(carto.longitude);
      selectLocation({ name: `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`, latitude: lat, longitude: lon }, false);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  } catch {
    showMapMessage("3D Map could not start. Check your internet connection and reload.");
  }
}

function updateMarker(location) {
  if (!viewer || !window.Cesium) return;
  if (marker) viewer.entities.remove(marker);
  marker = viewer.entities.add({
    position: Cesium.Cartesian3.fromDegrees(location.longitude, location.latitude),
    point: {
      pixelSize: 13,
      color: Cesium.Color.fromCssColorString("#c4e99d"),
      outlineColor: Cesium.Color.fromCssColorString("#101a18"),
      outlineWidth: 3,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    }
  });
}

function selectLocation(location, fly = false, autoJumpCheckup = false) {
  selectedLocation = location;
  updateMarker(location);
  if (fly && viewer && window.Cesium) {
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(location.longitude, location.latitude, 120000),
      duration: 1.2
    });
  }

  $("locationName").textContent = location.name;
  $("locationCoordinates").textContent = i18n.isDetailed()
    ? `${location.latitude.toFixed(4)}°, ${location.longitude.toFixed(4)}°`
    : `${location.latitude.toFixed(2)}° N, ${location.longitude.toFixed(2)}° E`;

  $("mobileCheckupPillName").textContent = `📍 ${location.name}`;
  $("mobileCheckupPill").classList.add("visible");
  $("mobileCheckupDot").hidden = false;

  climate = null;
  soilData = null;
  soilState = "loading";
  refreshCheckup();
  loadClimate(location);
  loadSoil(location);
  renderHomeView();
  renderRotationHeader();

  if (autoJumpCheckup) navigateTo("explorer", isMobileViewport() ? "checkup" : "map");
}

function useMyLocation() {
  if (!navigator.geolocation) {
    showToast("GPS", i18n.t("gpsUnsupported"), "warning");
    return;
  }
  showMapMessage(i18n.t("gpsLocating"));
  navigator.geolocation.getCurrentPosition(
    pos => {
      showMapMessage("");
      navigateTo("explorer", isMobileViewport() ? "checkup" : "map");
      selectLocation({
        name: i18n.t("myCurrentLocation"),
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude
      }, true, false);
    },
    () => {
      showMapMessage("");
      showToast("GPS", i18n.t("gpsDenied"), "warning");
    },
    { enableHighAccuracy: true, timeout: 12000 }
  );
}

let searchTimer = null;
function closeSearch() { $("searchResults").replaceChildren(); }

async function searchLocations(query) {
  const q = query.trim();
  if (q.length < 2) { closeSearch(); return; }
  $("searchResults").innerHTML = `<p class="search-message">Searching…</p>`;

  try {
    let items = [];
    try {
      const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`);
      if (res.ok) {
        const data = await res.json();
        items = (data.features || []).map(f => {
          const p = f.properties || {};
          const parts = [p.name, p.city || p.county || p.state, p.country].filter(Boolean);
          return { name: [...new Set(parts)].join(", ") || q, latitude: f.geometry.coordinates[1], longitude: f.geometry.coordinates[0] };
        });
      }
    } catch {}

    if (!items.length) {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6`);
      if (res.ok) {
        const data = await res.json();
        items = (data.results || []).map(r => ({
          name: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
          latitude: r.latitude, longitude: r.longitude
        }));
      }
    }

    const box = $("searchResults");
    box.replaceChildren();
    if (!items.length) {
      box.innerHTML = `<p class="search-message">No places found. Try a nearby town or province.</p>`;
      return;
    }

    for (const loc of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result";
      btn.textContent = `📍 ${loc.name}`;
      btn.onclick = () => {
        closeSearch();
        $("locationSearch").value = loc.name;
        selectLocation(loc, true, false);
      };
      box.appendChild(btn);
    }
  } catch {
    $("searchResults").innerHTML = `<p class="search-message">Search unavailable right now.</p>`;
  }
}

// ============================================================================
// CLIMATE & SOIL
// ============================================================================

async function loadClimate(location) {
  if (climateRequest) climateRequest.abort();
  const version = ++climateVersion;
  climateRequest = new AbortController();
  $("retryClimate").hidden = true;
  $("nasaStatus").textContent = "Loading NASA POWER climate…";

  try {
    const url =
      "https://power.larc.nasa.gov/api/temporal/climatology/point" +
      `?parameters=T2M,PRECTOTCORR&community=AG` +
      `&longitude=${location.longitude.toFixed(4)}&latitude=${location.latitude.toFixed(4)}&format=JSON`;
    const res = await fetch(url, { signal: climateRequest.signal });
    if (!res.ok) throw new Error("NASA POWER failed");
    const data = await res.json();
    if (version !== climateVersion) return;

    const t2m = data?.properties?.parameter?.T2M || {};
    const prec = data?.properties?.parameter?.PRECTOTCORR || {};
    const temperature = {};
    const precipitation = {};
    let annualPrec = 0;

    MONTHS.forEach((m, idx) => {
      temperature[m] = num(t2m[m]);
      const daily = num(prec[m]);
      const monthly = daily !== null ? daily * DAYS[idx] : null;
      precipitation[m] = monthly;
      if (monthly !== null) annualPrec += monthly;
    });
    temperature.ANN = num(t2m.ANN);

    climate = { temperature, precipitation, annualPrecipitation: annualPrec > 0 ? Math.round(annualPrec) : null };
    $("nasaStatus").textContent = "Climate: NASA POWER";
    renderMonthlyTable();
    refreshCheckup();
  } catch (err) {
    if (err.name === "AbortError" || version !== climateVersion) return;
    climate = null;
    $("retryClimate").hidden = false;
    $("nasaStatus").textContent = "Climate unavailable.";
    refreshCheckup();
  }
}

function classifySoil(sand, silt, clay) {
  if (![sand, silt, clay].every(Number.isFinite)) return "Unknown";
  if (clay >= 40 && silt < 40 && sand <= 45) return "Clay";
  if (clay >= 40 && silt >= 40) return "Silty Clay";
  if (clay >= 35 && sand > 45) return "Sandy Clay";
  if (clay >= 27 && sand <= 20) return "Silty Clay Loam";
  if (clay >= 27 && sand <= 45) return "Clay Loam";
  if (clay >= 20 && silt < 28 && sand > 45) return "Sandy Clay Loam";
  if (silt >= 80 && clay < 12) return "Silt";
  if (silt >= 50 && clay < 27) return "Silt Loam";
  if (clay >= 7 && clay < 27 && silt >= 28 && silt < 50 && sand <= 52) return "Loam";
  if (sand > 52 && (silt + 2 * clay) >= 30 && clay < 20) return "Sandy Loam";
  if (sand >= 70 && (silt + 1.5 * clay) >= 15) return "Loamy Sand";
  return "Sand";
}

async function loadSoil(location) {
  if (soilRequest) soilRequest.abort();
  const version = ++soilVersion;
  soilRequest = new AbortController();
  soilState = "loading";
  $("retrySoil").hidden = true;
  $("soilSource").textContent = "";
  renderSoilSection();

  try {
    const url =
      `https://rest.isric.org/soilgrids/v2.0/properties/query` +
      `?lon=${location.longitude.toFixed(5)}&lat=${location.latitude.toFixed(5)}` +
      `&property=phh2o&property=sand&property=silt&property=clay&depth=0-5cm&value=mean`;
    const res = await fetch(url, { signal: soilRequest.signal });
    if (!res.ok) throw new Error("SoilGrids failed");
    const json = await res.json();
    if (version !== soilVersion) return;

    const layers = json?.properties?.layers || [];
    const getVal = (name, divisor) => {
      const layer = layers.find(l => l.name === name);
      const raw = layer?.depths?.[0]?.values?.mean;
      return Number.isFinite(raw) ? raw / divisor : null;
    };
    const sand = getVal("sand", 10);
    const silt = getVal("silt", 10);
    const clay = getVal("clay", 10);
    const phh2o = getVal("phh2o", 10);

    soilData = { phh2o, sand, silt, clay, usda_texture: classifySoil(sand, silt, clay) };
    soilState = "loaded";
    $("soilSource").textContent = "Soil: ISRIC SoilGrids 0–5 cm";
    renderSoilSection();
  } catch (err) {
    if (err.name === "AbortError" || version !== soilVersion) return;
    soilData = null;
    soilState = "error";
    $("retrySoil").hidden = false;
    renderSoilSection();
  }
}

function renderMonthlyTable() {
  const tbody = $("monthlyRows");
  if (!tbody || !climate) return;
  tbody.innerHTML = MONTHS.map(m => `
    <tr>
      <td>${escapeHTML(i18n.getMonthLabel(m))}</td>
      <td>${escapeHTML(formatNum(climate.temperature[m], "°C", 1))}</td>
      <td>${escapeHTML(formatNum(climate.precipitation[m], "mm", 0))}</td>
    </tr>
  `).join("");
}

// ============================================================================
// SUITABILITY GAUGES & CHECKUP
// ============================================================================

function compareRange(value, min, bestMin, bestMax, max, metricType) {
  const vals = [value, min, bestMin, bestMax, max];
  if (!vals.every(Number.isFinite) || !(min <= bestMin && bestMin <= bestMax && bestMax <= max)) {
    return { level: null, label: i18n.t("statusNoData"), className: "warning" };
  }
  if (value < min) {
    const key = metricType === "temp" ? "statusTooCold" : metricType === "rain" ? "statusTooDry" : "statusTooAcid";
    return { level: 0, label: i18n.t(key), className: "bad" };
  }
  if (value > max) {
    const key = metricType === "temp" ? "statusTooHot" : metricType === "rain" ? "statusTooWet" : "statusTooAlk";
    return { level: 0, label: i18n.t(key), className: "bad" };
  }
  if (value >= bestMin && value <= bestMax) {
    return { level: 2, label: i18n.t("statusGood"), className: "good" };
  }
  return { level: 1, label: i18n.t("statusWarn"), className: "warning" };
}

function compareCrop(crop) {
  const month = $("climateMonth").value || "ANN";
  return {
    temperature: compareRange(climate.temperature[month], crop.tmin, crop.toptmin, crop.toptmax, crop.tmax, "temp"),
    rainfall: compareRange(climate.annualPrecipitation, crop.rmin, crop.roptmin, crop.roptmax, crop.rmax, "rain")
  };
}

function buildGaugeCard({
  icon, title, glossaryKey, valueText, rawValue,
  result, scaleMin, scaleMax,
  tolMin, tolMax, optMin, optMax,
  leftLabel, rightLabel, unit, plainNote = ""
}) {
  const hasRange = [tolMin, tolMax, optMin, optMax].every(Number.isFinite);
  const toPct = v => clamp(((v - scaleMin) / (scaleMax - scaleMin)) * 100, 0, 100);

  let barHtml = "";
  if (Number.isFinite(rawValue)) {
    const pinPct = toPct(rawValue);
    const pinClass = result ? result.className : "neutral";
    let tolBar = "";
    let optBar = "";
    if (hasRange) {
      const tLeft = toPct(tolMin), tRight = toPct(tolMax);
      const oLeft = toPct(optMin), oRight = toPct(optMax);
      tolBar = `<div class="gauge-tolerance" style="left:${tLeft}%;width:${Math.max(2, tRight - tLeft)}%;"></div>`;
      optBar = `<div class="gauge-optimal" style="left:${oLeft}%;width:${Math.max(3, oRight - oLeft)}%;"></div>`;
    }
    barHtml = `
      <div class="gauge-bar-wrap">
        <div class="gauge-track">${tolBar}${optBar}<div class="gauge-pin ${pinClass}" style="left:${pinPct}%;"></div></div>
        <div class="gauge-ends"><span>${escapeHTML(leftLabel)}</span><span>${escapeHTML(rightLabel)}</span></div>
      </div>
    `;
  }

  const chipHtml = result
    ? `<span class="status-chip ${result.className}">${result.level === 2 ? "✓" : result.level === 0 ? "⚠" : "•"} ${escapeHTML(result.label)}</span>`
    : "";

  const detailsHtml = hasRange
    ? `<div class="gauge-details detailed-only">
         <span>${escapeHTML(i18n.t("labelPreferred"))}: <strong>${escapeHTML(rangeText(optMin, optMax, unit))}</strong></span>
         <span>${escapeHTML(i18n.t("labelTolerance"))}: ${escapeHTML(rangeText(tolMin, tolMax, unit))}</span>
       </div>`
    : "";

  return `
    <section class="gauge-card">
      <div class="gauge-head">
        <div class="gauge-title-wrap">
          <span>${icon}</span><span>${escapeHTML(title)}</span>
          ${glossaryKey ? `<button type="button" class="help-chip" data-glossary="${glossaryKey}" aria-label="Explain ${escapeHTML(title)}">?</button>` : ""}
        </div>
      </div>
      <div class="gauge-value-row"><div class="gauge-number">${escapeHTML(valueText)}</div>${chipHtml}</div>
      ${barHtml}
      ${plainNote ? `<p class="gauge-explain">${escapeHTML(plainNote)}</p>` : ""}
      ${detailsHtml}
    </section>
  `;
}

function refreshCheckup() {
  if (selectedCrop) {
    $("selectedCropIcon").textContent = selectedCrop.icon || "🌱";
    $("selectedCropName").textContent = i18n.translateCropName(selectedCrop);
    $("selectedScientific").textContent = selectedCrop.scientific || "";
    $("cropDetailsButton").disabled = false;
  } else {
    $("selectedCropIcon").textContent = "🌱";
    $("selectedCropName").textContent = i18n.t("chooseCropTitle");
    $("selectedScientific").textContent = "";
    $("cropDetailsButton").disabled = true;
  }

  const banner = $("verdictBanner");
  const vIcon = $("verdictIcon");
  const vTitle = $("verdictTitle");
  const vSub = $("verdictSub");
  const panel = $("assessment");
  banner.className = "verdict-banner";

  if (!selectedLocation) {
    vIcon.textContent = "🗺️";
    vTitle.textContent = i18n.t("verdictNeedPlace");
    vSub.textContent = i18n.t("verdictNeedPlaceSub");
    panel.innerHTML = "";
    renderSoilSection();
    renderRecommendations();
    return;
  }

  if (!climate) {
    const failed = !$("retryClimate").hidden;
    vIcon.textContent = failed ? "⚠️" : "⏳";
    vTitle.textContent = i18n.t(failed ? "verdictError" : "verdictLoading");
    vSub.textContent = i18n.t(failed ? "verdictErrorSub" : "verdictLoadingSub");
    if (failed) banner.classList.add("warning");
    panel.innerHTML = "";
    renderSoilSection();
    renderRecommendations();
    return;
  }

  const month = $("climateMonth").value || "ANN";
  const tempVal = climate.temperature[month];
  const rainVal = climate.annualPrecipitation;
  const tempTitle = month === "ANN" ? i18n.t("gaugeTempTitle") : `${i18n.t("gaugeTempTitle")} · ${i18n.getMonthLabel(month)}`;

  if (!selectedCrop) {
    vIcon.textContent = "🌿";
    vTitle.textContent = i18n.t("verdictNeedCrop");
    vSub.textContent = i18n.t("verdictNeedCropSub");
    panel.innerHTML =
      buildGaugeCard({ icon: "🌡️", title: tempTitle, glossaryKey: "temperature", valueText: formatNum(tempVal, "°C", 1), rawValue: tempVal, scaleMin: 0, scaleMax: 45, leftLabel: i18n.t("scaleCold"), rightLabel: i18n.t("scaleHot"), unit: "°C" }) +
      buildGaugeCard({ icon: "🌧️", title: i18n.t("gaugeRainTitle"), glossaryKey: "rainfall", valueText: formatNum(rainVal, "mm", 0), rawValue: rainVal, scaleMin: 0, scaleMax: 3500, leftLabel: i18n.t("scaleDry"), rightLabel: i18n.t("scaleWet"), unit: "mm" });
    renderSoilSection();
    renderRecommendations();
    return;
  }

  const crop = selectedCrop;
  const cropDisplay = i18n.translateCropName(crop);
  const res = compareCrop(crop);
  const levels = [res.temperature.level, res.rainfall.level];

  if (levels.includes(0)) {
    banner.classList.add("bad"); vIcon.textContent = "⚠️";
    vTitle.textContent = i18n.t("verdictBad"); vSub.textContent = i18n.t("verdictBadSub", { crop: cropDisplay });
  } else if (levels.includes(null)) {
    banner.classList.add("warning"); vIcon.textContent = "❓";
    vTitle.textContent = i18n.t("verdictMissing"); vSub.textContent = i18n.t("verdictMissingSub");
  } else if (levels.every(l => l === 2)) {
    banner.classList.add("good"); vIcon.textContent = "✅";
    vTitle.textContent = i18n.t("verdictGood"); vSub.textContent = i18n.t("verdictGoodSub", { crop: cropDisplay });
  } else {
    banner.classList.add("warning"); vIcon.textContent = "🌤️";
    vTitle.textContent = i18n.t("verdictWarn"); vSub.textContent = i18n.t("verdictWarnSub", { crop: cropDisplay });
  }

  panel.innerHTML =
    buildGaugeCard({
      icon: "🌡️", title: tempTitle, glossaryKey: "temperature",
      valueText: formatNum(tempVal, "°C", 1), rawValue: tempVal, result: res.temperature,
      scaleMin: Math.min(0, (crop.tmin ?? 5) - 5), scaleMax: Math.max(45, (crop.tmax ?? 40) + 5),
      tolMin: crop.tmin, tolMax: crop.tmax, optMin: crop.toptmin, optMax: crop.toptmax,
      leftLabel: i18n.t("scaleCold"), rightLabel: i18n.t("scaleHot"), unit: "°C"
    }) +
    buildGaugeCard({
      icon: "🌧️", title: i18n.t("gaugeRainTitle"), glossaryKey: "rainfall",
      valueText: formatNum(rainVal, "mm", 0), rawValue: rainVal, result: res.rainfall,
      scaleMin: 0, scaleMax: Math.max(3000, (crop.rmax ?? 2500) + 400, (rainVal ?? 1500) + 300),
      tolMin: crop.rmin, tolMax: crop.rmax, optMin: crop.roptmin, optMax: crop.roptmax,
      leftLabel: i18n.t("scaleDry"), rightLabel: i18n.t("scaleWet"), unit: "mm"
    });

  renderSoilSection();
  renderRecommendations();
}

function renderSoilSection() {
  const panel = $("soilAssessment");
  if (!panel) return;
  if (soilState === "idle" || !selectedLocation) {
    panel.innerHTML = `<p class="note">${escapeHTML(i18n.t("soilIdle"))}</p>`; return;
  }
  if (soilState === "loading") {
    panel.innerHTML = `<div class="gauge-card"><span class="note">⏳ ${escapeHTML(i18n.t("soilLoading"))}</span></div>`; return;
  }
  if (soilState === "error" || !soilData) {
    panel.innerHTML = `<div class="gauge-card"><span class="note">⚠️ ${escapeHTML(i18n.t("soilError"))}</span></div>`; return;
  }

  const anyData = ["phh2o", "sand", "silt", "clay"].some(k => Number.isFinite(soilData[k]));
  if (!anyData) {
    panel.innerHTML = `<div class="gauge-card"><span class="note">${escapeHTML(i18n.t("soilEmpty"))}</span></div>`; return;
  }

  const ph = soilData.phh2o;
  const phDesc = i18n.describeSoilPh(ph);
  const phResult = Number.isFinite(ph) && selectedCrop
    ? compareRange(ph, selectedCrop.phmin, selectedCrop.phoptmin, selectedCrop.phoptmax, selectedCrop.phmax, "ph")
    : null;

  const phCard = buildGaugeCard({
    icon: "🪨", title: i18n.t("gaugePhTitle"), glossaryKey: "ph",
    valueText: Number.isFinite(ph) ? `pH ${ph.toFixed(1)}` : "—", rawValue: ph, result: phResult,
    scaleMin: 4.0, scaleMax: 9.0,
    tolMin: selectedCrop?.phmin, tolMax: selectedCrop?.phmax,
    optMin: selectedCrop?.phoptmin, optMax: selectedCrop?.phoptmax,
    leftLabel: i18n.t("scaleSour"), rightLabel: i18n.t("scaleSweet"), unit: "",
    plainNote: `${phDesc.label} — ${phDesc.advice}`
  });

  const usdaClass = soilData.usda_texture || classifySoil(soilData.sand, soilData.silt, soilData.clay);
  const feelInfo = i18n.describeSoilTexture(usdaClass);

  const soilFeelCard = `
    <section class="gauge-card">
      <div class="gauge-head">
        <div class="gauge-title-wrap">
          <span>✋</span><span>${escapeHTML(i18n.t("soilFeelTitle"))}</span>
          <button type="button" class="help-chip" data-glossary="texture" aria-label="Explain Soil Texture">?</button>
        </div>
      </div>
      <div class="soil-feel-badge"><span>${feelInfo.icon}</span><span>${escapeHTML(feelInfo.feel)}</span></div>
      <p class="gauge-explain">${escapeHTML(feelInfo.water)}</p>
      <div class="detailed-only">
        <table><tbody>
          <tr><td>Sand</td><td>${escapeHTML(formatNum(soilData.sand, "%", 1))}</td></tr>
          <tr><td>Silt</td><td>${escapeHTML(formatNum(soilData.silt, "%", 1))}</td></tr>
          <tr><td>Clay</td><td>${escapeHTML(formatNum(soilData.clay, "%", 1))}</td></tr>
          <tr><td>USDA Class</td><td><strong>${escapeHTML(usdaClass)}</strong></td></tr>
        </tbody></table>
      </div>
      <p class="note" style="margin:0;">${escapeHTML(i18n.t(i18n.isDetailed() ? "soilDisclaimerDetailed" : "soilDisclaimerSimple"))}</p>
    </section>
  `;
  panel.innerHTML = phCard + soilFeelCard;
}

function renderRecommendations() {
  const container = $("recommendations");
  if (!container) return;
  container.replaceChildren();
  if (!selectedLocation || !climate) {
    container.innerHTML = `<p class="note">${escapeHTML(i18n.t("elseGrowsEmpty"))}</p>`; return;
  }

  const matches = crops
    .map(crop => {
      const r = compareCrop(crop);
      const t = r.temperature.level, rain = r.rainfall.level;
      return { crop, score: t !== null && rain !== null ? t + rain : -1, t, rain };
    })
    .filter(x => x.t > 0 && x.rain > 0)
    .sort((a, b) => b.score - a.score || (STARTER_IDS.has(b.crop.id) - STARTER_IDS.has(a.crop.id)) || a.crop.name.localeCompare(b.crop.name));

  if (!matches.length) {
    container.innerHTML = `<p class="note">${escapeHTML(i18n.t("elseGrowsNone"))}</p>`; return;
  }

  for (const item of matches.slice(0, 24)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "suggestion-card";
    const isPerfect = item.score === 4;
    btn.innerHTML = `
      <div class="suggestion-card-left">
        <span class="ico">${escapeHTML(item.crop.icon || "🌱")}</span>
        <div>
          <strong>${escapeHTML(i18n.translateCropName(item.crop))}</strong>
          <small class="${isPerfect ? "good" : "warning"}">${escapeHTML(i18n.t(isPerfect ? "matchPerfect" : "matchOk"))}</small>
        </div>
      </div><span>➔</span>
    `;
    btn.onclick = () => selectCrop(item.crop, false);
    container.appendChild(btn);
  }
}

// ============================================================================
// CROP PICKER, PROFILE, HOME & ROTATION
// ============================================================================

function selectCrop(crop, goToCheckup = true) {
  selectedCrop = crop;
  recentCrops = [crop.id, ...recentCrops.filter(id => id !== crop.id)].slice(0, 15);
  saveStorage();
  renderHomeStarterChips();
  renderCropLibrary();
  refreshCheckup();
  renderHomeView();

  if (goToCheckup) {
    if (selectedLocation) navigateTo("explorer", isMobileViewport() ? "checkup" : "map");
    else { navigateTo("explorer", "map"); showMapMessage(i18n.t("choosePlaceHint")); }
  }
}

function toggleBookmark(cropId) {
  savedCrops = savedCrops.includes(cropId) ? savedCrops.filter(id => id !== cropId) : [cropId, ...savedCrops];
  saveStorage();
  renderCropLibrary();
}

function matchesCategory(crop, cat) {
  if (cat === "all") return true;
  const c = String(crop.category || "").toLowerCase();
  if (cat === "roots") return c.includes("root") || c.includes("tuber");
  if (cat === "beverages") return c.includes("beverage") || c.includes("spice");
  return c.includes(cat);
}

function renderCropLibrary() {
  const list = $("cropList");
  if (!list) return;
  const q = ($("cropSearch").value || "").trim().toLowerCase();

  let filtered = crops;
  if (activeCropTab === "saved") filtered = crops.filter(c => savedCrops.includes(c.id));
  else if (activeCropTab === "recent") filtered = recentCrops.map(id => crops.find(c => c.id === id)).filter(Boolean);

  filtered = filtered.filter(c => matchesCategory(c, activeCropCat));
  if (q) {
    filtered = filtered.filter(c => {
      const thName = i18n.translateCropName(c).toLowerCase();
      return c.name.toLowerCase().includes(q) || thName.includes(q) || c.scientific.toLowerCase().includes(q) || String(c.aliases || "").toLowerCase().includes(q);
    });
  }

  list.replaceChildren();
  if (!filtered.length) {
    list.innerHTML = `<p class="note">${escapeHTML(i18n.t("noCropsMatch"))}</p>`; return;
  }

  const frag = document.createDocumentFragment();
  for (const crop of filtered.slice(0, 120)) {
    const isSaved = savedCrops.includes(crop.id);
    const tile = document.createElement("div");
    tile.className = `crop-tile${selectedCrop?.id === crop.id ? " selected" : ""}`;

    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "crop-tile-main";
    mainBtn.innerHTML = `
      <span class="crop-tile-icon">${escapeHTML(crop.icon || "🌱")}</span>
      <span class="crop-tile-text">
        <strong>${escapeHTML(i18n.translateCropName(crop))}</strong>
        <small class="detailed-only">${escapeHTML(crop.scientific)}</small>
      </span>
    `;
    mainBtn.onclick = () => selectCrop(crop, true);

    const starBtn = document.createElement("button");
    starBtn.type = "button";
    starBtn.className = "bookmark-btn";
    starBtn.textContent = isSaved ? "★" : "☆";
    starBtn.onclick = () => toggleBookmark(crop.id);

    tile.append(mainBtn, starBtn);
    frag.appendChild(tile);
  }
  list.appendChild(frag);
}

async function openCropProfile(crop) {
  if (!crop) return;
  $("profileName").textContent = `${crop.icon || "🌱"} ${i18n.translateCropName(crop)}`;
  $("profileScientific").textContent = crop.scientific || "";
  $("profileIcon").textContent = crop.icon || "🌱";
  $("profileIcon").hidden = false;
  $("profilePhoto").hidden = true;
  $("photoCredit").textContent = "";

  $("profileContent").innerHTML = `
    <h3>${escapeHTML(i18n.t("profileGrowGuide"))}</h3>
    <div class="requirements-grid">
      <div class="requirement-box"><span>🌡️ ${escapeHTML(i18n.t("profileTemp"))}</span><strong>${escapeHTML(rangeText(crop.toptmin, crop.toptmax, "°C"))}</strong></div>
      <div class="requirement-box"><span>🌧️ ${escapeHTML(i18n.t("profileRain"))}</span><strong>${escapeHTML(rangeText(crop.roptmin, crop.roptmax, "mm"))}</strong></div>
      <div class="requirement-box"><span>🪨 ${escapeHTML(i18n.t("profilePh"))}</span><strong>${escapeHTML(rangeText(crop.phoptmin, crop.phoptmax))}</strong></div>
      <div class="requirement-box"><span>⏱️ ${escapeHTML(i18n.t("profileSeason"))}</span><strong>${escapeHTML(rangeText(crop.gmin, crop.gmax, i18n.t("daysUnit")))}</strong></div>
      <div class="requirement-box"><span>🌱 ${escapeHTML(i18n.t("profileFamily"))}</span><strong>${escapeHTML(crop.family || "—")}</strong></div>
      <div class="requirement-box"><span>✋ ${escapeHTML(i18n.t("profileSoil"))}</span><strong>${escapeHTML(crop.texture || "—")}</strong></div>
    </div>
  `;
  $("cropDialog").showModal();

  const version = ++photoVersion;
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(crop.scientific)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (version !== photoVersion || !data?.thumbnail?.source) return;
    $("profilePhoto").src = data.thumbnail.source;
    $("profilePhoto").alt = crop.name;
    $("profilePhoto").hidden = false;
    $("profileIcon").hidden = true;
    $("photoCredit").textContent = "Wikimedia Commons / Wikipedia";
  } catch {}
}

function renderHomeStarterChips() {
  const wrap = $("homeStarterChips");
  if (!wrap) return;
  wrap.replaceChildren();
  for (const crop of crops.filter(c => STARTER_IDS.has(c.id))) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `crop-chip${selectedCrop?.id === crop.id ? " selected" : ""}`;
    btn.textContent = `${crop.icon} ${i18n.translateCropName(crop)}`;
    btn.onclick = () => selectCrop(crop, true);
    wrap.appendChild(btn);
  }
}

function renderHomeView() {
  renderHomeStarterChips();
  const strip = $("homeActiveStrip");
  if (selectedLocation || selectedCrop) {
    strip.hidden = false;
    $("homeActiveIcon").textContent = selectedCrop?.icon || "📍";
    $("homeActiveTitle").textContent = selectedLocation ? selectedLocation.name : i18n.t("choosePlaceTitle");
    $("homeActiveSub").textContent = selectedCrop ? `${selectedCrop.icon} ${i18n.translateCropName(selectedCrop)}` : i18n.t("chooseCropTitle");
  } else {
    strip.hidden = true;
  }
}

function renderRotationHeader() {
  if (selectedLocation) {
    $("rotationLocationTitle").textContent = selectedLocation.name;
    $("rotationLocationSub").textContent = climate
      ? `🌡️ ${formatNum(climate.temperature.ANN, "°C", 1)} · 🌧️ ${formatNum(climate.annualPrecipitation, "mm", 0)}`
      : i18n.t("verdictLoading");
  } else {
    $("rotationLocationTitle").textContent = i18n.t("choosePlaceTitle");
    $("rotationLocationSub").textContent = i18n.t("rotateNeedPlace");
  }
}

function renderPreviousCropPicker() {
  const tagsBox = $("previousCropTags");
  const matchesBox = $("previousCropMatches");
  if (!tagsBox || !matchesBox) return;

  tagsBox.replaceChildren();
  for (const id of selectedPreviousCropIds) {
    const crop = crops.find(c => c.id === id);
    if (!crop) continue;
    const tag = document.createElement("button");
    tag.type = "button";
    tag.className = "crop-tag";
    tag.textContent = `${crop.icon} ${i18n.translateCropName(crop)} ✕`;
    tag.onclick = () => { selectedPreviousCropIds.delete(id); renderPreviousCropPicker(); };
    tagsBox.appendChild(tag);
  }

  const q = ($("previousCropSearch").value || "").trim().toLowerCase();
  matchesBox.replaceChildren();
  const pool = !q
    ? crops.filter(c => STARTER_IDS.has(c.id) && !selectedPreviousCropIds.has(c.id))
    : crops.filter(c => !selectedPreviousCropIds.has(c.id)).filter(c => {
        const th = i18n.translateCropName(c).toLowerCase();
        return c.name.toLowerCase().includes(q) || th.includes(q) || c.scientific.toLowerCase().includes(q);
      }).slice(0, 15);

  for (const c of pool) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "suggestion-card";
    btn.innerHTML = `<div class="suggestion-card-left"><span class="ico">${c.icon}</span><strong>${escapeHTML(i18n.translateCropName(c))}</strong></div><span>+</span>`;
    btn.onclick = () => {
      selectedPreviousCropIds.add(c.id);
      $("previousCropSearch").value = "";
      renderPreviousCropPicker();
    };
    matchesBox.appendChild(btn);
  }
}

function runRotationComparison() {
  const resultsBox = $("rotationResults");
  resultsBox.replaceChildren();
  if (!selectedLocation) {
    resultsBox.innerHTML = `<div class="verdict-banner warning"><span class="verdict-icon">📍</span><div class="verdict-body"><strong>${escapeHTML(i18n.t("rotateNeedPlace"))}</strong></div></div>`; return;
  }
  if (!climate) {
    resultsBox.innerHTML = `<div class="verdict-banner"><span class="verdict-icon">⏳</span><div class="verdict-body"><strong>${escapeHTML(i18n.t("verdictLoading"))}</strong></div></div>`; return;
  }

  const month = $("plantingMonth").value || "ANN";
  const tempVal = climate.temperature[month];
  const rainVal = climate.annualPrecipitation;
  const phVal = soilState === "loaded" && Number.isFinite(soilData?.phh2o) ? soilData.phh2o : null;
  const prevFamilies = new Set(crops.filter(c => selectedPreviousCropIds.has(c.id)).map(c => String(c.family || "").trim().toLowerCase()).filter(Boolean));

  const candidates = [];
  for (const crop of crops) {
    if (selectedPreviousCropIds.has(crop.id)) continue;
    const tRes = compareRange(tempVal, crop.tmin, crop.toptmin, crop.toptmax, crop.tmax, "temp");
    const rRes = compareRange(rainVal, crop.rmin, crop.roptmin, crop.roptmax, crop.rmax, "rain");
    if (!tRes.level || !rRes.level) continue;
    if (phVal !== null) {
      const phRes = compareRange(phVal, crop.phmin, crop.phoptmin, crop.phoptmax, crop.phmax, "ph");
      if (phRes.level === 0) continue;
    }
    const fam = String(crop.family || "").trim().toLowerCase();
    const sameFamily = Boolean(fam && prevFamilies.has(fam));
    let score = tRes.level + rRes.level + (sameFamily ? -2 : 1);
    if (rotationGoal === "soil" && fam === "fabaceae") score += 2;
    candidates.push({ crop, tRes, rRes, sameFamily, hasPrev: prevFamilies.size > 0, score });
  }

  candidates.sort((a, b) => b.score - a.score || (STARTER_IDS.has(b.crop.id) - STARTER_IDS.has(a.crop.id)) || a.crop.name.localeCompare(b.crop.name));
  lastRotationCandidates = candidates;

  if (!candidates.length) {
    resultsBox.innerHTML = `<p class="note">${escapeHTML(i18n.t("elseGrowsNone"))}</p>`; return;
  }

  const header = document.createElement("div");
  header.className = "section-header";
  header.innerHTML = `
    <h3>🌱 ${candidates.length} ${i18n.getLang() === "th" ? "พืชที่เหมาะปลูกต่อ" : "Matching Next Crops"}</h3>
    <button type="button" class="help-chip" data-glossary="family" title="Why plant family matters">?</button>
  `;
  resultsBox.appendChild(header);

  for (const item of candidates.slice(0, 35)) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "rotation-card";
    const isPerfect = item.tRes.level === 2 && item.rRes.level === 2;
    const familyBadge = item.hasPrev
      ? item.sameFamily
        ? `<span class="status-chip bad">${escapeHTML(i18n.t("rotateSameFamily"))}</span>`
        : `<span class="status-chip good">${escapeHTML(i18n.t("rotateSafeFamily"))}</span>`
      : "";
    card.innerHTML = `
      <div class="rotation-card-top">
        <strong>${escapeHTML(item.crop.icon || "🌱")} ${escapeHTML(i18n.translateCropName(item.crop))}</strong>
        <span class="status-chip ${isPerfect ? "good" : "warning"}">${escapeHTML(i18n.t(isPerfect ? "matchPerfect" : "matchOk"))}</span>
      </div>
      <div class="rotation-badges">${familyBadge}</div>
    `;
    card.onclick = () => selectCrop(item.crop, true);
    resultsBox.appendChild(card);
  }
}

function updateMonthDropdownLabels() {
  const cm = $("climateMonth");
  if (cm) Array.from(cm.options).forEach(opt => { opt.textContent = i18n.getMonthLabel(opt.value); });
  const pm = $("plantingMonth");
  if (pm) Array.from(pm.options).forEach(opt => { opt.textContent = opt.value ? i18n.getMonthLabel(opt.value) : i18n.t("rotateMonthAny"); });
}

function rerenderAllDynamicUI() {
  updateMonthDropdownLabels();
  renderHomeView();
  renderCropLibrary();
  refreshCheckup();
  renderMonthlyTable();
  renderRotationHeader();
  renderPreviousCropPicker();
  if (lastRotationCandidates.length && activeView === "rotation") runRotationComparison();
}

function bindEvents() {
  document.querySelectorAll("[data-set-lang]").forEach(btn => { btn.onclick = () => i18n.setLang(btn.getAttribute("data-set-lang")); });
  document.querySelectorAll("[data-set-vocab]").forEach(btn => { btn.onclick = () => i18n.setVocabMode(btn.getAttribute("data-set-vocab")); });
  i18n.onChange(rerenderAllDynamicUI);

  $("brandHomeBtn").onclick = () => navigateTo("home");
  document.querySelectorAll(".header-nav button[data-view]").forEach(btn => { btn.onclick = () => navigateTo(btn.dataset.view); });
  document.querySelectorAll("#mobileBottomNav button[data-mobile-tab]").forEach(btn => {
    btn.onclick = () => {
      const tab = btn.dataset.mobileTab;
      if (tab === "home") navigateTo("home");
      else if (tab === "crops") navigateTo("crops");
      else if (tab === "map") navigateTo("explorer", "map");
      else if (tab === "checkup") navigateTo("explorer", "checkup");
    };
  });

  $("mobileMenuBtn").onclick = () => {
    const open = $("mobileNavDrawer").hidden;
    $("mobileNavDrawer").hidden = !open;
    $("mobileMenuBtn").setAttribute("aria-expanded", String(open));
  };
  $("mobDrawerRotationBtn").onclick = () => navigateTo("rotation");

  $("homeGpsBtn").onclick = useMyLocation;
  $("homePickMapBtn").onclick = () => navigateTo("explorer", "map");
  $("homeResumeCheckupBtn").onclick = () => navigateTo("explorer", isMobileViewport() ? "checkup" : "map");
  $("cardLandMapBtn").onclick = () => navigateTo("explorer", "map");
  $("cardBrowseCropsBtn").onclick = () => navigateTo("crops");
  $("cardStartRotationBtn").onclick = () => navigateTo("rotation");
  $("homeAllCropsLink").onclick = () => navigateTo("crops");

  $("mapGpsBtn").onclick = useMyLocation;
  $("checkupGpsBtn").onclick = useMyLocation;
  $("mobileCheckupPill").onclick = () => navigateTo("explorer", "checkup");

  $("locationSearch").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => searchLocations($("locationSearch").value), 350);
  });
  document.addEventListener("click", e => { if (!e.target.closest(".search-wrap")) closeSearch(); });

  $("homeButton").onclick = () => viewer && window.Cesium && viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(100.5, 15.2, 6500000), duration: 1.0 });
  $("zoomInButton").onclick = () => viewer && viewer.camera.zoomIn(viewer.camera.positionCartographic.height * 0.45);
  $("zoomOutButton").onclick = () => viewer && viewer.camera.zoomOut(viewer.camera.positionCartographic.height * 0.65);
  $("terrainButton").onclick = async () => {
    if (!viewer || !window.Cesium) return;
    terrainEnabled = !terrainEnabled;
    $("terrainButton").classList.toggle("active", terrainEnabled);
    try {
      viewer.terrainProvider = terrainEnabled
        ? await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl("https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer")
        : new Cesium.EllipsoidTerrainProvider();
    } catch {
      terrainEnabled = false;
      $("terrainButton").classList.remove("active");
    }
  };

  $("changeCropBtn").onclick = () => navigateTo("crops");
  $("climateMonth").onchange = () => refreshCheckup();
  $("retryClimate").onclick = () => selectedLocation && loadClimate(selectedLocation);
  $("retrySoil").onclick = () => selectedLocation && loadSoil(selectedLocation);
  $("cropDetailsButton").onclick = () => openCropProfile(selectedCrop);
  $("openRotationBtn").onclick = () => navigateTo("rotation");

  $("cropSearch").addEventListener("input", renderCropLibrary);
  $("cropTabPills").querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => {
      activeCropTab = btn.dataset.tab;
      $("cropTabPills").querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b === btn));
      renderCropLibrary();
    };
  });
  $("cropCatPills").querySelectorAll("[data-cat]").forEach(btn => {
    btn.onclick = () => {
      activeCropCat = btn.dataset.cat;
      $("cropCatPills").querySelectorAll("[data-cat]").forEach(b => b.classList.toggle("active", b === btn));
      renderCropLibrary();
    };
  });

  $("rotationPickLandBtn").onclick = () => navigateTo("explorer", "map");
  $("previousCropSearch").addEventListener("input", renderPreviousCropPicker);
  $("waterPills").querySelectorAll("[data-water]").forEach(btn => {
    btn.onclick = () => {
      rotationWater = btn.dataset.water;
      $("waterPills").querySelectorAll("[data-water]").forEach(b => b.classList.toggle("active", b === btn));
    };
  });
  $("goalPills").querySelectorAll("[data-goal]").forEach(btn => {
    btn.onclick = () => {
      rotationGoal = btn.dataset.goal;
      $("goalPills").querySelectorAll("[data-goal]").forEach(b => b.classList.toggle("active", b === btn));
    };
  });
  $("compareRotation").onclick = runRotationComparison;
}

function init() {
  i18n.applyStaticTranslations(document);
  updateMonthDropdownLabels();
  bindEvents();
  renderHomeView();
  renderCropLibrary();
  initializeGlobe();
  loadCatalog();
}

init();
