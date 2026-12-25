from typing import Literal
from pydantic import BaseModel, Field


class PredictionMetaResponse(BaseModel):
    model_name: str
    prediction_target: str
    prediction_timing: str
    training_matches: int
    testing_matches: int
    training_start: str
    training_end: str
    testing_start: str
    testing_end: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    limitation: str
    seasons: list[str]
    known_training_seasons: list[str]
    teams: list[str]
    venues: list[str]
    known_training_venues: list[str]
    toss_decisions: list[str]


class PredictionRequest(BaseModel):
    team1: str = Field(..., min_length=1, description="First team name")
    team2: str = Field(..., min_length=1, description="Second team name")
    venue: str = Field(..., min_length=1, description="Venue name (raw dataset name)")
    season: str = Field(..., min_length=1, description="Season label, e.g. 2026 or 2027")
    toss_winner: str = Field(..., min_length=1, description="Team that won the toss")
    toss_decision: Literal["bat", "field"] = Field(..., description="Toss decision: bat or field")


class PredictionFeaturesSummary(BaseModel):
    season: str
    team1: str
    team2: str
    venue: str
    toss_winner: str
    toss_decision: str
    team1_win_rate: float
    team2_win_rate: float
    team1_recent_form: float
    team2_recent_form: float
    h2h_team1_win_rate: float
    team1_previous_matches: int
    team2_previous_matches: int
    h2h_previous_matches: int


class PredictionResponse(BaseModel):
    predicted_winner: str
    predicted_team1_win: int
    team1: str
    team2: str
    team1_win_probability: float
    team2_win_probability: float
    model_name: str
    prediction_timing: str
    model_accuracy_pct: float
    model_f1_pct: float
    limitation: str
    cutoff_date: str
    historical_matches_considered: int
    features: PredictionFeaturesSummary
    unseen_categories: list[str]
    fallback_notes: list[str]
    explanation: str
