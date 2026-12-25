import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = Path(os.getenv("DATA_DIR", str(BASE_DIR / "data")))
ML_ARTIFACTS_DIR = Path(os.getenv("ML_ARTIFACTS_DIR", str(BASE_DIR / "ml_artifacts")))

MODEL_PATH = ML_ARTIFACTS_DIR / "ipl_gradient_boosting_model.pkl"
METADATA_PATH = ML_ARTIFACTS_DIR / "model_metadata.json"
MODEL_COMPARISON_PATH = ML_ARTIFACTS_DIR / "model_comparison.csv"
TEST_PREDICTIONS_PATH = ML_ARTIFACTS_DIR / "test_predictions.csv"

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ORIGINS: list[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]
