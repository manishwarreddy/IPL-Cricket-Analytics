# Project Architecture

## High-Level Overview

```text
React + Vite + TypeScript (frontend/)
        │  REST / JSON (/api/*) — no raw ball-by-ball CSVs sent to browser
        ▼
FastAPI Backend (backend/app/)
  ├── routers/    health, overview, teams, players, venues_toss, predictions, model_performance
  ├── services/   cached pandas aggregations + joblib scikit-learn 1.6.1 pipeline
  ├── schemas/    Pydantic response & request contracts
  └── core/       env-driven config (DATA_DIR, ML_ARTIFACTS_DIR, CORS_ORIGINS)
        │
        ├── data/          6 cleaned CSV datasets (original ZIP preserved untouched)
        └── ml_artifacts/  pre-trained Gradient Boosting model, metadata, comparison, test predictions
```

## Design System

- **Canvas / Surfaces:** Dark navy (`#060b16` background, `#080f1e` sidebar, `#0b1324` cards, `#070d1a` inner tables)
- **Accents:** Cyan (`#06b6d4`) and Teal (`#14b8a6`)
- **Semantic Status:** Green (`#10b981`) positive/wins, Amber (`#f59e0b`) warnings/experimental notices, Red (`#ef4444`) errors/losses
- **Performance:** Route-level `React.lazy` + `Suspense` code splitting across all 6 dashboard modules and manual vendor chunking (`vendor-react`, `vendor-recharts`).

## Key API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend and ML model load status |
| `GET` | `/api/model/metadata` | Pre-trained model metadata JSON |
| `GET` | `/api/overview/filters` | Ordered seasons & franchises |
| `GET` | `/api/overview` (`/kpis`, `/charts`, `/insights`) | League overview KPIs, charts & insights |
| `GET` | `/api/teams/meta` | All 15 franchises (`is_active_2026` flag) |
| `GET` | `/api/teams/analytics` | Franchise KPIs, comparison, history, phases |
| `GET` | `/api/players/directory` | Searchable, paginated 812-player index |
| `GET` | `/api/players/profile` | Cricket-accurate batting, bowling & phases |
| `GET` | `/api/players/compare` | Side-by-side comparison of any 2 players |
| `GET` | `/api/players/leaderboards` | Batting, bowling & advanced leaderboards |
| `GET` | `/api/venues/meta` | 41 raw → 36 normalized venues & mappings |
| `GET` | `/api/venues/analytics` | Scoring, bat-1st vs chase & trends |
| `GET` | `/api/toss/analytics` | Toss decisions, team/venue outcomes |
| `GET` | `/api/predictions/meta` | Prediction form options & training categories |
| `POST` | `/api/predictions/predict` | Leak-free 14-feature Gradient Boosting estimate |
| `GET` | `/api/model/performance` | Metrics, confusion matrix, baseline & errors |
| `GET` | `/api/model/predictions` | Paginated 244 test-set predictions |
