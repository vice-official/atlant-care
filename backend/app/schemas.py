from typing import List, Literal, Optional, Union
from pydantic import BaseModel

RiskLevel = Literal["HIGH", "MEDIUM", "LOW", "UNAVAILABLE"]
ScoringMode = Literal["ML_B", "RULES_A", "MANUAL_REVIEW"]
ReasonCategory = Literal["PRICE", "SERVICE", "RELATIONSHIP", "COMPLIANCE_RELATED", "UNKNOWN"]
EvidenceGrade = Literal["REPORTED_CONCERN", "INDICATOR_ONLY", "INSUFFICIENT"]
ActionCode = Literal[
    "RELATIONSHIP_REVIEW",
    "SERVICE_RECOVERY",
    "TARIFF_REVIEW",
    "COMPLIANCE_FOLLOWUP",
    "MANUAL_INVESTIGATION",
]
ConcessionStatus = Literal[
    "NOT_REQUESTED",
    "PENDING_APPROVAL",
    "APPROVAL_UNAVAILABLE",
    "DENIED",
    "BLOCKED_CONFLICTING_EVIDENCE",
]
DecisionType = Literal["APPROVE_REVIEW", "REJECT", "ESCALATE_MANUAL"]
MissingStatus = Literal["NOT_AVAILABLE", "INSUFFICIENT_HISTORY", "INVALID_DATE", "STALE"]
ValueBasis = Literal[
    "INTEREST_MARGIN_PROXY",
    "PLANNING_CONTRIBUTION",
    "VALIDATED_CONTRIBUTION",
    "UNAVAILABLE",
]
CalibrationStatus = Literal["UNCALIBRATED_PROXY", "SCENARIO_ASSUMPTION", "CALIBRATED", "UNAVAILABLE"]


class ObservedSignal(BaseModel):
    signal_id: str
    field: str
    label: str
    value: Optional[Union[float, int, str]]
    unit: str
    reference_period: str
    source: str
    is_stale: bool = False


class CandidateReason(BaseModel):
    category: ReasonCategory
    evidence_grade: EvidenceGrade
    signal_refs: List[str]
    summary: str
    limitation: str


class MissingSource(BaseModel):
    source: str
    status: MissingStatus
    note: str


class EconomicsEstimate(BaseModel):
    horizon_months: int = 3
    currency: str = "USD"
    value_basis: ValueBasis = "PLANNING_CONTRIBUTION"
    value_source_period: Optional[str] = "2026-Q3"
    value_fallback_used: bool = False
    contribution_at_stake_usd: Optional[float] = None
    risk_score_raw: Optional[float] = None
    calibration_status: CalibrationStatus = "SCENARIO_ASSUMPTION"
    p0_assumed: Optional[float] = None
    effectiveness_relative: Optional[float] = None
    delta_p_absolute: Optional[float] = None
    intervention_cost_usd: Optional[float] = None
    discount_cost_usd: Optional[float] = 0.0
    net_benefit_usd: Optional[float] = None
    break_even_effectiveness: Optional[float] = None
    budget_available_usd: Optional[float] = None
    approval_id: Optional[str] = None
    concession_status: ConcessionStatus = "NOT_REQUESTED"
    block_reason: Optional[str] = None
    scenario_id: str = "M3-BASE-3M"
    economics_version: str = "M3-v1.0"
    missing_assumptions: List[str]
    is_stand_in: bool = True
    annual_revenue_usd: Optional[float] = None
    contribution_margin_pct: Optional[float] = None
    assumed_uplift_pct: Optional[float] = None


class InterventionOption(BaseModel):
    action_code: ActionCode
    title: str
    is_recommended: bool
    is_non_price: bool
    estimated_cost_usd: Optional[float]
    approval_required: str
    eligibility_note: str
    blocked_reason: Optional[str] = None


class InteractionEvent(BaseModel):
    date: str
    title: str
    detail: str


class CaseDetail(BaseModel):
    case_id: str
    client_id: str
    client_name: str
    assigned_manager: str
    as_of_date: str
    data_freshness_hours: int
    tenure_months: Optional[int]
    lifecycle_stage: Literal["First year", "Second year", "Established", "Unknown"]
    scoring_mode: ScoringMode
    model_version: str
    fallback_reason: Optional[str]
    risk_score: Optional[int]
    risk_level: RiskLevel
    payment_history_months: int
    activity_series: List[int] = []
    observed_signals: List[ObservedSignal]
    candidate_reasons: List[CandidateReason]
    primary_reason: ReasonCategory
    conflicting_evidence: bool
    missing_sources: List[MissingSource]
    concession_status: ConcessionStatus
    concession_block_reason: Optional[str] = None
    recommended_action: InterventionOption
    alternative_actions: List[InterventionOption]
    economics: EconomicsEstimate
    interactions: List[InteractionEvent] = []
    demo_tag: Optional[Literal["TYPICAL", "HARD", "FAILURE", "EDGE_CASE", "STABLE"]] = None


class DecisionPayload(BaseModel):
    decision: DecisionType
    action_code: ActionCode
    actor: str
    comment: Optional[str] = None


class DecisionRecord(DecisionPayload):
    decision_id: str
    case_id: str
    client_name: str
    as_of_date: str
    scoring_mode: ScoringMode
    model_version: str
    concession_status: ConcessionStatus
    created_at: str
