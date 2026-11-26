# 🌿 EcoPulse · Bengaluru — Smart Environmental Monitoring Dashboard for Sustainable Communities

> **An integrated, real-time urban environmental intelligence platform for Bengaluru, India (`12.9716° N, 77.5946° E`), unifying Air Quality, Acoustic Noise, Clean Energy & Carbon, and Smart Waste Management into actionable sustainability decisions.**

---

## 📖 Project Overview & Problem Statement

Rapid urbanization in metropolitan hubs like **Bengaluru** creates fragmented environmental challenges: vehicular particulate pollution, construction and traffic noise, peak electricity grid strain, and overflowing municipal waste. Historically, these datasets live in isolated silos across different agencies (**KSPCB**, **CPCB**, **BESCOM**, and **BBMP**), making it difficult for city planners and citizens to see the holistic health of a neighborhood or model the impact of green policies.

**EcoPulse** solves this by aggregating live atmospheric telemetry, acoustic compliance feeds, renewable microgrid analytics, and smart waste sensor data into a **single, minimalist, multi-page web platform**. It translates raw sensor streams into a clear **Community Sustainability Score (0–100)**, provides ward-level geospatial intelligence, and empowers decision-makers with an interactive **"What-If" Policy Simulator** aligned with **UN Sustainable Development Goals (SDG 11, SDG 12, SDG 13)** and Engineering Program Outcomes (**PO1–PO5, PO10**).

---

## ✨ Presentation Feature Breakdown

### 1. Editorial Overview & Citywide Pulse (`#/`)
* **At-a-Glance Sustainability Index:** Displays Bengaluru's real-time composite score (0–100) with grade classification (`A+` to `F`) and weighted sub-scores across all four domains.
* **Domain Bento Showcase:** Clean, uncluttered entry cards (`01`–`04`) highlighting live headline metrics for Air, Noise, Energy, and Waste with one-click navigation to dedicated deep-dive pages.
* **Bengaluru Ward Directory:** Live summary cards for five representative urban zones—**Indiranagar**, **Koramangala**, **Whitefield IT Corridor**, **Peenya Industrial Area**, and **Cubbon Park & Lalbagh Belt**—allowing instant drill-down into any ward.

### 2. Interactive Bengaluru Geospatial Map (`#/map`)
* **Earthly-Inspired Spatial Command View:** Pairs a clean ward summary panel (circular tick-mark radial dials, hourly lollipop trend chart, and mini sparklines) with a full-height interactive **Leaflet GIS map** centered on Bengaluru.
* **Four Visualization Modes:** Switch seamlessly between **Radial** (translucent gradient zones with solid score badges), **Color** (filled ward overlays), **Circles** (proportional rings), and **Dots** (individual hardware sensors and smart bin locations).
* **Interactive Ward Popups:** Clicking any ward marker reveals live AQI, $\text{PM}_{2.5}$, ambient $\text{dB}$, solar generation %, and waste diversion metrics.

### 3. Domain-Specific Analytics Pages
* **Air Quality & Microclimate (`#/air`):**
  * Tracks **AQI**, **$\text{PM}_{2.5}$**, **$\text{PM}_{10}$**, **$\text{NO}_2$**, **$\text{O}_3$**, **$\text{CO}_2$**, temperature, humidity, and wind velocity.
  * Compares live pollutant concentrations directly against **WHO 24-hour safety guidelines** and visualizes **24h / 7d / 30d** historical trajectories.
* **Acoustic & Noise Monitoring (`#/noise`):**
  * Monitors continuous equivalent sound levels ($L_{\text{eq}}$) and peak surges ($L_{\text{max}}$) in $\text{dB}(A)$.
  * Evaluates compliance against **CPCB India** statutory Day and Night thresholds across residential, commercial, industrial, and silence/park zones.
* **BESCOM Grid & Solar Microgrid (`#/energy`):**
  * Contrasts utility grid demand against local rooftop solar PV generation (calculated from live Bengaluru solar irradiance in $\text{W/m}^2$).
  * Tracks grid carbon intensity ($\text{gCO}_2/\text{kWh}$), peak demand hours, and hourly carbon footprint ($\text{kg CO}_2\text{e}$).
* **BBMP Smart Waste Management (`#/waste`):**
  * Tracks ultrasonic fill-level percentages across smart bins, flagging overflow hazards ($\ge 80\%$) for priority dispatch.
  * Visualizes source segregation streams (**Wet/Organic**, **Dry Recyclables**, **Hazardous**, **General**) and electric collection fleet efficiency.

### 4. Decision-Support, Policy Simulation & Reporting
* **"What-If" Policy Scenario Simulator (`#/simulator`):**
  * Interactive sliders let municipal planners test four policy levers: **Rooftop Solar PV Expansion (+0–50%)**, **BBMP Source Segregation (+0–35%)**, **EV Fleet & Namma Metro Shift (+0–40%)**, and **Smart Building Retrofits (+0–30%)**.
  * Instantly projects the new **Sustainability Score**, daily $\text{CO}_2\text{e}$ reduction, monthly landfill waste diverted (in metric tons), noise reduction ($\text{-dB}$), $\text{PM}_{2.5}$ drop, and UN SDG target gains, alongside presets like **Net-Zero 2030**.
* **UN SDGs & Academic Outcomes (`#/sdgs`):**
  * Tracks live progress toward **SDG 11 (Sustainable Cities)**, **SDG 12 (Responsible Consumption)**, and **SDG 13 (Climate Action)**, paired with an attainment matrix for **PO1–PO5 and PO10**.
* **Real-Time Alerts & Audit Export (`#/alerts` & Report Modal):**
  * Automated anomaly detection flags particulate spikes, noise breaches, and overflowing bins with one-click resolution.
  * Generates downloadable **Raw Telemetry CSV** files and formatted **Executive PDF Audit Reports** for municipal stakeholders.

---

## 🎯 Target Users & Real-World Impact

| Stakeholder | How They Use EcoPulse |
| :--- | :--- |
| **Urban Planners & BBMP Officials** | Identify pollution hotspots across wards, optimize EV waste collection routes, and model Net-Zero 2030 policy ROI before funding rollouts. |
| **Environmental Agencies (KSPCB / CPCB)** | Monitor continuous Day/Night acoustic compliance and particulate surges across industrial and commercial corridors. |
| **Citizens & Community Groups** | Check hyper-local ward air quality, noise comfort, and sustainability scores in an accessible, transparent interface. |
| **Academic & Research Teams** | Export time-series CSV datasets and ingest custom ESP32/LoRaWAN IoT sensor payloads via the REST webhook. |

---

## 📍 Monitored Bengaluru Wards

| Ward ID | Neighborhood / Ward | Code | Classification | Coordinates | CPCB Noise Limits (Day / Night) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `zone-1` | **Indiranagar** | `BLR-IND` | Residential | `12.9784° N, 77.6408° E` | 55 dB / 45 dB |
| `zone-2` | **Koramangala** | `BLR-KRM` | Mixed Urban | `12.9352° N, 77.6245° E` | 60 dB / 50 dB |
| `zone-3` | **Whitefield IT Corridor** | `BLR-WFD` | Commercial | `12.9698° N, 77.7500° E` | 65 dB / 55 dB |
| `zone-4` | **Peenya Industrial Area** | `BLR-PNY` | Industrial | `13.0285° N, 77.5197° E` | 75 dB / 70 dB |
| `zone-5` | **Cubbon Park & Lalbagh Belt** | `BLR-CBP` | Green / Silence | `12.9763° N, 77.5929° E` | 50 dB / 40 dB |

---

## 🌐 Real Live Data vs. Simulated Feeds

EcoPulse prioritizes **real, live Bengaluru data** wherever open APIs exist and transparently labels data sources (`LIVE_API`, `SIMULATED`, `IOT_WEBHOOK`):

| Environmental Domain | Live Data Source | Fallback / Simulation Strategy |
| :--- | :--- | :--- |
| **Air Quality (Per Ward)** | **Open-Meteo Air Quality API** (Free, no key) + **WAQI API** (optional `WAQI_TOKEN` for KSPCB/CPCB ground stations) + **Real 7-day history (`past_days=7`)** | Diurnal rush-hour particulate model if offline |
| **Weather & Solar Irradiance** | **Open-Meteo Forecast API** (Free, no key) — live `temperature_2m`, `humidity`, `wind_speed`, and `shortwave_radiation` ($\text{W/m}^2$) | Diurnal Bengaluru microclimate model if offline |
| **Energy & Carbon (`IN-SO`)** | **Electricity Maps API** (optional `ELECTRICITYMAPS_API_KEY`) + **Live Open-Meteo Solar Irradiance** physics model | Karnataka CEA Southern Grid baseline + solar curve |
| **Noise & BBMP Smart Bins** | **IoT Edge Webhook** (`POST /api/v1/telemetry/ingest`) for ESP32 / LoRaWAN hardware | Diurnal traffic & bin-fill simulation until edge sensors are connected |

*All external API responses are cached in memory for 10 minutes (`CACHE_TTL_MS=600000`) to respect rate limits.*

---

## 🏛️ System Architecture

```
                             +----------------------------------------+
                             |       External Environmental APIs      |
                             |  - Open-Meteo Weather & Solar (Free)   |
                             |  - Open-Meteo Air Quality + 7d (Free)  |
                             |  - WAQI API (KSPCB/CPCB Stations)      |
                             |  - Electricity Maps (IN-SO Grid)       |
                             +-------------------+--------------------+
                                                 |
                                       (10-min In-Memory Cache)
                                                 |
+------------------------------+                 v
|   Edge IoT Devices / Nodes   |  HTTP POST   +---------------------------------------+
|  - ESP32 Optical Particle    | -----------> |          Express.js Backend           |
|  - Precision Decibel SLM     |   /ingest    |  - Node 22 native SQLite (WAL mode)   |
|  - Ultrasonic Smart Bins     |              |  - Real-Time Telemetry & Simulator    |
|  - Smart Power Sub-Meters    |              |  - Sustainability Score & What-If API |
+------------------------------+              +-------------------+-------------------+
                                                                  |
                                       Server-Sent Events (SSE)   |  REST APIs
                                       telemetry_tick / alerts    |  /zones, /sustainability
                                                                  v
                                              +---------------------------------------+
                                              |       React + Vite Frontend (TS)      |
                                              |  - Multi-Page Hash Router (#/...)     |
                                              |  - Leaflet GIS Map (4 Viz Modes)      |
                                              |  - TickGauge, Lollipop & Recharts     |
                                              |  - Policy Simulator, SDG & PDF Export |
                                              +---------------------------------------+
```

---

## 📐 Mathematical Formulation of the Sustainability Index (0–100)

The overall **Community Sustainability Score ($S$)** is computed using a weighted multi-attribute utility function:

$$S = 0.30 \cdot I_{\text{air}} + 0.20 \cdot I_{\text{noise}} + 0.25 \cdot I_{\text{energy}} + 0.25 \cdot I_{\text{waste}}$$

* **$I_{\text{air}}$ (30%):** Piecewise linear scaling across US EPA / WHO AQI breakpoints ($100 \to 10$).
* **$I_{\text{noise}}$ (20%):** $\max(15, \min(100, 100 - (\text{Excess dB above CPCB limit} \times 4.5)))$.
* **$I_{\text{energy}}$ (25%):** $0.60 \cdot R_{\%} + 0.40 \cdot \max(0, \min(100, 100 - (\text{gCO}_2/\text{kWh} / 4.5)))$.
* **$I_{\text{waste}}$ (25%):** $0.70 \cdot \text{Diversion}_{\%} + 0.30 \cdot (100 - \text{MeanBinFill}_{\%})$.

---

## ⚡ Edge IoT Webhook Ingestion (`POST /api/v1/telemetry/ingest`)

Connect physical hardware (ESP32, Raspberry Pi, LoRaWAN gateways) directly to the live SSE pipeline:

```json
{
  "zoneId": "zone-1",
  "sensorId": "sensor-esp32-indiranagar-01",
  "domain": "noise",
  "battery": 94,
  "metrics": {
    "avgDb": 53.4,
    "peakDb": 62.1,
    "limitDb": 55.0,
    "isNight": false,
    "status": "compliant"
  }
}
```

---

## 🚀 Quick Start & Local Setup

### Prerequisites
* **Node.js** v22+ (uses built-in `node:sqlite`)
* **npm** v9+

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment (Optional)
```bash
cp backend/.env.example backend/.env
```
*(Leave `WAQI_TOKEN` and `ELECTRICITYMAPS_API_KEY` blank to use free live Open-Meteo Bengaluru feeds + hybrid simulation automatically.)*

### 3. Run Backend & Frontend

**Terminal 1 — Backend API & Telemetry Engine (`http://localhost:5001`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend Web App (`http://localhost:3000`):**
```bash
cd frontend
npm run dev
```

### 4. Production Build Verification
```bash
npm run build
```

---

## 📁 Project Structure

```
evsproject/
├── backend/
│   ├── src/
│   │   ├── config.ts                    # Environment & cache configuration
│   │   ├── server.ts                    # Express server, SSE stream & routes
│   │   ├── sse.ts                       # Server-Sent Events broadcast manager
│   │   ├── database/
│   │   │   ├── schema.sql               # SQLite DDL (zones, sensors, telemetry, bins, alerts)
│   │   │   ├── db.ts                    # Node 22 native node:sqlite (WAL mode)
│   │   │   └── seed.ts                  # Bengaluru 5-ward seed & baseline history
│   │   ├── services/
│   │   │   ├── externalApis.ts          # Open-Meteo (AQ, Weather, 7d), WAQI & ElectricityMaps
│   │   │   ├── simulator.ts             # Per-ward live sync, solar physics & alert engine
│   │   │   └── sustainability.ts        # Weighted 0–100 index & What-If scenario model
│   │   └── routes/
│   │       ├── zones.ts                 # GET /api/v1/zones
│   │       ├── telemetry.ts             # GET /latest, /history & POST /ingest
│   │       ├── sustainability.ts        # GET /sustainability & POST /what-if
│   │       ├── alerts.ts                # GET /alerts & POST /:id/resolve
│   │       └── export.ts                # GET /export/csv & GET /export/report
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LandingPage.tsx          # Editorial landing page & ward directory
│   │   │   ├── TickGauge.tsx            # Circular tick-mark radial dial
│   │   │   ├── LollipopChart.tsx        # Hourly stem + spline trend chart
│   │   │   ├── SparklineMiniCard.tsx    # Minimalist sparkline metric card
│   │   │   ├── ZoneMap.tsx              # Leaflet Bengaluru map (Radial/Color/Circles/Dots)
│   │   │   ├── AlertsFeed.tsx           # Threshold breach surveillance feed
│   │   │   ├── AirQualityView.tsx       # Air quality & microclimate page
│   │   │   ├── NoiseView.tsx            # CPCB acoustic compliance page
│   │   │   ├── EnergyView.tsx           # BESCOM grid & solar PV page
│   │   │   ├── WasteView.tsx            # BBMP smart bin & segregation page
│   │   │   ├── WhatIfSimulator.tsx      # Policy scenario simulator page
│   │   │   ├── SDGView.tsx              # UN SDG 11/12/13 & PO1–PO10 matrix page
│   │   │   └── ReportModal.tsx          # PDF & CSV audit exporter
│   │   ├── hooks/useTelemetryStream.ts  # Reactive SSE EventSource hook
│   │   ├── services/api.ts              # REST API client
│   │   ├── types/index.ts               # TypeScript data contracts
│   │   ├── App.tsx                      # Multi-page hash router & top editorial nav
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── tsconfig.json
├── package.json
└── README.md
```

---

## 📄 License
MIT License
