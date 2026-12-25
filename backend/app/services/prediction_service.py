import pandas as pd

from app.schemas.predictions import (
    PredictionFeaturesSummary,
    PredictionMetaResponse,
    PredictionRequest,
    PredictionResponse,
)
from app.services.data_service import data_service
from app.services.ml_service import ml_service

RECENT_FORM_WINDOW = 5
FALLBACK_WIN_RATE = 0.5


class PredictionService:
    """Generates leak-free pre-match features and serves Gradient Boosting predictions."""

    def __init__(self) -> None:
        self._decided_matches: pd.DataFrame | None = None
        self._known_categories: dict[str, set[str]] | None = None
        self._raw_venues: list[str] = []

    def _ensure_ready(self) -> tuple[pd.DataFrame, dict[str, set[str]]]:
        data_service._ensure_loaded()
        if ml_service.model is None or ml_service.metadata is None:
            ml_service.load()

        if self._decided_matches is None or not self._raw_venues:
            m = data_service.matches.copy()
            m["season"] = m["season"].astype(str)
            m["start_date_dt"] = pd.to_datetime(m["start_date"], errors="coerce")
            decided = (
                m[m["winner"].notna() & (~m["outcome"].isin(["tie", "no result"]))]
                .sort_values(["start_date_dt", "match_id"])
                .reset_index(drop=True)
            )
            self._raw_venues = sorted(m["venue"].dropna().unique().tolist())
            self._decided_matches = decided

        if self._known_categories is None:
            cat_encoder = ml_service.model.named_steps["preprocessor"].named_transformers_["categorical"]
            cat_cols = ml_service.metadata.categorical_features
            self._known_categories = {
                col: {str(v) for v in vals}
                for col, vals in zip(cat_cols, cat_encoder.categories_)
            }

        return self._decided_matches, self._known_categories

    def get_meta(self) -> PredictionMetaResponse:
        _, known_cats = self._ensure_ready()
        meta = ml_service.metadata
        assert meta is not None

        # Include historical seasons plus upcoming 2027 option
        seasons = list(data_service.season_order)
        if "2027" not in seasons:
            seasons.append("2027")

        return PredictionMetaResponse(
            model_name=meta.model_name,
            prediction_target=meta.prediction_target,
            prediction_timing=meta.prediction_timing,
            training_matches=meta.training_matches,
            testing_matches=meta.testing_matches,
            training_start=meta.training_start,
            training_end=meta.training_end,
            testing_start=meta.testing_start,
            testing_end=meta.testing_end,
            accuracy=meta.accuracy,
            precision=meta.precision,
            recall=meta.recall,
            f1_score=meta.f1_score,
            limitation=meta.limitation,
            seasons=seasons,
            known_training_seasons=sorted(known_cats.get("season", set())),
            teams=data_service.teams_list,
            venues=self._raw_venues,
            known_training_venues=sorted(known_cats.get("venue", set())),
            toss_decisions=["bat", "field"],
        )

    def predict(self, req: PredictionRequest) -> PredictionResponse:
        decided, known_cats = self._ensure_ready()
        meta = ml_service.metadata
        assert meta is not None

        team1 = req.team1.strip()
        team2 = req.team2.strip()
        venue = req.venue.strip()
        season = req.season.strip()
        toss_winner = req.toss_winner.strip()
        toss_decision = req.toss_decision.strip().lower()

        # Leak-free temporal cutoff:
        # If the selected season exists in historical data, use only matches strictly before
        # that season's first match date (except when predicting an upcoming post-dataset fixture
        # in the latest season? No—strictly before the season start avoids leakage for ALL historical seasons).
        season_rows = decided[decided["season"] == season]
        if len(season_rows) > 0:
            cutoff_dt = season_rows["start_date_dt"].min()
            hist = decided[decided["start_date_dt"] < cutoff_dt]
            cutoff_label = f"Before {cutoff_dt.strftime('%Y-%m-%d')} (start of Season {season})"
        else:
            hist = decided
            max_dt = decided["start_date_dt"].max()
            cutoff_label = f"Through {max_dt.strftime('%Y-%m-%d')} (all completed IPL matches)"

        fallback_notes: list[str] = []

        def team_history(team_name: str) -> tuple[float, float, int]:
            tm = hist[(hist["team1"] == team_name) | (hist["team2"] == team_name)]
            n = int(len(tm))
            if n == 0:
                fallback_notes.append(
                    f"{team_name} has 0 decided matches before this cutoff; using neutral 0.50 fallback for win rate & recent form (matching original training pipeline)."
                )
                return FALLBACK_WIN_RATE, FALLBACK_WIN_RATE, 0
            wins = (tm["winner"] == team_name).astype(int)
            win_rate = float(wins.mean())
            recent_form = float(wins.tail(RECENT_FORM_WINDOW).mean())
            if n < RECENT_FORM_WINDOW:
                fallback_notes.append(
                    f"{team_name} has only {n} prior decided match(es); recent form uses all {n} available match(es) instead of {RECENT_FORM_WINDOW}."
                )
            return win_rate, recent_form, n

        t1_wr, t1_rf, t1_prev = team_history(team1)
        t2_wr, t2_rf, t2_prev = team_history(team2)

        h2h_df = hist[
            ((hist["team1"] == team1) & (hist["team2"] == team2))
            | ((hist["team1"] == team2) & (hist["team2"] == team1))
        ]
        h2h_prev = int(len(h2h_df))
        if h2h_prev == 0:
            h2h_wr = FALLBACK_WIN_RATE
            fallback_notes.append(
                f"No prior head-to-head decided matches between {team1} and {team2} before this cutoff; using neutral 0.50 fallback for H2H win rate."
            )
        else:
            h2h_wr = float((h2h_df["winner"] == team1).mean())

        # Track unseen categorical values (safe because OneHotEncoder uses handle_unknown='ignore')
        unseen_categories: list[str] = []
        for col, val in [
            ("season", season),
            ("team1", team1),
            ("team2", team2),
            ("venue", venue),
            ("toss_winner", toss_winner),
            ("toss_decision", toss_decision),
        ]:
            if val not in known_cats.get(col, set()):
                unseen_categories.append(f"{col}: {val}")

        # Build exact 14-feature DataFrame in metadata order
        feature_row = {
            "season": season,
            "team1": team1,
            "team2": team2,
            "venue": venue,
            "toss_winner": toss_winner,
            "toss_decision": toss_decision,
            "team1_win_rate": t1_wr,
            "team2_win_rate": t2_wr,
            "team1_recent_form": t1_rf,
            "team2_recent_form": t2_rf,
            "h2h_team1_win_rate": h2h_wr,
            "team1_previous_matches": t1_prev,
            "team2_previous_matches": t2_prev,
            "h2h_previous_matches": h2h_prev,
        }
        ordered_df = pd.DataFrame([feature_row])[meta.all_features]

        pred_class = int(ml_service.model.predict(ordered_df)[0])
        proba = ml_service.model.predict_proba(ordered_df)[0]
        team2_prob = float(proba[0])
        team1_prob = float(proba[1])
        predicted_winner = team1 if pred_class == 1 else team2

        explanation = (
            f"Based on {len(hist)} decided historical IPL matches ({cutoff_label}), "
            f"{team1} entered with a {t1_wr * 100:.1f}% win rate ({t1_prev} matches) and "
            f"{t1_rf * 100:.0f}% recent 5-match form, compared to {team2}'s "
            f"{t2_wr * 100:.1f}% win rate ({t2_prev} matches) and {t2_rf * 100:.0f}% recent form. "
            f"Head-to-head: {h2h_wr * 100:.1f}% for {team1} across {h2h_prev} prior meeting(s). "
            f"Toss: {toss_winner} elected to {toss_decision}."
        )

        return PredictionResponse(
            predicted_winner=predicted_winner,
            predicted_team1_win=pred_class,
            team1=team1,
            team2=team2,
            team1_win_probability=round(team1_prob * 100, 2),
            team2_win_probability=round(team2_prob * 100, 2),
            model_name=meta.model_name,
            prediction_timing=meta.prediction_timing,
            model_accuracy_pct=meta.accuracy,
            model_f1_pct=meta.f1_score,
            limitation=meta.limitation,
            cutoff_date=cutoff_label,
            historical_matches_considered=int(len(hist)),
            features=PredictionFeaturesSummary(
                season=season,
                team1=team1,
                team2=team2,
                venue=venue,
                toss_winner=toss_winner,
                toss_decision=toss_decision,
                team1_win_rate=round(t1_wr, 4),
                team2_win_rate=round(t2_wr, 4),
                team1_recent_form=round(t1_rf, 4),
                team2_recent_form=round(t2_rf, 4),
                h2h_team1_win_rate=round(h2h_wr, 4),
                team1_previous_matches=t1_prev,
                team2_previous_matches=t2_prev,
                h2h_previous_matches=h2h_prev,
            ),
            unseen_categories=unseen_categories,
            fallback_notes=fallback_notes,
            explanation=explanation,
        )


prediction_service = PredictionService()
