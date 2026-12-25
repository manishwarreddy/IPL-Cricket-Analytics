from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import CORS_ORIGINS
from app.routers.health import router as health_router
from app.routers.model_performance import router as model_performance_router
from app.routers.overview import router as overview_router
from app.routers.players import router as players_router
from app.routers.predictions import router as predictions_router
from app.routers.teams import router as teams_router
from app.routers.venues_toss import router as venues_toss_router
from app.services.data_service import data_service
from app.services.ml_service import ml_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ml_service.load()
    data_service.load()
    yield


app = FastAPI(
    title="IPL Cricket Analytics API",
    version="0.1.0",
    description="Backend API for IPL Player Performance, Team Comparison, and Match Outcome Prediction.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(model_performance_router)
app.include_router(overview_router)
app.include_router(teams_router)
app.include_router(players_router)
app.include_router(venues_toss_router)
app.include_router(predictions_router)
