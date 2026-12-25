# IPL Cricket Analytics — Phase 0 Architecture

## Directory Structure

- `IPL_Cricket_Analytics_Datasets.zip`: Original dataset archive (untouched)
- `IPL_ML_Artifacts.zip`: Original ML artifacts archive (untouched)
- `data/`: Extracted CSV datasets
- `ml_artifacts/`: Pre-trained Gradient Boosting model, metadata JSON, model comparison CSV, and test predictions CSV
- `backend/`: FastAPI backend + Python virtual environment (`scikit-learn==1.6.1`, `pandas`, `numpy`, `joblib`, `fastapi`, `uvicorn`)
- `frontend/`: React + Vite + TypeScript + Tailwind CSS + Lucide icons application
- `docs/`: Project documentation

## Design Tokens

- Background: Dark navy (`#060b16`, `#0b1324`)
- Primary Highlights: Cyan (`#06b6d4`) & Teal (`#14b8a6`)
- Semantic Status: Green (`#10b981`) positive, Amber (`#f59e0b`) warning, Red (`#ef4444`) critical
