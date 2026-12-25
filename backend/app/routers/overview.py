from fastapi import APIRouter, Query

from app.schemas.overview import (
    FilterOptions,
    OverviewCharts,
    OverviewInsights,
    OverviewKPIs,
    OverviewResponse,
)
from app.services.data_service import data_service

router = APIRouter(prefix="/api/overview", tags=["overview"])


@router.get("/filters", response_model=FilterOptions)
def get_overview_filters() -> FilterOptions:
    return data_service.get_filter_options()


@router.get("", response_model=OverviewResponse)
def get_overview(
    season: str | None = Query(default=None, description="Filter by IPL season"),
    team: str | None = Query(default=None, description="Filter by IPL franchise"),
) -> OverviewResponse:
    return data_service.get_overview(season=season, team=team)


@router.get("/kpis", response_model=OverviewKPIs)
def get_overview_kpis(
    season: str | None = Query(default=None),
    team: str | None = Query(default=None),
) -> OverviewKPIs:
    return data_service.get_overview(season=season, team=team).kpis


@router.get("/charts", response_model=OverviewCharts)
def get_overview_charts(
    season: str | None = Query(default=None),
    team: str | None = Query(default=None),
) -> OverviewCharts:
    return data_service.get_overview(season=season, team=team).charts


@router.get("/insights", response_model=OverviewInsights)
def get_overview_insights(
    season: str | None = Query(default=None),
    team: str | None = Query(default=None),
) -> OverviewInsights:
    return data_service.get_overview(season=season, team=team).insights
