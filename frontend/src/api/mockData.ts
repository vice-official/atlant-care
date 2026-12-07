import { CaseDetail, ValueBasis } from '@/types/api';
import {
  calculateEconomics,
  evaluateInterventions,
  resolvePrimaryReason,
} from '@/engine/interventionEngine';

function buildCase(
  base: Omit<
    CaseDetail,
    | 'primary_reason'
    | 'conflicting_evidence'
    | 'concession_block_reason'
    | 'recommended_action'
    | 'alternative_actions'
    | 'economics'
  > & {
    contribution_at_stake_usd: number | null;
    value_basis: ValueBasis;
    p0_assumed: number | null;
    effectiveness_relative: number | null;
    annual_revenue_usd: number | null;
    margin_pct: number | null;
  }
): CaseDetail {
  const { primary, conflicting } = resolvePrimaryReason(base.candidate_reasons);
  const { recommended, alternatives, effectiveConcessionStatus, blockReason } =
    evaluateInterventions({
      reasons: base.candidate_reasons,
      conflicting,
      scoringMode: base.scoring_mode,
      concessionStatus: base.concession_status,
    });
  const economics = calculateEconomics({
    contributionAtStakeUsd: base.contribution_at_stake_usd,
    p0Assumed: base.p0_assumed,
    effectivenessRelative: base.effectiveness_relative,
    interventionCostUsd: recommended.estimated_cost_usd,
    discountCostUsd: 0,
    horizonMonths: 3,
    valueBasis: base.value_basis,
    riskScoreRaw: base.risk_score !== null ? base.risk_score / 100 : null,
    concessionStatus: effectiveConcessionStatus,
    blockReason,
    annualRevenueUsd: base.annual_revenue_usd,
    marginPct: base.margin_pct,
  });

  return {
    ...base,
    primary_reason: primary,
    conflicting_evidence: conflicting,
    concession_status: effectiveConcessionStatus,
    concession_block_reason: blockReason,
    recommended_action: recommended,
    alternative_actions: alternatives,
    economics,
  };
}

export const MOCK_CASES: CaseDetail[] = [
  buildCase({
    case_id: 'CASE-2026-08-1042',
    client_id: 'C-1042',
    client_name: 'Meridian Group',
    assigned_manager: 'RM-07',
    as_of_date: '2026-08-31',
    data_freshness_hours: 6,
    tenure_months: 19,
    lifecycle_stage: 'Second year',
    scoring_mode: 'RULES_A',
    model_version: 'rules-v1.0-demo',
    fallback_reason: null,
    risk_score: 78,
    risk_level: 'HIGH',
    payment_history_months: 6,
    activity_series: [112, 108, 99, 88, 81, 68],
    concession_status: 'NOT_REQUESTED',
    demo_tag: 'TYPICAL',
    contribution_at_stake_usd: 2850,
    value_basis: 'PLANNING_CONTRIBUTION',
    p0_assumed: 0.2,
    effectiveness_relative: 0.15,
    annual_revenue_usd: 38000,
    margin_pct: 30,
    observed_signals: [
      {
        signal_id: 'S1',
        field: 'payment_volume_change_3m',
        label: 'Payment activity vs prior 3m',
        value: -34,
        unit: '%',
        reference_period: '2026-08',
        source: 'monthly_activity',
      },
      {
        signal_id: 'S2',
        field: 'payment_delays',
        label: 'Delayed payments',
        value: 4,
        unit: 'events',
        reference_period: '2026-08',
        source: 'monthly_activity',
      },
      {
        signal_id: 'S3',
        field: 'crm_note',
        label: 'Client reported settlement delays',
        value: '2 tickets',
        unit: 'notes',
        reference_period: '2026-08-22',
        source: 'crm_sample_584',
      },
    ],
    candidate_reasons: [
      {
        category: 'SERVICE',
        evidence_grade: 'REPORTED_CONCERN',
        signal_refs: ['S2', 'S3'],
        summary: 'Dated service disruption reported alongside 4 payment delays.',
        limitation: 'Reported concern is not a verified churn cause until confirmed by manager.',
      },
    ],
    missing_sources: [],
    interactions: [
      {
        date: '28 Aug 2026',
        title: 'Activity & ticket review',
        detail: 'Payment activity dropped 34% vs prior 3m; 2 settlement tickets logged.',
      },
      {
        date: '15 Aug 2026',
        title: 'Manager check-in',
        detail: 'Scheduled outreach; client raised concerns over clearing times.',
      },
      {
        date: '01 Aug 2026',
        title: 'Monthly snapshot',
        detail: 'Structured account telemetry verified and complete.',
      },
    ],
  }),
  buildCase({
    case_id: 'CASE-2026-08-2081',
    client_id: 'C-2081',
    client_name: 'Northstar Logistics',
    assigned_manager: 'RM-07',
    as_of_date: '2026-08-31',
    data_freshness_hours: 12,
    tenure_months: 22,
    lifecycle_stage: 'Second year',
    scoring_mode: 'RULES_A',
    model_version: 'rules-v1.0-demo',
    fallback_reason: null,
    risk_score: 86,
    risk_level: 'HIGH',
    payment_history_months: 6,
    activity_series: [118, 110, 96, 85, 76, 62],
    concession_status: 'PENDING_APPROVAL',
    demo_tag: 'HARD',
    contribution_at_stake_usd: 4200,
    value_basis: 'INTEREST_MARGIN_PROXY',
    p0_assumed: 0.25,
    effectiveness_relative: 0.15,
    annual_revenue_usd: 56000,
    margin_pct: null,
    observed_signals: [
      {
        signal_id: 'S4',
        field: 'crm_tariff_complaint',
        label: 'Dated tariff complaint',
        value: 'Competitor quote mentioned',
        unit: 'note',
        reference_period: '2026-08-18',
        source: 'crm_sample_584',
      },
      {
        signal_id: 'S5',
        field: 'payment_delays',
        label: 'Delayed payments',
        value: 3,
        unit: 'events',
        reference_period: '2026-08',
        source: 'monthly_activity',
      },
    ],
    candidate_reasons: [
      {
        category: 'PRICE',
        evidence_grade: 'REPORTED_CONCERN',
        signal_refs: ['S4'],
        summary: 'Client mentioned competitor pricing in dated CRM note.',
        limitation: 'Cheaper offer does not establish primary churn motive.',
      },
      {
        category: 'SERVICE',
        evidence_grade: 'REPORTED_CONCERN',
        signal_refs: ['S5'],
        summary: 'Concurrent operational payment delays recorded in August.',
        limitation: 'Competing evidence present; primary reason remains UNKNOWN.',
      },
    ],
    missing_sources: [],
    interactions: [
      {
        date: '26 Aug 2026',
        title: 'Conflicting signals flagged',
        detail: 'Both competitor quote and operational delays recorded; auto-concession blocked.',
      },
      {
        date: '18 Aug 2026',
        title: 'Tariff inquiry',
        detail: 'CFO requested fee review citing rival corporate bundle.',
      },
    ],
  }),
  buildCase({
    case_id: 'CASE-2026-08-3167',
    client_id: 'C-3167',
    client_name: 'Vertex Industries',
    assigned_manager: 'Unassigned',
    as_of_date: '2026-08-31',
    data_freshness_hours: 31,
    tenure_months: null,
    lifecycle_stage: 'Unknown',
    scoring_mode: 'MANUAL_REVIEW',
    model_version: 'ml-v0.9-failed',
    fallback_reason:
      'ML model failed validation check and <3 months payment history. Routed to manual review.',
    risk_score: null,
    risk_level: 'UNAVAILABLE',
    payment_history_months: 2,
    activity_series: [92, 88, 84, 79, 75, 70],
    concession_status: 'APPROVAL_UNAVAILABLE',
    demo_tag: 'FAILURE',
    contribution_at_stake_usd: null,
    value_basis: 'UNAVAILABLE',
    p0_assumed: null,
    effectiveness_relative: 0.15,
    annual_revenue_usd: null,
    margin_pct: 30,
    observed_signals: [
      {
        signal_id: 'S6',
        field: 'compliance_holds',
        label: 'Compliance holds',
        value: 1,
        unit: 'hold (4 summed days)',
        reference_period: '2026-08',
        source: 'monthly_activity',
        is_stale: true,
      },
    ],
    candidate_reasons: [
      {
        category: 'COMPLIANCE_RELATED',
        evidence_grade: 'INDICATOR_ONLY',
        signal_refs: ['S6'],
        summary: '1 compliance hold recorded (4 summed hold days).',
        limitation: 'Do not infer a continuous 4-day hold or Compliance error; no client comment.',
      },
    ],
    missing_sources: [
      {
        source: 'crm_sample_584',
        status: 'NOT_AVAILABLE',
        note: 'Client outside 584-client CRM sample (not "no complaints").',
      },
      {
        source: 'payment_history_3m',
        status: 'INSUFFICIENT_HISTORY',
        note: 'Only 2 completed months available; F03 decline marked Unavailable.',
      },
      {
        source: 'onboarding_date',
        status: 'INVALID_DATE',
        note: 'Lifecycle stage set to Unknown; tenure not invented.',
      },
    ],
    interactions: [
      {
        date: '31 Aug 2026',
        title: 'Model validation failure',
        detail: 'Scoring routed to manual review; stale telemetry (>24h).',
      },
    ],
  }),
  buildCase({
    case_id: 'CASE-2026-08-4208',
    client_id: 'C-4208',
    client_name: 'Atlas Consulting',
    assigned_manager: 'RM-11',
    as_of_date: '2026-08-31',
    data_freshness_hours: 4,
    tenure_months: 15,
    lifecycle_stage: 'Second year',
    scoring_mode: 'RULES_A',
    model_version: 'rules-v1.0-demo',
    fallback_reason: null,
    risk_score: 52,
    risk_level: 'MEDIUM',
    payment_history_months: 6,
    activity_series: [104, 102, 98, 95, 91, 87],
    concession_status: 'DENIED',
    demo_tag: 'EDGE_CASE',
    contribution_at_stake_usd: 2850,
    value_basis: 'PLANNING_CONTRIBUTION',
    p0_assumed: 0.2,
    effectiveness_relative: 0.15,
    annual_revenue_usd: 38000,
    margin_pct: 30,
    observed_signals: [
      {
        signal_id: 'S7',
        field: 'manager_reassignment',
        label: 'Relationship manager changed',
        value: '2026-07-14',
        unit: 'date',
        reference_period: '2026-07',
        source: 'crm_assignments',
      },
      {
        signal_id: 'S8',
        field: 'crm_handover_note',
        label: 'Client noted handover friction',
        value: '1 note',
        unit: 'note',
        reference_period: '2026-08-05',
        source: 'crm_sample_584',
      },
    ],
    candidate_reasons: [
      {
        category: 'RELATIONSHIP',
        evidence_grade: 'REPORTED_CONCERN',
        signal_refs: ['S7', 'S8'],
        summary: 'Manager reassignment followed by dated handover complaint.',
        limitation: 'Reassignment alone is not evidence of poor manager performance.',
      },
    ],
    missing_sources: [
      {
        source: 'customer_survey',
        status: 'NOT_AVAILABLE',
        note: 'No survey response submitted (not equivalent to satisfied).',
      },
    ],
    interactions: [
      {
        date: '05 Aug 2026',
        title: 'Handover feedback logged',
        detail: 'Client requested alignment call with newly assigned RM-11.',
      },
      {
        date: '14 Jul 2026',
        title: 'Portfolio reassignment',
        detail: 'Transferred to RM-11 during regional coverage update.',
      },
    ],
  }),
  buildCase({
    case_id: 'CASE-2026-08-5110',
    client_id: 'C-5110',
    client_name: 'Horizon Retail',
    assigned_manager: 'RM-07',
    as_of_date: '2026-08-31',
    data_freshness_hours: 3,
    tenure_months: 8,
    lifecycle_stage: 'First year',
    scoring_mode: 'RULES_A',
    model_version: 'rules-v1.0-demo',
    fallback_reason: null,
    risk_score: 18,
    risk_level: 'LOW',
    payment_history_months: 6,
    activity_series: [96, 101, 104, 108, 111, 114],
    concession_status: 'NOT_REQUESTED',
    demo_tag: 'STABLE',
    contribution_at_stake_usd: 2850,
    value_basis: 'PLANNING_CONTRIBUTION',
    p0_assumed: 0.05,
    effectiveness_relative: 0.15,
    annual_revenue_usd: 38000,
    margin_pct: 30,
    observed_signals: [
      {
        signal_id: 'S9',
        field: 'payment_volume_change_3m',
        label: 'Payment activity vs prior 3m',
        value: '+9',
        unit: '%',
        reference_period: '2026-08',
        source: 'monthly_activity',
      },
    ],
    candidate_reasons: [],
    missing_sources: [],
    interactions: [
      {
        date: '20 Aug 2026',
        title: 'Routine quarterly check',
        detail: 'Healthy settlement cadence; no unresolved tickets.',
      },
    ],
  }),
];
