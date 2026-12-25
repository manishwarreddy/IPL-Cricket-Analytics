from pydantic import BaseModel


class ModelComparisonItem(BaseModel):
    model: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    is_selected: bool


class ConfusionMatrixData(BaseModel):
    tn: int
    fp: int
    fn: int
    tp: int


class ClassificationReportRow(BaseModel):
    label: str
    precision: float
    recall: float
    f1_score: float
    support: int


class OutcomeDistributionItem(BaseModel):
    category: str
    actual: int
    predicted: int


class ProbabilityBucketItem(BaseModel):
    bucket: str
    count: int
    correct: int
    incorrect: int


class ConfidenceBandItem(BaseModel):
    band: str
    total: int
    correct: int
    incorrect: int
    accuracy_pct: float


class TestPredictionItem(BaseModel):
    match_id: int
    start_date: str
    team1: str
    team2: str
    team1_win: int
    predicted_team1_win: int
    correct_prediction: bool
    prob_team1_win: float
    prob_predicted_class: float


class BaselineComparison(BaseModel):
    training_majority_class: int
    training_majority_label: str
    training_majority_pct: float
    dummy_baseline_accuracy_pct: float
    test_majority_class: int
    test_majority_label: str
    test_majority_proportion_pct: float
    gradient_boosting_vs_dummy_pp: float


class ErrorAnalysisSummary(BaseModel):
    total_predictions: int
    correct_count: int
    incorrect_count: int
    accuracy_pct: float
    team1_actual_wins: int
    team2_actual_wins: int
    team1_predicted_wins: int
    team2_predicted_wins: int
    false_positives_t1: int
    false_negatives_t1: int
    probabilities_source: str
    confidence_bands: list[ConfidenceBandItem]
    high_confidence_errors: list[TestPredictionItem]


class ModelPerformanceResponse(BaseModel):
    model_name: str
    prediction_target: str
    prediction_timing: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    training_matches: int
    testing_matches: int
    training_start: str
    training_end: str
    testing_start: str
    testing_end: str
    limitation: str
    categorical_features: list[str]
    numerical_features: list[str]
    all_features: list[str]
    model_comparison: list[ModelComparisonItem]
    baseline: BaselineComparison
    confusion_matrix: ConfusionMatrixData
    classification_report: list[ClassificationReportRow]
    outcome_distribution: list[OutcomeDistributionItem]
    probability_distribution: list[ProbabilityBucketItem]
    error_analysis: ErrorAnalysisSummary


class ModelPredictionsResponse(BaseModel):
    total_count: int
    page: int
    page_size: int
    total_pages: int
    filter_status: str
    items: list[TestPredictionItem]
