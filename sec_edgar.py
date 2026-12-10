#!/usr/bin/env python3
"""SEC EDGAR (companyfacts) yardımcıları: net kâr, yıllık, TTM, şirket eşleştirme.

Yalnızca standart kütüphane kullanır. SEC, e-posta içermeyen User-Agent'ı 403 ile
reddeder; bu yüzden SEC_USER_AGENT ortam değişkeni (ör. "SirketBuyume/1.0 ad@ornek.com")
zorunludur. Adres koda gömülmez, GitHub'daki SEC_CONTACT_EMAIL ayarından gelir.
"""
import gzip
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import date, timedelta

BASE = "https://data.sec.gov"
TICKERS_URL = "https://www.sec.gov/files/company_tickers.json"

CONCEPTS = [
    ("us-gaap", "NetIncomeLoss"),
    ("us-gaap", "ProfitLoss"),
    ("us-gaap", "NetIncomeLossAvailableToCommonStockholdersBasic"),
    ("ifrs-full", "ProfitLoss"),
    ("ifrs-full", "ProfitLossAttributableToOwnersOfParent"),
]
ANNUAL_FORMS = ("10-K", "10-K/A", "20-F", "40-F")
INTERIM_FORMS = ("10-Q", "6-K")

# companiesmarketcap adı SEC unvanıyla birebir örtüşmeyen büyük şirketler (slug -> ticker).
SLUG_TICKER = {
    "amazon": "AMZN", "alphabet-google": "GOOGL", "meta-platforms": "META",
    "berkshire-hathaway": "BRK-B", "jp-morgan-chase": "JPM", "apple": "AAPL",
    "microsoft": "MSFT", "nvidia": "NVDA", "tesla": "TSLA",
}


def user_agent():
    ua = os.environ.get("SEC_USER_AGENT", "").strip()
    if "@" not in ua:
        raise RuntimeError(
            "SEC_USER_AGENT içinde e-posta yok (SEC 403 döndürür). "
            "GitHub'da SEC_CONTACT_EMAIL ayarını girin.")
    return ua


def get_json(url, tries=3):
    req = urllib.request.Request(url, headers={
        "User-Agent": user_agent(), "Accept": "application/json",
        "Accept-Encoding": "gzip"})
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return json.loads(raw.decode("utf-8"))
        except urllib.error.HTTPError as exc:
            last = exc
            print(f"  SEC HTTP {exc.code}: {url} ({attempt + 1}/{tries})",
                  file=sys.stderr)
            if exc.code not in (429, 500, 502, 503, 504):
                break
        except Exception as exc:  # noqa: BLE001
            last = exc
        time.sleep(2 * (attempt + 1))
    raise last


# ------------------------------------------------------------ tarih yardımcıları
def fiscal_label(end_iso):
    """Mali yıl etiketi: bitişten 15 gün önceki tarihin yılı (3 Ocak 2026'da biten yıl = 2025)."""
    return (date.fromisoformat(end_iso) - timedelta(days=15)).year


def shift_year(iso):
    return (date.fromisoformat(iso) - timedelta(days=365)).isoformat()


def near(a, b, tol):
    return abs((date.fromisoformat(a) - date.fromisoformat(b)).days) <= tol


def duration_days(fact):
    try:
        return (date.fromisoformat(fact["end"]) -
                date.fromisoformat(fact["start"])).days + 1
    except (KeyError, ValueError, TypeError):
        return None


def pick_latest_per_period(facts):
    """Aynı başlangıç/bitiş için en son yayımlanan (düzeltmeli) değeri tut."""
    chosen = {}
    for fact in facts:
        start, end = fact.get("start"), fact.get("end")
        if not start or not end:
            continue
        key = (start, end)
        old = chosen.get(key)
        if old is None or fact.get("filed", "") > old.get("filed", ""):
            chosen[key] = fact
    return list(chosen.values())


def brief(f):
    return None if f is None else {
        "start": f.get("start"), "end": f.get("end"), "filed": f.get("filed"),
        "form": f.get("form"), "days": f["_days"], "value": f.get("val")}


# ------------------------------------------------------------ analiz
def analyze_company(ticker, cik, payload, prior_year=None, today=None):
    """Net kâr: son yıllık, önceki yıllık, TTM.

    TTM = son yıllık + yılbaşından bugüne (YTD) - geçen yılın aynı dönemi.
    Dördüncü çeyrek SEC'te ayrı yayımlanmadığı için bu formül gerekir.
    prior_year verilirse "önceki yıl" = bitiş yılı prior_year olan mali yıl.
    """
    today = today or date.today()
    facts_root = payload.get("facts", {})
    candidates = []
    for taxonomy, tag in CONCEPTS:
        concept = facts_root.get(taxonomy, {}).get(tag)
        if not concept:
            continue
        units = concept.get("units", {})
        if "USD" not in units:  # para birimlerini karıştırma
            continue
        facts = []
        for f in units["USD"]:
            if f.get("form") not in ANNUAL_FORMS + INTERIM_FORMS:
                continue
            days = duration_days(f)
            if days is None:
                continue
            facts.append({**f, "_days": days})
        if facts:
            candidates.append((taxonomy, tag, facts))
    base = {"ticker": ticker, "cik": str(cik).zfill(10),
            "company": payload.get("entityName")}
    if not candidates:
        return {**base, "status": "no_supported_usd_net_income_fact"}

    # A company may have stopped reporting an older tag while continuing
    # to report net income under another standard tag. Choosing the first tag
    # with ANY historical fact can silently select data that is years out of date.
    # Prefer the concept with the newest annual reporting period; use the
    # documented concept order only as a tie-breaker.
    def concept_freshness(candidate):
        taxonomy, tag, candidate_facts = candidate
        annual = [f for f in candidate_facts
                  if 330 <= f["_days"] <= 400 and f.get("form") in ANNUAL_FORMS]
        if not annual:
            return ("0000-00-00", "", -CONCEPTS.index((taxonomy, tag)))
        latest = max(annual, key=lambda f: (f["end"], f.get("filed", "")))
        return (latest["end"], latest.get("filed", ""),
                -CONCEPTS.index((taxonomy, tag)))

    taxonomy, tag, facts = max(candidates, key=concept_freshness)
    base["concept"] = f"{taxonomy}:{tag}"
    periods = pick_latest_per_period(facts)

    annuals = [f for f in periods
               if 330 <= f["_days"] <= 400 and f.get("form") in ANNUAL_FORMS]
    annuals.sort(key=lambda f: (f["end"], f.get("filed", "")))
    if not annuals:
        return {**base, "status": "no_annual_fact"}
    latest_annual = annuals[-1]
    ann_end = date.fromisoformat(latest_annual["end"])
    if (today - ann_end).days > 548:
        return {**base, "status": "annual_too_old",
                "annual": brief(latest_annual)}

    prior_annual = None
    for f in annuals:
        if near(f["end"], shift_year(latest_annual["end"]), 15):
            prior_annual = f
    prior_fy = None
    if prior_year is not None:
        same_year = [f for f in annuals if fiscal_label(f["end"]) == prior_year]
        prior_fy = same_year[-1] if same_year else None

    interim = [f for f in periods
               if f["_days"] <= 290 and f.get("form") in INTERIM_FORMS
               and f["end"] > latest_annual["end"]
               and 0 <= (date.fromisoformat(f["start"]) - ann_end).days <= 10]
    interim.sort(key=lambda f: (f["end"], f["_days"]))
    cur = interim[-1] if interim else None
    prior = None
    ttm, method, ttm_end = None, None, latest_annual["end"]
    if cur is None:
        ttm, method = float(latest_annual["val"]), "latest_annual_is_ttm"
    else:
        for f in periods:
            if (near(f["end"], shift_year(cur["end"]), 12)
                    and near(f["start"], shift_year(cur["start"]), 12)
                    and abs(f["_days"] - cur["_days"]) <= 10):
                prior = f
        if prior is not None:
            ttm = (float(latest_annual["val"]) + float(cur["val"])
                   - float(prior["val"]))
            method, ttm_end = "annual+ytd-prior_ytd", cur["end"]
        else:
            method = "missing_prior_year_ytd"

    # Eskime kontrolü: kullandığımız YTD'den sonra biten bir 10-Q verisi var mı,
    # ya da 10-Q beklenirken hiç yok mu?
    later = [f for f in periods
             if f.get("form") in INTERIM_FORMS and f["end"] > latest_annual["end"]]
    latest_seen = max(later, key=lambda f: (f["end"], f["_days"])) if later else None
    stale = bool(latest_seen and (cur is None or latest_seen["end"] > cur["end"]))
    if cur is None and (today - ann_end).days > 140:
        stale = True  # 10-Q çoktan yayımlanmış olmalıydı
    growth = None
    if prior_fy and float(prior_fy["val"]) > 0 and ttm is not None:
        growth = round((ttm / float(prior_fy["val"]) - 1) * 100, 2)
    return {
        **base,
        "status": "ok" if ttm is not None else "insufficient_periods",
        "annual": brief(latest_annual),
        "prior_annual": brief(prior_annual),
        "prior_fy": brief(prior_fy),
        "ytd_current": brief(cur), "ytd_prior": brief(prior),
        "ttm": ttm, "ttm_end": ttm_end, "ttm_method": method,
        "latest_10q_fact_seen": brief(latest_seen),
        "ttm_may_be_stale": stale,
        "growth_pct": growth,
    }


# ------------------------------------------------------------ 20 yıllık finansal geçmiş
HISTORY_TAGS = {
    "revenue": [("us-gaap", "RevenueFromContractWithCustomerExcludingAssessedTax"),
                ("us-gaap", "Revenues"), ("us-gaap", "SalesRevenueNet"),
                ("us-gaap", "RevenueFromContractWithCustomerIncludingAssessedTax"),
                ("ifrs-full", "Revenue")],
    "gross_profit": [("us-gaap", "GrossProfit")],
    "operating_income": [("us-gaap", "OperatingIncomeLoss")],
    "net_income": CONCEPTS,
    "operating_cash_flow": [("us-gaap", "NetCashProvidedByUsedInOperatingActivities"),
                            ("us-gaap", "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations")],
    "capital_expenditures": [("us-gaap", "PaymentsToAcquirePropertyPlantAndEquipment")],
    "total_assets": [("us-gaap", "Assets")],
    "total_liabilities": [("us-gaap", "Liabilities")],
    "equity": [("us-gaap", "StockholdersEquity"),
               ("us-gaap", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest")],
    "cash": [("us-gaap", "CashAndCashEquivalentsAtCarryingValue"),
             ("us-gaap", "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents")],
    "long_term_debt_current": [("us-gaap", "LongTermDebtCurrent")],
    "long_term_debt_noncurrent": [("us-gaap", "LongTermDebtNoncurrent")],
    "short_term_borrowings": [("us-gaap", "ShortTermBorrowings")],
}


def extract_historical_financials(payload, ticker, cik, years=20, today=None):
    """Extract up to 20 years of annual USD facts from SEC companyfacts.

    Flow metrics use annual 10-K/20-F/40-F durations; balance-sheet metrics
    use instant facts from those annual filings. Missing concepts remain null.
    """
    today = today or date.today()
    root = payload.get("facts", {})
    selected = {}

    for metric, concepts in HISTORY_TAGS.items():
        best = []
        best_freshness = ("0000-00-00", "")
        for taxonomy, tag in concepts:
            concept = root.get(taxonomy, {}).get(tag)
            if not concept:
                continue
            facts = []
            for unit, entries in concept.get("units", {}).items():
                if unit != "USD":
                    continue
                for fact in entries:
                    if fact.get("form") not in ANNUAL_FORMS:
                        continue
                    end = fact.get("end")
                    if not end:
                        continue
                    days = duration_days(fact)
                    if metric in ("total_assets", "total_liabilities", "equity", "cash",
                                  "long_term_debt_current", "long_term_debt_noncurrent",
                                  "short_term_borrowings"):
                        if fact.get("start") or days is not None:
                            continue
                    elif days is None or not 330 <= days <= 400:
                        continue
                    facts.append(fact)
            if not facts:
                continue
            latest = max(facts, key=lambda x: (x.get("end", ""), x.get("filed", "")))
            freshness = (latest.get("end", ""), latest.get("filed", ""))
            if freshness > best_freshness:
                best, best_freshness = facts, freshness
        by_end = {}
        for fact in best:
            end = fact["end"]
            old = by_end.get(end)
            if old is None or fact.get("filed", "") > old.get("filed", ""):
                by_end[end] = fact
        selected[metric] = {end: float(fact["val"]) for end, fact in by_end.items()
                            if fact.get("val") is not None}

    all_ends = sorted({end for values in selected.values() for end in values})
    cutoff = today.year - years
    periods = []
    for end in all_ends:
        if int(end[:4]) < cutoff:
            continue
        row = {"fiscal_year": int(end[:4]), "period_end": end}
        for metric, values in selected.items():
            row[metric] = values.get(end)
        ocf, capex = row.get("operating_cash_flow"), row.get("capital_expenditures")
        row["free_cash_flow"] = (ocf - abs(capex)) if ocf is not None and capex is not None else None
        revenue, gross, operating, net = (row.get("revenue"), row.get("gross_profit"),
                                          row.get("operating_income"), row.get("net_income"))
        row["gross_margin"] = gross / revenue if gross is not None and revenue else None
        row["operating_margin"] = operating / revenue if operating is not None and revenue else None
        row["net_margin"] = net / revenue if net is not None and revenue else None
        debt_parts = [row.get("long_term_debt_current"),
                      row.get("long_term_debt_noncurrent"), row.get("short_term_borrowings")]
        row["total_debt"] = (row["long_term_debt_current"] + row["long_term_debt_noncurrent"] + (row["short_term_borrowings"] or 0)) if row["long_term_debt_current"] is not None and row["long_term_debt_noncurrent"] is not None else None
        periods.append(row)

    return {"ticker": ticker, "cik": str(cik).zfill(10),
            "company": payload.get("entityName"), "source": "SEC EDGAR companyfacts",
            "period_type": "annual_fiscal_year", "years_requested": years,
            "periods": periods}


# ------------------------------------------------------------ eşleştirme
_SUFFIX = {"inc", "incorporated", "corp", "corporation", "co", "company", "ltd",
           "limited", "plc", "sa", "nv", "ag", "llc", "lp", "the", "holdings",
           "holding", "group", "cv", "ab", "oyj", "spa", "se", "asa", "com", "adr"}


def norm_name(name):
    s = (name or "").lower().replace("&", " and ")
    s = re.sub(r"\([^)]*\)", " ", s)
    tokens = [t for t in re.sub(r"[^a-z0-9]+", " ", s).split() if t]
    kept = [t for t in tokens if t not in _SUFFIX]
    return " ".join(kept or tokens)


def build_ticker_index(tickers_json):
    """-> (by_ticker, by_name). by_name[norm] = (ticker, cik) ya da None (belirsiz)."""
    by_ticker, by_name = {}, {}
    for item in tickers_json.values():
        t = item["ticker"].upper().strip()
        cik = str(item["cik_str"]).zfill(10)
        if t not in by_ticker:
            by_ticker[t] = cik
        elif by_ticker[t] != cik:
            by_ticker[t] = None  # duplicate ticker across issuers: never guess
        key = norm_name(item.get("title", ""))
        if not key:
            continue
        if key not in by_name:
            by_name[key] = (t, cik)
        elif by_name[key] is not None and by_name[key][1] != cik:
            by_name[key] = None  # aynı ada sahip farklı şirketler: belirsiz
    return by_ticker, by_name


def _lookup_ticker(ticker, by_ticker):
    """Exact ticker first; then a punctuation-insensitive unique class-symbol match."""
    raw = (ticker or "").strip().upper()
    if not raw:
        return None, None
    if raw in by_ticker:
        cik = by_ticker[raw]
        return (raw, cik) if cik else (None, "ambiguous_ticker")
    key = re.sub(r"[^A-Z0-9]", "", raw)
    matches = [(t, cik) for t, cik in by_ticker.items()
               if cik and re.sub(r"[^A-Z0-9]", "", t) == key]
    unique = {(t, cik) for t, cik in matches}
    if len(unique) == 1:
        return next(iter(unique))
    if len(unique) > 1:
        return None, "ambiguous_ticker"
    return None, None


def match_company(row, by_ticker, by_name):
    """CompaniesMarketCap satırını güvenli sırayla eşleştirir."""
    # Explicit slug overrides remain authoritative, but ordinary CMC ticker
    # symbols must be tried before display-name matching. SEC company_tickers
    # covers SEC filers, not every global company or every ADR symbol.
    override = SLUG_TICKER.get(row.get("slug"))
    if override:
        ticker, cik = _lookup_ticker(override, by_ticker)
        return (ticker, cik) if cik else (None, cik or "override_ticker_not_in_sec")
    raw_code = (row.get("code") or "").strip()
    # CMC bazen ticker yerine sıra numarası döndürebilir; sayısal kodu ticker sanma.
    if raw_code and not raw_code.isdigit():
        ticker, cik = _lookup_ticker(raw_code, by_ticker)
        if ticker:
            return ticker, cik
        if cik == "ambiguous_ticker":
            return None, cik
    key = norm_name(row.get("name"))
    if key in by_name:
        hit = by_name[key]
        return hit if hit else (None, "ambiguous_name")
    return None, "no_sec_name_match"


def crosscheck(site_value, sec_ttm):
    """Eşleşme doğru mu? Site TTM'si ile SEC TTM'si kabaca uyumlu olmalı."""
    if site_value is None or sec_ttm is None:
        return False
    if (site_value >= 0) != (sec_ttm >= 0):
        return False
    a, b = abs(site_value), abs(sec_ttm)
    if max(a, b) < 5e8:
        return True
    return 0.6 <= (b / a if a else 0) <= 1.6
