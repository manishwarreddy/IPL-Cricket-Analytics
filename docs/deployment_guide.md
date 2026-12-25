# Deployment Guide

## Prerequisites

- **Backend:** Python `3.12+` with `scikit-learn==1.6.1` (required to deserialize `ipl_gradient_boosting_model.pkl` cleanly)
- **Frontend:** Node.js `20+` and npm
- **Data & Artifacts:** The `data/` (~118 MB extracted CSVs) and `ml_artifacts/` directories must be mounted or copied to the backend host. Do **not** assume large CSV files are included in a git repo or serverless bundle unless explicitly configured.

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATA_DIR` | `<repo>/data` | Directory containing the 6 IPL CSV files |
| `ML_ARTIFACTS_DIR` | `<repo>/ml_artifacts` | Directory containing model `.pkl`, metadata, comparison & test prediction files |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed frontend origins |

### Frontend (`frontend/.env.example`)
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `""` (empty) | Empty in dev (uses Vite proxy); set to backend base URL in production (e.g., `https://api.example.com`) |

## Build & Start Commands

### Backend (FastAPI + Uvicorn)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
```
Verify readiness via `GET /api/health` (`{"status": "ok", "model_loaded": true, ...}`).

### Frontend (Static SPA Build)
```bash
cd frontend
npm ci
VITE_API_BASE_URL=https://your-backend-origin npm run build
```
Serve the generated `frontend/dist/` directory via any static host (Vercel, Netlify, Cloudflare Pages, or Nginx).
