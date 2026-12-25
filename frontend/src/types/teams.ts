export interface TeamMetadataItem {
  name: string
  is_active_2026: boolean
  first_season: string
  last_season: string
  seasons_played: number
  total_matches: number
}

export interface TeamsMetaResponse {
  seasons: string[]
  teams: TeamMetadataItem[]
  active_2026_count: number
  historical_count: number
}

export interface TeamPerformanceKPIs {
  team: string
  is_active_2026: boolean
  matches_played: number
  wins: number
  losses: number
  ties: number
  no_results: number
  decided_matches: number
  win_percentage: number
  total_runs_scored: number
  total_wickets_taken: number
  bowling_wickets: number
  avg_innings_score: number
  run_rate: number
}

export interface TeamBattingStats {
  total_runs: number
  runs_off_bat: number
  extras: number
  innings_count: number
  avg_runs_per_innings: number
  legal_balls_faced: number
  overs_faced: number
  run_rate: number
  fours: number
  sixes: number
  total_boundaries: number
  boundary_percentage: number
  powerplay_runs: number
  powerplay_run_rate: number
  powerplay_boundaries: number
  avg_powerplay_score: number
  middle_runs: number
  death_runs: number
  death_run_rate: number
}

export interface TeamBowlingStats {
  wickets: number
  total_dismissals: number
  runs_conceded: number
  legal_balls_bowled: number
  overs_bowled: number
  economy_rate: number
  bowling_average: number
  bowling_strike_rate: number
  powerplay_wickets: number
  middle_wickets: number
  death_wickets: number
}

export interface TeamPhaseBreakdownItem {
  phase: string
  overs_label: string
  runs_scored: number
  wickets_lost: intOrNum
  batting_run_rate: number
  boundaries: number
  avg_score_per_innings: number
  wickets_taken: number
  bowling_economy_rate: number
}

type intOrNum = number

export interface TeamSeasonPerformanceItem {
  season: string
  matches: number
  wins: number
  losses: number
  ties: number
  no_results: number
  decided_matches: number
  win_percentage: number
  total_runs: number
  avg_innings_score: number
  run_rate: number
}

export interface TeamComparisonSummary {
  team: string
  is_active_2026: boolean
  matches_played: number
  wins: number
  losses: number
  ties: number
  no_results: number
  decided_matches: number
  win_percentage: number
  total_runs: number
  avg_score: number
  total_wickets: number
  bowling_wickets: number
  run_rate: number
  fours: number
  sixes: number
  economy_rate: number
}

export interface HeadToHeadSummary {
  matches: number
  team_a_wins: number
  team_b_wins: number
  ties: number
  no_results: number
}

export interface TeamComparisonBlock {
  team_a: TeamComparisonSummary
  team_b: TeamComparisonSummary
  head_to_head: HeadToHeadSummary
}

export interface LeagueTeamPhaseItem {
  team: string
  is_active_2026: boolean
  matches_played: number
  wins: number
  losses: number
  win_percentage: number
  total_runs: number
  innings_count: number
  avg_innings_score: number
  run_rate: number
  total_wickets: number
  avg_powerplay_score: number
  powerplay_run_rate: number
  powerplay_boundaries: number
  powerplay_runs: number
  middle_runs: number
  death_runs: number
  powerplay_wickets_lost: number
  middle_wickets_lost: number
  death_wickets_lost: number
}

export interface TeamInsightItem {
  key: string
  title: string
  metric_type: string
  team: string
  is_active_2026: boolean
  primary_value: string
  sample_detail: string
}

export interface TeamAnalyticsResponse {
  selected_team: string
  compare_team: string | null
  season_filter: string | null
  kpis: TeamPerformanceKPIs
  batting: TeamBattingStats
  bowling: TeamBowlingStats
  phase_breakdown: TeamPhaseBreakdownItem[]
  historical_by_season: TeamSeasonPerformanceItem[]
  comparison: TeamComparisonBlock | NoneOrString
  league_powerplay_and_teams: LeagueTeamPhaseItem[]
  insights: TeamInsightItem[]
}

type NoneOrString = TeamComparisonBlock | null
