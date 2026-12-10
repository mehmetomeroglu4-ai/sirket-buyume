import os, sys, unittest
from datetime import date
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import sec_margins as sm  # noqa: E402


def f(start, end, val, form, filed="2026-01-01"):
    return {"start": start, "end": end, "val": val, "form": form, "filed": filed}


def payload(**tags):
    return {"entityName": "T", "facts": {"us-gaap": {k: {"units": {"USD": v}} for k, v in tags.items()}}}


REV = [f("2024-01-01", "2024-12-31", 800, "10-K"), f("2025-01-01", "2025-12-31", 1000, "10-K")]
GP = [f("2024-01-01", "2024-12-31", 320, "10-K"), f("2025-01-01", "2025-12-31", 450, "10-K")]
OP = [f("2024-01-01", "2024-12-31", 100, "10-K"), f("2025-01-01", "2025-12-31", 200, "10-K")]
NI = {"ttm": 150.0, "end": "2025-12-31", "prior": 80.0, "priorEnd": "2024-12-31"}


class Margins(unittest.TestCase):
    def test_annual(self):
        r = sm.analyze_revenue(payload(Revenues=REV, GrossProfit=GP, OperatingIncomeLoss=OP), 2025, date(2026, 2, 1), NI)
        self.assertEqual((r["rev"], r["prior"], r["diff"]), (1000.0, 1000.0, 0.0))  # prior_year=2025 -> FY2025
        self.assertAlmostEqual(r["gm"], 45.0); self.assertAlmostEqual(r["gmPrior"], 45.0)
        self.assertAlmostEqual(r["om"], 20.0); self.assertAlmostEqual(r["nm"], 15.0)

    def test_prior_year_2024(self):
        r = sm.analyze_revenue(payload(Revenues=REV, GrossProfit=GP, OperatingIncomeLoss=OP), 2024, date(2026, 2, 1), NI)
        self.assertEqual(r["prior"], 800.0); self.assertAlmostEqual(r["pct"], 25.0)
        self.assertAlmostEqual(r["gmPrior"], 40.0); self.assertAlmostEqual(r["omPrior"], 12.5)
        self.assertAlmostEqual(r["nmPrior"], 10.0)

    def test_ttm_with_ytd(self):
        rev = REV + [f("2026-01-01", "2026-03-31", 300, "10-Q"), f("2025-01-01", "2025-03-31", 200, "10-Q")]
        r = sm.analyze_revenue(payload(Revenues=rev), 2025, date(2026, 5, 15))
        self.assertEqual(r["rev"], 1100.0); self.assertEqual(r["end"], "2026-03-31")
        self.assertIsNone(r["gm"]); self.assertIsNone(r["nm"])

    def test_other_revenue_tag(self):
        r = sm.analyze_revenue(payload(RevenueFromContractWithCustomerExcludingAssessedTax=REV), 2025, date(2026, 2, 1))
        self.assertEqual(r["rev"], 1000.0)

    def test_period_mismatch_and_bad_gp(self):
        gp_old = [f("2024-01-01", "2024-12-31", 320, "10-K")]
        r = sm.analyze_revenue(payload(Revenues=REV, GrossProfit=gp_old), 2025, date(2026, 2, 1))
        self.assertIsNone(r["gp"]); self.assertIsNone(r["gm"])
        gp_bad = [f("2025-01-01", "2025-12-31", 5000, "10-K"), f("2024-01-01", "2024-12-31", 320, "10-K")]
        r = sm.analyze_revenue(payload(Revenues=REV, GrossProfit=gp_bad), 2025, date(2026, 2, 1))
        self.assertIsNone(r["gp"])

    def test_no_revenue_and_net_margin_end_mismatch(self):
        self.assertIsNone(sm.analyze_revenue(payload(GrossProfit=GP), 2025, date(2026, 2, 1)))
        r = sm.analyze_revenue(payload(Revenues=REV), 2025, date(2026, 2, 1), dict(NI, end="2026-03-31"))
        self.assertIsNone(r["nm"])


if __name__ == "__main__":
    unittest.main()
