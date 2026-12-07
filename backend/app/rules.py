from typing import Dict, List, Optional, Tuple
from .schemas import (
    ActionCode,
    CandidateReason,
    ConcessionStatus,
    EconomicsEstimate,
    InterventionOption,
    ReasonCategory,
    ScoringMode,
    ValueBasis,
)

ECONOMICS_VERSION = "M3-v1.0"
ANNUAL_DISCOUNT_BUDGET_CAP_USD = 1_500_000.0
PLANNING_ANNUAL_REVENUE_USD = 38_000.0
PLANNING_CONTRIBUTION_MARGIN = 0.30
PLANNING_V3_USD = 2_850.0

ACTION_COSTS_USD: Dict[ActionCode, Optional[float]] = {
    "RELATIONSHIP_REVIEW": 50.0,
    "SERVICE_RECOVERY": 200.0,
    "TARIFF_REVIEW": 500.0,
    "COMPLIANCE_FOLLOWUP": 150.0,
    "MANUAL_INVESTIGATION": None,
}


def compute_architecture_tco(
    horizon_months: int = 24,
    reviews_a: int = 620,
    reviews_b: int = 420,
    review_minutes_a: float = 12.0,
    review_minutes_b: float = 7.0,
) -> Dict[str, float]:
    monthly_a = 755.0 + reviews_a * (35.0 * review_minutes_a / 60.0 + 0.10 * 40.0 * 5.0 / 60.0)
    monthly_b = 1605.0 + reviews_b * (35.0 * review_minutes_b / 60.0 + 0.10 * 40.0 * 5.0 / 60.0)
    build_a = 6000.0
    build_b = 18000.0
    tco_a = build_a + horizon_months * monthly_a
    tco_b = build_b + horizon_months * monthly_b
    monthly_saving = monthly_a - monthly_b
    payback_months = (build_b - build_a) / monthly_saving if monthly_saving > 0 else -1.0
    return {
        "monthly_a": round(monthly_a, 2),
        "monthly_b": round(monthly_b, 2),
        "build_a": build_a,
        "build_b": build_b,
        "tco_a": round(tco_a, 2),
        "tco_b": round(tco_b, 2),
        "saving_over_horizon": round(tco_a - tco_b, 2),
        "payback_months": round(payback_months, 2) if payback_months > 0 else -1.0,
    }


def resolve_scoring_mode(
    ml_available: bool,
    ml_gates_passed: bool,
    payment_history_months: int,
    is_data_stale: bool,
) -> Tuple[ScoringMode, Optional[str]]:
    if ml_available and ml_gates_passed and not is_data_stale:
        return "ML_B", None

    if not ml_available:
        ml_issue = "ML model unavailable"
    elif not ml_gates_passed:
        ml_issue = "ML readiness gates not met"
    else:
        ml_issue = "Source data stale (>24h)"

    if payment_history_months >= 3 and not is_data_stale:
        return "RULES_A", f"{ml_issue}. Fallback to Rules A active."

    return (
        "MANUAL_REVIEW",
        f"{ml_issue} and insufficient valid inputs for Rules A. Routed to manual review.",
    )


def resolve_primary_reason(reasons: List[CandidateReason]) -> Tuple[ReasonCategory, bool]:
    actionable = [
        r for r in reasons if r.category != "UNKNOWN" and r.evidence_grade != "INSUFFICIENT"
    ]
    if len(actionable) == 0:
        return "UNKNOWN", False
    if len(actionable) > 1:
        return "UNKNOWN", True
    sole = actionable[0]
    if sole.evidence_grade == "REPORTED_CONCERN":
        return sole.category, False
    return "UNKNOWN", False


def evaluate_interventions(
    reasons: List[CandidateReason],
    conflicting: bool,
    scoring_mode: ScoringMode,
    concession_status: ConcessionStatus,
    budget_available_usd: Optional[float] = None,
    requested_concession_usd: float = 0.0,
) -> Tuple[InterventionOption, List[InterventionOption], ConcessionStatus, Optional[str]]:
    categories = {r.category for r in reasons}

    block_reasons: List[str] = []
    if concession_status == "DENIED":
        block_reasons.append("Approval denied by Pricing/Compliance")
    elif concession_status == "APPROVAL_UNAVAILABLE":
        block_reasons.append("Approval service unavailable")

    if conflicting:
        block_reasons.append("Conflicting evidence present")

    if requested_concession_usd > 0:
        if budget_available_usd is None:
            block_reasons.append("Authoritative remaining discount budget unknown")
        elif requested_concession_usd > budget_available_usd:
            block_reasons.append("Requested concession exceeds available budget")

    if concession_status == "DENIED":
        effective_status: ConcessionStatus = "DENIED"
    elif conflicting:
        effective_status = "BLOCKED_CONFLICTING_EVIDENCE"
    else:
        effective_status = concession_status

    combined_block_reason = "; ".join(block_reasons) if block_reasons else None
    tariff_blocked = f"Concession blocked: {combined_block_reason}." if combined_block_reason else None

    options: Dict[ActionCode, InterventionOption] = {
        "RELATIONSHIP_REVIEW": InterventionOption(
            action_code="RELATIONSHIP_REVIEW",
            title="Proactive relationship review",
            is_recommended=False,
            is_non_price=True,
            estimated_cost_usd=ACTION_COSTS_USD["RELATIONSHIP_REVIEW"],
            approval_required="Relationship Manager",
            eligibility_note="Low-cost follow-up to verify observed signals before proposing concessions.",
        ),
        "SERVICE_RECOVERY": InterventionOption(
            action_code="SERVICE_RECOVERY",
            title="Service issue resolution",
            is_recommended=False,
            is_non_price=True,
            estimated_cost_usd=ACTION_COSTS_USD["SERVICE_RECOVERY"],
            approval_required="Relationship Manager + Service Ops",
            eligibility_note="Recommended when payment delays or service disruption are evidenced.",
        ),
        "COMPLIANCE_FOLLOWUP": InterventionOption(
            action_code="COMPLIANCE_FOLLOWUP",
            title="Compliance communication follow-up",
            is_recommended=False,
            is_non_price=True,
            estimated_cost_usd=ACTION_COSTS_USD["COMPLIANCE_FOLLOWUP"],
            approval_required="Relationship Manager (no Compliance override)",
            eligibility_note="Clarify status with client without overriding Compliance decisions.",
        ),
        "TARIFF_REVIEW": InterventionOption(
            action_code="TARIFF_REVIEW",
            title="Tariff assessment (non-automatic)",
            is_recommended=False,
            is_non_price=False,
            estimated_cost_usd=ACTION_COSTS_USD["TARIFF_REVIEW"],
            approval_required="Pricing + Compliance + Budget check",
            eligibility_note="Assessment only for reviewed reported price concern; never auto-executes.",
            blocked_reason=tariff_blocked,
        ),
        "MANUAL_INVESTIGATION": InterventionOption(
            action_code="MANUAL_INVESTIGATION",
            title="Manual investigation",
            is_recommended=False,
            is_non_price=True,
            estimated_cost_usd=None,
            approval_required="Relationship Manager",
            eligibility_note="Required for conflicting signals, stale/missing data, or model fallback.",
        ),
    }

    if scoring_mode == "MANUAL_REVIEW" or conflicting:
        rec_code: ActionCode = "MANUAL_INVESTIGATION"
    elif "SERVICE" in categories:
        rec_code = "SERVICE_RECOVERY"
    elif "COMPLIANCE_RELATED" in categories:
        rec_code = "COMPLIANCE_FOLLOWUP"
    elif "PRICE" in categories and tariff_blocked is None:
        rec_code = "TARIFF_REVIEW"
    else:
        rec_code = "RELATIONSHIP_REVIEW"

    options[rec_code].is_recommended = True
    alternatives = [opt for code, opt in options.items() if code != rec_code]
    return options[rec_code], alternatives, effective_status, combined_block_reason


def calculate_economics(
    contribution_at_stake_usd: Optional[float],
    p0_assumed: Optional[float],
    effectiveness_relative: Optional[float],
    intervention_cost_usd: Optional[float],
    discount_cost_usd: Optional[float] = 0.0,
    horizon_months: int = 3,
    value_basis: ValueBasis = "PLANNING_CONTRIBUTION",
    risk_score_raw: Optional[float] = None,
    delta_p_override: Optional[float] = None,
    budget_available_usd: Optional[float] = None,
    approval_id: Optional[str] = None,
    concession_status: ConcessionStatus = "NOT_REQUESTED",
    block_reason: Optional[str] = None,
    annual_revenue_usd: Optional[float] = None,
    margin_pct: Optional[float] = None,
) -> EconomicsEstimate:
    missing: List[str] = []

    if contribution_at_stake_usd is None or contribution_at_stake_usd < 0:
        missing.append("Contribution at stake (V_H)")
    if p0_assumed is None or not (0.0 <= p0_assumed <= 1.0):
        missing.append("Untreated churn probability (p0)")
    if effectiveness_relative is None or not (0.0 <= effectiveness_relative <= 1.0):
        missing.append("Relative effectiveness (e)")
    if intervention_cost_usd is None or intervention_cost_usd < 0:
        missing.append("Incremental intervention cost (C_action)")
    if discount_cost_usd is None or discount_cost_usd < 0:
        missing.append("Incremental concession cost (C_discount)")

    delta_p: Optional[float] = None
    if (
        p0_assumed is not None
        and effectiveness_relative is not None
        and (0.0 <= p0_assumed <= 1.0)
        and (0.0 <= effectiveness_relative <= 1.0)
    ):
        computed_dp = p0_assumed * effectiveness_relative
        if delta_p_override is not None:
            if (
                delta_p_override < 0
                or delta_p_override > p0_assumed
                or abs(delta_p_override - computed_dp) > 1e-6
            ):
                raise ValueError(
                    f"Inconsistent delta_p_override ({delta_p_override}) for p0={p0_assumed}, e={effectiveness_relative}."
                )
        delta_p = computed_dp

    net_benefit: Optional[float] = None
    break_even_e: Optional[float] = None
    if not missing and delta_p is not None:
        net_benefit = contribution_at_stake_usd * delta_p - intervention_cost_usd - discount_cost_usd
        denom = p0_assumed * contribution_at_stake_usd
        if denom and denom > 0:
            break_even_e = (intervention_cost_usd + discount_cost_usd) / denom

    effective_value_basis: ValueBasis = "UNAVAILABLE" if contribution_at_stake_usd is None else value_basis

    return EconomicsEstimate(
        horizon_months=horizon_months,
        currency="USD",
        value_basis=effective_value_basis,
        value_source_period="2026-Q3" if contribution_at_stake_usd is not None else None,
        value_fallback_used=False,
        contribution_at_stake_usd=contribution_at_stake_usd,
        risk_score_raw=risk_score_raw,
        calibration_status="UNCALIBRATED_PROXY" if risk_score_raw is not None else "SCENARIO_ASSUMPTION",
        p0_assumed=p0_assumed,
        effectiveness_relative=effectiveness_relative,
        delta_p_absolute=delta_p,
        intervention_cost_usd=intervention_cost_usd,
        discount_cost_usd=discount_cost_usd,
        net_benefit_usd=net_benefit,
        break_even_effectiveness=break_even_e,
        budget_available_usd=budget_available_usd,
        approval_id=approval_id,
        concession_status=concession_status,
        block_reason=block_reason,
        scenario_id=f"M3-BASE-{horizon_months}M",
        economics_version=ECONOMICS_VERSION,
        missing_assumptions=missing,
        is_stand_in=True,
        annual_revenue_usd=annual_revenue_usd,
        contribution_margin_pct=margin_pct,
        assumed_uplift_pct=round(delta_p * 100.0, 2) if delta_p is not None else None,
    )
