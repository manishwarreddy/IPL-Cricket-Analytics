from pydantic import BaseModel


class TeamMetadataItem(BaseModel):
    name: str
    is_active_2026: bool
    first_season: str
    last_season: str
    seasons_played: int
    total_matches: int


class TeamsMetaResponse(BaseModel):
    seasons: list[str]
    teams: list[TeamMetadataItem]
    active_2026_count: int
    historical_count: int


class TeamPerformanceKPIs(BaseModel):
    team: str
    is_active_2026: bool
    matches_played: int
    wins: int
    losses: int
    ties: int
    no_results: int
    decided_matches: int
    win_percentage: float
    total_runs_scored: int
    total_wickets_taken: int
    bowling_wickets: int
    avg_innings_score: float
    run_rate: float


class TeamBattingStats(BaseModel):
    total_runs: int
    runs_off_bat: int
    extras: int
    innings_count: int
    avg_runs_per_innings: float
    legal_balls_faced: int
    overs_faced: float
    run_rate: float
    fours: int
    sixes: int
    total_boundaries: int
    boundary_percentage: float
    powerplay_runs: int
    powerplay_run_rate: float
    powerplay_boundaries: int
    avg_powerplay_score: float
    middle_runs: int
    death_runs: int
    death_run_rate: float


class TeamBowlingStats(BaseModel):
    wickets: int
    total_dismissals: int
    runs_conceded: int
    legal_balls_bowled: int
    overs_bowled: float
    economy_rate: float
    bowling_average: float
    bowling_strike_rate: float
    powerplay_wickets: int
    middle_wickets: int
    death_wickets: int


class TeamPhaseBreakdownItem(BaseModel):
    phase: str
    overs_label: str
    runs_scored: int
    wickets_lost: int
    batting_run_rate: float
    boundaries: int
    avg_score_per_innings: float
    wickets_taken: int
    bowling_economy_rate: float


class TeamSeasonPerformanceItem(BaseModel):
    season: str
    matches: int
    wins: int
    losses: int
    ties: int
    no_results: int
    decided_matches: int
    win_percentage: float
    total_runs: int
    avg_innings_score: float
    run_rate: float


class TeamComparisonSummary(BaseModel):
    team: str
    is_active_2026: bool
    matches_played: int
    wins: int
    losses: int
    ties: int
    no_results: int
    decided_matches: int
    win_percentage: float
    total_runs: int
    avg_score: float
    total_wickets: int
    bowling_wickets: int
    run_rate: float
    fours: int
    sixes: int
    economy_rate: float


class HeadToHeadSummary(BaseModel):
    matches: int
    team_a_wins: int
    team_b_wins: int
    ties: int
    no_results: int


class TeamComparisonBlock(BaseModel):
    team_a: TeamComparisonSummary
    team_b: TeamComparisonSummary
    head_to_head: HeadToHeadSummary


class LeagueTeamPhaseItem(BaseModel):
    team: str
    is_active_2026: bool
    matches_played: int
    wins: int
    losses: int
    win_percentage: float
    total_runs: int
    innings_count: int
    avg_innings_score: float
    run_rate: float
    total_wickets: int
    avg_powerplay_score: float
    powerplay_run_rate: float
    powerplay_boundaries: int
    powerplay_runs: int
    middle_runs: int
    death_runs: int
    powerplay_wickets_lost: int
    middle_wickets_lost: int
    death_wickets_lost: int


class TeamInsightItem(BaseModel):
    key: str
    title: str
    metric_type: str
    team: str
    is_active_2026: bool
    primary_value: str
    sample_detail: str


class TeamAnalyticsResponse(BaseModel):
    selected_team: str
    compare_team: str | None
    season_filter: str | None
    kpis: TeamPerformanceKPIs
    batting: TeamBattingStats
    bowling: TeamBowlingStats
    phase_breakdown: list[TeamPhaseBreakdownItem]
    historical_by_season: list[TeamSeasonPerformanceItem]
    comparison: TeamComparisonBlock | None
    league_powerplay_and_teams: list[LeagueTeamPhaseItem]
    insights: list[TeamInsightItem]
