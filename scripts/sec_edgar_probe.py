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
from datetime import date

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
            "annual": None, "quarterly": [], "ttm": None,
        }

    # Prefer canonical net income concept, then select the concept with the
    # greatest number of usable discrete quarters.
    taxonomy, tag, facts = max(
        candidates,
        key=lambda x: (
            -CONCEPTS.index((x[0], x[1])),
            sum(70 <= f["_days"] <= 110 for f in x[2]),
        ),
    )
    annuals = [f for f in facts if 330 <= f["_days"] <= 400]
    annuals = pick_latest_per_period(annuals)
    annuals.sort(key=lambda f: (f["end"], f.get("filed", "")))
    latest_annual = annuals[-1] if annuals else None

    quarters = [f for f in facts if 70 <= f["_days"] <= 110]
    quarters = pick_latest_per_period(quarters)
    quarters.sort(key=lambda f: (f["end"], f.get("filed", "")))
    # Multiple concepts and amended filings can contain overlapping periods;
    # deduplication above keeps one fact for each exact period.
    last4 = quarters[-4:]
    ttm = sum(float(f["val"]) for f in last4) if len(last4) == 4 else None

    return {
        "ticker": ticker,
        "cik": str(cik).zfill(10),
        "company": payload.get("entityName"),
        "concept": f"{taxonomy}:{tag}",
        "currency": "USD",
        "status": "ok" if latest_annual or len(last4) == 4 else "insufficient_periods",
        "annual": ({
            "start": latest_annual.get("start"),
            "end": latest_annual.get("end"),
            "filed": latest_annual.get("filed"),
            "form": latest_annual.get("form"),
            "fiscal_year": latest_annual.get("fy"),
            "value": latest_annual.get("val"),
        } if latest_annual else None),
        "quarterly": [{
            "start": f.get("start"), "end": f.get("end"),
            "filed": f.get("filed"), "form": f.get("form"),
            "fiscal_year": f.get("fy"), "fiscal_period": f.get("fp"),
            "days": f["_days"], "value": f.get("val"),
        } for f in last4],
        "ttm": ttm,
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
