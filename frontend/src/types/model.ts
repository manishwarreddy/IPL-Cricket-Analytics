export interface ModelMetadata {
  model_name: string
  prediction_target: string
  prediction_timing: string
  categorical_features: string[]
  numerical_features: string[]
  all_features: string[]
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
}
