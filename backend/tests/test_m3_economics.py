import unittest
from app.schemas import CandidateReason
from app.rules import (
    calculate_economics,
    compute_architecture_tco,
    evaluate_interventions,
    resolve_primary_reason,
)


class TestM3EconomicsAcceptance(unittest.TestCase):
    def test_ec01_base_calculation_no_premature_rounding(self):
        est = calculate_economics(
            contribution_at_stake_usd=2850.0,
            p0_assumed=0.20,
            effectiveness_relative=0.15,
            intervention_cost_usd=50.0,
            discount_cost_usd=0.0,
        )
        self.assertIsNotNone(est.net_benefit_usd)
        self.assertAlmostEqual(est.net_benefit_usd, 35.50, places=6)
        self.assertAlmostEqual(est.delta_p_absolute, 0.03, places=6)

    def test_ec02_missing_inputs_return_none_not_zero(self):
        est = calculate_economics(
            contribution_at_stake_usd=None,
            p0_assumed=0.20,
            effectiveness_relative=0.15,
            intervention_cost_usd=None,
        )
        self.assertIsNone(est.net_benefit_usd)
        self.assertIn("Contribution at stake (V_H)", est.missing_assumptions)
        self.assertIn("Incremental intervention cost (C_action)", est.missing_assumptions)

    def test_ec03_reject_inconsistent_delta_p(self):
        with self.assertRaises(ValueError):
            calculate_economics(
                contribution_at_stake_usd=2850.0,
                p0_assumed=0.20,
                effectiveness_relative=0.15,
                intervention_cost_usd=50.0,
                delta_p_override=0.15,
            )

    def test_ec04_denied_preserved_with_conflicting_evidence(self):
        reasons = [
            CandidateReason(
                category="PRICE",
                evidence_grade="REPORTED_CONCERN",
                signal_refs=["S1"],
                summary="Price complaint",
                limitation="Unverified",
            ),
            CandidateReason(
                category="SERVICE",
                evidence_grade="REPORTED_CONCERN",
                signal_refs=["S2"],
                summary="Service issue",
                limitation="Unverified",
            ),
        ]
        primary, conflicting = resolve_primary_reason(reasons)
        self.assertEqual(primary, "UNKNOWN")
        self.assertTrue(conflicting)
        rec, _, status, block_reason = evaluate_interventions(
            reasons, conflicting, "RULES_A", "DENIED"
        )
        self.assertEqual(rec.action_code, "MANUAL_INVESTIGATION")
        self.assertEqual(status, "DENIED")
        self.assertIn("Approval denied", block_reason)
        self.assertIn("Conflicting evidence", block_reason)

    def test_ec05_unknown_or_insufficient_budget_blocks_concession(self):
        reasons = [
            CandidateReason(
                category="PRICE",
                evidence_grade="REPORTED_CONCERN",
                signal_refs=["S1"],
                summary="Price concern",
                limitation="Unverified",
            )
        ]
        _, _, _, block_reason = evaluate_interventions(
            reasons, False, "RULES_A", "PENDING_APPROVAL",
            budget_available_usd=None, requested_concession_usd=500.0
        )
        self.assertIn("budget unknown", block_reason.lower())

    def test_ec08_architecture_tco_24m(self):
        res = compute_architecture_tco(24, 620, 420, 12.0, 7.0)
        self.assertAlmostEqual(res["tco_a"], 133240.0, places=2)
        self.assertAlmostEqual(res["tco_b"], 101040.0, places=2)
        self.assertAlmostEqual(res["payback_months"], 6.52, places=2)


if __name__ == "__main__":
    unittest.main()
