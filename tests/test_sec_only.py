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
        self.assertIsNone(row["pct"])          # zarardan kâra: yüzde yok
        self.assertEqual(row["trend"], "lp")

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
    def test_top_by_highest_net_income_not_absolute_loss(self):
        rows = [{"ttm": v} for v in (100, -300, 5, -1, 50)]
        out = so.select_top(rows, 3)
        self.assertEqual([r["ttm"] for r in out], [100, 50, 5])
        self.assertEqual([r["rank"] for r in out], [1, 2, 3])

    def test_full_order_keeps_lower_positive_income_ahead_of_large_loss(self):
        rows = [{"ttm": v} for v in (-900, 20, 10, -2)]
        out = so.select_top(rows, 4)
        self.assertEqual([r["ttm"] for r in out], [20, 10, -2, -900])


class CompanyFactsMerge(unittest.TestCase):
    def test_predecessor_facts_are_merged_without_losing_current_facts(self):
        current = {"entityName": "New Parent", "facts": {"us-gaap": {
            "NetIncomeLoss": {"units": {"USD": [fact("2026-01-01", "2026-09-30", 90, "10-Q", "2026-10-30")]}}
        }}}
        prior = {"entityName": "Old Parent", "facts": {"us-gaap": {
            "NetIncomeLoss": {"units": {"USD": [fact("2025-01-01", "2025-12-31", 100, "10-K", "2026-02-01")]}}
        }}}
        merged = so.merge_companyfacts(current, prior)
        values = merged["facts"]["us-gaap"]["NetIncomeLoss"]["units"]["USD"]
        self.assertEqual(len(values), 2)
        self.assertEqual(merged["entityName"], "New Parent")


class FinancialSIC(unittest.TestCase):
    def test_financial_sic_ranges(self):
        for sic in (6021, 6022, 6141, 6211, 6311, 6331, 6411, 6712, 6799, "6021"):
            self.assertTrue(so.is_financial_sic(sic), sic)
        for sic in (1000, 2834, 3571, 7372, 679, None, "unknown"):
            self.assertFalse(so.is_financial_sic(sic), sic)


class Funds(unittest.TestCase):
    def test_fund_filter(self):
        for n in ("Spdr Gold Trust", "iShares Bitcoin Trust ETF", "United States Oil Fund, LP", "Sprott Physical Silver Trust"):
            self.assertTrue(so.is_fund_like(n), n)
        for n in ("Digital Realty Trust, Inc.", "Northern Trust Corp", "Goldman Sachs Group, Inc.", "Energy Transfer LP", "Netflix, Inc."):
            self.assertFalse(so.is_fund_like(n), n)

    def test_tiny_base_pct_is_none(self):
        a = {"status": "ok", "ttm": 838e6, "prior_fy": {"value": -0.5e6, "end": "2025-03-31"}, "company": "X"}
        row = so.build_row({"cik": "1", "ticker": "X", "name": "x"}, a)
        self.assertIsNone(row["pct"])
        self.assertIsNotNone(row["diff"])


class FiscalLabel(unittest.TestCase):
    def test_week_52_53(self):
        self.assertEqual(sec.fiscal_label("2026-01-03"), 2025)
        self.assertEqual(sec.fiscal_label("2025-12-31"), 2025)
        self.assertEqual(sec.fiscal_label("2025-09-27"), 2025)


if __name__ == "__main__":
    unittest.main()
