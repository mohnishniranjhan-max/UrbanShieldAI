# UrbanShield AI — Infrastructure Health & Anomaly Intelligence Platform

Link: https://urban-shield-ai-rouge.vercel.app/login

A production-ready, full-stack SaaS platform for monitoring urban infrastructure health, detecting anomalies in sensor telemetry, ranking maintenance priorities, and optimizing repair budgets using algorithmic intelligence. Designed for smart-city governance with multi-language support (English, Hindi, Tamil), dark/light theme, interactive maps, and CSV reporting.

---

## Table of Contents

1. [Tech Stack & Dependencies](#tech-stack--dependencies)
2. [Project Structure](#project-structure)
3. [Quick Start](#quick-start)
4. [Environment Variables](#environment-variables)
5. [Database Schema](#database-schema)
6. [Seed Data](#seed-data)
7. [Authentication & Security](#authentication--security)
8. [API Reference](#api-reference)
9. [Health Scoring Engine](#health-scoring-engine)
10. [Anomaly Detection Engine](#anomaly-detection-engine)
11. [Priority Engine](#priority-engine)
12. [Budget Simulator](#budget-simulator)
13. [Frontend Architecture](#frontend-architecture)
14. [Pages & Features](#pages--features)
15. [State Management](#state-management)
16. [Internationalization (i18n)](#internationalization-i18n)
17. [Theming](#theming)
18. [Design System & CSS](#design-system--css)
19. [Configurable Rules](#configurable-rules)
20. [CSV Report Exports](#csv-report-exports)
21. [Asset Analytics Component](#asset-analytics-component)
22. [Scalability & Future Roadmap](#scalability--future-roadmap)

---

## Tech Stack & Dependencies

### Backend

| Package | Version | Purpose |
|---------|---------|---------|
| **Node.js** | 18+ | Runtime |
| **Express** | ^4.21.2 | HTTP server & REST API framework |
| **Prisma ORM** | ^6.4.1 | Database ORM with migrations & type-safe queries |
| **PostgreSQL** | 14+ | Relational database |
| **jsonwebtoken** | ^9.0.2 | JWT-based authentication (24h expiry) |
| **bcryptjs** | ^2.4.3 | Password hashing (10 salt rounds) |
| **zod** | ^3.24.2 | Request body validation on all POST/PUT endpoints |
| **cors** | ^2.8.5 | Cross-Origin Resource Sharing |
| **dotenv** | ^16.4.7 | Environment variable loading |
| **json2csv** | ^6.0.0-alpha.2 | CSV generation for report exports |

### Frontend

| Package | Version | Purpose |
|---------|---------|---------|
| **React** | ^18.3.1 | UI framework |
| **Vite** | ^6.1.0 | Build tool & dev server with HMR |
| **Tailwind CSS** | ^3.4.17 | Utility-first CSS framework |
| **React Router DOM** | ^7.1.5 | Client-side routing with protected routes |
| **Zustand** | ^5.0.3 | Lightweight state management (auth + theme stores) |
| **Axios** | ^1.7.9 | HTTP client with JWT interceptor |
| **Recharts** | ^2.15.1 | Charting (PieChart, AreaChart, BarChart) |
| **Leaflet** | ^1.9.4 | Interactive maps |
| **React-Leaflet** | ^4.2.1 | React wrapper for Leaflet |
| **Lucide React** | ^0.474.0 | Icon library |
| **i18next** | ^25.8.13 | Internationalization framework |
| **react-i18next** | ^16.5.4 | React i18n bindings |
| **i18next-browser-languagedetector** | ^8.2.1 | Auto-detect browser language |
| **Inter Font** | (Google Fonts) | Typography — weights 300–800 |

---

## Project Structure

```
TetherX/
├── README.md
├── .gitignore
│
├── backend/                          # Express REST API
│   ├── .env                          # DATABASE_URL, JWT_SECRET, PORT
│   ├── package.json                  # urbanshield-backend, type: module (ESM)
│   ├── prisma/
│   │   ├── schema.prisma             # 9 models, 4 enums, PostgreSQL
│   │   ├── seed.js                   # Generates ~50 assets, telemetry, events, health snapshots, alerts, 16 rules
│   │   └── migrations/              # Prisma migration history
│   └── src/
│       ├── index.js                  # Express app entry — CORS, JSON body (10MB limit), Prisma middleware, route mounting, error handler
│       ├── middleware/
│       │   └── auth.js               # JWT Bearer token verification middleware
│       └── routes/
│           ├── auth.js               # POST /login, GET /me
│           ├── assets.js             # Full CRUD: GET list, GET types, GET :id, POST create, PUT update, DELETE
│           ├── telemetry.js          # POST /bulk (batch insert), GET /:assetId (with signal/days filters)
│           ├── events.js             # POST create, GET /:assetId
│           ├── health.js             # POST /compute (run scoring engine), GET /snapshots, GET /history/:assetId
│           ├── anomalies.js          # POST /detect (run anomaly detection), GET list
│           ├── alerts.js             # GET list (paginated), PUT /:id (status update), GET /stats
│           ├── priority.js           # GET /ranked (priority-scored asset list)
│           ├── budget.js             # POST /simulate (greedy knapsack optimizer)
│           ├── rules.js              # GET list, PUT /:id (update rule value)
│           ├── reports.js            # GET /health-summary, /critical-assets, /alerts (all CSV)
│           └── dashboard.js          # GET / (aggregated KPIs, map data, charts, feeds)
│
└── frontend/                         # React SPA
    ├── .env                          # VITE_API_URL
    ├── package.json                  # urbanshield-frontend, type: module
    ├── index.html                    # Dark mode default, Inter font, Leaflet CSS CDN
    ├── vite.config.js                # Port 5173, proxy /api → localhost:3001
    ├── tailwind.config.js            # Custom colors (primary, surface), animations (fade-in, slide-up, pulse-soft)
    ├── postcss.config.js             # Tailwind + Autoprefixer
    └── src/
        ├── main.jsx                  # ReactDOM entry with BrowserRouter + StrictMode
        ├── App.jsx                   # Route definitions, ProtectedRoute wrapper
        ├── index.css                 # Full design system: CSS vars, dark/light tokens, component classes
        ├── i18n.js                   # i18next config: EN, HI, TA with browser language detection
        ├── lib/
        │   └── api.js                # Axios instance: baseURL=/api, JWT interceptor, 401 auto-logout
        ├── store/
        │   ├── authStore.js          # Zustand + persist: token, user, isAuthenticated, login(), logout()
        │   └── themeStore.js         # Zustand + persist: dark mode toggle, HTML class management
        ├── locales/
        │   ├── en.json               # English translations (220 keys)
        │   ├── hi.json               # Hindi translations
        │   └── ta.json               # Tamil translations
        ├── components/
        │   ├── Layout.jsx            # Sidebar navigation (7 menu items, 3 groups), top bar, language switcher, theme toggle, search bar, user profile
        │   └── AssetAnalytics.jsx    # Asset-type-specific analytics: PipelineAnalytics, RoadAnalytics, StreetlightAnalytics with gauges, weather, metrics
        └── pages/
            ├── Login.jsx             # Split-screen login: hero panel with stats + login form
            ├── Dashboard.jsx         # KPI cards, Leaflet map, pie chart, area chart, risk table, anomaly feed, alert feed
            ├── Assets.jsx            # Asset table with search, filter (type/criticality), create modal, pagination
            ├── AssetDetail.jsx       # Health ring, score breakdown, telemetry chart (line), score history (area), anomaly list, event timeline, location map, analytics panel
            ├── Alerts.jsx            # Alert cards with status management (Open → Acknowledged → Resolved), stats, filter pills
            ├── Priority.jsx          # Horizontal bar chart (top 10), ranked data table with sorting
            ├── BudgetSimulator.jsx   # Budget input, simulation results, before/after bar chart, selected repairs table, summary stats
            ├── Rules.jsx             # Editable rules grouped by category, inline number inputs with save buttons
            └── Reports.jsx           # Three downloadable CSV report cards with one-click download
```

---

## Quick Start

### Prerequisites
- **Node.js** 18+
- **PostgreSQL** 14+ (running on `localhost:5432`)

### 1. Create Database
```bash
psql -U postgres -c "CREATE DATABASE urbanshield;"
```

### 2. Backend Setup
```bash
cd backend

# Configure environment — edit .env if your PostgreSQL credentials differ
# Default: DATABASE_URL="postgresql://postgres:postgres@localhost:5432/urbanshield?schema=public"

npm install
npx prisma migrate dev --name init   # Creates all 9 tables + enums + indexes
npx prisma db seed                   # Populates ~50 assets, 36,000+ telemetry records, 400+ events, health snapshots, alerts, 16 rules
npm run dev                          # Starts API on http://localhost:3001 (auto-restarts on changes via --watch)
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts UI on http://localhost:5173 (Vite HMR)
```

### 4. Login Credentials
| Field | Value |
|-------|-------|
| **Email** | `admin@urbanshield.ai` |
| **Password** | `admin123` |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/urbanshield?schema=public` | PostgreSQL connection string |
| `JWT_SECRET` | `urbanshield-super-secret-jwt-key-2024` | Secret key for signing JWT tokens |
| `PORT` | `3001` | Express server port |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3001` | Backend API base URL (used by Vite proxy in dev) |

The frontend Vite dev server proxies all `/api` requests to `http://localhost:3001`, so the frontend makes requests to `/api/...` and Vite forwards them.

---

## Database Schema

The database uses **PostgreSQL** with **Prisma ORM**. There are **9 models** and **4 enums**.

### Enums

```prisma
enum CriticalityLevel { Low, Medium, High }
enum EventType        { complaint, inspection, maintenance }
enum HealthState      { Good, Warning, Critical }
enum AlertStatus      { Open, Acknowledged, Resolved }
```

### Models (Tables)

#### `User` → `users`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `email` | String (unique) | Login identifier |
| `password` | String | bcrypt-hashed |
| `name` | String | Display name |
| `role` | String | Default: `"admin"` |
| `createdAt` | DateTime | Auto-set on creation |

#### `AssetType` → `asset_types`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `name` | String (unique) | e.g. "Roads", "Water Pipelines", "Streetlights" |
| `description` | String? | Optional description |

Has one-to-many relation to `Asset`.

#### `Asset` → `assets`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `name` | String | e.g. "MG Road Segment A" |
| `assetTypeId` | Int (FK → AssetType) | |
| `latitude` | Float | Geographic coordinate |
| `longitude` | Float | Geographic coordinate |
| `ward` | String | Administrative ward (e.g. "Ward A1") |
| `installDate` | DateTime | When the asset was installed |
| `criticalityLevel` | CriticalityLevel | Low / Medium / High |
| `metadata` | Json? | Asset-type-specific data (e.g. lanes, surface type, diameter, material, wattage) |
| `createdAt` | DateTime | Auto-set |

Has one-to-many relations to: `Telemetry`, `Event`, `HealthSnapshot`, `Anomaly`, `Alert`.

#### `Telemetry` → `telemetry`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `assetId` | Int (FK → Asset, cascade delete) | |
| `signalType` | String | e.g. "surface_roughness", "pressure", "power_consumption" |
| `value` | Float | Sensor reading value |
| `timestamp` | DateTime | When the reading was taken |

**Index:** `(assetId, timestamp)` for fast per-asset time-range queries.

#### `Event` → `events`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `assetId` | Int (FK → Asset, cascade delete) | |
| `eventType` | EventType | complaint / inspection / maintenance |
| `severity` | String | low / medium / high / critical |
| `description` | String? | e.g. "Pothole reported", "Patch repair done" |
| `timestamp` | DateTime | When the event occurred |

**Index:** `(assetId, timestamp)`.

#### `HealthSnapshot` → `health_snapshots`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `assetId` | Int (FK → Asset, cascade delete) | |
| `score` | Float | Health score 0–100 |
| `state` | HealthState | Good / Warning / Critical |
| `reasons` | Json | Array of `{ factor, detail, impact }` objects explaining score breakdown |
| `computedAt` | DateTime | When the score was computed |

**Index:** `(assetId, computedAt)` for retrieving latest snapshot per asset.

#### `Anomaly` → `anomalies`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `assetId` | Int (FK → Asset, cascade delete) | |
| `anomalyScore` | Float | Severity score — higher = more anomalous |
| `signalType` | String | Which sensor signal triggered the anomaly |
| `description` | String? | Human-readable description of the anomaly |
| `detectedAt` | DateTime | When the anomaly was detected |

**Index:** `(assetId, detectedAt)`.

#### `Alert` → `alerts`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `assetId` | Int (FK → Asset, cascade delete) | |
| `title` | String | Alert description |
| `severity` | String | "warning" or "critical" |
| `status` | AlertStatus | Open → Acknowledged → Resolved |
| `createdAt` | DateTime | Auto-set |

**Index:** `(assetId)`.

#### `Rule` → `rules`
| Column | Type | Notes |
|--------|------|-------|
| `id` | Int (PK, auto) | |
| `key` | String (unique) | Machine-readable key, e.g. "age_weight" |
| `value` | Float | The numeric configuration value |
| `description` | String? | Human-readable description |
| `category` | String | Grouping category (e.g. "Health Scoring", "Anomaly Detection", "Priority Engine") |
| `updatedAt` | DateTime | Auto-updated on modification |

---

## Seed Data

The seed script (`prisma/seed.js`) generates realistic demonstration data:

### What Gets Created

| Entity | Count | Details |
|--------|-------|---------|
| **Admin User** | 1 | `admin@urbanshield.ai` / `admin123` (bcrypt-hashed with 10 rounds) |
| **Asset Types** | 3 | Roads, Water Pipelines, Streetlights |
| **Assets** | 50 | 17 Roads + 16 Water Pipelines + 17 Streetlights |
| **Telemetry** | ~36,600 | 3 signals × 244 readings (60 days × 4/day) × 50 assets |
| **Events** | ~550 | 3–15 per asset, weighted toward inspections & maintenance |
| **Rules** | 16 | 9 Health Scoring + 3 Anomaly Detection + 4 Priority Engine |
| **Health Snapshots** | 350 | 7 daily snapshots × 50 assets (for trend charts) |
| **Alerts** | ~35 | 1–3 per every 3rd asset, mix of Open & Acknowledged |

### Asset Details

- **Location:** Random coordinates within Delhi NCR (centered at 28.6139°N, 77.2090°E, ±0.08°)
- **Wards:** Ward A1, A2, B1, B2, C1, C2, D1, D2
- **Install dates:** 60–1800 days ago (roads), 180–2500 days ago (pipes), 60–1200 days ago (lights)
- **Metadata per type:**
  - **Roads:** `{ lanes: 2–6, surfaceType: asphalt|concrete|gravel, lengthKm: 0.5–5.0 }`
  - **Water Pipelines:** `{ diameterMm: 150|200|300|500|800, material: PVC|steel|concrete|HDPE, pressureBar: 2.0–8.0 }`
  - **Streetlights:** `{ wattage: 50|100|150|200, type: LED|Solar|Smart, poleMaterial: steel|aluminum|fiberglass }`

### Telemetry Signal Types & Normal Distributions

| Asset Type | Signal | Mean | Std Dev |
|-----------|--------|------|---------|
| Roads | `surface_roughness` | 3.5 | 0.8 |
| Roads | `traffic_load` | 70 | 15 |
| Roads | `crack_index` | 2.0 | 0.5 |
| Water Pipelines | `pressure` | 5.0 | 1.0 |
| Water Pipelines | `flow_rate` | 120 | 20 |
| Water Pipelines | `leak_index` | 0.5 | 0.3 |
| Streetlights | `power_consumption` | 100 | 15 |
| Streetlights | `luminosity` | 800 | 100 |
| Streetlights | `uptime_pct` | 95 | 3 |

### Injected Anomalies

- **Every 5th asset:** Gets spike anomalies in the last 10 days (value = mean + 3–6× std dev)
- **Every 7th asset:** Gets drop anomalies in the last 7 days (value = mean − 2–4× std dev)

### Event Types

- **Complaints:** "Pothole reported", "Water leakage observed", "Light not working", "Road surface cracking", "Low water pressure", "Flickering light"
- **Inspections:** "Routine inspection completed", "Quarterly check", "Emergency inspection", "Post-storm inspection"
- **Maintenance:** "Patch repair done", "Pipe section replaced", "Bulb replacement", "Full resurfacing", "Valve replacement", "Electrical fix"
- 70% of assets get a recent maintenance event (1–25 days ago)

---

## Authentication & Security

### Login Flow
1. Client sends `POST /api/auth/login` with `{ email, password }`
2. Server validates input using Zod schema
3. Looks up user by email in the `users` table
4. Compares password against bcrypt hash using `bcrypt.compare()`
5. On success, signs a JWT containing `{ id, email, name, role }` with 24h expiry
6. Returns `{ token, user: { id, email, name, role } }`

### JWT Middleware (`src/middleware/auth.js`)
- Extracts `Bearer <token>` from the `Authorization` header
- Verifies the token using `jwt.verify()` with `JWT_SECRET`
- Attaches decoded user to `req.user`
- Returns `401` if missing, malformed, or expired

### Route Protection
- `POST /api/auth/login` — **Public** (no auth required)
- `GET /api/auth/me` — **Protected** (requires valid JWT)
- **All other routes** — **Protected** (each route module calls `router.use(authenticate)`)

### Frontend Auth
- Token stored in `localStorage` via Zustand's `persist` middleware (key: `urbanshield-auth`)
- Axios interceptor automatically attaches `Bearer <token>` to every request
- On 401 response, auto-logout and redirect to `/login`
- React `ProtectedRoute` wrapper redirects unauthenticated users to `/login`

### Security Features
- bcrypt password hashing (10 salt rounds)
- Zod input validation on all write endpoints
- JWT 24h expiry
- CORS enabled (allows all origins in dev)
- 10MB JSON body limit
- Cascade deletes on asset removal (all related telemetry, events, snapshots, anomalies, alerts are deleted)

---

## API Reference

**Base URL:** `http://localhost:3001/api`

All endpoints except `POST /auth/login` require `Authorization: Bearer <JWT>` header.

### Auth

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|-------------|----------|
| `POST` | `/auth/login` | Authenticate user | `{ email: string, password: string }` | `{ token, user: { id, email, name, role } }` |
| `GET` | `/auth/me` | Get current user profile | — | `{ id, email, name, role, createdAt }` |

### Assets (Full CRUD)

| Method | Endpoint | Description | Query Params | Request Body |
|--------|----------|-------------|-------------|-------------|
| `GET` | `/assets` | List assets (paginated) | `search`, `type` (assetTypeId), `criticality`, `state`, `page`, `limit` | — |
| `GET` | `/assets/types` | List asset types with counts | — | — |
| `GET` | `/assets/:id` | Get asset with relations | — | — |
| `POST` | `/assets` | Create new asset | — | `{ name, assetTypeId, latitude, longitude, ward, installDate, criticalityLevel?, metadata? }` |
| `PUT` | `/assets/:id` | Update asset (partial) | — | Partial asset fields |
| `DELETE` | `/assets/:id` | Delete asset + all related data | — | — |

**GET /assets response includes:**
- `assetType` (joined)
- Last `healthSnapshot` (1 most recent)
- Count of open alerts
- Count of events

**GET /assets/:id response includes:**
- `assetType`, last 30 `healthSnapshots`, last 20 `anomalies`, last 20 `alerts`, last 30 `events`, last 200 `telemetry` records

### Telemetry

| Method | Endpoint | Description | Query/Body |
|--------|----------|-------------|-----------|
| `POST` | `/telemetry/bulk` | Bulk insert telemetry | `{ records: [{ assetId, signalType, value, timestamp }] }` |
| `GET` | `/telemetry/:assetId` | Get telemetry for asset | Query: `signalType`, `days` (default 30). Returns up to 500 records ordered by timestamp ascending. |

### Events

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| `POST` | `/events` | Create event | `{ assetId, eventType: complaint|inspection|maintenance, severity, description?, timestamp? }` |
| `GET` | `/events/:assetId` | Get events for asset | Returns up to 50 events, newest first |

### Health

| Method | Endpoint | Description | Notes |
|--------|----------|-------------|-------|
| `POST` | `/health/compute` | Run health scoring for ALL assets | Computes score, saves snapshot, returns results array |
| `GET` | `/health/snapshots` | Get latest snapshot per asset | Uses `DISTINCT ON (asset_id)` raw SQL for efficiency |
| `GET` | `/health/history/:assetId` | Get score history for one asset | Returns up to 50 snapshots, oldest first (for trend charts) |

### Anomalies

| Method | Endpoint | Description | Notes |
|--------|----------|-------------|-------|
| `POST` | `/anomalies/detect` | Run anomaly detection on ALL assets | Analyzes telemetry, saves anomalies, auto-generates alerts for score > 3 |
| `GET` | `/anomalies` | List anomalies | Query: `assetId`, `limit` (default 50). Includes asset name and type. |

### Alerts

| Method | Endpoint | Description | Body/Query |
|--------|----------|-------------|-----------|
| `GET` | `/alerts` | List alerts (paginated) | Query: `status`, `severity`, `page`, `limit`. Includes asset name and type. |
| `PUT` | `/alerts/:id` | Update alert status | `{ status: Open|Acknowledged|Resolved }` |
| `GET` | `/alerts/stats` | Get alert statistics | Returns `{ open, acknowledged, resolved, total }` |

### Priority

| Method | Endpoint | Description | Query |
|--------|----------|-------------|-------|
| `GET` | `/priority/ranked` | Get priority-ranked assets | `limit` (default 20). Returns assets sorted by priority score descending. |

### Budget

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| `POST` | `/budget/simulate` | Run budget simulation | `{ budget: number }` (in ₹). Returns selected/not-selected assets, summary stats. |

### Rules

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| `GET` | `/rules` | List all rules | Ordered by category, then key |
| `PUT` | `/rules/:id` | Update rule value | `{ value: number }` |

### Reports (CSV Downloads)

| Method | Endpoint | Filename | Columns |
|--------|----------|----------|---------|
| `GET` | `/reports/health-summary` | `health-summary.csv` | Asset Name, Asset Type, Ward, Criticality, Health Score, State, Computed At |
| `GET` | `/reports/critical-assets` | `critical-assets.csv` | Asset Name, Asset Type, Ward, Criticality, Lat, Lng, Health Score, Reasons |
| `GET` | `/reports/alerts` | `alerts-report.csv` | Alert ID, Asset, Title, Severity, Status, Created At |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/dashboard` | Aggregated dashboard data |

**Response shape:**
```json
{
  "kpis": {
    "totalAssets": 50,
    "criticalAssets": 12,
    "warningAssets": 18,
    "activeAlerts": 24
  },
  "mapAssets": [{ "id", "name", "latitude", "longitude", "ward", "asset_type", "score", "state" }],
  "top10Risk": [{ "id", "name", "ward", "criticality_level", "asset_type", "score", "state" }],
  "recentAnomalies": [{ "id", "assetId", "anomalyScore", "signalType", "description", "detectedAt", "asset": { "name" } }],
  "healthDistribution": [
    { "name": "Good", "value": 20, "color": "#10b981" },
    { "name": "Warning", "value": 18, "color": "#f59e0b" },
    { "name": "Critical", "value": 12, "color": "#ef4444" }
  ],
  "healthTrend": [{ "date", "avg_score", "count" }],
  "recentAlerts": [{ "id", "assetId", "title", "severity", "status", "createdAt", "asset": { "name" } }]
}
```

### Utility

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/ping` | Health check — returns `{ status: "ok", timestamp }` |

---

## Health Scoring Engine

**File:** `backend/src/routes/health.js`

The health scoring engine computes a score from **0 to 100** for each asset based on five weighted factors. All weights and thresholds are configurable via the `rules` table.

### Algorithm

```
Starting Score = 100

1. Age Penalty       = years_since_install × age_weight
                       (default: 1.0 pts/year)

2. Maintenance Penalty = (days_since_last_maintenance / 30) × maintenance_weight
                         (default: 1.5 pts per 30-day period; caps at 365 days if no maintenance)

3. Complaint Penalty = num_complaints_last_30_days × complaint_weight
                       (default: 3.0 pts per complaint)

4. Telemetry Penalty = coefficient_of_variation × telemetry_weight
                       CV = (stddev / |mean|) × 100
                       (default: 0.3× CV; only computed if >5 telemetry readings)

5. Criticality Multiplier:
   - Low:    score × (2 - 1.0) = no change
   - Medium: score × (2 - 1.0) = no change
   - High:   score × (2 - 1.2) = score × 0.8 (20% reduction)

Final Score = clamp(score, 0, 100), rounded to 1 decimal place
```

### State Classification

| State | Score Range | Default Thresholds |
|-------|------------|-------------------|
| **Good** | ≥ 80 | `good_threshold = 80` |
| **Warning** | 50 – 79 | `warning_threshold = 50` |
| **Critical** | < 50 | — |

### Score Breakdown (Reasons)

Each health snapshot stores a `reasons` JSON array with entries like:
```json
[
  { "factor": "Age", "detail": "3.2 years old", "impact": "-3.2" },
  { "factor": "Maintenance", "detail": "45 days since last", "impact": "-2.3" },
  { "factor": "Complaints", "detail": "2 in last 30 days", "impact": "-6.0" },
  { "factor": "Telemetry", "detail": "CV: 18.5%", "impact": "-5.6" },
  { "factor": "Criticality", "detail": "High priority", "impact": "-15.2" }
]
```

Only factors with significant impact (>5 for age/maintenance, >0 for complaints, >3 for telemetry) are included in reasons.

---

## Anomaly Detection Engine

**File:** `backend/src/routes/anomalies.js`

The anomaly detection engine runs three statistical methods on telemetry data, grouped by signal type per asset.

### Method 1: Z-Score Analysis

Flags individual readings where the absolute Z-score exceeds the threshold.

```
z = |value - mean| / stddev
If z > zscore_threshold (default 2.5): FLAG
anomalyScore = z (rounded to 2 decimal places)
```

### Method 2: Spike/Drop Detection

Detects consecutive readings with large percentage changes.

```
pctChange = |current - previous| / |previous| × 100
If pctChange > spike_threshold (default 30%): FLAG
Direction: "spike" if current > previous, "drop" otherwise
anomalyScore = pctChange / 100
```

### Method 3: Rolling Average Deviation

Detects values that deviate significantly from a rolling window mean.

```
windowSize = min(24, floor(readings.length / 3))  (minimum 3)
windowMean = average of previous `windowSize` values
deviation = |current - windowMean| / |windowMean| × 100
If deviation > rolling_threshold (default 25%): FLAG
anomalyScore = deviation / 100
```

### Deduplication

Anomalies are deduplicated per hour per asset per signal type — only the highest-scoring anomaly per hour-bucket is kept.

### Auto-Alert Generation

After detection, severe anomalies (score > 3) automatically create alerts:
- Score > 5 → `severity: "critical"`
- Score > 3 and ≤ 5 → `severity: "warning"`

---

## Priority Engine

**File:** `backend/src/routes/priority.js`

Ranks all assets by maintenance urgency using a composite scoring formula.

### Formula

```
Priority Score = (100 - healthScore) × criticalityWeight × complaintImpact × populationFactor
```

### Components

| Component | Calculation | Configurable Rule Keys |
|-----------|-------------|----------------------|
| **Health Risk** | `100 - current_health_score` | — |
| **Criticality Weight** | Low=1.0, Medium=1.5, High=2.5 | `priority_criticality_low/medium/high` |
| **Complaint Impact** | `1 + (complaints_last_30_days × 0.3)` | — |
| **Population Factor** | Default 1.2 | `population_factor` |

Higher priority score = more urgent need for maintenance. Results are sorted in descending order.

---

## Budget Simulator

**File:** `backend/src/routes/budget.js`

Uses a **greedy knapsack algorithm** to optimally allocate a maintenance budget across assets needing repair.

### Algorithm Steps

1. **Filter candidates:** Only assets in Warning or Critical state
2. **Estimate repair cost** per asset:

   | Asset Type | Base Cost (₹) |
   |-----------|--------------|
   | Roads | 50,000 |
   | Water Pipelines | 75,000 |
   | Streetlights | 15,000 |
   | Other | 40,000 |

   Multiplied by:
   - **Severity:** score < 30 → 2.0×, score < 50 → 1.5×, else 1.0×
   - **Criticality:** Low=0.8×, Medium=1.0×, High=1.3×

3. **Estimate risk reduction:** `targetScore (85) - currentScore` (clamped to ≥ 0)

4. **Calculate efficiency:** `riskReduction / repairCost` (risk reduction per rupee)

5. **Sort by efficiency** (descending) — greedy knapsack

6. **Select assets** that fit within budget:
   - Iterate through sorted candidates
   - Include if `repairCost ≤ remaining budget`
   - Track total cost, total risk reduction, remaining budget

### Response Includes

- `selected` — Array of assets selected for repair with projected scores
- `notSelected` — Up to 10 assets that didn't fit in budget
- `summary`:
  - `assetsRepaired`, `totalCandidates`
  - `totalRiskReduction`, `riskReductionPct`
  - `avgHealthBefore`, `avgHealthAfter`
  - `budgetUtilization` (percentage)

---

## Frontend Architecture

### Routing

```
/login          → Login page (public)
/               → Dashboard (protected, default route)
/assets         → Asset listing (protected)
/assets/:id     → Asset detail view (protected)
/alerts         → Alert management (protected)
/priority       → Priority engine (protected)
/budget         → Budget simulator (protected)
/rules          → Rules & thresholds (protected)
/reports        → Report downloads (protected)
*               → Redirects to /
```

All routes except `/login` are wrapped in `ProtectedRoute` which checks `useAuthStore.isAuthenticated`. The main layout (`Layout.jsx`) provides the sidebar and top bar, rendering child routes via `<Outlet />`.

### API Client (`lib/api.js`)

- Uses Axios with `baseURL: '/api'`
- **Request interceptor:** Attaches `Authorization: Bearer <token>` from Zustand auth store
- **Response interceptor:** On 401, auto-logout and redirect to `/login`

### Vite Proxy

In development, Vite proxies `/api` requests to `http://localhost:3001` (configured in `vite.config.js`), so the frontend only needs to make relative API calls.

---

## Pages & Features

### Login Page (`Login.jsx`)
- **Split-screen layout:** Left panel with branding hero (animated gradient, stats grid), right panel with login form
- Stats displayed: "2,400+ Assets Monitored", "1M+ Telemetry Points", "99.9% Uptime SLA", "<2s Avg Response"
- Form with email/password fields, show/hide password toggle, loading spinner
- On success: stores token + user in Zustand, navigates to `/`
- Theme-aware: initializes dark/light mode on mount

### Dashboard (`Dashboard.jsx`)
- **4 KPI Cards:** Total Assets (with icon), Critical (red pulse), Warning (amber), Active Alerts
- **Leaflet Map:** All assets plotted as colored CircleMarker dots (green=Good, amber=Warning, red=Critical) with popups showing name, type, score, and state
- **Health Distribution Pie Chart:** Recharts PieChart with Good/Warning/Critical segments and percentage labels
- **Health Trend Area Chart:** Recharts AreaChart showing average health score over the last 30 days with gradient fill
- **High-Risk Assets Table:** Top 10 lowest-scoring assets with name, type, score (color-coded), and state badge. Links to asset detail.
- **Recent Anomalies Feed:** Latest 10 anomalies with asset name, description, score, and timestamp
- **Recent Alerts Feed:** Latest 8 alerts with severity dot (pulsing for critical), title, asset name, and status badge

### Assets Page (`Assets.jsx`)
- **Search bar:** Filters by name (case-insensitive server-side search)
- **Filter dropdowns:** Asset type (from `/assets/types`), criticality level (Low/Medium/High)
- **Data table:** Name (clickable link to detail), type, ward, criticality badge, health score (color-coded), state badge, open alerts count
- **Create Asset Modal:** Overlay form with fields for name, type (dropdown from types API), latitude, longitude, ward, install date, criticality. Creates via `POST /assets`.
- **Pagination:** Controlled via page/limit query params
- **Skeleton loading:** Animated placeholder rows during data fetch

### Asset Detail Page (`AssetDetail.jsx`)
- **Header:** Asset name, type badge, criticality badge, back button
- **Health Score Ring:** Large circular SVG progress indicator with animated stroke, filled with color based on state
- **Score Breakdown Cards:** Shows each factor (Age, Maintenance, Complaints, Telemetry, Criticality) from the reasons JSON
- **Info Cards:** Install date, location (lat/lng), telemetry point count, anomaly count, event count
- **Telemetry Chart:** Recharts LineChart showing telemetry readings over time, grouped by signal type with separate colored lines
- **Health Score History:** Recharts AreaChart with score trend over time and gradient fill
- **Anomaly List:** Recent anomalies with score, description, signal type, timestamp
- **Event Timeline:** Visual timeline of complaints, inspections, and maintenance events with severity indicators
- **Location Map:** Small Leaflet map centered on the asset's coordinates with a CircleMarker
- **Asset Analytics Panel:** Type-specific analytics component (see Asset Analytics section)

### Alerts Page (`Alerts.jsx`)
- **Stats Cards (3):** Open (red), Acknowledged (amber), Resolved (green) — each showing count with icon
- **Filter Pills:** All, Open, Acknowledged, Resolved — toggling server-side filter
- **Alert List:** Each alert shows:
  - Pulsing severity dot (red for critical, amber for warning)
  - Title, asset name, severity, timestamp
  - Status badge (color-coded)
  - **Action buttons:**
    - Open → "Acknowledge" button
    - Acknowledged → "Resolve" button
    - Resolved → no action

### Priority Engine Page (`Priority.jsx`)
- **Horizontal Bar Chart:** Top 10 assets by priority score using Recharts BarChart (vertical layout). Bar colors reflect health state.
- **Ranked Data Table:** Full ranked list with columns: Rank, Asset (clickable link), Type, Ward, Health Score (color-coded), Criticality badge, Complaints count, Priority Score (bold)

### Budget Simulator Page (`BudgetSimulator.jsx`)
- **Budget Input:** Number input for budget in ₹ (Indian Rupees) with "Run Simulation" button
- **Summary Stats (4 cards):** Assets Repaired, Risk Reduction %, Budget Used (with utilization %), Avg Health Impact (before → after)
- **Before vs After Bar Chart:** Recharts BarChart comparing `currentScore` vs `projectedScore` for each selected asset, with grouped bars
- **Selected Repairs Table:** Asset, Type, Current Score, Projected Score, Repair Cost (₹), Risk Reduction points

### Rules & Thresholds Page (`Rules.jsx`)
- **Grouped by Category:** Rules organized under "Health Scoring", "Anomaly Detection", "Priority Engine" headers
- **Editable Values:** Each rule shows key name (prettified), description, and an inline number input
- **Save Button:** Appears when value is edited; saves via `PUT /rules/:id`. Shows success checkmark badge.

### Reports Page (`Reports.jsx`)
- **3 Report Cards:**
  1. **Health Summary** — All assets with health scores and state classifications
  2. **Critical Assets** — Only critical-state assets with location and reason data
  3. **Alert History** — Full alert log with severity, status, timestamps
- **One-Click Download:** Each card has a "Download CSV" button that fetches the blob from the API and triggers a browser download

---

## State Management

### Auth Store (`store/authStore.js`)

Uses **Zustand** with `persist` middleware (localStorage key: `urbanshield-auth`).

```javascript
{
  token: string | null,        // JWT token
  user: { id, email, name, role } | null,
  isAuthenticated: boolean,
  login(token, user),          // Set auth state
  logout(),                    // Clear auth state
}
```

### Theme Store (`store/themeStore.js`)

Uses **Zustand** with `persist` middleware (localStorage key: `urbanshield-theme`).

```javascript
{
  dark: boolean,               // Default: true (dark mode)
  toggle(),                    // Toggle dark/light, updates `<html>` class
  initialize(),                // Apply persisted theme on app startup
}
```

Theme works by toggling the `dark` class on `<html>`, which Tailwind's `darkMode: 'class'` uses to apply dark-mode styles. The CSS custom properties in `index.css` also swap based on this class.

---

## Internationalization (i18n)

**File:** `frontend/src/i18n.js`

The application supports three languages using **i18next** with browser language auto-detection:

| Language | Code | Locale File | Keys |
|----------|------|-------------|------|
| **English** | `en` | `locales/en.json` | 220 keys |
| **Hindi** | `hi` | `locales/hi.json` | 220 keys |
| **Tamil** | `ta` | `locales/ta.json` | 220 keys |

### Configuration
- **Detection order:** localStorage → browser navigator
- **Cache:** localStorage (key: `i18nextLng`)
- **Fallback:** English
- **Interpolation:** React-safe (escapeValue: false)

### Translation Structure

Translations are organized into these namespaces:
- `nav.*` — Sidebar navigation labels
- `login.*` — Login page text
- `dashboard.*` — Dashboard KPIs, charts, tables
- `assets.*` — Asset list and create form
- `assetDetail.*` — Asset detail page
- `alerts.*` — Alert management
- `priority.*` — Priority engine table
- `budget.*` — Budget simulator
- `rules.*` — Rules page
- `reports.*` — Reports page
- `analytics.*` — Asset analytics panel (weather, pipeline, road, streetlight metrics)
- `common.*` — Shared labels

### Language Switcher

Located in the sidebar (`Layout.jsx`), shows language options as buttons with labels in their native script (English / தமிழ் / हिन्दी).

---

## Theming

### Dark/Light Mode

- Default: **dark mode** (set in `index.html` via `<html class="dark">`)
- Toggle button in the sidebar header (Sun/Moon icon)
- Persisted in localStorage via Zustand
- CSS custom properties swap between dark and light color palettes

### Tailwind Configuration (`tailwind.config.js`)

```javascript
{
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { 50-900 },    // Indigo scale
        surface: { 50-900 },    // Slate scale
      },
      animation: {
        'fade-in':     'fadeIn 0.5s ease-out',
        'slide-up':    'slideUp 0.4s ease-out',
        'pulse-soft':  'pulseSoft 2s ease-in-out infinite',
      },
    },
  },
}
```

### CSS Design System (`index.css`)

The `index.css` file (18,754 bytes) defines a comprehensive design system with:

- **CSS Custom Properties** for all colors, spacing, radii, shadows
- **Dark/light token sets** that swap based on `.dark` class
- **Component classes:** `.card`, `.btn`, `.badge`, `.metric-card`, `.filter-pill`, `.data-table`, `.input`, `.skeleton`, `.dot`, `.page-header`, `.card-header`, `.card-body`, `.empty-state`
- **Button variants:** `.btn-primary`, `.btn-secondary`, `.btn-sm`, `.btn-icon`
- **Badge variants:** `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-neutral`
- **Animation classes:** `.animate-in`, skeleton loading animations
- **Typography:** Inter font family (300–800 weights)

---

## Configurable Rules

The `rules` table stores all configurable parameters used by the backend engines. These can be edited live through the Rules page.

### Health Scoring Rules

| Key | Default | Description |
|-----|---------|-------------|
| `age_weight` | 1.0 | Health penalty per year of asset age |
| `maintenance_weight` | 1.5 | Health penalty per 30 days without maintenance |
| `complaint_weight` | 3.0 | Health penalty per complaint in last 30 days |
| `telemetry_weight` | 0.3 | Multiplier for telemetry coefficient of variation |
| `criticality_low` | 1.0 | Criticality multiplier for Low priority assets |
| `criticality_medium` | 1.0 | Criticality multiplier for Medium priority assets |
| `criticality_high` | 1.2 | Criticality multiplier for High priority assets |
| `good_threshold` | 80 | Minimum score for "Good" health state |
| `warning_threshold` | 50 | Minimum score for "Warning" health state |

### Anomaly Detection Rules

| Key | Default | Description |
|-----|---------|-------------|
| `zscore_threshold` | 2.5 | Z-score threshold for statistical anomaly flagging |
| `spike_threshold` | 30 | Percentage change threshold for spike/drop detection |
| `rolling_threshold` | 25 | Percentage deviation from rolling average mean |

### Priority Engine Rules

| Key | Default | Description |
|-----|---------|-------------|
| `priority_criticality_low` | 1.0 | Priority weight for Low criticality |
| `priority_criticality_medium` | 1.5 | Priority weight for Medium criticality |
| `priority_criticality_high` | 2.5 | Priority weight for High criticality |
| `population_factor` | 1.2 | Population density factor applied to all priorities |

---

## CSV Report Exports

Three downloadable CSV reports are available:

### 1. Health Summary (`/reports/health-summary`)
- **Scope:** All assets with their latest health snapshot
- **Columns:** Asset Name, Asset Type, Ward, Criticality, Health Score, State, Computed At
- **Use case:** Overview of entire infrastructure health

### 2. Critical Assets (`/reports/critical-assets`)
- **Scope:** Only assets in "Critical" health state
- **Columns:** Asset Name, Asset Type, Ward, Criticality, Lat, Lng, Health Score, Reasons (JSON)
- **Use case:** Emergency intervention planning, field dispatch

### 3. Alert History (`/reports/alerts`)
- **Scope:** All alerts (all statuses)
- **Columns:** Alert ID, Asset, Title, Severity, Status, Created At
- **Use case:** Audit trail, incident reporting

All reports use raw SQL with `DISTINCT ON` for latest-snapshot queries and set proper `Content-Type: text/csv` and `Content-Disposition` headers.

---

## Asset Analytics Component

**File:** `frontend/src/components/AssetAnalytics.jsx`

A type-specific analytics panel shown on the Asset Detail page. Renders different intelligence dashboards based on the asset type:

### Shared Components
- **RiskGauge:** SVG arc gauge with animated stroke and percentage display
- **MetricCard:** Icon + label + value + unit card with colored background
- **WeatherPanel:** Simulated weather conditions (temperature, humidity, rainfall, wind) generated deterministically from asset ID

### Pipeline Analytics (`Water Pipelines`)
- **Leak Risk Gauge:** Calculated from pipe age, material degradation, pressure variance, and complaint history
- **Pipe Specs:** Age, material, diameter, average pressure
- **Water Loss Estimation:** Daily loss (liters), monthly loss, monthly cost (₹), average flow rate

### Road Analytics (`Roads`)
- **Structural Strength Gauge:** Based on surface type, age, crack index, and maintenance recency
- **Road Specs:** Surface type, lanes, length (km), average roughness, crack index
- **Load & Degradation:** Traffic load, load capacity (tons), degradation rate

### Streetlight Analytics (`Streetlights`)
- **Efficiency Rating Gauge:** Based on lumens/watt ratio, uptime, and power consumption patterns
- **Power Specs:** Rated power (W), voltage (V), current (A), apparent power (VA)
- **Energy & Cost:** Daily energy (kWh), monthly energy (kWh), light type, pole material
- **Performance Metrics:** Efficiency %, lumens/watt, luminosity, actual power, uptime

---

## Scalability & Future Roadmap

| Feature | Description |
|---------|-------------|
| **ML Models** | Replace rule-based scoring with trained models on historical failure data |
| **Real-time Streaming** | WebSocket/SSE for live telemetry dashboards |
| **Multi-tenant** | Organization-based isolation with RBAC (role-based access control) |
| **IoT Integration** | MQTT broker for direct sensor ingestion |
| **Mobile App** | React Native companion for field inspectors |
| **GIS Layer** | Ward boundary overlays and heatmap visualizations |
| **Notification System** | Email/SMS alerts via webhook integrations |

---

## License

© 2026 UrbanShield AI. All rights reserved.
