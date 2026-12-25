from fastapi import APIRouter, HTTPException, Query

from app.schemas.teams import TeamAnalyticsResponse, TeamsMetaResponse
from app.services.data_service import data_service
from app.services.team_service import team_service

router = APIRouter(prefix="/api/teams", tags=["teams"])


@router.get("/meta", response_model=TeamsMetaResponse)
def get_teams_meta() -> TeamsMetaResponse:
    return team_service.get_teams_meta()


@router.get("/analytics", response_model=TeamAnalyticsResponse)
def get_team_analytics(
    team: str = Query(..., description="Primary IPL franchise name"),
    season: str | None = Query(default=None, description="Optional IPL season filter"),
    compare_team: str | None = Query(
        default=None, description="Optional second franchise for side-by-side comparison"
    ),
) -> TeamAnalyticsResponse:
    data_service._ensure_loaded()
    if team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    if compare_team and compare_team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown comparison team: {compare_team}")
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")

    return team_service.get_team_analytics(
        team=team,
        season=season,
        compare_team=compare_team,
    )
