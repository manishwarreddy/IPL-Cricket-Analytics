export interface PredictionMetaResponse {
  model_name: string
  prediction_target: string
  prediction_timing: string
  training_matches: number
  testing_matches: number
  training_start: string
  training_end: string
  testing_start: string
  testing_end: string
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  limitation: string
  seasons: string[]
  known_training_seasons: string[]
  teams: string[]
  venues: string[]
  known_training_venues: string[]
  toss_decisions: string[]
}

export interface PredictionRequest {
  team1: string
  team2: string
  venue: string
  season: string
  toss_winner: string
  toss_decision: 'bat' | 'field'
}

export interface PredictionFeaturesSummary {
  season: string
  team1: string
  team2: string
  venue: string
  toss_winner: string
  toss_decision: string
  team1_win_rate: number
  team2_win_rate: number
  team1_recent_form: number
  team2_recent_form: number
  h2h_team1_win_rate: number
  team1_previous_matches: number
  team2_previous_matches: number
  h2h_previous_matches: number
}

export interface PredictionResponse {
  predicted_winner: string
  predicted_team1_win: number
  team1: string
  team2: string
  team1_win_probability: number
  team2_win_probability: number
  model_name: string
  prediction_timing: string
  model_accuracy_pct: number
  model_f1_pct: number
  limitation: string
  cutoff_date: string
  historical_matches_considered: number
  features: PredictionFeaturesSummary
  unseen_categories: string[]
  fallback_notes: string[]
  explanation: string
}

export interface PredictionHistoryEntry {
  id: string
  timestamp: string
  team1: string
  team2: string
  venue: string
  season: string
  toss_winner: string
  toss_decision: 'bat' | 'field'
  predicted_winner: string
  team1_win_probability: number
  team2_win_probability: number
}
