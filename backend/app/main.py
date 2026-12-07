import os
import sqlite3
import time
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .schemas import (
    CandidateReason,
    CaseDetail,
    DecisionPayload,
    DecisionRecord,
    InteractionEvent,
    MissingSource,
    ObservedSignal,
)
from .rules import (
    ANNUAL_DISCOUNT_BUDGET_CAP_USD,
    ECONOMICS_VERSION,
    calculate_economics,
    compute_architecture_tco,
    evaluate_interventions,
    resolve_primary_reason,
    resolve_scoring_mode,
)

DB_PATH = os.getenv("DB_PATH", "care_audit.db")

app = FastAPI(title="Atlant CARE API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

state = {"ml_simulated_down": False}


def init_db() -> None:
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS decisions (
            decision_id TEXT PRIMARY KEY,
            case_id TEXT NOT NULL,
            client_name TEXT NOT NULL,
            as_of_date TEXT NOT NULL,
            scoring_mode TEXT NOT NULL,
            model_version TEXT NOT NULL,
            concession_status TEXT NOT NULL,
            decision TEXT NOT NULL,
            action_code TEXT NOT NULL,
            actor TEXT NOT NULL,
            comment TEXT,
            created_at TEXT NOT NULL
        )
        '''
    )
    conn.commit()
    conn.close()


init_db()


def build_seed_cases() -> List[CaseDetail]:
    raw_specs = [
        {
            "case_id": "CASE-2026-08-1042",
            "client_id": "C-1042",
            "client_name": "Meridian Group",
            "assigned_manager": "RM-07",
            "as_of_date": "2026-08-31",
            "data_freshness_hours": 6,
            "tenure_months": 19,
            "lifecycle_stage": "Second year",
            "scoring_mode": "RULES_A",
            "model_version": "rules-v1.0-demo",
            "fallback_reason": None,
            "risk_score": 78,
            "risk_level": "HIGH",
            "payment_history_months": 6,
            "activity_series": [112, 108, 99, 88, 81, 68],
            "concession_status": "NOT_REQUESTED",
            "demo_tag": "TYPICAL",
            "contribution_at_stake_usd": 2850.0,
            "value_basis": "PLANNING_CONTRIBUTION",
            "p0_assumed": 0.20,
            "effectiveness_relative": 0.15,
            "annual_revenue_usd": 38000.0,
            "margin_pct": 30.0,
            "observed_signals": [
                ObservedSignal(
                    signal_id="S1",
                    field="payment_volume_change_3m",
                    label="Payment activity vs prior 3m",
                    value=-34,
                    unit="%",
                    reference_period="2026-08",
                    source="monthly_activity",
                ),
                ObservedSignal(
                    signal_id="S2",
                    field="payment_delays",
                    label="Delayed payments",
                    value=4,
                    unit="events",
                    reference_period="2026-08",
                    source="monthly_activity",
                ),
                ObservedSignal(
                    signal_id="S3",
                    field="crm_note",
                    label="Client reported settlement delays",
                    value="2 tickets",
                    unit="notes",
                    reference_period="2026-08-22",
                    source="crm_sample_584",
                ),
            ],
            "candidate_reasons": [
                CandidateReason(
                    category="SERVICE",
                    evidence_grade="REPORTED_CONCERN",
                    signal_refs=["S2", "S3"],
                    summary="Dated service disruption reported alongside 4 payment delays.",
                    limitation="Reported concern is not a verified churn cause until confirmed by manager.",
                )
            ],
            "missing_sources": [],
            "interactions": [
                InteractionEvent(
                    date="28 Aug 2026",
                    title="Activity & ticket review",
                    detail="Payment activity dropped 34% vs prior 3m; 2 settlement tickets logged.",
                ),
                InteractionEvent(
                    date="15 Aug 2026",
                    title="Manager check-in",
                    detail="Scheduled outreach; client raised concerns over clearing times.",
                ),
                InteractionEvent(
                    date="01 Aug 2026",
                    title="Monthly snapshot",
                    detail="Structured account telemetry verified and complete.",
                ),
            ],
        },
        {
            "case_id": "CASE-2026-08-2081",
            "client_id": "C-2081",
            "client_name": "Northstar Logistics",
            "assigned_manager": "RM-07",
            "as_of_date": "2026-08-31",
            "data_freshness_hours": 12,
            "tenure_months": 22,
            "lifecycle_stage": "Second year",
            "scoring_mode": "RULES_A",
            "model_version": "rules-v1.0-demo",
            "fallback_reason": None,
            "risk_score": 86,
            "risk_level": "HIGH",
            "payment_history_months": 6,
            "activity_series": [118, 110, 96, 85, 76, 62],
            "concession_status": "PENDING_APPROVAL",
            "demo_tag": "HARD",
            "contribution_at_stake_usd": 4200.0,
            "value_basis": "INTEREST_MARGIN_PROXY",
            "p0_assumed": 0.25,
            "effectiveness_relative": 0.15,
            "annual_revenue_usd": 56000.0,
            "margin_pct": None,
            "observed_signals": [
                ObservedSignal(
                    signal_id="S4",
                    field="crm_tariff_complaint",
                    label="Dated tariff complaint",
                    value="Competitor quote mentioned",
                    unit="note",
                    reference_period="2026-08-18",
                    source="crm_sample_584",
                ),
                ObservedSignal(
                    signal_id="S5",
                    field="payment_delays",
                    label="Delayed payments",
                    value=3,
                    unit="events",
                    reference_period="2026-08",
                    source="monthly_activity",
                ),
            ],
            "candidate_reasons": [
                CandidateReason(
                    category="PRICE",
                    evidence_grade="REPORTED_CONCERN",
                    signal_refs=["S4"],
                    summary="Client mentioned competitor pricing in dated CRM note.",
                    limitation="Cheaper offer does not establish primary churn motive.",
                ),
                CandidateReason(
                    category="SERVICE",
                    evidence_grade="REPORTED_CONCERN",
                    signal_refs=["S5"],
                    summary="Concurrent operational payment delays recorded in August.",
                    limitation="Competing evidence present; primary reason remains UNKNOWN.",
                ),
            ],
            "missing_sources": [],
            "interactions": [
                InteractionEvent(
                    date="26 Aug 2026",
                    title="Conflicting signals flagged",
                    detail="Both competitor quote and operational delays recorded; auto-concession blocked.",
                ),
                InteractionEvent(
                    date="18 Aug 2026",
                    title="Tariff inquiry",
                    detail="CFO requested fee review citing rival corporate bundle.",
                ),
            ],
        },
        {
            "case_id": "CASE-2026-08-3167",
            "client_id": "C-3167",
            "client_name": "Vertex Industries",
            "assigned_manager": "Unassigned",
            "as_of_date": "2026-08-31",
            "data_freshness_hours": 31,
            "tenure_months": None,
            "lifecycle_stage": "Unknown",
            "scoring_mode": "MANUAL_REVIEW",
            "model_version": "ml-v0.9-failed",
            "fallback_reason": "ML model failed validation check and <3 months payment history. Routed to manual review.",
            "risk_score": None,
            "risk_level": "UNAVAILABLE",
            "payment_history_months": 2,
            "activity_series": [92, 88, 84, 79, 75, 70],
            "concession_status": "APPROVAL_UNAVAILABLE",
            "demo_tag": "FAILURE",
            "contribution_at_stake_usd": None,
            "value_basis": "UNAVAILABLE",
            "p0_assumed": None,
            "effectiveness_relative": 0.15,
            "annual_revenue_usd": None,
            "margin_pct": 30.0,
            "observed_signals": [
                ObservedSignal(
                    signal_id="S6",
                    field="compliance_holds",
                    label="Compliance holds",
                    value=1,
                    unit="hold (4 summed days)",
                    reference_period="2026-08",
                    source="monthly_activity",
                    is_stale=True,
                )
            ],
            "candidate_reasons": [
                CandidateReason(
                    category="COMPLIANCE_RELATED",
                    evidence_grade="INDICATOR_ONLY",
                    signal_refs=["S6"],
                    summary="1 compliance hold recorded (4 summed hold days).",
                    limitation="Do not infer a continuous 4-day hold or Compliance error; no client comment.",
                )
            ],
            "missing_sources": [
                MissingSource(
                    source="crm_sample_584",
                    status="NOT_AVAILABLE",
                    note="Client outside 584-client CRM sample (not 'no complaints').",
                ),
                MissingSource(
                    source="payment_history_3m",
                    status="INSUFFICIENT_HISTORY",
                    note="Only 2 completed months available; F03 decline marked Unavailable.",
                ),
                MissingSource(
                    source="onboarding_date",
                    status="INVALID_DATE",
                    note="Lifecycle stage set to Unknown; tenure not invented.",
                ),
            ],
            "interactions": [
                InteractionEvent(
                    date="31 Aug 2026",
                    title="Model validation failure",
                    detail="Scoring routed to manual review; stale telemetry (>24h).",
                ),
            ],
        },
        {
            "case_id": "CASE-2026-08-4208",
            "client_id": "C-4208",
            "client_name": "Atlas Consulting",
            "assigned_manager": "RM-11",
            "as_of_date": "2026-08-31",
            "data_freshness_hours": 4,
            "tenure_months": 15,
            "lifecycle_stage": "Second year",
            "scoring_mode": "RULES_A",
            "model_version": "rules-v1.0-demo",
            "fallback_reason": None,
            "risk_score": 52,
            "risk_level": "MEDIUM",
            "payment_history_months": 6,
            "activity_series": [104, 102, 98, 95, 91, 87],
            "concession_status": "DENIED",
            "demo_tag": "EDGE_CASE",
            "contribution_at_stake_usd": 2850.0,
            "value_basis": "PLANNING_CONTRIBUTION",
            "p0_assumed": 0.20,
            "effectiveness_relative": 0.15,
            "annual_revenue_usd": 38000.0,
            "margin_pct": 30.0,
            "observed_signals": [
                ObservedSignal(
                    signal_id="S7",
                    field="manager_reassignment",
                    label="Relationship manager changed",
                    value="2026-07-14",
                    unit="date",
                    reference_period="2026-07",
                    source="crm_assignments",
                ),
                ObservedSignal(
                    signal_id="S8",
                    field="crm_handover_note",
                    label="Client noted handover friction",
                    value="1 note",
                    unit="note",
                    reference_period="2026-08-05",
                    source="crm_sample_584",
                ),
            ],
            "candidate_reasons": [
                CandidateReason(
                    category="RELATIONSHIP",
                    evidence_grade="REPORTED_CONCERN",
                    signal_refs=["S7", "S8"],
                    summary="Manager reassignment followed by dated handover complaint.",
                    limitation="Reassignment alone is not evidence of poor manager performance.",
                )
            ],
            "missing_sources": [
                MissingSource(
                    source="customer_survey",
                    status="NOT_AVAILABLE",
                    note="No survey response submitted (not equivalent to satisfied).",
                )
            ],
            "interactions": [
                InteractionEvent(
                    date="05 Aug 2026",
                    title="Handover feedback logged",
                    detail="Client requested alignment call with newly assigned RM-11.",
                ),
                InteractionEvent(
                    date="14 Jul 2026",
                    title="Portfolio reassignment",
                    detail="Transferred to RM-11 during regional coverage update.",
                ),
            ],
        },
        {
            "case_id": "CASE-2026-08-5110",
            "client_id": "C-5110",
            "client_name": "Horizon Retail",
            "assigned_manager": "RM-07",
            "as_of_date": "2026-08-31",
            "data_freshness_hours": 3,
            "tenure_months": 8,
            "lifecycle_stage": "First year",
            "scoring_mode": "RULES_A",
            "model_version": "rules-v1.0-demo",
            "fallback_reason": None,
            "risk_score": 18,
            "risk_level": "LOW",
            "payment_history_months": 6,
            "activity_series": [96, 101, 104, 108, 111, 114],
            "concession_status": "NOT_REQUESTED",
            "demo_tag": "STABLE",
            "contribution_at_stake_usd": 2850.0,
            "value_basis": "PLANNING_CONTRIBUTION",
            "p0_assumed": 0.05,
            "effectiveness_relative": 0.15,
            "annual_revenue_usd": 38000.0,
            "margin_pct": 30.0,
            "observed_signals": [
                ObservedSignal(
                    signal_id="S9",
                    field="payment_volume_change_3m",
                    label="Payment activity vs prior 3m",
                    value="+9",
                    unit="%",
                    reference_period="2026-08",
                    source="monthly_activity",
                )
            ],
            "candidate_reasons": [],
            "missing_sources": [],
            "interactions": [
                InteractionEvent(
                    date="20 Aug 2026",
                    title="Routine quarterly check",
                    detail="Healthy settlement cadence; no unresolved tickets.",
                )
            ],
        },
    ]

    result: List[CaseDetail] = []
    for item in raw_specs:
        mode = item["scoring_mode"]
        fallback_reason = item["fallback_reason"]
        if state["ml_simulated_down"] and mode != "MANUAL_REVIEW":
            mode, fallback_reason = resolve_scoring_mode(
                ml_available=False,
                ml_gates_passed=False,
                payment_history_months=item["payment_history_months"],
                is_data_stale=item["data_freshness_hours"] > 24,
            )
        primary, conflicting = resolve_primary_reason(item["candidate_reasons"])
        rec, alts, eff_status, block_reason = evaluate_interventions(
            item["candidate_reasons"],
            conflicting,
            mode,
            item["concession_status"],
        )
        econ = calculate_economics(
            contribution_at_stake_usd=item["contribution_at_stake_usd"],
            p0_assumed=item["p0_assumed"],
            effectiveness_relative=item["effectiveness_relative"],
            intervention_cost_usd=rec.estimated_cost_usd,
            discount_cost_usd=0.0,
            horizon_months=3,
            value_basis=item["value_basis"],
            risk_score_raw=(item["risk_score"] / 100.0) if item["risk_score"] is not None else None,
            concession_status=eff_status,
            block_reason=block_reason,
            annual_revenue_usd=item["annual_revenue_usd"],
            margin_pct=item["margin_pct"],
        )
        result.append(
            CaseDetail(
                case_id=item["case_id"],
                client_id=item["client_id"],
                client_name=item["client_name"],
                assigned_manager=item["assigned_manager"],
                as_of_date=item["as_of_date"],
                data_freshness_hours=item["data_freshness_hours"],
                tenure_months=item["tenure_months"],
                lifecycle_stage=item["lifecycle_stage"],
                scoring_mode=mode,
                model_version=item["model_version"],
                fallback_reason=fallback_reason,
                risk_score=item["risk_score"],
                risk_level=item["risk_level"],
                payment_history_months=item["payment_history_months"],
                activity_series=item["activity_series"],
                observed_signals=item["observed_signals"],
                candidate_reasons=item["candidate_reasons"],
                primary_reason=primary,
                conflicting_evidence=conflicting,
                missing_sources=item["missing_sources"],
                concession_status=eff_status,
                concession_block_reason=block_reason,
                recommended_action=rec,
                alternative_actions=alts,
                economics=econ,
                interactions=item["interactions"],
                demo_tag=item["demo_tag"],
            )
        )
    return result


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "mode": "RULES_A" if not state["ml_simulated_down"] else "RULES_A_FALLBACK",
        "model_version": "rules-v1.0-demo",
        "economics_version": ECONOMICS_VERSION,
        "as_of_date": "2026-08-31",
    }


@app.get("/api/v1/economics/architecture")
def architecture_economics():
    return {
        "economics_version": ECONOMICS_VERSION,
        "annual_discount_budget_cap_usd": ANNUAL_DISCOUNT_BUDGET_CAP_USD,
        "base_24m": compute_architecture_tco(24, 620, 420, 12.0, 7.0),
        "equal_workload_420": compute_architecture_tco(24, 420, 420, 12.0, 7.0),
        "b_review_12m": compute_architecture_tco(24, 620, 420, 12.0, 12.0),
    }


@app.get("/api/v1/cases", response_model=List[CaseDetail])
def list_cases(risk: Optional[str] = None):
    cases = build_seed_cases()
    if risk and risk != "ALL":
        return [c for c in cases if c.risk_level == risk]
    return cases


@app.get("/api/v1/cases/{case_id}", response_model=CaseDetail)
def get_case(case_id: str):
    for c in build_seed_cases():
        if c.case_id == case_id:
            return c
    raise HTTPException(status_code=404, detail="Case not found")


@app.post("/api/v1/cases/{case_id}/decisions", response_model=DecisionRecord)
def create_decision(case_id: str, payload: DecisionPayload):
    target = next((c for c in build_seed_cases() if c.case_id == case_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail="Case not found")

    record = DecisionRecord(
        decision_id=f"DEC-{int(time.time() * 1000)}",
        case_id=target.case_id,
        client_name=target.client_name,
        as_of_date=target.as_of_date,
        scoring_mode=target.scoring_mode,
        model_version=target.model_version,
        concession_status=target.concession_status,
        decision=payload.decision,
        action_code=payload.action_code,
        actor=payload.actor,
        comment=payload.comment,
        created_at=datetime.now(timezone.utc).isoformat(),
    )

    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        '''
        INSERT INTO decisions (
            decision_id, case_id, client_name, as_of_date, scoring_mode,
            model_version, concession_status, decision, action_code, actor, comment, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''',
        (
            record.decision_id,
            record.case_id,
            record.client_name,
            record.as_of_date,
            record.scoring_mode,
            record.model_version,
            record.concession_status,
            record.decision,
            record.action_code,
            record.actor,
            record.comment,
            record.created_at,
        ),
    )
    conn.commit()
    conn.close()
    return record


@app.get("/api/v1/decisions", response_model=List[DecisionRecord])
def list_decisions():
    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute(
        '''
        SELECT decision_id, case_id, client_name, as_of_date, scoring_mode,
               model_version, concession_status, decision, action_code, actor, comment, created_at
        FROM decisions
        ORDER BY created_at DESC
        '''
    ).fetchall()
    conn.close()
    return [
        DecisionRecord(
            decision_id=r[0],
            case_id=r[1],
            client_name=r[2],
            as_of_date=r[3],
            scoring_mode=r[4],
            model_version=r[5],
            concession_status=r[6],
            decision=r[7],
            action_code=r[8],
            actor=r[9],
            comment=r[10],
            created_at=r[11],
        )
        for r in rows
    ]


@app.post("/api/v1/system/simulate-fallback")
def toggle_fallback(enabled: bool = True):
    state["ml_simulated_down"] = enabled
    return {"ml_simulated_down": state["ml_simulated_down"]}
