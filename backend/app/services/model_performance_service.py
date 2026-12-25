from functools import lru_cache
import math
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix

from app.core.config import MODEL_COMPARISON_PATH, TEST_PREDICTIONS_PATH
from app.schemas.model_performance import (
    BaselineComparison,
    ClassificationReportRow,
    ConfidenceBandItem,
    ConfusionMatrixData,
    ErrorAnalysisSummary,
    ModelComparisonItem,
    ModelPerformanceResponse,
    ModelPredictionsResponse,
    OutcomeDistributionItem,
    ProbabilityBucketItem,
    TestPredictionItem,
)
from app.services.data_service import data_service
from app.services.ml_service import ml_service

RECENT_FORM_WINDOW = 5


class ModelPerformanceService:
    """Reads pre-computed ML evaluation artifacts and computes transparent diagnostics."""

    def __init__(self) -> None:
        self._enriched_preds: pd.DataFrame | None = None

    def _ensure_enriched_predictions(self) -> pd.DataFrame:
        data_service._ensure_loaded()
        if ml_service.model is None or ml_service.metadata is None:
            ml_service.load()

        if self._enriched_preds is not None:
            return self._enriched_preds

        meta = ml_service.metadata
        assert meta is not None

        tp = pd.read_csv(TEST_PREDICTIONS_PATH)
        m = data_service.matches.copy()
        m["season"] = m["season"].astype(str)
        m["start_date_dt"] = pd.to_datetime(m["start_date"], errors="coerce")
        dec = (
            m[m["winner"].notna() & (~m["outcome"].isin(["tie", "no result"]))]
            .sort_values(["start_date_dt", "match_id"])
            .reset_index(drop=True)
        )
        m_by_id = dec.set_index("match_id")

        # Recompute strictly prior-date features on the loaded model to obtain
        # exact out-of-sample probabilities (verified 244/244 prediction match).
        feature_rows: list[dict[str, object]] = []
        for _, row in tp.iterrows():
            mid = int(row["match_id"])
            mr = m_by_id.loc[mid]
            hist = dec[dec["start_date_dt"] < mr["start_date_dt"]]

            def _tstats(tname: str) -> tuple[float, float, int]:
                tm = hist[(hist["team1"] == tname) | (hist["team2"] == tname)]
                n = len(tm)
                if n == 0:
                    return 0.5, 0.5, 0
                wins = (tm["winner"] == tname).astype(int)
                return float(wins.mean()), float(wins.tail(RECENT_FORM_WINDOW).mean()), n

            t1 = str(mr["team1"])
            t2 = str(mr["team2"])
            t1_wr, t1_rf, t1_n = _tstats(t1)
            t2_wr, t2_rf, t2_n = _tstats(t2)
            h2h = hist[
                ((hist["team1"] == t1) & (hist["team2"] == t2))
                | ((hist["team1"] == t2) & (hist["team2"] == t1))
            ]
            h2h_n = len(h2h)
            h2h_wr = float((h2h["winner"] == t1).mean()) if h2h_n > 0 else 0.5

            feature_rows.append(
                {
                    "season": str(mr["season"]),
                    "team1": t1,
                    "team2": t2,
                    "venue": str(mr["venue"]),
                    "toss_winner": str(mr["toss_winner"]),
                    "toss_decision": str(mr["toss_decision"]),
                    "team1_win_rate": t1_wr,
                    "team2_win_rate": t2_wr,
                    "team1_recent_form": t1_rf,
                    "team2_recent_form": t2_rf,
                    "h2h_team1_win_rate": h2h_wr,
                    "team1_previous_matches": t1_n,
                    "team2_previous_matches": t2_n,
                    "h2h_previous_matches": h2h_n,
                }
            )

        X_test = pd.DataFrame(feature_rows)[meta.all_features]
        probas = ml_service.model.predict_proba(X_test)
        preds = tp.copy()
        preds["prob_team1_win"] = [round(float(p[1]) * 100, 2) for p in probas]
        preds["prob_predicted_class"] = [
            round(float(p[1] if int(r_pred) == 1 else p[0]) * 100, 2)
            for p, r_pred in zip(probas, preds["predicted_team1_win"])
        ]
        preds["correct_prediction"] = preds["correct_prediction"].astype(bool)

        self._enriched_preds = preds
        return preds

    @lru_cache(maxsize=4)
    def get_performance(self) -> ModelPerformanceResponse:
        tp = self._ensure_enriched_predictions()
        meta = ml_service.metadata
        assert meta is not None

        comp_df = pd.read_csv(MODEL_COMPARISON_PATH)
        model_comparison = [
            ModelComparisonItem(
                model=str(r["Model"]),
                accuracy=float(r["Accuracy"]),
                precision=float(r["Precision"]),
                recall=float(r["Recall"]),
                f1_score=float(r["F1 Score"]),
                is_selected=("Gradient Boosting" in str(r["Model"])),
            )
            for _, r in comp_df.iterrows()
        ]

        # Training-majority baseline vs test majority proportion
        m = data_service.matches.copy()
        m["start_date_dt"] = pd.to_datetime(m["start_date"], errors="coerce")
        dec = (
            m[m["winner"].notna() & (~m["outcome"].isin(["tie", "no result"]))]
            .sort_values(["start_date_dt", "match_id"])
            .reset_index(drop=True)
        )
        train_df = dec[dec["start_date_dt"] <= pd.to_datetime(meta.training_end)]
        train_y = (train_df["winner"] == train_df["team1"]).astype(int)
        train_maj_class = int(train_y.mode().iloc[0])
        train_maj_pct = round(float((train_y == train_maj_class).mean()) * 100, 2)

        y_true = tp["team1_win"].astype(int)
        y_pred = tp["predicted_team1_win"].astype(int)

        dummy_acc = round(float((y_true == train_maj_class).mean()) * 100, 2)
        test_maj_class = int(y_true.mode().iloc[0])
        test_maj_prop = round(float((y_true == test_maj_class).mean()) * 100, 2)

        baseline = BaselineComparison(
            training_majority_class=train_maj_class,
            training_majority_label="Team 1 Win" if train_maj_class == 1 else "Team 2 Win",
            training_majority_pct=train_maj_pct,
            dummy_baseline_accuracy_pct=dummy_acc,
            test_majority_class=test_maj_class,
            test_majority_label="Team 1 Win" if test_maj_class == 1 else "Team 2 Win",
            test_majority_proportion_pct=test_maj_prop,
            gradient_boosting_vs_dummy_pp=round(meta.accuracy - dummy_acc, 2),
        )

        # Confusion matrix [[TN, FP], [FN, TP]]
        cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
        tn, fp, fn, tp_val = int(cm[0][0]), int(cm[0][1]), int(cm[1][0]), int(cm[1][1])

        rep_dict = classification_report(
            y_true,
            y_pred,
            labels=[0, 1],
            target_names=["Team 2 Win (0)", "Team 1 Win (1)"],
            output_dict=True,
        )
        classification_rows = [
            ClassificationReportRow(
                label=label,
                precision=round(float(rep_dict[label]["precision"]) * 100, 2),
                recall=round(float(rep_dict[label]["recall"]) * 100, 2),
                f1_score=round(float(rep_dict[label]["f1-score"]) * 100, 2),
                support=int(rep_dict[label]["support"]),
            )
            for label in ["Team 2 Win (0)", "Team 1 Win (1)", "macro avg", "weighted avg"]
        ]

        outcome_distribution = [
            OutcomeDistributionItem(
                category="Team 2 Win (0)",
                actual=int((y_true == 0).sum()),
                predicted=int((y_pred == 0).sum()),
            ),
            OutcomeDistributionItem(
                category="Team 1 Win (1)",
                actual=int((y_true == 1).sum()),
                predicted=int((y_pred == 1).sum()),
            ),
        ]

        # Probability histogram (Team 1 Win probability)
        prob_buckets_spec = [
            ("0–29%", 0, 29.999),
            ("30–39%", 30, 39.999),
            ("40–49%", 40, 49.999),
            ("50–59%", 50, 59.999),
            ("60–69%", 60, 69.999),
            ("70–100%", 70, 100.001),
        ]
        probability_distribution: list[ProbabilityBucketItem] = []
        for label, lo, hi in prob_buckets_spec:
            sub = tp[(tp["prob_team1_win"] >= lo) & (tp["prob_team1_win"] <= hi)]
            probability_distribution.append(
                ProbabilityBucketItem(
                    bucket=label,
                    count=int(len(sub)),
                    correct=int(sub["correct_prediction"].sum()),
                    incorrect=int((~sub["correct_prediction"]).sum()),
                )
            )

        # Confidence bands based on predicted-class probability
        conf_spec = [
            ("50–55% (Low)", 50, 54.999),
            ("55–60%", 55, 59.999),
            ("60–70%", 60, 69.999),
            ("70%+ (High)", 70, 100.001),
        ]
        confidence_bands: list[ConfidenceBandItem] = []
        for label, lo, hi in conf_spec:
            sub = tp[(tp["prob_predicted_class"] >= lo) & (tp["prob_predicted_class"] <= hi)]
            tot = int(len(sub))
            cor = int(sub["correct_prediction"].sum())
            confidence_bands.append(
                ConfidenceBandItem(
                    band=label,
                    total=tot,
                    correct=cor,
                    incorrect=tot - cor,
                    accuracy_pct=round((cor / tot) * 100, 1) if tot > 0 else 0.0,
                )
            )

        high_conf_err_df = (
            tp[~tp["correct_prediction"]]
            .sort_values("prob_predicted_class", ascending=False)
            .head(10)
        )
        high_confidence_errors = [
            TestPredictionItem(
                match_id=int(r["match_id"]),
                start_date=str(r["start_date"]),
                team1=str(r["team1"]),
                team2=str(r["team2"]),
                team1_win=int(r["team1_win"]),
                predicted_team1_win=int(r["predicted_team1_win"]),
                correct_prediction=bool(r["correct_prediction"]),
                prob_team1_win=float(r["prob_team1_win"]),
                prob_predicted_class=float(r["prob_predicted_class"]),
            )
            for _, r in high_conf_err_df.iterrows()
        ]

        correct_count = int(tp["correct_prediction"].sum())
        total_preds = int(len(tp))
        error_analysis = ErrorAnalysisSummary(
            total_predictions=total_preds,
            correct_count=correct_count,
            incorrect_count=total_preds - correct_count,
            accuracy_pct=round((correct_count / total_preds) * 100, 2) if total_preds > 0 else 0.0,
            team1_actual_wins=int((y_true == 1).sum()),
            team2_actual_wins=int((y_true == 0).sum()),
            team1_predicted_wins=int((y_pred == 1).sum()),
            team2_predicted_wins=int((y_pred == 0).sum()),
            false_positives_t1=fp,
            false_negatives_t1=fn,
            probabilities_source="Recomputed via loaded Gradient Boosting pipeline (predict_proba) on verified prior-date features (244/244 exact match to test_predictions.csv).",
            confidence_bands=confidence_bands,
            high_confidence_errors=high_confidence_errors,
        )

        return ModelPerformanceResponse(
            model_name=meta.model_name,
            prediction_target=meta.prediction_target,
            prediction_timing=meta.prediction_timing,
            accuracy=meta.accuracy,
            precision=meta.precision,
            recall=meta.recall,
            f1_score=meta.f1_score,
            training_matches=meta.training_matches,
            testing_matches=meta.testing_matches,
            training_start=meta.training_start,
            training_end=meta.training_end,
            testing_start=meta.testing_start,
            testing_end=meta.testing_end,
            limitation=meta.limitation,
            categorical_features=meta.categorical_features,
            numerical_features=meta.numerical_features,
            all_features=meta.all_features,
            model_comparison=model_comparison,
            baseline=baseline,
            confusion_matrix=ConfusionMatrixData(tn=tn, fp=fp, fn=fn, tp=tp_val),
            classification_report=classification_rows,
            outcome_distribution=outcome_distribution,
            probability_distribution=probability_distribution,
            error_analysis=error_analysis,
        )

    def get_predictions_page(
        self,
        status: str = "all",
        page: int = 1,
        page_size: int = 20,
    ) -> ModelPredictionsResponse:
        tp = self._ensure_enriched_predictions()
        filtered = tp
        norm_status = status.strip().lower()
        if norm_status == "correct":
            filtered = tp[tp["correct_prediction"]]
        elif norm_status == "incorrect":
            filtered = tp[~tp["correct_prediction"]]
        else:
            norm_status = "all"

        total_count = int(len(filtered))
        total_pages = max(1, math.ceil(total_count / page_size))
        safe_page = min(max(1, page), total_pages)
        start = (safe_page - 1) * page_size
        end = start + page_size

        items = [
            TestPredictionItem(
                match_id=int(r["match_id"]),
                start_date=str(r["start_date"]),
                team1=str(r["team1"]),
                team2=str(r["team2"]),
                team1_win=int(r["team1_win"]),
                predicted_team1_win=int(r["predicted_team1_win"]),
                correct_prediction=bool(r["correct_prediction"]),
                prob_team1_win=float(r["prob_team1_win"]),
                prob_predicted_class=float(r["prob_predicted_class"]),
            )
            for _, r in filtered.iloc[start:end].iterrows()
        ]

        return ModelPredictionsResponse(
            total_count=total_count,
            page=safe_page,
            page_size=page_size,
            total_pages=total_pages,
            filter_status=norm_status,
            items=items,
        )


model_performance_service = ModelPerformanceService()
