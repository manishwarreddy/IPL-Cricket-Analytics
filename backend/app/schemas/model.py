from pydantic import BaseModel


class ModelMetadata(BaseModel):
    model_name: str
    prediction_target: str
    prediction_timing: str
    categorical_features: list[str]
    numerical_features: list[str]
    all_features: list[str]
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
