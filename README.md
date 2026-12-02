# Crop Atlas

**Crop Atlas** is a farmer-first, mobile-friendly 3D spatial agronomic decision-support web application for checking local weather, surface soil estimates, and crop suitability — designed to be effortless for farmers across different languages and levels of agricultural vocabulary.

---

## Repository Structure

```text
.
├── crop-atlas.html             # Single-File Self-Contained Edition (All CSS/JS inlined)
├── src/                        # Production Web App (Database-Connected Edition)
│   ├── index.html              # Farmer-First UI (Home, Land & Checkup, Crops, Plant Next, Admin)
│   ├── styles.css              # Dark botanical design system, visual gauges & mobile-first CSS
│   ├── i18n.js                 # Dual-axis Language (EN / ไทย) & Vocabulary (Simple / Detailed) engine
│   ├── app.js                  # 3D Globe, GPS, gauges, rotation wizard, autosave & CSV exports
│   └── db-client.js            # Database SDK, salted SHA-256 auth & offline sync queue
├── standalone/                 # Standalone Zero-Backend Edition (No Users / No Database)
│   ├── index.html              # Pure client-side Farmer-First UI (Desktop + Mobile)
│   ├── styles.css              # Shared farmer-first stylesheet
│   ├── i18n.js                 # Shared EN / ไทย + Simple / Detailed engine
│   ├── app.js                  # Direct browser queries to EcoCrop, NASA POWER & SoilGrids
│   └── README.txt              # Quick-start instructions for the standalone edition
├── apps_script/                # Central Database Backend (Google Apps Script + Google Sheets)
│   ├── Code.gs                 # 11-table database router, hybrid server fetcher & salted SHA-256 auth
│   └── SETUP.md                # Backend deployment and configuration guide
├── docs/                       # Documentation
│   └── admin-developer-guide.md # Complete Administrator & Developer Reference
└── README.md
```

---

## Getting Started

### Option 1: Open the Single-File Edition (`crop-atlas.html`)
Zero build step and zero local file dependencies — open **`crop-atlas.html`** directly in any browser or deploy it as a single static HTML file.

### Option 2: Run the Full Production App (`src/`)
Includes the **Guided Farm-First Home**, **Real-Time Database Autosave**, **Saved Fields & Lab Soil Overrides**, **Planting History Logs**, **CSV Exports**, **User / Guest Mode**, and **Admin Console**.

```bash
cd src
python3 -m http.server 8000
```
Open **`http://localhost:8000`** in your browser.

### Option 3: Run the Standalone Edition (`standalone/`)
Runs 100% in the browser with **no user accounts, no login system, and no external database**. Bookmarks (`Saved` and `Recent` crops) and language/vocabulary preferences are stored locally in browser `localStorage`.

```bash
cd standalone
python3 -m http.server 8000
```
Open **`http://localhost:8000`** in your browser.

---

## Key Features

- **Dual-Axis Language (`EN` / `ไทย`) & Vocabulary Mode (`🌾 Simple` / `🔬 Detailed`):**
  - **Simple Mode (Default):** Plain everyday language (*"Great fit!"*, *"Slightly Sour Soil"*, *"Rich & Holds Water"*), hides scientific jargon, and includes **`?` tap-to-explain glossary** popovers for temperature, yearly rain, soil pH, soil feel, and plant families.
  - **Detailed Mode:** Reveals scientific names, exact optimal vs. tolerance bounds, Sand/Silt/Clay % breakdown, USDA Soil Texture Class, monthly climate tables, Lab Soil Overrides, and CSV exports.
- **Guided Farm-First Home & 1-Tap GPS:**
  - Opens to 3 clear action cards (**Check My Land**, **Pick a Crop**, **What to Plant Next?**), popular starter crop chips, saved fields, and a **"Use My GPS Location"** button for farmers standing in their field.
- **Visual Suitability Gauges:**
  - Color-coded horizontal range bars for **Temperature**, **Yearly Rain**, and **Soil Acidity (pH)** showing each crop's optimal green zone, tolerance span, and a marker pin for the farm's actual conditions.
- **Interactive 3D Earth Globe (`CesiumJS`) & Location Search (`Photon OSM` / `Open-Meteo`):**
  - Tap anywhere on Earth, search by village/town, or use GPS with optional 3D terrain elevation.
- **FAO EcoCrop Catalog (2,000+ Plant Records):**
  - Instant startup with 8 starter crops (Rice, Maize, Cassava, Soybean, Potato, Arabica Coffee, Wheat, Sunflower) seamlessly upgraded by the FAO EcoCrop catalog, with visual category filter chips.
- **Multi-Source Spatial Screening:**
  - **Climate (`NASA POWER`):** Monthly and annual temperature (`T2M`, °C) and precipitation (`PRECTOTCORR`, mm).
  - **Surface Soil (`ISRIC SoilGrids` 0–5 cm):** Soil pH in water, sand/silt/clay %, plain-language **Soil Feel**, and **USDA Soil Texture Class**.
- **Step-by-Step Next-Crop Rotation Wizard:**
  - Screens candidate crops against local climate and soil pH using touchable water-source and goal pills while flagging same-family pest/disease cautions.
- **Mobile-First Responsive Design (`<= 860px`):**
  - 44px+ touch targets, sticky 4-tab bottom navigation (**Home**, **Map**, **Crops**, **Checkup**), floating checkup jump pill on the map, and safe-area-inset support.

---

## Documentation

- **Administrator & Developer Guide:** See [`docs/admin-developer-guide.md`](docs/admin-developer-guide.md) for the database schema, salted SHA-256 authentication architecture, role provisioning, i18n/vocabulary architecture, autosave lifecycle, and CSV export specifications.
- **Backend Setup Guide:** See [`apps_script/SETUP.md`](apps_script/SETUP.md) for deploying or updating `apps_script/Code.gs`.
