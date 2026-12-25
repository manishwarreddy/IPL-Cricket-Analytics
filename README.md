# IPL Cricket Analytics

**Player Performance Analysis, Team Comparison, Venue & Toss Analytics, and Match Outcome Prediction Using Machine Learning**

An academic full-stack analytics platform built on historical Indian Premier League (IPL) match and ball-by-ball data (`2007/08` through `2026`).

## Dataset Summary

- **1,243** IPL matches (`1,218` decided, `16` ties, `9` no-results)
- **19** IPL seasons (`2007/08` to `2026`)
- **15** historical IPL franchises (`10` participating in 2026, `5` historical)
- **812** IPL squad players in `ipl_match_players.csv` (`19,066` global entries in `player_register.csv`)
- **295,732** total delivery records including Super Overs (`295,557` regular-innings deliveries + `175` Super Over deliveries)
- **41** raw venue names normalized cleanly to **36** distinct physical grounds (preserving source CSVs untouched)

> **Model Notice:** The deployed **Gradient Boosting Classifier** is an **experimental pre-match model** achieving **50.00% accuracy** (F1: **52.71%**) on 244 chronological test matches (`2023-05-01` to `2026-05-31`). It is **not** a reliable guaranteed predictor or production-grade forecasting system.

## Dashboard Modules

1. **Overview** — League KPIs (explicitly excluding Super Overs from primary regular-innings totals), 5 dynamic analytical insights, season/team filters, and 6 Recharts visualizations.
2. **Team Analytics** — All 15 franchises (`2026 Active` vs `Historical`), 10 team KPIs, side-by-side head-to-head comparison, historical season trends, batting/bowling profiles, phase splits, and sortable leaderboard.
3. **Player Analytics** — Searchable & paginated directory of all 812 IPL players, 12 cricket-accurate batting KPIs, bowling profiles & phase trends, configurable batting/bowling leaderboards, advanced consistency/boundary/impact rankings, and player comparison.
4. **Venue & Toss Analytics** — Normalized venue scoring, batting-first vs chasing outcomes, season trends, score distribution, normalization disclosure map, toss decision trends, team/venue toss breakdowns, and statistical association notes.
5. **Match Predictions** — Post-toss, pre-match estimator using the existing Gradient Boosting pipeline with leak-free prior-match features, probability visualization, unseen-category notes, validation, and local session history.
6. **Model Performance** — Honest evaluation dashboard comparing all 5 candidate models against the `45.49%` training-majority DummyClassifier baseline, 2×2 confusion matrix, classification report, probability & confidence error analysis, methodology, and paginated test-set explorer.

## Tech Stack

- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, pandas, numpy, joblib, scikit-learn `1.6.1`

## Quick Start (Local Development)

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Health check: `http://127.0.0.1:8000/api/health`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App URL: `http://127.0.0.1:5173/` (proxies `/api` to `http://127.0.0.1:8000`)

## Documentation

- [Project Architecture](docs/project_architecture.md)
- [Data Dictionary](docs/data_dictionary.md)
- [ML Methodology](docs/ml_methodology.md)
- [Deployment Guide](docs/deployment_guide.md)
