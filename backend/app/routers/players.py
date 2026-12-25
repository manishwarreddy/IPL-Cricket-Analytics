from fastapi import APIRouter, HTTPException, Query

from app.schemas.players import (
    PlayerComparisonResponse,
    PlayerDirectoryResponse,
    PlayerLeaderboardsResponse,
    PlayerProfileResponse,
)
from app.services.data_service import data_service
from app.services.player_service import player_service

router = APIRouter(prefix="/api/players", tags=["players"])


@router.get("/directory", response_model=PlayerDirectoryResponse)
def get_players_directory(
    search: str | None = Query(default=None, description="Search player by name"),
    season: str | None = Query(default=None, description="Filter by IPL season"),
    team: str | None = Query(default=None, description="Filter by IPL franchise"),
    role: str | None = Query(default=None, description="Filter by inferred career role"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=5, le=200),
) -> PlayerDirectoryResponse:
    data_service._ensure_loaded()
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return player_service.get_directory(
        search=search,
        season=season,
        team=team,
        role=role,
        page=page,
        page_size=page_size,
    )


@router.get("/profile", response_model=PlayerProfileResponse)
def get_player_profile(
    player: str = Query(..., description="Exact IPL player name"),
    season: str | None = Query(default=None, description="Optional IPL season filter"),
    team: str | None = Query(default=None, description="Optional IPL franchise filter"),
) -> PlayerProfileResponse:
    all_players = player_service.get_all_player_names()
    if player not in all_players:
        raise HTTPException(status_code=404, detail=f"Unknown player: {player}")
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return player_service.get_player_profile(player=player, season=season, team=team)


@router.get("/compare", response_model=PlayerComparisonResponse)
def compare_players(
    player_a: str = Query(..., description="First player name"),
    player_b: str = Query(..., description="Second player name"),
    season: str | None = Query(default=None),
    team: str | None = Query(default=None),
) -> PlayerComparisonResponse:
    all_players = player_service.get_all_player_names()
    if player_a not in all_players:
        raise HTTPException(status_code=404, detail=f"Unknown player: {player_a}")
    if player_b not in all_players:
        raise HTTPException(status_code=404, detail=f"Unknown player: {player_b}")
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return player_service.compare_players(
        player_a=player_a, player_b=player_b, season=season, team=team
    )


@router.get("/leaderboards", response_model=PlayerLeaderboardsResponse)
def get_player_leaderboards(
    season: str | None = Query(default=None),
    team: str | None = Query(default=None),
    min_innings: int = Query(default=15, ge=1, le=200),
    min_balls: int = Query(default=150, ge=1, le=3000),
    min_overs: int = Query(default=20, ge=1, le=300),
) -> PlayerLeaderboardsResponse:
    data_service._ensure_loaded()
    if season and season not in data_service.season_order:
        raise HTTPException(status_code=404, detail=f"Unknown season: {season}")
    if team and team not in data_service.teams_list:
        raise HTTPException(status_code=404, detail=f"Unknown team: {team}")
    return player_service.get_leaderboards(
        season=season,
        team=team,
        min_innings=min_innings,
        min_balls=min_balls,
        min_overs=min_overs,
    )
