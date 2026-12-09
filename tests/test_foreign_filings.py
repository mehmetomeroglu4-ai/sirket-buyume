import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import foreign_filings as ff  # noqa: E402


class ToNumber(unittest.TestCase):
    def test_formats(self):
        self.assertEqual(ff.to_number("1,234"), 1234.0)
        self.assertEqual(ff.to_number("-1,234"), -1234.0)
        self.assertEqual(ff.to_number("(1,234)"), -1234.0)
        self.assertEqual(ff.to_number("△1,234"), -1234.0)
        self.assertIsNone(ff.to_number("-"))
        self.assertIsNone(ff.to_number(""))
        self.assertIsNone(ff.to_number(None))


class DartNetIncome(unittest.TestCase):
    def test_prefers_owners_of_parent(self):
        p = {"status": "000", "list": [
            {"sj_div": "IS", "account_id": "ifrs-full_ProfitLoss", "account_nm": "당기순이익",
             "thstrm_amount": "100", "frmtrm_amount": "90"},
            {"sj_div": "IS", "account_id": "ifrs-full_ProfitLossAttributableToOwnersOfParent",
             "account_nm": "지배기업 소유주지분", "thstrm_amount": "95", "frmtrm_amount": "85"}]}
        r = ff.extract_dart_net_income(p)
        self.assertEqual((r["current"], r["prior"]), (95.0, 85.0))

    def test_fallback_by_name_and_negative(self):
        p = {"status": "000", "list": [
            {"sj_div": "IS", "account_id": "dart_X", "account_nm": "당기순이익(손실)",
             "thstrm_amount": "-1,500", "frmtrm_amount": "2,000"}]}
        r = ff.extract_dart_net_income(p)
        self.assertEqual((r["current"], r["prior"]), (-1500.0, 2000.0))

    def test_no_data(self):
        self.assertIsNone(ff.extract_dart_net_income({"status": "013", "message": "no data"}))
        self.assertIsNone(ff.extract_dart_net_income({"status": "000", "list": []}))
        self.assertIsNone(ff.extract_dart_net_income(None))

    def test_ignores_balance_sheet_rows(self):
        p = {"status": "000", "list": [
            {"sj_div": "BS", "account_id": "ifrs-full_ProfitLoss", "thstrm_amount": "5", "frmtrm_amount": "4"}]}
        self.assertIsNone(ff.extract_dart_net_income(p))


class EdinetNetIncome(unittest.TestCase):
    HEAD = "要素ID\t項目名\tコンテキストID\t相対年度\t連結・個別\t期間・時点\tユニットID\t単位\t値"

    def test_current_and_prior(self):
        rows = [self.HEAD,
                "jpigp_cor:ProfitLossAttributableToOwnersOfParentIFRS\t当期利益\tCurrentYearDuration\t当期\t連結\t期間\tJPY\t円\t4,765,086,000,000",
                "jpigp_cor:ProfitLossAttributableToOwnersOfParentIFRS\t当期利益\tPrior1YearDuration\t前期\t連結\t期間\tJPY\t円\t4,944,933,000,000",
                "jpigp_cor:ProfitLossAttributableToOwnersOfParentIFRS\t当期利益\tCurrentYearDuration_NonConsolidatedMember\t当期\t個別\t期間\tJPY\t円\t1"]
        r = ff.extract_edinet_net_income("\n".join(rows))
        self.assertEqual(r["current"], 4765086000000.0)
        self.assertEqual(r["prior"], 4944933000000.0)

    def test_missing_columns_or_rows(self):
        self.assertIsNone(ff.extract_edinet_net_income(""))
        self.assertIsNone(ff.extract_edinet_net_income("a\tb\n1\t2"))
        self.assertIsNone(ff.extract_edinet_net_income(self.HEAD + "\nx:Other\tn\tCurrentYearDuration\t当期\t連結\t期間\tJPY\t円\t5"))


if __name__ == "__main__":
    unittest.main()
