export interface ModelComparisonItem {
  model: string
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  is_selected: boolean
}

export interface ConfusionMatrixData {
  tn: number
  fp: number
  fn: number
  tp: number
}

export interface ClassificationReportRow {
  label: string
  precision: number
  recall: number
  f1_score: number
  support: number
}

export interface OutcomeDistributionItem {
  category: string
  actual: number
  predicted: number
}

export interface ProbabilityBucketItem {
  bucket: string
  count: number
  correct: number
  incorrect: number
}

export interface ConfidenceBandItem {
  band: string
  total: number
  correct: number
  incorrect: number
  accuracy_pct: number
}

export interface TestPredictionItem {
  match_id: number
  start_date: string
  team1: string
  team2: string
  team1_win: number
  predicted_team1_win: number
  correct_prediction: boolean
  prob_team1_win: number
  prob_predicted_class: number
}

export interface BaselineComparison {
  training_majority_class: number
  training_majority_label: string
  training_majority_pct: number
  dummy_baseline_accuracy_pct: number
  test_majority_class: number
  test_majority_label: string
  test_majority_proportion_pct: number
  gradient_boosting_vs_dummy_pp: number
}

export interface ErrorAnalysisSummary {
  total_predictions: number
  correct_count: number
  incorrect_count: number
  accuracy_pct: number
  team1_actual_wins: number
  team2_actual_wins: number
  team1_predicted_wins: number
  team2_predicted_wins: number
  false_positives_t1: number
  false_negatives_t1: number
  probabilities_source: string
  confidence_bands: ConfidenceBandItem[]
  high_confidence_errors: TestPredictionItem[]
}

export interface ModelPerformanceResponse {
  model_name: string
  prediction_target: string
  prediction_timing: string
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  training_matches: number
  testing_matches: number
  training_start: string
  training_end: string
  testing_start: string
  testing_end: string
  limitation: string
  categorical_features: string[]
  numerical_features: string[]
  all_features: string[]
  model_comparison: ModelComparisonItem[]
  baseline: BaselineComparison
  confusion_matrix: ConfusionMatrixData
  classification_report: ClassificationReportRow[]
  outcome_distribution: OutcomeDistributionItem[]
  probability_distribution: ProbabilityBucketItem[]
  error_analysis: ErrorAnalysisSummary
}

export interface ModelPredictionsResponse {
  total_count: number
  page: number
  page_size: number
  total_pages: number
  filter_status: string
  items: TestPredictionItem[]
}
