export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNAVAILABLE';
export type ScoringMode = 'ML_B' | 'RULES_A' | 'MANUAL_REVIEW';

export type ReasonCategory =
  | 'PRICE'
  | 'SERVICE'
  | 'RELATIONSHIP'
  | 'COMPLIANCE_RELATED'
  | 'UNKNOWN';

export type EvidenceGrade = 'REPORTED_CONCERN' | 'INDICATOR_ONLY' | 'INSUFFICIENT';

export type ActionCode =
  | 'RELATIONSHIP_REVIEW'
  | 'SERVICE_RECOVERY'
  | 'TARIFF_REVIEW'
  | 'COMPLIANCE_FOLLOWUP'
  | 'MANUAL_INVESTIGATION';

export type ConcessionStatus =
  | 'NOT_REQUESTED'
  | 'PENDING_APPROVAL'
  | 'APPROVAL_UNAVAILABLE'
  | 'DENIED'
  | 'BLOCKED_CONFLICTING_EVIDENCE';

export type DecisionType = 'APPROVE_REVIEW' | 'REJECT' | 'ESCALATE_MANUAL';

export type ValueBasis =
  | 'INTEREST_MARGIN_PROXY'
  | 'PLANNING_CONTRIBUTION'
  | 'VALIDATED_CONTRIBUTION'
  | 'UNAVAILABLE';

export type CalibrationStatus =
  | 'UNCALIBRATED_PROXY'
  | 'SCENARIO_ASSUMPTION'
  | 'CALIBRATED'
  | 'UNAVAILABLE';

export type PageKey =
  | 'overview'
  | 'portfolio'
  | 'risk'
  | 'case360'
  | 'interventions'
  | 'economics'
  | 'governance'
  | 'audit';

export interface ObservedSignal {
  signal_id: string;
  field: string;
  label: string;
  value: number | string | null;
  unit: string;
  reference_period: string;
  source: string;
  is_stale?: boolean;
}

export interface CandidateReason {
  category: ReasonCategory;
  evidence_grade: EvidenceGrade;
  signal_refs: string[];
  summary: string;
  limitation: string;
}

export interface MissingSource {
  source: string;
  status: 'NOT_AVAILABLE' | 'INSUFFICIENT_HISTORY' | 'INVALID_DATE' | 'STALE';
  note: string;
}

export interface InteractionEvent {
  date: string;
  title: string;
  detail: string;
}

export interface EconomicsEstimate {
  horizon_months: number;
  currency: string;
  value_basis: ValueBasis;
  value_source_period: string | null;
  value_fallback_used: boolean;
  contribution_at_stake_usd: number | null;
  risk_score_raw: number | null;
  calibration_status: CalibrationStatus;
  p0_assumed: number | null;
  effectiveness_relative: number | null;
  delta_p_absolute: number | null;
  intervention_cost_usd: number | null;
  discount_cost_usd: number | null;
  net_benefit_usd: number | null;
  break_even_effectiveness: number | null;
  budget_available_usd: number | null;
  approval_id: string | null;
  concession_status: ConcessionStatus;
  block_reason: string | null;
  scenario_id: string;
  economics_version: string;
  missing_assumptions: string[];
  is_stand_in: boolean;
  annual_revenue_usd: number | null;
  contribution_margin_pct: number | null;
  assumed_uplift_pct: number | null;
}

export interface InterventionOption {
  action_code: ActionCode;
  title: string;
  is_recommended: boolean;
  is_non_price: boolean;
  estimated_cost_usd: number | null;
  approval_required: string;
  eligibility_note: string;
  blocked_reason?: string;
}

export interface CaseDetail {
  case_id: string;
  client_id: string;
  client_name: string;
  assigned_manager: string;
  as_of_date: string;
  data_freshness_hours: number;
  tenure_months: number | null;
  lifecycle_stage: 'First year' | 'Second year' | 'Established' | 'Unknown';
  scoring_mode: ScoringMode;
  model_version: string;
  fallback_reason: string | null;
  risk_score: number | null;
  risk_level: RiskLevel;
  payment_history_months: number;
  activity_series: number[];
  observed_signals: ObservedSignal[];
  candidate_reasons: CandidateReason[];
  primary_reason: ReasonCategory;
  conflicting_evidence: boolean;
  missing_sources: MissingSource[];
  concession_status: ConcessionStatus;
  concession_block_reason?: string | null;
  recommended_action: InterventionOption;
  alternative_actions: InterventionOption[];
  economics: EconomicsEstimate;
  interactions: InteractionEvent[];
  demo_tag?: 'TYPICAL' | 'HARD' | 'FAILURE' | 'EDGE_CASE' | 'STABLE';
}

export interface DecisionPayload {
  decision: DecisionType;
  action_code: ActionCode;
  actor: string;
  comment?: string;
}

export interface DecisionRecord extends DecisionPayload {
  decision_id: string;
  case_id: string;
  client_name: string;
  as_of_date: string;
  scoring_mode: ScoringMode;
  model_version: string;
  concession_status: ConcessionStatus;
  created_at: string;
}
