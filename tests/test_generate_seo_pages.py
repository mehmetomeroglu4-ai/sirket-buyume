import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, "scripts", "generate_seo_pages.py")
SPEC = importlib.util.spec_from_file_location("generate_seo_pages", SCRIPT)
seo = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(seo)


class SelectSeoRows(unittest.TestCase):
    def test_valid_unique_rows_sorted_by_net_income(self):
        rows = [
            {"name": "Loss Corp", "ticker": "LOSS", "cik": "3", "ttm": -900},
            {"name": "Winner Inc", "ticker": "WIN", "cik": "1", "ttm": 200},
            {"name": "Second Inc", "ticker": "SEC", "cik": "2", "ttm": 100},
            {"name": "Duplicate ticker", "ticker": "WIN", "cik": "4", "ttm": 500},
            {"name": "Missing income", "ticker": "MISS", "cik": "5", "ttm": None},
            {"name": "Invalid ticker", "ticker": "BAD TICKER", "cik": "6", "ttm": 50},
        ]
        result = seo.select_seo_rows(rows, 3)
        self.assertEqual([r["ticker"] for r in result], ["WIN", "SEC", "LOSS"])
        self.assertEqual([r["cik"] for r in result], ["0000000001", "0000000002", "0000000003"])

    def test_duplicate_cik_is_excluded(self):
        rows = [
            {"name": "A", "ticker": "AAA", "cik": "10", "ttm": 20},
            {"name": "B", "ticker": "BBB", "cik": "10", "ttm": 30},
        ]
        result = seo.select_seo_rows(rows, 1)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["ticker"], "AAA")

    def test_insufficient_valid_rows_fails(self):
        rows = [{"name": "A", "ticker": "AAA", "cik": "10", "ttm": 20}]
        with self.assertRaises(ValueError):
            seo.select_seo_rows(rows, 2)



class RenderPages(unittest.TestCase):
    def test_company_and_directory_pages_are_indexable(self):
        row = {
            "name": "Example Inc.", "ticker": "EXM", "cik": "1", "ttm": 100,
            "q": {"fyEnd": "2026-09-26", "last": {"q": 4, "val": 25, "end": "2026-09-26", "pct": 5}},
        }
        company_html = seo.render_company(row, "2026-12-12T00:00:00+00:00")
        directory_html = seo.render_directory([row], "2026-12-12T00:00:00+00:00")
        self.assertNotIn('noindex', company_html.lower())
        self.assertIn('company-language-control', company_html)
        self.assertIn('../../assets/js/core/i18n.js', company_html)
        self.assertIn('import { initI18n }', company_html)
        self.assertNotIn('noindex', directory_html.lower())
        self.assertIn('company-language-control', directory_html)
        self.assertIn('../assets/js/core/i18n.js', directory_html)
        self.assertIn('import { initI18n }', directory_html)
        self.assertIn("2026 mali yılı 4. çeyrek", company_html)
        self.assertNotIn(">4 · Yıllık değişim:", company_html)
        self.assertIn("<title>EXM Finansal Verileri ve Net Kâr | FinSözlük</title>", company_html)


if __name__ == "__main__":
    unittest.main()
