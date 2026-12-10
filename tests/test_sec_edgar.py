import unittest
from datetime import date

import sec_edgar


class TickerMatchingTests(unittest.TestCase):
    def test_uses_company_market_cap_ticker_before_name(self):
        by_ticker = {"XOM": "0000034088"}
        by_name = {}
        self.assertEqual(
            sec_edgar.match_company(
                {"slug": "exxon-mobil", "name": "Exxon Mobil", "code": "XOM"},
                by_ticker, by_name),
            ("XOM", "0000034088"))

    def test_duplicate_ticker_is_not_guessed(self):
        by_ticker, by_name = sec_edgar.build_ticker_index({
            "0": {"ticker": "ABC", "cik_str": 1, "title": "Alpha Inc"},
            "1": {"ticker": "ABC", "cik_str": 2, "title": "Beta Inc"},
        })
        self.assertIsNone(by_ticker["ABC"])
        self.assertEqual(
            sec_edgar.match_company(
                {"slug": "alpha", "name": "Alpha", "code": "ABC"},
                by_ticker, by_name),
            (None, "ambiguous_ticker"))

    def test_punctuation_variant_is_matched_only_when_unique(self):
        self.assertEqual(
            sec_edgar._lookup_ticker("BRK.B", {"BRK-B": "0001067983"}),
            ("BRK-B", "0001067983"))



class HistoricalExtractionTests(unittest.TestCase):
    def test_extracts_annual_financial_history_and_free_cash_flow(self):
        def annual(start, end, value):
            return {"start": start, "end": end, "val": value,
                    "form": "10-K", "filed": end[:4] + "-02-15"}
        def instant(end, value):
            return {"end": end, "val": value, "form": "10-K",
                    "filed": end[:4] + "-02-15"}

        facts = {
            "RevenueFromContractWithCustomerExcludingAssessedTax": {
                "units": {"USD": [
                    annual("2024-01-01", "2024-12-31", 100),
                    annual("2025-01-01", "2025-12-31", 120)]}},
            "NetIncomeLoss": {"units": {"USD": [
                annual("2024-01-01", "2024-12-31", 20),
                annual("2025-01-01", "2025-12-31", 25)]}},
            "NetCashProvidedByUsedInOperatingActivities": {"units": {"USD": [
                annual("2024-01-01", "2024-12-31", 30),
                annual("2025-01-01", "2025-12-31", 35)]}},
            "PaymentsToAcquirePropertyPlantAndEquipment": {"units": {"USD": [
                annual("2024-01-01", "2024-12-31", 5),
                annual("2025-01-01", "2025-12-31", 6)]}},
            "Assets": {"units": {"USD": [
                instant("2024-12-31", 200), instant("2025-12-31", 250)]}},
            "Liabilities": {"units": {"USD": [
                instant("2024-12-31", 80), instant("2025-12-31", 90)]}},
            "StockholdersEquity": {"units": {"USD": [
                instant("2024-12-31", 120), instant("2025-12-31", 160)]}},
            "CashAndCashEquivalentsAtCarryingValue": {"units": {"USD": [
                instant("2024-12-31", 20), instant("2025-12-31", 30)]}},
            "LongTermDebtCurrent": {"units": {"USD": [
                instant("2024-12-31", 10), instant("2025-12-31", 12)]}},
            "LongTermDebtNoncurrent": {"units": {"USD": [
                instant("2024-12-31", 40), instant("2025-12-31", 50)]}},
        }
        payload = {"entityName": "Example Corp", "facts": {"us-gaap": facts}}
        result = sec_edgar.extract_historical_financials(
            payload, "EXM", "123", years=20, today=date(2026, 6, 1))
        self.assertEqual(len(result["periods"]), 2)
        self.assertEqual(result["periods"][-1]["revenue"], 120.0)
        self.assertEqual(result["periods"][-1]["net_income"], 25.0)
        self.assertEqual(result["periods"][-1]["free_cash_flow"], 29.0)
        self.assertEqual(result["periods"][-1]["total_debt"], 62.0)
        self.assertEqual(result["periods"][-1]["total_assets"], 250.0)


class ConceptFreshnessTests(unittest.TestCase):
    @staticmethod
    def fact(start, end, value, form, filed):
        return {"start": start, "end": end, "val": value,
                "form": form, "filed": filed}

    def test_newer_supported_concept_beats_obsolete_first_concept(self):
        old = self.fact("2019-01-01", "2019-12-31", 10, "10-K", "2020-02-01")
        annual = self.fact("2024-07-01", "2025-06-30", 100, "10-K", "2025-08-01")
        current_ytd = self.fact("2025-07-01", "2026-03-31", 80, "10-Q", "2026-05-01")
        prior_ytd = self.fact("2024-07-01", "2025-03-31", 70, "10-Q", "2025-05-01")
        payload = {"entityName": "Example Corp", "facts": {"us-gaap": {
            "NetIncomeLoss": {"units": {"USD": [old]}},
            "ProfitLoss": {"units": {"USD": [annual, current_ytd, prior_ytd]}},
        }}}
        result = sec_edgar.analyze_company(
            "EXM", "123", payload, today=date(2026, 6, 15))
        self.assertEqual(result["concept"], "us-gaap:ProfitLoss")
        self.assertEqual(result["ttm"], 110.0)
        self.assertEqual(result["ttm_method"], "annual+ytd-prior_ytd")
        self.assertEqual(result["status"], "ok")


if __name__ == "__main__":
    unittest.main()
