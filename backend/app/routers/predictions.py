from fastapi import APIRouter, HTTPException

from app.schemas.predictions import (
    PredictionMetaResponse,
    PredictionRequest,
    PredictionResponse,
)
from app.services.prediction_service import prediction_service

router = APIRouter(prefix="/api/predictions", tags=["predictions"])


@router.get("/meta", response_model=PredictionMetaResponse)
def get_prediction_meta() -> PredictionMetaResponse:
    return prediction_service.get_meta()


@router.post("/predict", response_model=PredictionResponse)
def predict_match(req: PredictionRequest) -> PredictionResponse:
    t1 = req.team1.strip()
    t2 = req.team2.strip()
    tw = req.toss_winner.strip()

    if not t1 or not t2 or not req.venue.strip() or not req.season.strip():
        raise HTTPException(status_code=422, detail="All required fields must be provided.")
    if t1 == t2:
        raise HTTPException(status_code=422, detail="Team 1 and Team 2 must be different franchises.")
    if tw not in (t1, t2):
        raise HTTPException(
            status_code=422,
            detail="Toss winner must be either Team 1 or Team 2.",
        )

    try:
        return prediction_service.predict(req)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Model inference failed: {exc}",
        ) from exc
