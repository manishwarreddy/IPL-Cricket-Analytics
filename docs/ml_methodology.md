# Machine Learning Methodology & Evaluation

## Objective & Timing

Binary classification predicting **`team1_win`** (`1` = Team 1 wins, `0` = Team 2 wins) **after the toss and before the first ball**.

## Existing Pre-Trained Pipeline (`ml_artifacts/`)

- **Model:** `sklearn.pipeline.Pipeline` (`scikit-learn==1.6.1`)
  - `preprocessor`: `ColumnTransformer` with `OneHotEncoder(handle_unknown='ignore')` on categorical features and `SimpleImputer(strategy='median')` on numerical features
  - `classifier`: `GradientBoostingClassifier(learning_rate=0.05, max_depth=2, n_estimators=150, random_state=42)`
- **Chronological Split:** `1,218` decided matches (ties & no-results excluded)
  - Training: **974** matches (`2008-04-18` to `2023-04-30`, Team 1 win rate `51.03%`)
  - Testing: **244** matches (`2023-05-01` to `2026-05-31`, Team 1 win rate `45.49%`, Team 2 win rate `54.51%`)
- **Why chronological:** Random splitting leaks future team strength and venue scoring evolution into earlier matches, inflating apparent accuracy.

## 14 Input Features

- **Categorical (6):** `season`, `team1`, `team2`, `venue` (original raw names), `toss_winner`, `toss_decision`
- **Numerical (8, strictly prior decided matches only):**
  - `team1_win_rate`, `team2_win_rate` (fallback `0.50` if `0` prior matches)
  - `team1_recent_form`, `team2_recent_form` (rolling 5-match prior win rate; fallback `0.50` if `0` prior matches)
  - `h2h_team1_win_rate` (prior meetings win rate for Team 1; fallback `0.50` if `0` prior meetings)
  - `team1_previous_matches`, `team2_previous_matches`, `h2h_previous_matches`

Exact reproduction check against `test_predictions.csv`: **244 / 244** matching predictions.

## Model Comparison Results (`model_comparison.csv`)

| Model | Accuracy | Precision (T1) | Recall (T1) | F1 Score (T1) |
| :--- | ---: | ---: | ---: | ---: |
| Original Logistic Regression | 45.08% | 42.18% | 55.86% | 48.06% |
| Original Random Forest | 43.44% | 38.46% | 40.54% | 39.47% |
| Improved Logistic Regression | 45.90% | 41.73% | 47.75% | 44.54% |
| Improved Random Forest | 47.54% | 43.41% | 50.45% | 46.67% |
| **Gradient Boosting (Deployed)** | **50.00%** | **46.26%** | **61.26%** | **52.71%** |

- **Training-Majority Dummy Baseline:** `45.49%` on the test set (majority training class `Team 1 Win`).
- **Test-Set Majority Class Proportion:** `54.51%` (`Team 2 Win` — reported separately for context, not a valid training baseline).

## Confusion Matrix (`test_predictions.csv`, `n = 244`)

- `TN = 54` | `FP = 79`
- `FN = 43` | `TP = 68`
- Correct: `122` (`50.00%`) | Incorrect: `122` (`50.00%`)

## Limitations

This model is **experimental** and **not production-grade**. Accuracy near `50%` reflects both the limited information available before the first ball (no live match state, player lineups, injuries, pitch wear, or weather) and the inherent variance of T20 cricket. Predictions must be interpreted solely as statistical estimates.
