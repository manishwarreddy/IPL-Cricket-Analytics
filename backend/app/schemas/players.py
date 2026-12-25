from pydantic import BaseModel


class PlayerDirectoryItem(BaseModel):
    name: str
    role: str
    matches_played: int
    total_runs: int
    wickets: int
    potm_awards: int
    teams: list[str]
    seasons_count: int


class PlayerDirectoryResponse(BaseModel):
    total_count: int
    page: int
    page_size: int
    total_pages: int
    role_counts: dict[str, int]
    items: list[PlayerDirectoryItem]


class PlayerBattingKPIs(BaseModel):
    has_batting_records: bool
    matches_played: int
    innings_played: int
    not_outs: int
    dismissals: int
    total_runs: int
    highest_score: int
    highest_score_not_out: bool
    batting_average: float | None
    strike_rate: float
    fours: int
    sixes: int
    boundary_percentage: float
    half_centuries: int
    centuries: int
    ducks: int
    balls_faced: int


class PlayerConsistencyMetrics(BaseModel):
    mean_innings_score: float
    median_innings_score: float
    std_dev_score: float
    thirty_plus_count: int
    thirty_plus_pct: float
    dot_ball_pct: float


class InningsDistributionBucket(BaseModel):
    bucket: str
    count: int


class PlayerBowlingKPIs(BaseModel):
    has_bowling_records: bool
    innings_bowled: int
    wickets: int
    total_dismissals_in_overs: int
    runs_conceded: int
    legal_balls_bowled: int
    overs_bowled: float
    economy_rate: float | None
    bowling_average: float | None
    bowling_strike_rate: float | None
    best_bowling_figures: str | None
    best_bowling_wickets: int
    best_bowling_runs: int
    four_wicket_hauls: int
    five_wicket_hauls: int


class PlayerSeasonBattingItem(BaseModel):
    season: str
    matches: int
    innings: int
    runs: int
    balls_faced: int
    dismissals: int
    batting_average: float | None
    strike_rate: float
    fours: int
    sixes: int
    highest_score: int


class PlayerSeasonBowlingItem(BaseModel):
    season: str
    innings: int
    legal_balls: int
    overs: float
    runs_conceded: int
    wickets: int
    economy_rate: float | None
    bowling_average: float | None
    bowling_strike_rate: float | None


class PlayerPhaseBattingItem(BaseModel):
    phase: str
    overs_label: str
    runs: int
    balls_faced: int
    strike_rate: float
    fours: int
    sixes: int
    boundary_percentage: float
    dismissals: int


class PlayerPhaseBowlingItem(BaseModel):
    phase: str
    overs_label: str
    legal_balls: int
    overs: float
    runs_conceded: int
    wickets: int
    economy_rate: float | None
    bowling_strike_rate: float | None


class PlayerProfileResponse(BaseModel):
    player: str
    role: str
    teams_played: list[str]
    seasons_played: list[str]
    player_of_match_awards: int
    season_filter: str | None
    team_filter: str | None
    batting: PlayerBattingKPIs
    consistency: PlayerConsistencyMetrics
    innings_distribution: list[InningsDistributionBucket]
    bowling: PlayerBowlingKPIs
    season_batting: list[PlayerSeasonBattingItem]
    season_bowling: list[PlayerSeasonBowlingItem]
    phase_batting: list[PlayerPhaseBattingItem]
    phase_bowling: list[PlayerPhaseBowlingItem]


class PlayerComparisonItem(BaseModel):
    player: str
    role: str
    matches_played: int
    potm_awards: int
    has_batting_records: bool
    has_bowling_records: bool
    total_runs: int
    batting_average: float | None
    strike_rate: float
    highest_score: int
    highest_score_not_out: bool
    fours: int
    sixes: int
    balls_faced: int
    wickets: int
    economy_rate: float | None
    bowling_average: float | None
    bowling_strike_rate: float | None
    legal_balls_bowled: int


class PlayerComparisonResponse(BaseModel):
    season_filter: str | None
    team_filter: str | None
    player_a: PlayerComparisonItem
    player_b: PlayerComparisonItem


class BattingLeaderboardItem(BaseModel):
    player: str
    role: str
    matches: int
    innings: int
    dismissals: int
    runs: int
    balls_faced: int
    batting_average: float | None
    strike_rate: float
    fours: int
    sixes: int
    boundary_percentage: float
    highest_score: int


class BowlingLeaderboardItem(BaseModel):
    player: str
    role: str
    innings: int
    legal_balls: int
    overs: float
    runs_conceded: int
    wickets: int
    economy_rate: float
    bowling_average: float | None
    bowling_strike_rate: float | None
    four_w: int
    five_w: int


class ConsistentBatterItem(BaseModel):
    player: str
    innings: int
    runs: int
    batting_average: float
    strike_rate: float
    thirty_plus_count: int
    thirty_plus_pct: float
    std_dev_score: float


class BoundaryBatterItem(BaseModel):
    player: str
    runs: int
    balls_faced: int
    fours: int
    sixes: int
    boundary_runs: int
    boundary_percentage: float
    strike_rate: float


class HighImpactPlayerItem(BaseModel):
    player: str
    role: str
    matches: int
    runs: int
    strike_rate: float
    wickets: int
    economy_rate: float | None
    potm_awards: int
    impact_score: float


class PotmLeaderItem(BaseModel):
    player: str
    awards: int
    matches: int
    award_rate_pct: float


class SeasonTopPerformerItem(BaseModel):
    season: str
    top_batter: str
    top_batter_runs: int
    top_batter_sr: float
    top_bowler: str
    top_bowler_wickets: int
    top_bowler_econ: float | None


class PlayerLeaderboardsResponse(BaseModel):
    season_filter: str | None
    team_filter: str | None
    applied_min_innings: int
    applied_min_balls: int
    applied_min_overs: int
    applied_min_wickets: int
    top_run_scorers: list[BattingLeaderboardItem]
    highest_batting_averages: list[BattingLeaderboardItem]
    highest_strike_rates: list[BattingLeaderboardItem]
    most_fours: list[BattingLeaderboardItem]
    most_sixes: list[BattingLeaderboardItem]
    top_wicket_takers: list[BowlingLeaderboardItem]
    best_economy: list[BowlingLeaderboardItem]
    best_bowling_average: list[BowlingLeaderboardItem]
    most_consistent_batters: list[ConsistentBatterItem]
    boundary_dependent_batters: list[BoundaryBatterItem]
    high_impact_players: list[HighImpactPlayerItem]
    potm_leaders: list[PotmLeaderItem]
    season_top_performers: list[SeasonTopPerformerItem]
