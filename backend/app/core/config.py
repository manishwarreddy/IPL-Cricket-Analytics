import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
BASE_DIR = Path(__file__).resolve().parents[3]


def _resolve_dir(env_var: str, default_name: str) -> Path:
    """Resolve a data/artifact directory safely regardless of current working directory."""
    raw = os.getenv(env_var, "").strip()
    if not raw:
        return (BASE_DIR / default_name).resolve()

    candidate = Path(raw)
    if candidate.is_absolute():
        return candidate.resolve()

    for anchor in (Path.cwd(), BACKEND_DIR, BASE_DIR):
        resolved = (anchor / candidate).resolve()
        if resolved.is_dir():
            return resolved

    # Fall back to repo-root-relative absolute path for clear error reporting
    return (BASE_DIR / candidate).resolve()


DATA_DIR = _resolve_dir("DATA_DIR", "data")
ML_ARTIFACTS_DIR = _resolve_dir("ML_ARTIFACTS_DIR", "ml_artifacts")

MODEL_PATH = (ML_ARTIFACTS_DIR / "ipl_gradient_boosting_model.pkl").resolve()
METADATA_PATH = (ML_ARTIFACTS_DIR / "model_metadata.json").resolve()
MODEL_COMPARISON_PATH = (ML_ARTIFACTS_DIR / "model_comparison.csv").resolve()
TEST_PREDICTIONS_PATH = (ML_ARTIFACTS_DIR / "test_predictions.csv").resolve()

REQUIRED_ML_ARTIFACTS: tuple[Path, ...] = (
    MODEL_PATH,
    METADATA_PATH,
    MODEL_COMPARISON_PATH,
    TEST_PREDICTIONS_PATH,
)

REQUIRED_DATA_FILES: tuple[Path, ...] = (
    (DATA_DIR / "ipl_matches.csv").resolve(),
    (DATA_DIR / "regular_innings_deliveries.csv").resolve(),
    (DATA_DIR / "super_over_deliveries.csv").resolve(),
    (DATA_DIR / "player_register.csv").resolve(),
    (DATA_DIR / "ipl_match_players.csv").resolve(),
    (DATA_DIR / "ipl_deliveries.csv").resolve(),
)


def validate_required_files(paths: tuple[Path, ...], category: str) -> None:
    """Raise FileNotFoundError listing any missing required files by absolute path."""
    missing = [str(p.resolve()) for p in paths if not p.is_file()]
    if missing:
        raise FileNotFoundError(
            f"Missing required {category} file(s): {', '.join(missing)}"
        )


_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ORIGINS: list[str] = [
    o.strip().rstrip("/") for o in _raw_origins.split(",") if o.strip()
]
