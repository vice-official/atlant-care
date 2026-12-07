import {
  ActionCode,
  CandidateReason,
  ConcessionStatus,
  EconomicsEstimate,
  InterventionOption,
  ReasonCategory,
  ScoringMode,
  ValueBasis,
} from '@/types/api';

export const ECONOMICS_CONFIG = {
  version: 'M3-v1.0',
  isStandIn: true,
  defaultHorizonMonths: 3,
  planningAnnualRevenueUsd: 38_000,
  planningMarginPct: 30,
  planningV3Usd: 2_850,
  defaultP0: 0.2,
  defaultEffectiveness: 0.15,
  annualDiscountBudgetUsd: 1_500_000,
  actionCostsUsd: {
    RELATIONSHIP_REVIEW: 50,
    SERVICE_RECOVERY: 200,
    TARIFF_REVIEW: 500,
    COMPLIANCE_FOLLOWUP: 150,
    MANUAL_INVESTIGATION: null,
  } as Record<ActionCode, number | null>,
};

export interface ArchitectureTcoResult {
  monthlyA: number;
  monthlyB: number;
  buildA: number;
  buildB: number;
  tcoA: number;
  tcoB: number;
  savingOverHorizon: number;
  paybackMonths: number | null;
}

export function computeArchitectureTco(params?: {
  horizonMonths?: number;
  reviewsA?: number;
  reviewsB?: number;
  reviewMinA?: number;
  reviewMinB?: number;
}): ArchitectureTcoResult {
  const horizonMonths = params?.horizonMonths ?? 24;
  const reviewsA = params?.reviewsA ?? 620;
  const reviewsB = params?.reviewsB ?? 420;
  const reviewMinA = params?.reviewMinA ?? 12;
  const reviewMinB = params?.reviewMinB ?? 7;

  const monthlyA = 755 + reviewsA * ((35 * reviewMinA) / 60 + (0.1 * 40 * 5) / 60);
  const monthlyB = 1605 + reviewsB * ((35 * reviewMinB) / 60 + (0.1 * 40 * 5) / 60);
  const buildA = 6000;
  const buildB = 18000;
  const tcoA = buildA + horizonMonths * monthlyA;
  const tcoB = buildB + horizonMonths * monthlyB;
  const monthlySaving = monthlyA - monthlyB;
  const paybackMonths = monthlySaving > 0 ? (buildB - buildA) / monthlySaving : null;

  return {
    monthlyA: Number(monthlyA.toFixed(2)),
    monthlyB: Number(monthlyB.toFixed(2)),
    buildA,
    buildB,
    tcoA: Number(tcoA.toFixed(2)),
    tcoB: Number(tcoB.toFixed(2)),
    savingOverHorizon: Number((tcoA - tcoB).toFixed(2)),
    paybackMonths: paybackMonths !== null ? Number(paybackMonths.toFixed(2)) : null,
  };
}

export const I5_PORTFOLIO_SCENARIOS = [
  {
    name: 'Conservative (e = 5% / $100)',
    riskBased313: -23_894,
    evBased313: -21_890,
    positiveEvOnly: 3_006,
    positiveCount: 10,
  },
  {
    name: 'Base (e = 15% / $50)',
    riskBased313: 6_568,
    evBased313: 12_581,
    positiveEvOnly: 16_304,
    positiveCount: 94,
  },
  {
    name: 'Optimistic (e = 30% / $25)',
    riskBased313: 36_611,
    evBased313: 48_637,
    positiveEvOnly: 48_637,
    positiveCount: 313,
  },
];

export function resolveScoringMode(params: {
  mlAvailable: boolean;
  mlGatesPassed: boolean;
  paymentHistoryMonths: number;
  isDataStale: boolean;
}): { mode: ScoringMode; fallbackReason: string | null } {
  if (params.mlAvailable && params.mlGatesPassed && !params.isDataStale) {
    return { mode: 'ML_B', fallbackReason: null };
  }

  const mlIssue = !params.mlAvailable
    ? 'ML model unavailable'
    : !params.mlGatesPassed
      ? 'ML readiness gates not met'
      : 'Source data stale (>24h)';

  if (params.paymentHistoryMonths >= 3 && !params.isDataStale) {
    return {
      mode: 'RULES_A',
      fallbackReason: `${mlIssue}. Fallback to Rules A active.`,
    };
  }

  return {
    mode: 'MANUAL_REVIEW',
    fallbackReason: `${mlIssue} and insufficient valid inputs for Rules A. Routed to manual review.`,
  };
}

export function resolvePrimaryReason(reasons: CandidateReason[]): {
  primary: ReasonCategory;
  conflicting: boolean;
} {
  const actionable = reasons.filter(
    (r) => r.category !== 'UNKNOWN' && r.evidence_grade !== 'INSUFFICIENT'
  );
  if (actionable.length === 0) return { primary: 'UNKNOWN', conflicting: false };
  if (actionable.length > 1) return { primary: 'UNKNOWN', conflicting: true };
  const sole = actionable[0];
  if (sole.evidence_grade === 'REPORTED_CONCERN') {
    return { primary: sole.category, conflicting: false };
  }
  return { primary: 'UNKNOWN', conflicting: false };
}

export function evaluateInterventions(params: {
  reasons: CandidateReason[];
  conflicting: boolean;
  scoringMode: ScoringMode;
  concessionStatus: ConcessionStatus;
  budgetAvailableUsd?: number | null;
  requestedConcessionUsd?: number;
}): {
  recommended: InterventionOption;
  alternatives: InterventionOption[];
  effectiveConcessionStatus: ConcessionStatus;
  blockReason: string | null;
} {
  const categories = new Set(params.reasons.map((r) => r.category));
  const blockReasons: string[] = [];

  if (params.concessionStatus === 'DENIED') {
    blockReasons.push('Approval denied by Pricing/Compliance');
  } else if (params.concessionStatus === 'APPROVAL_UNAVAILABLE') {
    blockReasons.push('Approval service unavailable');
  }
  if (params.conflicting) {
    blockReasons.push('Conflicting evidence present');
  }
  if ((params.requestedConcessionUsd ?? 0) > 0) {
    if (params.budgetAvailableUsd == null) {
      blockReasons.push('Authoritative remaining discount budget unknown');
    } else if ((params.requestedConcessionUsd ?? 0) > params.budgetAvailableUsd) {
      blockReasons.push('Requested concession exceeds available budget');
    }
  }

  const effectiveConcessionStatus: ConcessionStatus =
    params.concessionStatus === 'DENIED'
      ? 'DENIED'
      : params.conflicting
        ? 'BLOCKED_CONFLICTING_EVIDENCE'
        : params.concessionStatus;

  const blockReason = blockReasons.length > 0 ? blockReasons.join('; ') : null;

  const allOptions: Record<ActionCode, InterventionOption> = {
    RELATIONSHIP_REVIEW: {
      action_code: 'RELATIONSHIP_REVIEW',
      title: 'Proactive relationship review',
      is_recommended: false,
      is_non_price: true,
      estimated_cost_usd: ECONOMICS_CONFIG.actionCostsUsd.RELATIONSHIP_REVIEW,
      approval_required: 'Relationship Manager',
      eligibility_note: 'Low-cost follow-up to verify observed signals before proposing concessions.',
    },
    SERVICE_RECOVERY: {
      action_code: 'SERVICE_RECOVERY',
      title: 'Service issue resolution',
      is_recommended: false,
      is_non_price: true,
      estimated_cost_usd: ECONOMICS_CONFIG.actionCostsUsd.SERVICE_RECOVERY,
      approval_required: 'Relationship Manager + Service Ops',
      eligibility_note: 'Recommended when payment delays or service disruption are evidenced.',
    },
    COMPLIANCE_FOLLOWUP: {
      action_code: 'COMPLIANCE_FOLLOWUP',
      title: 'Compliance communication follow-up',
      is_recommended: false,
      is_non_price: true,
      estimated_cost_usd: ECONOMICS_CONFIG.actionCostsUsd.COMPLIANCE_FOLLOWUP,
      approval_required: 'Relationship Manager (no Compliance override)',
      eligibility_note: 'Clarify status with client without overriding Compliance decisions.',
    },
    TARIFF_REVIEW: {
      action_code: 'TARIFF_REVIEW',
      title: 'Tariff assessment (non-automatic)',
      is_recommended: false,
      is_non_price: false,
      estimated_cost_usd: ECONOMICS_CONFIG.actionCostsUsd.TARIFF_REVIEW,
      approval_required: 'Pricing + Compliance + Budget check',
      eligibility_note: 'Assessment only for reviewed reported price concern; never auto-executes.',
      blocked_reason: blockReason ? `Concession blocked: ${blockReason}.` : undefined,
    },
    MANUAL_INVESTIGATION: {
      action_code: 'MANUAL_INVESTIGATION',
      title: 'Manual investigation',
      is_recommended: false,
      is_non_price: true,
      estimated_cost_usd: null,
      approval_required: 'Relationship Manager',
      eligibility_note: 'Required for conflicting signals, stale/missing data, or model fallback.',
    },
  };

  let recCode: ActionCode = 'RELATIONSHIP_REVIEW';
  if (params.scoringMode === 'MANUAL_REVIEW' || params.conflicting) {
    recCode = 'MANUAL_INVESTIGATION';
  } else if (categories.has('SERVICE')) {
    recCode = 'SERVICE_RECOVERY';
  } else if (categories.has('COMPLIANCE_RELATED')) {
    recCode = 'COMPLIANCE_FOLLOWUP';
  } else if (categories.has('PRICE') && !allOptions.TARIFF_REVIEW.blocked_reason) {
    recCode = 'TARIFF_REVIEW';
  }

  allOptions[recCode].is_recommended = true;
  const alternatives = (Object.keys(allOptions) as ActionCode[])
    .filter((k) => k !== recCode)
    .map((k) => allOptions[k]);

  return {
    recommended: allOptions[recCode],
    alternatives,
    effectiveConcessionStatus,
    blockReason,
  };
}

export function calculateEconomics(params: {
  contributionAtStakeUsd: number | null;
  p0Assumed: number | null;
  effectivenessRelative: number | null;
  interventionCostUsd: number | null;
  discountCostUsd?: number | null;
  horizonMonths?: number;
  valueBasis?: ValueBasis;
  riskScoreRaw?: number | null;
  concessionStatus?: ConcessionStatus;
  blockReason?: string | null;
  annualRevenueUsd?: number | null;
  marginPct?: number | null;
}): EconomicsEstimate {
  const horizonMonths = params.horizonMonths ?? 3;
  const discountCost = params.discountCostUsd ?? 0;
  const missing: string[] = [];

  if (params.contributionAtStakeUsd === null || params.contributionAtStakeUsd < 0) {
    missing.push('Contribution at stake (V_H)');
  }
  if (params.p0Assumed === null || params.p0Assumed < 0 || params.p0Assumed > 1) {
    missing.push('Untreated churn probability (p0)');
  }
  if (
    params.effectivenessRelative === null ||
    params.effectivenessRelative < 0 ||
    params.effectivenessRelative > 1
  ) {
    missing.push('Relative effectiveness (e)');
  }
  if (params.interventionCostUsd === null || params.interventionCostUsd < 0) {
    missing.push('Incremental intervention cost (C_action)');
  }
  if (discountCost < 0) {
    missing.push('Incremental concession cost (C_discount)');
  }

  const deltaP =
    params.p0Assumed !== null &&
    params.effectivenessRelative !== null &&
    params.p0Assumed >= 0 &&
    params.p0Assumed <= 1 &&
    params.effectivenessRelative >= 0 &&
    params.effectivenessRelative <= 1
      ? params.p0Assumed * params.effectivenessRelative
      : null;

  const netBenefit =
    missing.length === 0 && deltaP !== null
      ? params.contributionAtStakeUsd! * deltaP - params.interventionCostUsd! - discountCost
      : null;

  const breakEvenE =
    missing.length === 0 &&
    params.p0Assumed! * params.contributionAtStakeUsd! > 0
      ? (params.interventionCostUsd! + discountCost) /
        (params.p0Assumed! * params.contributionAtStakeUsd!)
      : null;

  return {
    horizon_months: horizonMonths,
    currency: 'USD',
    value_basis:
      params.contributionAtStakeUsd === null
        ? 'UNAVAILABLE'
        : (params.valueBasis ?? 'PLANNING_CONTRIBUTION'),
    value_source_period: params.contributionAtStakeUsd !== null ? '2026-Q3' : null,
    value_fallback_used: false,
    contribution_at_stake_usd: params.contributionAtStakeUsd,
    risk_score_raw: params.riskScoreRaw ?? null,
    calibration_status:
      params.riskScoreRaw != null ? 'UNCALIBRATED_PROXY' : 'SCENARIO_ASSUMPTION',
    p0_assumed: params.p0Assumed,
    effectiveness_relative: params.effectivenessRelative,
    delta_p_absolute: deltaP,
    intervention_cost_usd: params.interventionCostUsd,
    discount_cost_usd: discountCost,
    net_benefit_usd: netBenefit,
    break_even_effectiveness: breakEvenE,
    budget_available_usd: null,
    approval_id: null,
    concession_status: params.concessionStatus ?? 'NOT_REQUESTED',
    block_reason: params.blockReason ?? null,
    scenario_id: `M3-BASE-${horizonMonths}M`,
    economics_version: ECONOMICS_CONFIG.version,
    missing_assumptions: missing,
    is_stand_in: true,
    annual_revenue_usd: params.annualRevenueUsd ?? null,
    contribution_margin_pct: params.marginPct ?? null,
    assumed_uplift_pct: deltaP !== null ? Number((deltaP * 100).toFixed(2)) : null,
  };
}
