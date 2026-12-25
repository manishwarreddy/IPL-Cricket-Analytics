export type NavPageId =
  | 'overview'
  | 'teams'
  | 'players'
  | 'venue-toss'
  | 'predictions'
  | 'model-performance'

export interface HealthStatus {
  status: string
  model_loaded: boolean
  model_name: string | null
  error: string | null
}

export interface FilterOptions {
  seasons: string[]
  teams: string[]
}

export interface OverviewKPIs {
  total_matches: number
  regular_deliveries: number
  super_over_deliveries: number
  total_deliveries_all: number
  seasons_count: number
  franchises_count: number
  registered_players_count: number
  active_ipl_players_count: number
  regular_runs: number
  super_over_runs: number
  total_runs_all: number
  super_overs_included_in_primary: boolean
}

export interface MatchesBySeasonItem {
  season: string
  matches: number
}

export interface AvgFirstInningsItem {
  season: string
  avg_score: number
  innings_count: number
}

export interface TopTeamRunsItem {
  team: string
  total_runs: number
  runs_off_bat: number
  extras: number
  matches: number
}

export interface TopPlayerRunsItem {
  player: string
  runs: number
  balls_faced: number
  strike_rate: number
  fours: number
  sixes: number
}

export interface SeasonChampionItem {
  season: string
  champion: string
  runner_up: string
  venue: string
  final_date: string
  margin: string
}

export interface PhaseRunRateItem {
  phase: string
  overs_label: string
  runs: number
  legal_balls: number
  overs: number
  run_rate: number
}

export interface OverviewCharts {
  matches_by_season: MatchesBySeasonItem[]
  avg_first_innings_by_season: AvgFirstInningsItem[]
  top_teams_by_runs: TopTeamRunsItem[]
  top_players_by_runs: TopPlayerRunsItem[]
  champions_by_season: SeasonChampionItem[]
  phase_run_rates: PhaseRunRateItem[]
}

export interface MostSuccessfulTeamInsight {
  team: string
  wins: number
  matches_played: number
  win_pct: number
}

export interface HighestScoringSeasonInsight {
  season: string
  total_runs: number
  avg_first_innings_score: number
  matches: number
}

export interface HighestScoringPlayerInsight {
  player: string
  total_runs: number
  balls_faced: number
  strike_rate: number
}

export interface MostFrequentVenueInsight {
  venue: string
  city: string
  matches: number
  share_pct: number
}

export interface HighestRunRatePhaseInsight {
  phase: string
  overs_label: string
  run_rate: number
  total_runs: number
}

export interface OverviewInsights {
  most_successful_team: MostSuccessfulTeamInsight | null
  highest_scoring_season: HighestScoringSeasonInsight | null
  highest_scoring_player: HighestScoringPlayerInsight | null
  most_frequent_venue: MostFrequentVenueInsight | null
  highest_run_rate_phase: HighestRunRatePhaseInsight | null
}

export interface OverviewResponse {
  season_filter: string | NoneOrString
  team_filter: string | NoneOrString
  kpis: OverviewKPIs
  charts: OverviewCharts
  insights: OverviewInsights
}

type NoneOrString = string | null
