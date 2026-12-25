from pydantic import BaseModel


class VenueNormalizationMapping(BaseModel):
    original_name: str
    normalized_name: str
    reason: str


class VenueMetaItem(BaseModel):
    name: str
    city: str
    matches: int
    original_names: list[str]


class VenuesMetaResponse(BaseModel):
    seasons: list[str]
    teams: list[str]
    venues: list[VenueMetaItem]
    raw_venue_count: int
    normalized_venue_count: int
    normalization_mappings: list[VenueNormalizationMapping]


class VenueKPIs(BaseModel):
    venue_label: str
    total_matches: int
    decided_matches: int
    ties: int
    no_results: int
    avg_first_innings_score: float | None
    avg_second_innings_score: float | None
    highest_innings_total: int | None
    highest_total_detail: str | None
    batting_first_wins: int
    batting_first_win_pct: float | None
    chasing_wins: int
    chasing_win_pct: float | None
    wins_by_runs: int
    wins_by_wickets: int


class VenueSeasonTrendItem(BaseModel):
    season: str
    matches: int
    avg_first_innings: float | None
    avg_second_innings: float | None
    highest_total: int | None


class VenueScoreBucketItem(BaseModel):
    bucket: str
    first_innings: int
    second_innings: int


class VenueLeaderboardItem(BaseModel):
    venue: str
    city: str
    matches: int
    decided_matches: int
    ties: int
    no_results: int
    avg_first_innings: float | None
    avg_second_innings: float | None
    highest_total: int | None
    batting_first_wins: int
    batting_first_win_pct: float | None
    chasing_wins: int
    chasing_win_pct: float | None
    wins_by_runs: int
    wins_by_wickets: int
    original_names: list[str]


class VenueAnalyticsResponse(BaseModel):
    season_filter: str | None
    venue_filter: str | None
    team_filter: str | None
    min_matches_applied: int
    kpis: VenueKPIs
    season_trends: list[VenueSeasonTrendItem]
    score_distribution: list[VenueScoreBucketItem]
    top_scoring_venues: list[VenueLeaderboardItem]
    highest_chasing_venues: list[VenueLeaderboardItem]
    venue_table: list[VenueLeaderboardItem]
    normalization_mappings: list[VenueNormalizationMapping]


class TossKPIs(BaseModel):
    total_matches: int
    total_tosses_recorded: int
    decided_matches: int
    ties: int
    no_results: int
    field_decisions: int
    field_decision_pct: float
    bat_decisions: int
    bat_decision_pct: float
    toss_winner_won_matches: int
    toss_winner_decided_matches: int
    toss_winner_win_pct: float | None
    bat_first_decision_wins: int
    bat_first_decision_decided: int
    bat_first_decision_win_pct: float | None
    field_first_decision_wins: int
    field_first_decision_decided: int
    field_first_decision_win_pct: float | None
    overall_batting_first_wins: int
    overall_batting_first_win_pct: float | None
    overall_chasing_wins: int
    overall_chasing_win_pct: float | None


class TossSeasonTrendItem(BaseModel):
    season: str
    total_tosses: int
    field_decisions: int
    bat_decisions: int
    field_pct: float
    bat_pct: float
    toss_winner_won: int
    toss_winner_win_pct: float | None


class TossTeamStatsItem(BaseModel):
    team: str
    tosses_won: int
    decided_matches: int
    field_decisions: int
    bat_decisions: int
    field_pct: float
    bat_pct: float
    toss_winner_won: int
    toss_winner_win_pct: float | None
    bat_decision_wins: int
    bat_decision_decided: int
    bat_decision_win_pct: float | None
    field_decision_wins: int
    field_decision_decided: int
    field_decision_win_pct: float | None


class TossVenueStatsItem(BaseModel):
    venue: str
    city: str
    matches: int
    field_decisions: int
    bat_decisions: int
    field_pct: float
    bat_pct: float
    toss_winner_won: int
    decided_matches: int
    toss_winner_win_pct: float | None


class TossAnalyticsResponse(BaseModel):
    season_filter: str | None
    venue_filter: str | None
    team_filter: str | None
    min_matches_applied: int
    kpis: TossKPIs
    season_trends: list[TossSeasonTrendItem]
    team_stats: list[TossTeamStatsItem]
    venue_stats: list[TossVenueStatsItem]
