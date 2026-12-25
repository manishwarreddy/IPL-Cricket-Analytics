export interface PlayerDirectoryItem {
  name: string
  role: string
  matches_played: number
  total_runs: number
  wickets: number
  potm_awards: number
  teams: string[]
  seasons_count: number
}

export interface PlayerDirectoryResponse {
  total_count: number
  page: number
  page_size: number
  total_pages: number
  role_counts: Record<string, number>
  items: PlayerDirectoryItem[]
}

export interface PlayerBattingKPIs {
  has_batting_records: boolean
  matches_played: number
  innings_played: number
  not_outs: number
  dismissals: number
  total_runs: number
  highest_score: number
  highest_score_not_out: boolean
  batting_average: number | null
  strike_rate: number
  fours: number
  sixes: number
  boundary_percentage: number
  half_centuries: number
  centuries: number
  ducks: number
  balls_faced: number
}

export interface PlayerConsistencyMetrics {
  mean_innings_score: number
  median_innings_score: number
  std_dev_score: number
  thirty_plus_count: number
  thirty_plus_pct: number
  dot_ball_pct: number
}

export interface InningsDistributionBucket {
  bucket: string
  count: number
}

export interface PlayerBowlingKPIs {
  has_bowling_records: boolean
  innings_bowled: number
  wickets: number
  total_dismissals_in_overs: number
  runs_conceded: number
  legal_balls_bowled: number
  overs_bowled: number
  economy_rate: number | null
  bowling_average: number | null
  bowling_strike_rate: number | null
  best_bowling_figures: string | null
  best_bowling_wickets: number
  best_bowling_runs: number
  four_wicket_hauls: number
  five_wicket_hauls: number
}

export interface PlayerSeasonBattingItem {
  season: string
  matches: number
  innings: number
  runs: number
  balls_faced: number
  dismissals: number
  batting_average: number | null
  strike_rate: number
  fours: number
  sixes: number
  highest_score: number
}

export interface PlayerSeasonBowlingItem {
  season: string
  innings: number
  legal_balls: number
  overs: number
  runs_conceded: number
  wickets: number
  economy_rate: number | null
  bowling_average: number | null
  bowling_strike_rate: number | null
}

export interface PlayerPhaseBattingItem {
  phase: string
  overs_label: string
  runs: number
  balls_faced: number
  strike_rate: number
  fours: number
  sixes: number
  boundary_percentage: number
  dismissals: number
}

export interface PlayerPhaseBowlingItem {
  phase: string
  overs_label: string
  legal_balls: number
  overs: number
  runs_conceded: number
  wickets: number
  economy_rate: number | null
  bowling_strike_rate: number | null
}

export interface PlayerProfileResponse {
  player: string
  role: string
  teams_played: string[]
  seasons_played: string[]
  player_of_match_awards: number
  season_filter: string | null
  team_filter: string | null
  batting: PlayerBattingKPIs
  consistency: PlayerConsistencyMetrics
  innings_distribution: InningsDistributionBucket[]
  bowling: PlayerBowlingKPIs
  season_batting: PlayerSeasonBattingItem[]
  season_bowling: PlayerSeasonBowlingItem[]
  phase_batting: PlayerPhaseBattingItem[]
  phase_bowling: PlayerPhaseBowlingItem[]
}

export interface PlayerComparisonItem {
  player: string
  role: string
  matches_played: number
  potm_awards: number
  has_batting_records: boolean
  has_bowling_records: boolean
  total_runs: number
  batting_average: number | null
  strike_rate: number
  highest_score: number
  highest_score_not_out: boolean
  fours: number
  sixes: number
  balls_faced: number
  wickets: number
  economy_rate: number | null
  bowling_average: number | null
  bowling_strike_rate: number | null
  legal_balls_bowled: number
}

export interface PlayerComparisonResponse {
  season_filter: string | null
  team_filter: string | null
  player_a: PlayerComparisonItem
  player_b: PlayerComparisonItem
}

export interface BattingLeaderboardItem {
  player: string
  role: string
  matches: number
  innings: number
  dismissals: number
  runs: number
  balls_faced: number
  batting_average: number | null
  strike_rate: number
  fours: number
  sixes: number
  boundary_percentage: number
  highest_score: number
}

export interface BowlingLeaderboardItem {
  player: string
  role: string
  innings: number
  legal_balls: number
  overs: number
  runs_conceded: number
  wickets: number
  economy_rate: number
  bowling_average: number | null
  bowling_strike_rate: number | null
  four_w: number
  five_w: number
}

export interface ConsistentBatterItem {
  player: string
  innings: number
  runs: number
  batting_average: number
  strike_rate: number
  thirty_plus_count: number
  thirty_plus_pct: number
  std_dev_score: number
}

export interface BoundaryBatterItem {
  player: string
  runs: number
  balls_faced: number
  fours: number
  sixes: number
  boundary_runs: number
  boundary_percentage: number
  strike_rate: number
}

export interface HighImpactPlayerItem {
  player: string
  role: string
  matches: number
  runs: number
  strike_rate: number
  wickets: number
  economy_rate: number | null
  potm_awards: number
  impact_score: number
}

export interface PotmLeaderItem {
  player: string
  awards: number
  matches: number
  award_rate_pct: number
}

export interface SeasonTopPerformerItem {
  season: string
  top_batter: string
  top_batter_runs: number
  top_batter_sr: number
  top_bowler: string
  top_bowler_wickets: number
  top_bowler_econ: number | null
}

export interface PlayerLeaderboardsResponse {
  season_filter: string | null
  team_filter: string | null
  applied_min_innings: number
  applied_min_balls: number
  applied_min_overs: number
  applied_min_wickets: number
  top_run_scorers: BattingLeaderboardItem[]
  highest_batting_averages: BattingLeaderboardItem[]
  highest_strike_rates: BattingLeaderboardItem[]
  most_fours: BattingLeaderboardItem[]
  most_sixes: BattingLeaderboardItem[]
  top_wicket_takers: BowlingLeaderboardItem[]
  best_economy: BowlingLeaderboardItem[]
  best_bowling_average: BowlingLeaderboardItem[]
  most_consistent_batters: ConsistentBatterItem[]
  boundary_dependent_batters: BoundaryBatterItem[]
  high_impact_players: HighImpactPlayerItem[]
  potm_leaders: PotmLeaderItem[]
  season_top_performers: SeasonTopPerformerItem[]
}
