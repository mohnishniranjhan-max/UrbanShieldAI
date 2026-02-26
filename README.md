# UrbanShield AI — Infrastructure Health & Anomaly Intelligence Platform

A production-ready full-stack SaaS platform for monitoring urban infrastructure health, detecting anomalies in telemetry, and optimizing maintenance budgets.

**Tech Stack:** React • Vite • Tailwind CSS • Node.js • Express • PostgreSQL • Prisma ORM

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+
- **PostgreSQL** 14+ (running on `localhost:5432`)

### 1. Setup Database
```bash
# Create a PostgreSQL database called 'urbanshield'
psql -U postgres -c "CREATE DATABASE urbanshield;"
```

### 2. Backend Setup
```bash
cd backend

# Configure environment (edit .env if your PostgreSQL credentials differ)
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/urbanshield"

npm install
npx prisma migrate dev --name init   # Creates all tables
npx prisma db seed                   # Populates with realistic data (~50 assets, telemetry, events, alerts)
npm run dev                          # Starts API on http://localhost:3001
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts UI on http://localhost:5173
```

### 4. Login
- **Email:** `admin@urbanshield.ai`
- **Password:** `admin123`

---

## 🏗️ Architecture

```
frontend/                React SPA (Vite + Tailwind)
├── src/
│   ├── pages/           Dashboard, Assets, AssetDetail, Alerts, Priority, Budget, Rules, Reports
│   ├── components/      Layout with sidebar navigation
│   ├── store/           Zustand stores (auth, theme)
│   └── lib/             Axios API client with JWT interceptor

backend/                 Express API
├── src/
│   ├── routes/          12 route modules (auth, assets, telemetry, events, health, anomalies, alerts, priority, budget, rules, reports, dashboard)
│   └── middleware/      JWT authentication
├── prisma/
│   ├── schema.prisma    9 tables with relations and indexes
│   └── seed.js          Comprehensive data generator
```

---

## 🧠 Health Scoring Engine

Each asset's health score (0–100) is computed using five weighted factors:

| Factor | Description | Default Weight |
|--------|-------------|----------------|
| Age | Years since installation | 2.0 pts/year |
| Maintenance | Days since last maintenance event | 3.0 pts/30 days |
| Complaints | Number of complaints in last 30 days | 5.0 pts/complaint |
| Telemetry | Coefficient of variation of sensor readings | 0.5× CV |
| Criticality | Asset priority multiplier (High = 1.2×) | Configurable |

**State Classification:**
- **Good** (≥80) — Operating normally
- **Warning** (50–79) — Needs monitoring
- **Critical** (<50) — Immediate action required

All weights and thresholds are stored in the `rules` table and editable via the UI.

---

## 📡 Anomaly Detection

Three detection methods run on telemetry data:

1. **Z-Score Analysis** — Flags values with |z| > 2.5 standard deviations from mean
2. **Spike/Drop Detection** — Identifies consecutive readings with >30% change
3. **Rolling Average Deviation** — Detects values deviating >25% from 24-point rolling mean

Severe anomalies (score > 3) automatically generate alerts.

---

## 📊 Priority Engine

Ranks assets for maintenance using:

```
Priority = (100 - HealthScore) × CriticalityWeight × ComplaintImpact × PopulationFactor
```

| Component | Description |
|-----------|-------------|
| Health Risk | `100 - current score` |
| Criticality Weight | Low=1.0, Medium=1.5, High=2.5 |
| Complaint Impact | `1 + (complaints × 0.3)` |
| Population Factor | Default 1.2 (configurable) |

---

## 💰 Budget Simulator

Uses a **greedy knapsack algorithm**:

1. Estimates repair cost per asset based on type, health severity, and criticality
2. Calculates risk reduction (projected score improvement)
3. Sorts by efficiency (risk reduction per rupee)
4. Greedily selects optimal assets within budget
5. Shows before/after health comparison + utilization metrics

---

## 🔒 Security

- JWT-based authentication with 24h expiry
- Zod input validation on all endpoints
- bcrypt password hashing
- Auth middleware on all protected routes
- CORS enabled

---

## 🗺️ Features

| Feature | Description |
|---------|-------------|
| Dashboard | KPI cards, Leaflet map, pie chart, trend chart, risk table, anomaly & alert feeds |
| Asset Management | Full CRUD with search, filter by type/criticality, health state |
| Asset Detail | Health score ring, score breakdown, telemetry charts, anomaly list, event timeline, map |
| Alerts | Status management (Open → Acknowledged → Resolved), stats, filtering |
| Priority Engine | Ranked maintenance priority list with bar chart |
| Budget Simulator | Budget optimization with before/after comparison chart |
| Rules | Editable scoring thresholds and weights, grouped by category |
| Reports | CSV exports for health summary, critical assets, alerts |
| Theme | Dark/light mode toggle with persistence |

---

## 📈 Future Scalability

- **ML Models** — Replace rule-based scoring with trained models on historical failure data
- **Real-time Streaming** — WebSocket/SSE for live telemetry dashboards
- **Multi-tenant** — Organization-based isolation with RBAC
- **IoT Integration** — MQTT broker for direct sensor ingestion
- **Mobile App** — React Native companion for field inspectors
- **GIS Layer** — Ward boundary overlays and heatmap visualizations
- **Notification System** — Email/SMS alerts via webhook integrations
