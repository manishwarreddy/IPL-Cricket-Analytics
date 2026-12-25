from fastapi import APIRouter, HTTPException

from app.schemas.model import ModelMetadata
from app.services.ml_service import ml_service

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check() -> dict[str, object]:
    return {
        "status": "ok" if ml_service.is_loaded else "error",
        "model_loaded": ml_service.is_loaded,
        "model_name": ml_service.metadata.model_name if ml_service.metadata else None,
        "error": ml_service.load_error,
    }


@router.get("/model/metadata", response_model=ModelMetadata)
def get_model_metadata() -> ModelMetadata:
    if ml_service.metadata is None:
        raise HTTPException(status_code=503, detail="Model metadata not loaded.")
    return ml_service.metadata
