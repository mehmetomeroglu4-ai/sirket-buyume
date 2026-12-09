"""Yalnızca SEC EDGAR verisinden ABD şirket listesi (net kâr, son 12 ay ve önceki yıl).

Şirket evreni SEC'in kendi ticker listesidir; CompaniesMarketCap kullanılmaz.
Piyasa değeri SEC'te olmadığı için sıralama net kâra göredir.
"""
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec_edgar as sec  # noqa: E402

_lock = threading.Lock()
_last = [0.0]
MIN_INTERVAL = 0.13  # ~7-8 istek/sn, SEC sınırı 10/sn


def _throttle():
    with _lock:
        wait = _last[0] + MIN_INTERVAL - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()


def unique_companies(tickers_json):
    """company_tickers.json -> CIK başına tek kayıt (ilk ticker), CIK sırasıyla."""
    seen, out = set(), []
    for item in tickers_json.values():
        cik = str(item["cik_str"]).zfill(10)
        if cik in seen:
            continue
        seen.add(cik)
        out.append({"cik": cik, "ticker": item["ticker"].upper().strip(),
                    "name": (item.get("title") or "").strip()})
    return out


def build_row(info, analysis):
    """Analiz sonucundan tablo satırı. Net kâr yoksa None döner."""
    if not analysis or analysis.get("status") != "ok" or analysis.get("ttm") is None:
        return None
    ttm = float(analysis["ttm"])
    pf = analysis.get("prior_fy")
    prior = float(pf["value"]) if pf and pf.get("value") is not None else None
    diff = ttm - prior if prior is not None else None
    pct = (diff / abs(prior) * 100) if prior not in (None, 0) else None
    return {
        "name": analysis.get("company") or info["name"],
        "ticker": info["ticker"], "cik": info["cik"], "country": "ABD",
        "ttm": ttm, "ttmEnd": analysis.get("ttm_end"),
        "ttmMethod": analysis.get("ttm_method"),
        "prior": prior, "priorEnd": pf.get("end") if pf else None,
        "diff": diff, "pct": pct,
        "stale": bool(analysis.get("ttm_may_be_stale")),
    }


def collect(prior_year=2025, workers=4, limit=None, log=print):
    tickers = sec.get_json(sec.TICKERS_URL)
    companies = unique_companies(tickers)
    if limit:
        companies = companies[:limit]
    log(f"{len(companies)} benzersiz SEC şirketi (CIK) işlenecek")
    stats = {"total": len(companies), "ok": 0, "no_data": 0, "errors": 0}

    def work(info):
        _throttle()
        try:
            payload = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{info['cik']}.json")
        except Exception as e:  # noqa: BLE001  (404: bilanço verisi yok, örn. ETF)
            if "404" in str(e):
                stats["no_data"] += 1
            else:
                stats["errors"] += 1
            return None
        try:
            row = build_row(info, sec.analyze_company(info["ticker"], info["cik"], payload,
                                                      prior_year=prior_year))
        except Exception as e:  # noqa: BLE001
            stats["errors"] += 1
            log(f"  {info['ticker']}: {e}")
            return None
        stats["ok" if row else "no_data"] += 1
        return row

    rows = []
    with ThreadPoolExecutor(workers) as ex:
        for n, row in enumerate(ex.map(work, companies), 1):
            if row:
                rows.append(row)
            if n % 500 == 0:
                log(f"  {n}/{len(companies)} (satır: {len(rows)})")
    rows.sort(key=lambda r: r["ttm"], reverse=True)
    for i, r in enumerate(rows, 1):
        r["rank"] = i
    stats["rows"] = len(rows)
    return rows, stats


def main(out_dir="docs/preview-sec", template="template_sec.html", prior_year=2025, limit=None):
    rows, stats = collect(prior_year=prior_year, limit=limit)
    payload = {"updated": datetime.now(timezone.utc).isoformat(), "priorYear": prior_year,
               "stats": stats, "rows": rows}
    blob = json.dumps(payload, ensure_ascii=False)
    os.makedirs(out_dir, exist_ok=True)
    tpl = open(template, encoding="utf-8").read()
    if "/*__DATA__*/null" not in tpl:
        raise SystemExit("Şablonda veri yer tutucusu yok")
    open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(
        tpl.replace("/*__DATA__*/null", blob.replace("</", "<\\/")))
    open(os.path.join(out_dir, "data.json"), "w", encoding="utf-8").write(blob)
    print(f"Bitti: {stats}")
    if stats["errors"] > stats["total"] * 0.1:
        raise SystemExit("Hata oranı %10'dan yüksek; yayınlanmadı")


if __name__ == "__main__":
    lim = int(os.environ.get("SEC_ONLY_LIMIT", "0")) or None
    main(limit=lim)
