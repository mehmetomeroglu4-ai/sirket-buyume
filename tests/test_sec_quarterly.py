import os, sys, unittest
from datetime import date
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import sec_quarterly as sq  # noqa: E402


def f(start, end, val, form, filed="2026-01-01"):
    return {"start": start, "end": end, "val": val, "form": form, "filed": filed}


def payload(facts):
    return {"facts": {"us-gaap": {"NetIncomeLoss": {"units": {"USD": facts}}}}}


# Takvim yılı şirketi. FY2024: 10/20/30/40 (yıllık 100). FY2025: 20/30/40/50 (yıllık 140).
FY = [
    f("2024-01-01", "2024-12-31", 100, "10-K"), f("2025-01-01", "2025-12-31", 140, "10-K"),
    f("2024-01-01", "2024-03-31", 10, "10-Q"), f("2024-04-01", "2024-06-30", 20, "10-Q"),
    f("2024-07-01", "2024-09-30", 30, "10-Q"), f("2024-01-01", "2024-09-30", 60, "10-Q"),
    f("2025-01-01", "2025-03-31", 20, "10-Q"), f("2025-04-01", "2025-06-30", 30, "10-Q"),
    f("2025-07-01", "2025-09-30", 40, "10-Q"), f("2025-01-01", "2025-09-30", 90, "10-Q"),
]


class Quarters(unittest.TestCase):
    def test_complete_year_with_derived_q4(self):
        r = sq.analyze_quarters(payload(FY), today=date(2026, 2, 1))
        self.assertEqual(r["fyEnd"], "2025-12-31")
        vals = [q["val"] for q in r["quarters"]]
        self.assertEqual(vals, [20.0, 30.0, 40.0, 50.0])
        self.assertEqual([q["prior"] for q in r["quarters"]], [10.0, 20.0, 30.0, 40.0])
        self.assertEqual(r["last"]["q"], 4)
        self.assertAlmostEqual(r["last"]["pct"], 25.0)

    def test_in_progress_year(self):
        facts = FY + [f("2026-01-01", "2026-03-31", 60, "10-Q")]
        r = sq.analyze_quarters(payload(facts), today=date(2026, 5, 15))
        self.assertEqual(r["fyEnd"], "2026-12-31")
        self.assertEqual(r["last"]["q"], 1)
        self.assertEqual((r["last"]["val"], r["last"]["prior"]), (60.0, 20.0))
        self.assertAlmostEqual(r["last"]["pct"], 200.0)
        self.assertIsNone(r["quarters"][3]["val"])

    def test_non_calendar_fiscal_year(self):
        facts = [f("2024-07-01", "2025-06-30", 100, "10-K"), f("2023-07-01", "2024-06-30", 80, "10-K"),
                 f("2024-07-01", "2024-09-30", 25, "10-Q"), f("2025-07-01", "2025-09-30", 35, "10-Q"),
                 f("2023-07-01", "2023-09-30", 20, "10-Q")]
        r = sq.analyze_quarters(payload(facts), today=date(2025, 12, 1))
        self.assertEqual(r["fyEnd"], "2026-06-30")
        self.assertEqual((r["last"]["q"], r["last"]["val"], r["last"]["prior"]), (1, 35.0, 25.0))

    def test_negative_prior_and_stale_and_empty(self):
        facts = [f("2024-01-01", "2024-12-31", -50, "10-K"), f("2025-01-01", "2025-12-31", 10, "10-K"),
                 f("2024-01-01", "2024-03-31", -20, "10-Q"), f("2025-01-01", "2025-03-31", 10, "10-Q")]
        r = sq.analyze_quarters(payload(facts), today=date(2026, 2, 1))
        q1 = r["quarters"][0]
        self.assertIsNone(q1["pct"])            # zarardan kâra: yüzde gösterilmez
        self.assertEqual(q1["trend"], "lp")
        self.assertEqual(q1["diff"], 30.0)
        self.assertIsNone(sq.analyze_quarters(payload(FY), today=date(2030, 1, 1)))
        self.assertIsNone(sq.analyze_quarters({"facts": {}}))


class TinyBase(unittest.TestCase):
    def test_tiny_prior_has_no_pct(self):
        self.assertIsNone(sq._pct(6.4e6, 8000))
        self.assertAlmostEqual(sq._pct(60, 20), 200.0)
        self.assertIsNone(sq._pct(306e6, -3.3e6))
        self.assertEqual(sq._trend(306e6, -3.3e6), "lp")
        self.assertEqual(sq._trend(-5, 10), "pl")
        self.assertIsNone(sq._trend(-5, -10))
        self.assertAlmostEqual(sq._pct(-200, -100), -100.0)


if __name__ == "__main__":
    unittest.main()
