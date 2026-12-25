from fastapi import APIRouter, Query

from app.schemas.model_performance import (
    ModelPerformanceResponse,
    ModelPredictionsResponse,
)
from app.services.model_performance_service import model_performance_service

router = APIRouter(prefix="/api/model", tags=["model performance"])


@router.get("/performance", response_model=ModelPerformanceResponse)
def get_model_performance() -> ModelPerformanceResponse:
    return model_performance_service.get_performance()


@router.get("/predictions", response_model=ModelPredictionsResponse)
def get_model_predictions(
    status: str = Query(default="all", description="Filter: all, correct, or incorrect"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=5, le=100),
) -> ModelPredictionsResponse:
    return model_performance_service.get_predictions_page(
        status=status,
        page=page,
        page_size=page_size,
    )
