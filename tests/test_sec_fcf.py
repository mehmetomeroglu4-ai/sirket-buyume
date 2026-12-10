import os, sys, unittest
from datetime import date
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import sec_fcf as sf  # noqa: E402


def f(start, end, val, form, filed="2026-01-01"):
    return {"start": start, "end": end, "val": val, "form": form, "filed": filed}


def payload(ocf, capex, capex_tag="PaymentsToAcquirePropertyPlantAndEquipment"):
    return {"entityName": "T", "facts": {"us-gaap": {
        "NetCashProvidedByUsedInOperatingActivities": {"units": {"USD": ocf}},
        capex_tag: {"units": {"USD": capex}}}}}


OCF = [f("2024-01-01", "2024-12-31", 80, "10-K"), f("2025-01-01", "2025-12-31", 100, "10-K")]
CAP = [f("2024-01-01", "2024-12-31", 30, "10-K"), f("2025-01-01", "2025-12-31", 40, "10-K")]


class Fcf(unittest.TestCase):
    def test_annual_only(self):
        r = sf.analyze_fcf(payload(OCF, CAP), prior_year=2025, today=date(2026, 2, 1))
        self.assertEqual((r["ocf"], r["capex"], r["fcf"]), (100.0, 40.0, 60.0))
        self.assertEqual(r["prior"], 60.0)  # prior_year=2025 -> FY2025
        self.assertEqual(r["end"], "2025-12-31")

    def test_ttm_with_ytd(self):
        ocf = OCF + [f("2026-01-01", "2026-03-31", 30, "10-Q"), f("2025-01-01", "2025-03-31", 20, "10-Q")]
        cap = CAP + [f("2026-01-01", "2026-03-31", 12, "10-Q"), f("2025-01-01", "2025-03-31", 8, "10-Q")]
        r = sf.analyze_fcf(payload(ocf, cap), prior_year=2025, today=date(2026, 5, 15))
        self.assertEqual((r["ocf"], r["capex"], r["fcf"]), (110.0, 44.0, 66.0))
        self.assertEqual(r["end"], "2026-03-31")
        self.assertAlmostEqual(r["pct"], 10.0)  # 66 vs 60

    def test_other_capex_tag_and_negative_sign(self):
        cap = [dict(x, val=-x["val"]) for x in CAP]
        r = sf.analyze_fcf(payload(OCF, cap, "PaymentsToAcquireProductiveAssets"), prior_year=2025, today=date(2026, 2, 1))
        self.assertEqual(r["fcf"], 60.0)

    def test_other_productive_assets_tag(self):
        r = sf.analyze_fcf(payload(OCF, CAP, "PaymentsToAcquireOtherProductiveAssets"), prior_year=2025, today=date(2026, 2, 1))
        self.assertEqual(r["fcf"], 60.0)
        self.assertEqual(r["tags"][1], "PaymentsToAcquireOtherProductiveAssets")

    def test_missing_capex_or_period_mismatch(self):
        p = {"facts": {"us-gaap": {"NetCashProvidedByUsedInOperatingActivities": {"units": {"USD": OCF}}}}}
        self.assertIsNone(sf.analyze_fcf(p, today=date(2026, 2, 1)))
        old_cap = [f("2023-01-01", "2023-12-31", 30, "10-K"), f("2024-01-01", "2024-12-31", 30, "10-K")]
        self.assertIsNone(sf.analyze_fcf(payload(OCF, old_cap), today=date(2026, 2, 1)))

    def test_sign_change_label(self):
        ocf = [f("2024-01-01", "2024-12-31", 10, "10-K"), f("2025-01-01", "2025-12-31", 50, "10-K")]
        cap = [f("2024-01-01", "2024-12-31", 60, "10-K"), f("2025-01-01", "2025-12-31", 20, "10-K")]
        r = sf.analyze_fcf(payload(ocf, cap), prior_year=2024, today=date(2026, 2, 1))
        self.assertEqual((r["fcf"], r["prior"], r["trend"]), (30.0, -50.0, "lp"))
        self.assertIsNone(r["pct"])
        self.assertEqual(r["diff"], 80.0)

    def test_financial_filter(self):
        self.assertTrue(sf.is_financial_like("First Bancorp"))
        self.assertTrue(sf.is_financial_like("Berkshire Hathaway Insurance"))
        self.assertFalse(sf.is_financial_like("Apple Inc."))


if __name__ == "__main__":
    unittest.main()
