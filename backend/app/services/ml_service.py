import json
from typing import Any

import joblib

from app.core.config import (
    METADATA_PATH,
    MODEL_PATH,
    REQUIRED_ML_ARTIFACTS,
    validate_required_files,
)
from app.schemas.model import ModelMetadata


class MLModelService:
    """Loads and holds the pre-trained Gradient Boosting model and metadata."""

    def __init__(self) -> None:
        self.model: Any = None
        self.metadata: ModelMetadata | None = None
        self.load_error: str | None = None

    def load(self) -> None:
        try:
            validate_required_files(REQUIRED_ML_ARTIFACTS, "ML artifact")
            with open(METADATA_PATH, "r", encoding="utf-8") as f:
                raw_metadata = json.load(f)
            self.metadata = ModelMetadata(**raw_metadata)
            self.model = joblib.load(MODEL_PATH)
            self.load_error = None
        except Exception as exc:
            self.model = None
            self.load_error = str(exc)
            raise

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.metadata is not None


ml_service = MLModelService()
