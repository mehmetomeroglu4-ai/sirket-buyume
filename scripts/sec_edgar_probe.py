#!/usr/bin/env python3
"""SEC EDGAR companyfacts diagnostic for the first four pilot companies.

This script is intentionally read-only: it does not modify production data.
It reports annual net income and the last four discrete quarterly values when
SEC XBRL facts make those periods available.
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
# SEC rejects requests (HTTP 403) whose User-Agent has no contact e-mail.
# The contact is supplied through the SEC_USER_AGENT environment variable,
# e.g. "SirketBuyume/1.0 contact@example.com" (set from a GitHub variable).
USER_AGENT = os.environ.get("SEC_USER_AGENT", "").strip()
if "@" not in USER_AGENT:
    sys.exit("SEC_USER_AGENT must contain a contact e-mail address "
             "(SEC returns 403 otherwise). Set the SEC_CONTACT_EMAIL "
             "repository variable in GitHub.")
PILOTS = {
    "Apple": "AAPL",
    "Microsoft": "MSFT",
    "NVIDIA": "NVDA",
    "Amazon": "AMZN",
}
CONCEPTS = [
    ("us-gaap", "NetIncomeLoss"),
    ("us-gaap", "ProfitLoss"),
    ("us-gaap", "NetIncomeLossAvailableToCommonStockholdersBasic"),
    ("ifrs-full", "ProfitLoss"),
    ("ifrs-full", "ProfitLossAttributableToOwnersOfParent"),
]

def get_json(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "application/json",
        "Accept-Encoding": "gzip",
    })
    last_exc = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=45) as response:
                raw = response.read()
                if response.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return json.loads(raw.decode("utf-8"))
        except urllib.error.HTTPError as exc:
            last_exc = exc
            print(f"HTTP {exc.code} for {url} (attempt {attempt + 1}/3)",
                  file=sys.stderr)
            if exc.code not in (429, 500, 502, 503, 504):
                break
        except urllib.error.URLError as exc:
            last_exc = exc
        time.sleep(2 * (attempt + 1))
    raise last_exc

ANNUAL_FORMS = ("10-K", "10-K/A", "20-F", "40-F")
INTERIM_FORMS = ("10-Q", "6-K")

def shift_year(iso):
    """Same date one year earlier (365 days; callers allow a small tolerance)."""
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
    """Deduplicate same start/end; prefer the latest filed amendment."""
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

def analyze_company(ticker, cik, payload):
    facts_root = payload.get("facts", {})
    candidates = []
    for taxonomy, tag in CONCEPTS:
        concept = facts_root.get(taxonomy, {}).get(tag)
        if not concept:
            continue
        units = concept.get("units", {})
        # Avoid mixing currencies: this pilot reports USD facts only.
        unit = "USD" if "USD" in units else None
        if not unit:
            continue
        facts = []
        for f in units[unit]:
            if f.get("form") not in ("10-K", "10-Q", "20-F", "40-F", "6-K"):
                continue
            days = duration_days(f)
            if days is None:
                continue
            facts.append({**f, "_days": days})
        if facts:
            candidates.append((taxonomy, tag, facts))
    if not candidates:
        return {
            "ticker": ticker, "cik": str(cik).zfill(10),
            "status": "no_supported_usd_net_income_fact",
            "annual": None, "ttm": None,
        }

    # Prefer the canonical net income concept (first in CONCEPTS).
    taxonomy, tag, facts = min(
        candidates, key=lambda x: CONCEPTS.index((x[0], x[1])))
    periods = pick_latest_per_period(facts)

    annuals = [f for f in periods
               if 330 <= f["_days"] <= 400 and f.get("form") in ANNUAL_FORMS]
    annuals.sort(key=lambda f: (f["end"], f.get("filed", "")))
    latest_annual = annuals[-1] if annuals else None
    prior_annual = None
    if latest_annual:
        for f in annuals:
            if near(f["end"], shift_year(latest_annual["end"]), 15):
                prior_annual = f

    base = {"ticker": ticker, "cik": str(cik).zfill(10),
            "company": payload.get("entityName"),
            "concept": f"{taxonomy}:{tag}", "currency": "USD"}
    if not latest_annual:
        return {**base, "status": "no_annual_10k_fact", "annual": None,
                "prior_annual": None, "growth_pct": None, "ytd_current": None,
                "ytd_prior": None, "ttm": None, "ttm_method": None}

    def brief(f):
        return None if f is None else {
            "start": f.get("start"), "end": f.get("end"),
            "filed": f.get("filed"), "form": f.get("form"),
            "days": f["_days"], "value": f.get("val")}

    # Q4 is never a separate filing, so TTM is built as
    #   latest fiscal year + current year-to-date - same YTD one year earlier.
    # Interim periods (10-Q) that start right after the latest fiscal year end:
    ann_end = date.fromisoformat(latest_annual["end"])
    interim = [f for f in periods
               if f["_days"] <= 290 and f.get("form") in INTERIM_FORMS
               and f["end"] > latest_annual["end"]
               and 0 <= (date.fromisoformat(f["start"]) - ann_end).days <= 10]
    interim.sort(key=lambda f: (f["end"], f["_days"]))
    cur = interim[-1] if interim else None
    prior = None
    ttm, method = None, None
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
            method = "annual+ytd-prior_ytd"
        else:
            method = "missing_prior_year_ytd"

    # Staleness check: if any 10-Q fact ends after the YTD period used above
    # (e.g. a 3-month quarter whose 9-month total is missing), the TTM lags.
    later = [f for f in periods
             if f.get("form") in INTERIM_FORMS and f["end"] > latest_annual["end"]]
    latest_seen = max(later, key=lambda f: (f["end"], f["_days"])) if later else None
    stale = bool(latest_seen and (cur is None or latest_seen["end"] > cur["end"]))
    if stale:
        method = f"{method}|STALE_latest_10q_ends_{latest_seen['end']}"

    growth = None
    if prior_annual and float(prior_annual["val"]) > 0:
        growth = round((float(latest_annual["val"]) /
                        float(prior_annual["val"]) - 1) * 100, 2)
    return {
        **base,
        "status": "ok" if ttm is not None else "insufficient_periods",
        "annual": brief(latest_annual),
        "prior_annual": brief(prior_annual),
        "growth_pct": growth,
        "ytd_current": brief(cur),
        "ytd_prior": brief(prior),
        "ttm": ttm,
        "ttm_method": method,
        "latest_10q_fact_seen": brief(latest_seen),
        "ttm_may_be_stale": stale,
    }

def main():
    tickers = get_json(TICKERS_URL)
    by_ticker = {
        item["ticker"].upper(): item
        for item in tickers.values()
    }
    report = {
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "SEC EDGAR companyfacts",
        "mode": "diagnostic_only_no_production_data_changed",
        "companies": [],
    }
    for name, ticker in PILOTS.items():
        entry = by_ticker.get(ticker)
        if not entry:
            report["companies"].append({
                "name": name, "ticker": ticker, "status": "ticker_not_found"
            })
            continue
        cik = str(entry["cik_str"]).zfill(10)
        url = f"{BASE}/api/xbrl/companyfacts/CIK{cik}.json"
        try:
            payload = get_json(url)
            item = analyze_company(ticker, cik, payload)
            item["requested_name"] = name
            report["companies"].append(item)
        except Exception as exc:
            report["companies"].append({
                "requested_name": name, "ticker": ticker, "cik": cik,
                "status": "request_or_parse_error", "error": str(exc),
            })
        # SEC fair-access guidance: remain comfortably below 10 req/sec.
        time.sleep(0.25)

    os.makedirs("sec-edgar-report", exist_ok=True)
    with open("sec-edgar-report/pilot-report.json", "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if any(c.get("status") in ("request_or_parse_error", "ticker_not_found")
           for c in report["companies"]):
        sys.exit(1)

if __name__ == "__main__":
    main()
