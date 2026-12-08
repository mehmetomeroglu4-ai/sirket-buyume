#!/usr/bin/env python3
"""SEC EDGAR tanılama: Apple, Microsoft, NVIDIA, Amazon için net kâr/TTM raporu.

Salt okunurdur; üretim verisini değiştirmez. Mantık sec_edgar.py içindedir.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import sec_edgar as sec  # noqa: E402

PILOTS = {"Apple": "AAPL", "Microsoft": "MSFT", "NVIDIA": "NVDA", "Amazon": "AMZN"}


def main():
    try:
        sec.user_agent()
    except RuntimeError as exc:
        sys.exit(str(exc))
    by_ticker = {}
    for item in sec.get_json(sec.TICKERS_URL).values():
        by_ticker.setdefault(item["ticker"].upper(), str(item["cik_str"]).zfill(10))
    prior_year = time.gmtime().tm_year - 1
    report = {"generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
              "source": "SEC EDGAR companyfacts",
              "mode": "diagnostic_only_no_production_data_changed",
              "companies": []}
    for name, ticker in PILOTS.items():
        cik = by_ticker.get(ticker)
        if not cik:
            report["companies"].append({"name": name, "ticker": ticker,
                                        "status": "ticker_not_found"})
            continue
        try:
            payload = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{cik}.json")
            item = sec.analyze_company(ticker, cik, payload, prior_year=prior_year)
            item["requested_name"] = name
            report["companies"].append(item)
        except Exception as exc:  # noqa: BLE001
            report["companies"].append({"requested_name": name, "ticker": ticker,
                                        "cik": cik, "status": "request_or_parse_error",
                                        "error": str(exc)})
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
