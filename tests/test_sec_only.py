import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import sec_only as so  # noqa: E402
from datetime import date  # noqa: E402
import sec_edgar as sec  # noqa: E402


class UniqueCompanies(unittest.TestCase):
    def test_dedup_by_cik(self):
        t = {"0": {"cik_str": 320193, "ticker": "aapl", "title": "Apple Inc."},
             "1": {"cik_str": 320193, "ticker": "AAPL2", "title": "Apple Inc."},
             "2": {"cik_str": 789019, "ticker": "MSFT", "title": "MICROSOFT CORP"}}
        r = so.unique_companies(t)
        self.assertEqual([x["cik"] for x in r], ["0000320193", "0000789019"])
        self.assertEqual(r[0]["ticker"], "AAPL")


def fact(start, end, val, form, filed):
    return {"start": start, "end": end, "val": val, "form": form, "filed": filed}


class BuildRow(unittest.TestCase):
    def payload(self):
        return {"entityName": "Test Corp", "facts": {"us-gaap": {"NetIncomeLoss": {"units": {"USD": [
            fact("2024-01-01", "2024-12-31", 80, "10-K", "2025-02-01"),
            fact("2025-01-01", "2025-12-31", 100, "10-K", "2026-02-01"),
        ]}}}}}

    def test_row_with_prior_and_growth(self):
        a = sec.analyze_company("TST", "1", self.payload(), prior_year=2025, today=date(2026, 3, 1))
        row = so.build_row({"cik": "0000000001", "ticker": "TST", "name": "x"}, a)
        self.assertEqual(row["ttm"], 100.0)
        self.assertEqual(row["prior"], 100.0)  # prior_year=2025 -> FY2025
        self.assertEqual(row["diff"], 0.0)
        self.assertEqual(row["country"], "ABD")

    def test_negative_prior_pct_uses_abs(self):
        a = {"status": "ok", "ttm": 50.0, "ttm_end": "2025-12-31", "ttm_method": "x",
             "prior_fy": {"value": -100.0, "end": "2024-12-31"}, "company": "Loss Corp"}
        row = so.build_row({"cik": "1", "ticker": "L", "name": "n"}, a)
        self.assertEqual(row["diff"], 150.0)
        self.assertEqual(row["pct"], 150.0)

    def test_no_data_returns_none(self):
        self.assertIsNone(so.build_row({"cik": "1", "ticker": "X", "name": "n"}, {"status": "no_annual_fact"}))
        self.assertIsNone(so.build_row({"cik": "1", "ticker": "X", "name": "n"}, None))


class Pretty(unittest.TestCase):
    def test_names(self):
        self.assertEqual(so.pretty_name("MICROSOFT CORP"), "Microsoft Corp")
        self.assertEqual(so.pretty_name("AT&T INC."), "AT&T Inc.")
        self.assertEqual(so.pretty_name("Apple Inc."), "Apple Inc.")
        self.assertEqual(so.pretty_name("BANK OF AMERICA CORP"), "Bank of America Corp")


class SelectTop(unittest.TestCase):
    def test_top_by_abs_then_rank_by_ttm(self):
        rows = [{"ttm": v} for v in (100, -300, 5, -1, 50)]
        out = so.select_top(rows, 3)
        self.assertEqual([r["ttm"] for r in out], [100, 50, -300])
        self.assertEqual([r["rank"] for r in out], [1, 2, 3])


if __name__ == "__main__":
    unittest.main()
