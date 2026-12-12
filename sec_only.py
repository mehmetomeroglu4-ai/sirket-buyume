"""Yalnızca SEC EDGAR verisinden ABD şirket listesi (net kâr, son 12 ay ve önceki yıl).

Şirket evreni SEC'in kendi ticker listesidir; CompaniesMarketCap kullanılmaz.
Piyasa değeri SEC'te olmadığı için sıralama net kâra göredir.
"""
import json
import os
import re
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec_edgar as sec  # noqa: E402
import sec_quarterly as secq  # noqa: E402
import sec_fcf as secf  # noqa: E402
import sec_margins as secm  # noqa: E402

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


def is_financial_sic(sic):
    """SEC SIC 6000-6799: bankacılık, kredi, sigorta, menkul kıymet ve yatırım faaliyetleri."""
    try:
        code = int(sic)
    except (TypeError, ValueError):
        return False
    return 6000 <= code <= 6799


def merge_companyfacts(primary, predecessor):
    """Birleşme/yeniden yapılanma sonrası yeni CIK'e taşınan şirketlerde eski XBRL dönemlerini birleştir."""
    merged = json.loads(json.dumps(primary))
    target = merged.setdefault("facts", {})
    for taxonomy, concepts in (predecessor.get("facts") or {}).items():
        target_concepts = target.setdefault(taxonomy, {})
        for tag, concept in concepts.items():
            existing = target_concepts.setdefault(tag, {"units": {}})
            existing_units = existing.setdefault("units", {})
            for unit, facts in (concept.get("units") or {}).items():
                existing_units.setdefault(unit, []).extend(facts)
    return merged


def build_row(info, analysis):
    """Analiz sonucundan tablo satırı. Net kâr yoksa None döner."""
    if not analysis or analysis.get("status") != "ok" or analysis.get("ttm") is None:
        return None
    ttm = float(analysis["ttm"])
    pf = analysis.get("prior_fy")
    prior = float(pf["value"]) if pf and pf.get("value") is not None else None
    diff = ttm - prior if prior is not None else None
    trend = secq._trend(ttm, prior)
    pct = secq._pct(ttm, prior)
    return {
        "name": pretty_name(analysis.get("company") or info["name"]),
        "ticker": info["ticker"], "cik": info["cik"], "country": "ABD",
        "ttm": ttm, "ttmEnd": analysis.get("ttm_end"),
        "ttmMethod": analysis.get("ttm_method"),
        "prior": prior, "priorEnd": pf.get("end") if pf else None,
        "diff": diff, "pct": pct, "trend": trend,
        "stale": bool(analysis.get("ttm_may_be_stale")),
    }


_KEEP_UPPER = {"LLC", "LP", "PLC", "USA", "US", "ETF", "REIT", "NV", "SA", "AG", "II", "III", "IV"}
_LOWER = {"OF", "AND", "THE", "FOR"}
_SUFFIX = {"INC": "Inc", "CORP": "Corp", "CO": "Co", "LTD": "Ltd", "INC.": "Inc.", "CORP.": "Corp.",
           "CO.": "Co.", "LTD.": "Ltd.", "HOLDINGS": "Holdings"}


def pretty_name(name):
    """SEC adları BÜYÜK HARFLE gelir; yalnızca tamamı büyükse okunur hâle getir."""
    if not name or not name.isupper():
        return name
    words = []
    for w in name.split(" "):
        if w in _SUFFIX:
            words.append(_SUFFIX[w])
        elif w in _KEEP_UPPER or ("&" in w and len(w) <= 5) or w.count(".") >= 2:
            words.append(w)
        elif w in _LOWER:
            words.append(w.lower())
        else:
            words.append("-".join(p[:1] + p[1:].lower() for p in w.split("-")))
    out = " ".join(words)
    return out[:1].upper() + out[1:]


_FUND_RE = re.compile(
    r"\bETF\b|Gold Trust|Silver Trust|Platinum|Palladium|Physical|Bitcoin|\bEther(eum)?\b|Zcash|Solana|"
    r"\bXRP\b|Litecoin|Dogecoin|Commodity|Index Tracking|Oil Fund|Gasoline Fund|Natural Gas Fund|"
    r"Currency ?Shares|Treasury Fund|\bBrent\b", re.I)


def is_fund_like(name):
    """Emtia/kripto fonu ve ETF gibi işletme olmayan kayıtlar (net 'kâr' = değer artışı)."""
    return bool(_FUND_RE.search(name or ""))


def select_top(rows, top):
    """En yüksek net kâra sahip şirketleri seç; zarar büyüklüğünü sıralama ölçütü yapma."""
    rows = sorted(rows, key=lambda r: float(r.get("ttm") or 0), reverse=True)
    if top:
        rows = rows[:top]
    for i, r in enumerate(rows, 1):
        r["rank"] = i
    return rows


def collect(prior_year=2025, workers=4, limit=None, top=3510, log=print, history_dir=None):
    tickers = sec.get_json(sec.TICKERS_URL)
    companies = unique_companies(tickers)
    if limit:
        companies = companies[:limit]
    log(f"{len(companies)} benzersiz SEC şirketi (CIK) işlenecek")
    if history_dir:
        os.makedirs(history_dir, exist_ok=True)
    stats = {"total": len(companies), "ok": 0, "no_data": 0, "errors": 0}

    def work(info):
        _throttle()
        try:
            payload = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{info['cik']}.json")
            # Exxon Mobil, 1 Temmuz 2026'da yeniden yapılanma ile yeni CIK'e taşındı.
            # Yeni CIK yalnızca geçiş sonrası dönemleri içerebildiğinden önceki CIK'in
            # (0000034088) yıllık/YTD geçmişini birleştirerek TTM sürekliliğini koru.
            if info["ticker"] == "XOM" and info["cik"] == "0002115436":
                _throttle()
                predecessor = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK0000034088.json")
                payload = merge_companyfacts(payload, predecessor)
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
        if row:
            try:
                row["q"] = secq.analyze_quarters(payload)
            except Exception as e:  # noqa: BLE001
                row["q"] = None
                log(f"  {info['ticker']} çeyreklik: {e}")
        if row:
            # Ön eleme: isimden açıkça finans şirketi olanları FCF dışında tut.
            # Kalanların SIC doğrulaması top-N seçiminden sonra yapılır.
            row["fcf"] = None
            if not secf.is_financial_like(row["name"]):
                try:
                    row["fcf"] = secf.analyze_fcf(payload, prior_year=prior_year)
                except Exception as e:  # noqa: BLE001
                    log(f"  {info['ticker']} fcf: {e}")
        if row:
            row["rev"] = None
            try:
                row["rev"] = secm.analyze_revenue(payload, prior_year=prior_year, ni={
                    "ttm": row["ttm"], "end": row["ttmEnd"], "prior": row.get("prior"), "priorEnd": row.get("priorEnd")})
            except Exception as e:  # noqa: BLE001
                log(f"  {info['ticker']} gelir: {e}")
        if row and history_dir:
            try:
                history = sec.extract_historical_financials(payload, info["ticker"], info["cik"], years=20)
                history["company"] = row["name"]
                history["ticker"] = info["ticker"]
                history["cik"] = info["cik"]
                history_path = os.path.join(history_dir, info["cik"] + ".json")
                with open(history_path, "w", encoding="utf-8") as hf:
                    json.dump(history, hf, ensure_ascii=False, separators=(",", ":"))
                row["historyAvailable"] = bool(history.get("periods"))
                row["historyKey"] = info["cik"] if row["historyAvailable"] else None
            except Exception as e:  # noqa: BLE001
                row["historyAvailable"] = False
                row["historyKey"] = None
                log(f"  {info['ticker']} geçmiş verisi: {e}")
        stats["ok" if row else "no_data"] += 1
        return row

    rows = []
    with ThreadPoolExecutor(workers) as ex:
        for n, row in enumerate(ex.map(work, companies), 1):
            if row:
                rows.append(row)
            if n % 500 == 0:
                log(f"  {n}/{len(companies)} (satır: {len(rows)})")
    stats["with_net_income"] = len(rows)
    kept = [r for r in rows if not is_fund_like(r["name"])]
    stats["excluded_funds"] = len(rows) - len(kept)
    rows = select_top(kept, top)

    # SIC sorgusunu yalnızca yayımlanacak top-N şirket için yap; tam kataloğun
    # her satırına fazladan SEC isteği atıp derlemeyi gereksiz yere uzatma.
    def attach_sic(row):
        # SIC yalnızca hesaplanmış FCF'si olan satırlarda gerekli; diğerleri için
        # ek SEC isteği atma.
        if not row.get("fcf"):
            row["sic"] = None
            row["sicDescription"] = None
            return row
        try:
            _throttle()
            submission = sec.get_json(f"{sec.BASE}/submissions/CIK{row['cik']}.json")
            row["sic"] = submission.get("sic")
            row["sicDescription"] = submission.get("sicDescription")
        except Exception as e:  # noqa: BLE001
            row["sic"] = None
            row["sicDescription"] = None
            log(f"  {row['ticker']} SIC bilgisi alınamadı: {e}")
        if not row.get("sic") or is_financial_sic(row.get("sic")):
            # SIC doğrulanamıyorsa FCF'yi yanlışlıkla finans şirketine atfetme.
            row["fcf"] = None
        return row

    with ThreadPoolExecutor(workers) as ex:
        rows = list(ex.map(attach_sic, rows))

    from datetime import date as _date
    for r in rows:  # çeyreklik veri yıllıktan çok eskiyse (yarıyıllık raporlayanlar) gösterme
        q = r.get("q")
        if q and (_date.fromisoformat(r["ttmEnd"]) - _date.fromisoformat(q["last"]["end"])).days > 120:
            r["q"] = None
    stats["rows"] = len(rows)
    stats["with_quarters"] = sum(1 for r in rows if r.get("q"))
    withf = sorted((r for r in rows if r.get("fcf")), key=lambda r: r["fcf"]["fcf"], reverse=True)
    for i, r in enumerate(withf, 1):
        r["fcf"]["rank"] = i
    stats["with_fcf"] = len(withf)
    withr = sorted((r for r in rows if r.get("rev")), key=lambda r: r["rev"]["rev"], reverse=True)
    for i, r in enumerate(withr, 1):
        r["rev"]["rank"] = i
    stats["with_revenue"] = len(withr)
    stats["with_gross_margin"] = sum(1 for r in withr if r["rev"].get("gm") is not None)
    stats["financial_skipped"] = sum(
        1 for r in rows
        if is_financial_sic(r.get("sic")) or secf.is_financial_like(r["name"])
    )
    return rows, stats


def main(out_dir="docs/preview-sec", template="template_sec.html", prior_year=2025, limit=None, top=3510):
    rows, stats = collect(prior_year=prior_year, limit=limit, top=top, history_dir=os.path.join(out_dir, 'history'))
    payload = {"updated": datetime.now(timezone.utc).isoformat(), "priorYear": prior_year,
               "stats": stats, "rows": rows}
    blob = json.dumps(payload, ensure_ascii=False)
    os.makedirs(out_dir, exist_ok=True)
    tpl = open(template, encoding="utf-8").read()
    history_template = os.path.join(os.path.dirname(template), "financial_history.html")
    if os.path.isfile(history_template):
        with open(history_template, encoding="utf-8") as hf:
            history_page = hf.read()
        with open(os.path.join(out_dir, "financial-history.html"), "w", encoding="utf-8") as outf:
            outf.write(history_page)
    if "/*__DATA__*/null" not in tpl:
        raise SystemExit("Şablonda veri yer tutucusu yok")
    open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(
        tpl.replace("/*__DATA__*/null", "null"))  # veri data.json'dan yuklenir
    open(os.path.join(out_dir, "data.json"), "w", encoding="utf-8").write(blob)
    print(f"Bitti: {stats}")
    if stats["errors"] > stats["total"] * 0.1:
        raise SystemExit("Hata oranı %10'dan yüksek; yayınlanmadı")


if __name__ == "__main__":
    lim = int(os.environ.get("SEC_ONLY_LIMIT", "0")) or None
    main(limit=lim)
