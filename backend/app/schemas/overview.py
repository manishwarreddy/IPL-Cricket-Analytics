from pydantic import BaseModel


class FilterOptions(BaseModel):
    seasons: list[str]
    teams: list[str]


class OverviewKPIs(BaseModel):
    total_matches: int
    regular_deliveries: int
    super_over_deliveries: int
    total_deliveries_all: int
    seasons_count: int
    franchises_count: int
    registered_players_count: int
    active_ipl_players_count: int
    regular_runs: int
    super_over_runs: int
    total_runs_all: int
    super_overs_included_in_primary: bool


class MatchesBySeasonItem(BaseModel):
    season: str
    matches: int


class AvgFirstInningsItem(BaseModel):
    season: str
    avg_score: float
    innings_count: int


class TopTeamRunsItem(BaseModel):
    team: str
    total_runs: int
    runs_off_bat: int
    extras: int
    matches: int


class TopPlayerRunsItem(BaseModel):
    player: str
    runs: int
    balls_faced: int
    strike_rate: float
    fours: int
    sixes: int


class SeasonChampionItem(BaseModel):
    season: str
    champion: str
    runner_up: str
    venue: str
    final_date: str
    margin: str


class PhaseRunRateItem(BaseModel):
    phase: str
    overs_label: str
    runs: int
    legal_balls: int
    overs: float
    run_rate: float


class MostSuccessfulTeamInsight(BaseModel):
    team: str
    wins: int
    matches_played: int
    win_pct: float


class HighestScoringSeasonInsight(BaseModel):
    season: str
    total_runs: int
    avg_first_innings_score: float
    matches: int


class HighestScoringPlayerInsight(BaseModel):
    player: str
    total_runs: int
    balls_faced: int
    strike_rate: float


class MostFrequentVenueInsight(BaseModel):
    venue: str
    city: str
    matches: int
    share_pct: float


class HighestRunRatePhaseInsight(BaseModel):
    phase: str
    overs_label: str
    run_rate: float
    total_runs: int


class OverviewInsights(BaseModel):
    most_successful_team: MostSuccessfulTeamInsight | None
    highest_scoring_season: HighestScoringSeasonInsight | None
    highest_scoring_player: HighestScoringPlayerInsight | None
    most_frequent_venue: MostFrequentVenueInsight | None
    highest_run_rate_phase: HighestRunRatePhaseInsight | None


class OverviewCharts(BaseModel):
    matches_by_season: list[MatchesBySeasonItem]
    avg_first_innings_by_season: list[AvgFirstInningsItem]
    top_teams_by_runs: list[TopTeamRunsItem]
    top_players_by_runs: list[TopPlayerRunsItem]
    champions_by_season: list[SeasonChampionItem]
    phase_run_rates: list[PhaseRunRateItem]


class OverviewResponse(BaseModel):
    season_filter: str | None
    team_filter: str | None
    kpis: OverviewKPIs
    charts: OverviewCharts
    insights: OverviewInsights
