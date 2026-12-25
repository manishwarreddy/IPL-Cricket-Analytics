export interface VenueNormalizationMapping {
  original_name: string
  normalized_name: string
  reason: string
}

export interface VenueMetaItem {
  name: string
  city: string
  matches: number
  original_names: string[]
}

export interface VenuesMetaResponse {
  seasons: string[]
  teams: string[]
  venues: VenueMetaItem[]
  raw_venue_count: number
  normalized_venue_count: number
  normalization_mappings: VenueNormalizationMapping[]
}

export interface VenueKPIs {
  venue_label: string
  total_matches: number
  decided_matches: number
  ties: number
  no_results: number
  avg_first_innings_score: number | null
  avg_second_innings_score: number | null
  highest_innings_total: number | null
  highest_total_detail: string | null
  batting_first_wins: number
  batting_first_win_pct: number | null
  chasing_wins: number
  chasing_win_pct: number | null
  wins_by_runs: number
  wins_by_wickets: number
}

export interface VenueSeasonTrendItem {
  season: string
  matches: number
  avg_first_innings: number | null
  avg_second_innings: number | null
  highest_total: number | null
}

export interface VenueScoreBucketItem {
  bucket: string
  first_innings: number
  second_innings: number
}

export interface VenueLeaderboardItem {
  venue: string
  city: string
  matches: number
  decided_matches: number
  ties: number
  no_results: number
  avg_first_innings: number | null
  avg_second_innings: number | null
  highest_total: number | null
  batting_first_wins: number
  batting_first_win_pct: number | null
  chasing_wins: number
  chasing_win_pct: number | null
  wins_by_runs: number
  wins_by_wickets: number
  original_names: string[]
}

export interface VenueAnalyticsResponse {
  season_filter: string | null
  venue_filter: string | null
  team_filter: string | null
  min_matches_applied: number
  kpis: VenueKPIs
  season_trends: VenueSeasonTrendItem[]
  score_distribution: VenueScoreBucketItem[]
  top_scoring_venues: VenueLeaderboardItem[]
  highest_chasing_venues: VenueLeaderboardItem[]
  venue_table: VenueLeaderboardItem[]
  normalization_mappings: VenueNormalizationMapping[]
}

export interface TossKPIs {
  total_matches: number
  total_tosses_recorded: number
  decided_matches: number
  ties: number
  no_results: number
  field_decisions: number
  field_decision_pct: number
  bat_decisions: number
  bat_decision_pct: number
  toss_winner_won_matches: number
  toss_winner_decided_matches: number
  toss_winner_win_pct: number | null
  bat_first_decision_wins: number
  bat_first_decision_decided: number
  bat_first_decision_win_pct: number | null
  field_first_decision_wins: number
  field_first_decision_decided: number
  field_first_decision_win_pct: number | null
  overall_batting_first_wins: number
  overall_batting_first_win_pct: number | null
  overall_chasing_wins: number
  overall_chasing_win_pct: number | null
}

export interface TossSeasonTrendItem {
  season: string
  total_tosses: number
  field_decisions: number
  bat_decisions: number
  field_pct: number
  bat_pct: number
  toss_winner_won: number
  toss_winner_win_pct: number | null
}

export interface TossTeamStatsItem {
  team: string
  tosses_won: number
  decided_matches: number
  field_decisions: number
  bat_decisions: number
  field_pct: number
  bat_pct: number
  toss_winner_won: number
  toss_winner_win_pct: number | null
  bat_decision_wins: number
  bat_decision_decided: number
  bat_decision_win_pct: number | null
  field_decision_wins: number
  field_decision_decided: number
  field_decision_win_pct: number | null
}

export interface TossVenueStatsItem {
  venue: string
  city: string
  matches: number
  field_decisions: number
  bat_decisions: number
  field_pct: number
  bat_pct: number
  toss_winner_won: number
  decided_matches: number
  toss_winner_win_pct: number | null
}

export interface TossAnalyticsResponse {
  season_filter: string | null
  venue_filter: string | null
  team_filter: string | null
  min_matches_applied: number
  kpis: TossKPIs
  season_trends: TossSeasonTrendItem[]
  team_stats: TossTeamStatsItem[]
  venue_stats: TossVenueStatsItem[]
}
