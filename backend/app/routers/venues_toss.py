from fastapi import APIRouter, HTTPException, Query

from app.schemas.venues_toss import (
    TossAnalyticsResponse,
    VenueAnalyticsResponse,
    VenuesMetaResponse,
)
from app.services.data_service import data_service
from app.services.venue_toss_service import venue_toss_service

router = APIRouter(tags=["venues & toss"])


@router.get("/api/venues/meta", response_model=VenuesMetaResponse)
def get_venues_meta() -> VenuesMetaResponse:
    return venue_toss_service.get_venues_meta()


@router.get("/api/venues/analytics", response_model=VenueAnalyticsResponse)
def get_venue_analytics(
    season: str | None = Query(default=None, description="Optional IPL season filter"),
    venue: str | None = Query(default=None, description="Optional normalized venue filter"),
    team: str | None = Query(default=None, description="Optional IPL franchise filter"),
    min_matches: int = Query(default=10, ge=1, le=100),
) -> VenueAnalyticsResponse:
    data_service._ensure_loaded()
    valid_venues = venue_toss_service.get_normalized_venues()
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if venue and venue not in valid_venues:
        raise HTTPException(status_code=404, detail=f"Unknown venue: {venue}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return venue_toss_service.get_venue_analytics(
        season=season,
        venue=venue,
        team=team,
        min_matches=min_matches,
    )


@router.get("/api/toss/analytics", response_model=TossAnalyticsResponse)
def get_toss_analytics(
    season: str | None = Query(default=None, description="Optional IPL season filter"),
    venue: str | None = Query(default=None, description="Optional normalized venue filter"),
    team: str | None = Query(default=None, description="Optional IPL franchise filter"),
    min_matches: int = Query(default=10, ge=1, le=100),
) -> TossAnalyticsResponse:
    data_service._ensure_loaded()
    valid_venues = venue_toss_service.get_normalized_venues()
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if venue and venue not in valid_venues:
        raise HTTPException(status_code=404, detail=f"Unknown venue: {venue}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return venue_toss_service.get_toss_analytics(
        season=season,
        venue=venue,
        team=team,
        min_matches=min_matches,
    )
