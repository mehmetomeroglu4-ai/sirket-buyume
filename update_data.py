#!/usr/bin/env python3
"""companiesmarketcap.com'dan veriyi çekip docs/index.html üretir.

Kullanım:
    python3 update_data.py                 # ilk 600 şirket, docs/index.html
    python3 update_data.py --pool 800      # havuzu büyüt
    python3 update_data.py --tabs earnings # tek sekme
    python3 update_data.py --sec on        # Earnings için SEC EDGAR zorunlu
                                           # (SEC_USER_AGENT="Ad ad@ornek.com" gerekir)

Ek paket gerekmez (yalnızca standart kütüphane). Sonra docs/index.html dosyasını
çift tıklayarak açın; veri HTML'in içine gömülüdür, tarayıcıda ağ isteği yoktur.
"""
import argparse, html, json, os, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec_edgar as sec  # noqa: E402

BASE = os.environ.get("CMC_BASE", "https://companiesmarketcap.com")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
HERE = os.path.dirname(os.path.abspath(__file__))
SKIP = {"page", "time-machine", "total-marketcap", "de", "fr", "eur", "inr", "gbp",
        "cad", "aud", "nzd", "hkd", "sgd"}
TABS = {
    "marketcap": {
        "list": lambda p: f"{BASE}/" if p == 1 else f"{BASE}/page/{p}/",
        "hist": lambda slug: f"{BASE}/{slug}/marketcap/",
    },
    "earnings": {
        "list": lambda p: (f"{BASE}/most-profitable-companies/" if p == 1
                           else f"{BASE}/most-profitable-companies/page/{p}/"),
        "hist": lambda slug: f"{BASE}/{slug}/earnings/",
    },
}


# ---------------------------------------------------------------- ağ
def get(url, tries=4):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": UA, "Accept": "text/html,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9"})
            with urllib.request.urlopen(req, timeout=30) as r:
                text = r.read().decode("utf-8", "replace")
            if "<table" not in text.lower():
                raise RuntimeError("tablo yok (engellenmiş olabilir)")
            return text
        except urllib.error.HTTPError as e:
            last = RuntimeError(f"HTTP {e.code}")
            if e.code in (403, 404):
                time.sleep(1.5 * (i + 1))
        except Exception as e:  # noqa: BLE001
            last = e
        time.sleep(2 * (i + 1))
    raise last


# ---------------------------------------------------------------- ayrıştırma
def money(s):
    if s is None:
        return None
    s = s.replace("\xa0", " ").replace("−", "-").strip()
    m = re.match(r"^(-)?\s*\$?\s*(-)?\s*([\d.,]+)\s*(Trillion|Billion|Million|Thousand|T|B|M|K)?", s, re.I)
    if not m:
        return None
    try:
        n = float(m.group(3).replace(",", ""))
    except ValueError:
        return None
    if m.group(4):
        n *= {"T": 1e12, "B": 1e9, "M": 1e6, "K": 1e3}[m.group(4)[0].upper()]
    return -n if (m.group(1) or m.group(2)) else n


def text(fragment):
    return html.unescape(re.sub(r"<[^>]+>", " ", fragment)).replace("\xa0", " ").strip()


def rows_of(page):
    for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", page, re.S | re.I):
        yield tr, re.findall(r"<t[dh]\b([^>]*)>(.*?)</t[dh]>", tr, re.S | re.I)


def parse_list(page):
    out = []
    for tr, cells in rows_of(page):
        if len(cells) < 4:
            continue
        slug = None
        name_idx = None
        for idx, (_, inner) in enumerate(cells):
            for href in re.findall(r'href="([^"]+)"', inner):
                m = re.match(r"^(?:https?://companiesmarketcap\.com)?/([^/?#]+)/", href)
                if m and m.group(1) not in SKIP:
                    slug, name_idx = m.group(1), idx
                    break
            if slug:
                break
        if not slug or name_idx + 1 >= len(cells):
            continue
        attrs, inner = cells[name_idx + 1]
        value = money(text(inner))
        ds = re.search(r'data-sort="(-?[\d.]+)"', attrs)
        if ds:
            d = float(ds.group(1))
            if value is None or abs(d - value) <= abs(value) * 0.02:
                value = d
        if value is None:
            continue
        rank = None
        m = re.search(r'class="[^"]*rank-td[^"]*"[^>]*>(.*?)</td>', tr, re.S)
        if m and text(m.group(1)).isdigit():
            rank = int(text(m.group(1)))
        else:
            for _, c in cells[:3]:
                if text(c).isdigit():
                    rank = int(text(c))
                    break
        nm = re.search(r'class="[^"]*company-name[^"]*"[^>]*>(.*?)</', tr, re.S)
        cd = re.search(r'class="[^"]*company-code[^"]*"[^>]*>(.*?)</', tr, re.S)
        out.append({
            "rank": rank, "slug": slug,
            "name": text(nm.group(1)) if nm else text(cells[name_idx][1]),
            "code": text(cd.group(1)) if cd else "",
            "country": text(cells[-1][1]),
            "value": value,
        })
    return out


def parse_history(page, metric):
    """Yıllık geçmişte değeri sabit sütun numarasıyla değil başlığıyla bulur.

    CompaniesMarketCap bazı şirketlerde Earnings | Change, bazılarında
    Period end | Pretax income | Change düzenini kullanabiliyor.
    """
    out = {}
    value_index = 1
    for _, cells in rows_of(page):
        if not cells:
            continue
        headers = [text(cell[1]).lower() for cell in cells]
        first = headers[0] if headers else ""
        if "year" in first:
            if metric == "marketCap":
                candidates = [
                    i for i, h in enumerate(headers)
                    if ("marketcap" in h or "market cap" in h or "market capitalization" in h)
                    and "change" not in h
                ]
            else:
                candidates = [
                    i for i, h in enumerate(headers)
                    if ("earnings" in h or "pretax income" in h or "pre-tax income" in h
                        or "income before tax" in h)
                    and "change" not in h
                ]
            if candidates:
                value_index = candidates[0]
            elif metric == "earnings" and any("period end" in h for h in headers):
                value_index = 2
            else:
                value_index = 1
            continue
        if len(cells) <= value_index:
            continue
        y = re.match(r"^(\d{4})\b", text(cells[0][1]))
        raw = text(cells[value_index][1])
        # Seçilen hücre para değilse (örn. "31 Dec" gibi dönem sonu tarihi) değeri,
        # "$" içeren ve yüzde olmayan ilk hücreden al.
        if "$" not in raw:
            for _, inner in cells[1:]:
                t = text(inner)
                if "$" in t and "%" not in t:
                    raw = t
                    break
        v = money(raw)
        if y and v is not None and y.group(1) not in out:
            out[y.group(1)] = v
    return out


def suspicious_prior(r):
    """Önceki yıl değeri güncel değere göre imkânsız küçükse (tarih gibi) True."""
    v, p = r.get("value"), r.get("priorVal")
    return r.get("priorState") == "ok" and v is not None and p is not None \
        and abs(p) < 1000 and abs(v) >= 1e7


# ---------------------------------------------------------------- SEC EDGAR
def apply_sec(rows, year, mode):
    """Earnings satırlarını SEC EDGAR net kârıyla (TTM) değiştirir.

    Eşleşen ve site değeriyle uyumlu çıkan şirketlerde value = SEC TTM,
    priorVal = bitiş yılı (year-1) olan mali yılın SEC yıllık net kârı olur.
    Diğer satırlar sitenin değerinde kalır ve source='site' ile açıkça işaretlenir.
    """
    for r in rows:
        r["source"] = "site"
    report, summary = [], {"mode": mode, "sec": 0, "site": 0, "mismatch": 0}
    if mode == "off":
        summary["site"] = len(rows)
        return report, summary
    try:
        sec.user_agent()
        tickers = sec.get_json(sec.TICKERS_URL)
    except Exception as e:  # noqa: BLE001
        if mode == "on":
            sys.exit(f"SEC kullanılamıyor: {e}")
        print(f"UYARI: SEC atlandı ({e}); tüm Earnings satırları site verisi.", file=sys.stderr)
        for r in rows:
            r["secNote"] = "SEC bağlantısı kurulamadı"
        summary["site"] = len(rows)
        summary["skipped"] = str(e)
        return report, summary
    by_ticker, by_name = sec.build_ticker_index(tickers)
    for n, r in enumerate(rows, 1):
        ticker, cik = sec.match_company(r, by_ticker, by_name)
        entry = {"rank": r["rank"], "slug": r["slug"], "name": r["name"],
                 "country": r["country"], "site_value": r["value"], "ticker": ticker}
        if not ticker:
            entry["status"] = cik
            r["secNote"] = "SEC'te eşleşen şirket bulunamadı"
            report.append(entry)
            continue
        try:
            payload = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{cik}.json")
            a = sec.analyze_company(ticker, cik, payload, prior_year=year - 1)
        except Exception as e:  # noqa: BLE001
            entry["status"] = "request_or_parse_error"
            entry["error"] = str(e)
            r["secNote"] = "SEC isteği başarısız"
            report.append(entry)
            time.sleep(0.25)
            continue
        entry.update({k: a.get(k) for k in (
            "company", "status", "ttm", "ttm_end", "ttm_method", "ttm_may_be_stale",
            "annual", "prior_fy", "ytd_current", "latest_10q_fact_seen")})
        if a.get("status") != "ok":
            r["secNote"] = "SEC'te USD net kâr verisi yok/yetersiz"
        elif not sec.crosscheck(r["value"], a["ttm"]):
            entry["status"] = "mismatch_with_site"
            summary["mismatch"] += 1
            r["secNote"] = ("SEC eşleşmesi site değeriyle uyuşmadı "
                            f"(SEC TTM: {a['ttm']:.0f}); site değeri gösteriliyor")
        else:
            r["siteValue"] = r["value"]
            r["value"] = float(a["ttm"])
            r["source"] = "sec"
            r["secTicker"] = ticker
            r["ttmEnd"] = a["ttm_end"]
            if a.get("ttm_may_be_stale"):
                r["secNote"] = "Son çeyrek SEC verisinde eksik olabilir (TTM bir çeyrek eski)"
            pf = a.get("prior_fy")
            if pf:
                r["priorState"], r["priorVal"] = "ok", float(pf["value"])
                r["priorEnd"] = pf["end"]
        report.append(entry)
        if n % 50 == 0:
            print(f"  SEC {n}/{len(rows)}", flush=True)
        time.sleep(0.2)
    rows.sort(key=lambda r: -r["value"])
    for i, r in enumerate(rows):
        r["rank"] = i + 1
    summary["sec"] = sum(r["source"] == "sec" for r in rows)
    summary["site"] = len(rows) - summary["sec"]
    return report, summary


def print_sec_summary(rows, report, summary):
    print(f"[earnings] SEC: {summary['sec']} şirket SEC'ten, {summary['site']} şirket site verisi, "
          f"{summary['mismatch']} uyuşmazlık")
    why = {}
    for e in report:
        k = e.get("status")
        if k != "ok":
            why[k] = why.get(k, 0) + 1
    print("  SEC dışı kalma nedenleri:", why)
    for e in report:
        if e.get("status") == "mismatch_with_site":
            print(f"  UYUŞMAZLIK {e['name']} ({e['ticker']}): site {e['site_value']:.3e} / SEC {e['ttm']:.3e}")
    us_missing = [e["name"] for e in report
                  if e["country"] == "USA" and e.get("status") not in ("ok",)]
    if us_missing:
        print(f"  ABD'li ama SEC'e bağlanamayan ({len(us_missing)}):", "; ".join(us_missing[:60]))
    stale = [r["name"] for r in rows if r.get("source") == "sec" and "eksik olabilir" in r.get("secNote", "")]
    if stale:
        print("  TTM eski olabilir:", "; ".join(stale))
    print("  İlk 12 (SEC):")
    for r in rows[:12]:
        print(f"   {r['rank']:>3} {r['name'][:28]:<28} {r['source']:<4} TTM {r['value']/1e9:8.1f} B$  "
              f"önceki {('%.1f' % (r['priorVal']/1e9)) if r.get('priorVal') is not None else '-':>7}  dönem sonu {r.get('ttmEnd', '-')}")


# ---------------------------------------------------------------- ABD birleşik şirket havuzu
def collect_usa_all(prior_year=2025, workers=4):
    """ABD piyasa değeri ve kârlılık listelerinin birleşimini, iki metrikle toplar."""
    sources = {
        "marketCap": "https://companiesmarketcap.com/usa/largest-companies-in-the-usa-by-market-cap/",
        "earnings": "https://companiesmarketcap.com/usa/most-profitable-american-companies/",
    }
    collected = {"marketCap": {}, "earnings": {}}
    for metric, base_url in sources.items():
        print(f"[allcompanies] {metric} ABD listesi sayfaları çekiliyor…", flush=True)
        found_any = False
        for page_no in range(1, 101):
            url = base_url if page_no == 1 else base_url.rstrip("/") + f"?page={page_no}"
            try:
                parsed = parse_list(get(url))
            except Exception as exc:  # noqa: BLE001
                if page_no > 1 and "HTTP 404" in str(exc):
                    break  # Sayfalamanın doğal sonu
                if page_no == 1:
                    raise RuntimeError(f"ABD {metric} listesi alınamadı: {exc}") from exc
                raise RuntimeError(
                    f"ABD {metric} listesinin {page_no}. sayfası alınamadı; "
                    "eksik liste yayımlanmaması için işlem durduruldu: " + str(exc)
                ) from exc
            if not parsed:
                break
            new_rows = [row for row in parsed if row["slug"] not in collected[metric]]
            if not new_rows:
                break  # Site son sayfayı tekrar döndürüyorsa döngüyü bitir
            found_any = True
            for row in new_rows:
                collected[metric][row["slug"]] = row
            time.sleep(0.35)
        else:
            raise RuntimeError(f"ABD {metric} listesi 100 sayfada sona ermedi; güvenlik sınırı aşıldı.")
        if not found_any:
            raise RuntimeError(f"ABD {metric} listesinde şirket bulunamadı.")

    merged = {}
    for metric in ("marketCap", "earnings"):
        for slug, row in collected[metric].items():
            item = merged.setdefault(slug, {
                "slug": slug, "name": row["name"], "code": row.get("code", ""),
                "country": row.get("country", "USA"),
                "marketCap": None, "marketCapPrior": None, "marketCapPriorState": "not_listed",
                "earnings": None, "earningsPrior": None, "earningsPriorState": "not_listed",
                "marketCapRank": None, "earningsRank": None,
            })
            item["name"] = row["name"] or item["name"]
            item["code"] = row.get("code") or item["code"]
            item["country"] = row.get("country") or item["country"]
            item[metric] = row["value"]
            item[metric + "Rank"] = row.get("rank")

    rows = list(merged.values())
    rows.sort(key=lambda r: (
        r["marketCapRank"] is None,
        r["marketCapRank"] if r["marketCapRank"] is not None else
        (r["earningsRank"] if r["earningsRank"] is not None else 10**9),
        r["name"].lower()
    ))
    for i, row in enumerate(rows, 1):
        row["rank"] = i

    def history_job(item):
        slug, metric = item
        try:
            suffix = "marketcap" if metric == "marketCap" else "earnings"
            history = parse_history(get(f"{BASE}/{slug}/{suffix}/"), metric)
            value = history.get(str(prior_year))
            return slug, metric, value, "ok" if value is not None else "missing"
        except Exception as exc:  # noqa: BLE001
            return slug, metric, None, "error"

    jobs = []
    for row in rows:
        if row["marketCap"] is not None:
            jobs.append((row["slug"], "marketCap"))
        if row["earnings"] is not None:
            jobs.append((row["slug"], "earnings"))
    print(f"[allcompanies] {len(rows)} benzersiz şirket, {len(jobs)} geçmiş değer isteği…", flush=True)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for n, (slug, metric, value, status) in enumerate(pool.map(history_job, jobs), 1):
            row = merged[slug]
            row[metric + "Prior"] = value
            row[metric + "PriorState"] = status
            if n % 100 == 0:
                print(f"  [allcompanies] geçmiş veri {n}/{len(jobs)}", flush=True)
    errors = sum(r["marketCapPriorState"] == "error" or r["earningsPriorState"] == "error" for r in rows)
    print(f"[allcompanies] tamamlandı: {len(rows)} şirket; geçmiş veri isteği hatası bulunan şirket: {errors}", flush=True)
    return rows




# ---------------------------------------------------------------- SEC zenginleştirmesi: tüm şirket havuzu
def enrich_all_companies_with_sec(rows, prior_year=2025, mode="auto"):
    """Tüm Şirketler havuzuna SEC net kârı ekler; CompaniesMarketCap değerlerini değiştirmez."""
    summary = {
        "mode": mode, "checked": 0, "matched": 0, "with_ttm": 0,
        "with_prior_year": 0, "no_match": 0, "errors": 0,
        "prior_year": prior_year,
    }
    for r in rows:
        r.update({
            "secEarningsTTM": None, "secEarningsPrior": None,
            "secTicker": None, "secCIK": None, "secTTMEnd": None,
            "secTTMMethod": None, "secTTMStale": None,
            "secGrowthPct": None, "secStatus": "not_checked",
            "secNote": None,
        })
    if mode == "off":
        for r in rows:
            r["secStatus"] = "disabled"
            r["secNote"] = "SEC entegrasyonu kapalı"
        return summary
    try:
        sec.user_agent()
        tickers = sec.get_json(sec.TICKERS_URL)
    except Exception as exc:  # noqa: BLE001
        if mode == "on":
            raise RuntimeError(f"SEC bağlantısı kurulamadı: {exc}") from exc
        for r in rows:
            r["secStatus"] = "not_configured"
            r["secNote"] = "SEC iletişim e-postası ayarlanmamış veya SEC erişilemiyor"
        summary["skipped"] = str(exc)
        return summary

    by_ticker, by_name = sec.build_ticker_index(tickers)
    for n, r in enumerate(rows, 1):
        ticker, cik = sec.match_company(r, by_ticker, by_name)
        if not ticker:
            r["secStatus"] = cik or "no_sec_match"
            r["secNote"] = "SEC şirket kaydıyla güvenilir eşleşme bulunamadı"
            summary["no_match"] += 1
            continue
        r["secTicker"], r["secCIK"] = ticker, str(cik).zfill(10)
        summary["matched"] += 1
        try:
            payload = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{cik}.json")
            a = sec.analyze_company(ticker, cik, payload, prior_year=prior_year)
            r["secStatus"] = a.get("status", "unknown")
            r["secEarningsTTM"] = a.get("ttm")
            prior = a.get("prior_fy")
            r["secEarningsPrior"] = prior.get("value") if prior else None
            r["secTTMEnd"] = a.get("ttm_end")
            r["secTTMMethod"] = a.get("ttm_method")
            r["secTTMStale"] = a.get("ttm_may_be_stale")
            r["secGrowthPct"] = a.get("growth_pct")
            if a.get("status") == "ok" and a.get("ttm") is not None:
                summary["with_ttm"] += 1
            if r["secEarningsPrior"] is not None:
                summary["with_prior_year"] += 1
            if a.get("status") != "ok":
                r["secNote"] = "SEC kaydı bulundu; net kâr verisi dönem veya kapsam açısından yetersiz"
            elif a.get("ttm_may_be_stale"):
                r["secNote"] = "SEC TTM verisi son yayımlanan ara dönemden eski olabilir"
        except Exception as exc:  # noqa: BLE001
            r["secStatus"] = "request_error"
            r["secNote"] = "SEC finansal verisi alınamadı"
            summary["errors"] += 1
            print(f"  SEC hata {r['name']} ({ticker}): {exc}", file=sys.stderr)
        summary["checked"] += 1
        if summary["checked"] % 50 == 0:
            print(f"  [SEC tüm şirketler] {summary['checked']} eşleşen şirket kontrol edildi", flush=True)
        # SEC fair-access sınırı altında kal: saniyede yaklaşık 6-7 istek.
        time.sleep(0.15)
    print(
        "[SEC tüm şirketler] "
        f"{summary['matched']} eşleşme; {summary['with_ttm']} TTM net kâr; "
        f"{summary['with_prior_year']} {prior_year} mali yıl verisi; "
        f"{summary['no_match']} eşleşme yok; {summary['errors']} istek hatası",
        flush=True,
    )
    return summary

# ---------------------------------------------------------------- ana akış
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pool", type=int, default=600)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--tabs", default="marketcap,earnings")
    ap.add_argument("--out", default=os.path.join(HERE, "docs"))
    ap.add_argument("--sec", choices=["auto", "on", "off"], default="auto",
                    help="Earnings için SEC EDGAR: auto=SEC_USER_AGENT varsa kullan")
    a = ap.parse_args()

    year = datetime.now().year
    cache_path = os.path.join(HERE, "prior_cache.json")
    try:
        cache = json.load(open(cache_path, encoding="utf-8"))
    except Exception:  # noqa: BLE001
        cache = {}
    result = {"year": year, "updated": datetime.now(timezone.utc).isoformat(), "tabs": {}}

    for tab in [t for t in a.tabs.split(",") if t in TABS]:
        pages = -(-a.pool // 100)
        print(f"[{tab}] liste sayfaları çekiliyor ({pages})…", flush=True)
        seen, rows = set(), []
        for p in range(1, pages + 1):
            try:
                for r in parse_list(get(TABS[tab]["list"](p))):
                    if r["slug"] not in seen:
                        seen.add(r["slug"])
                        rows.append(r)
            except Exception as e:  # noqa: BLE001
                print(f"  sayfa {p} alınamadı: {e}", file=sys.stderr)
            time.sleep(0.5)
        if not rows:
            sys.exit(f"[{tab}] liste alınamadı; site isteği reddetmiş olabilir.")
        for i, r in enumerate(rows):
            if r["rank"] is None:
                r["rank"] = i + 1
        rows.sort(key=lambda r: r["rank"])
        rows = rows[:a.pool]
        sec_report, sec_summary = [], None
        if tab == "earnings":
            print(f"[{tab}] SEC EDGAR net kârı çekiliyor…", flush=True)
            sec_report, sec_summary = apply_sec(rows, year, a.sec)
            print_sec_summary(rows, sec_report, sec_summary)
        print(f"[{tab}] {len(rows)} şirket; önceki yıl ({year - 1}) verileri çekiliyor…", flush=True)

        def work(r, tab=tab):
            # SEC'ten önceki yıl değeri gelen satırlar için ağ isteği gerekmez.
            if r.get("source") == "sec" and r.get("priorState") in ("ok", "missing"):
                return
            # Earnings'te önbellek kullanılmaz (hatalı değer kalıcı olmasın).
            use_cache = tab != "earnings"
            key = f"{tab}:{r['slug']}:{year - 1}"
            c = cache.get(key) if use_cache else None
            if c and c.get("s") == "ok":
                r["priorState"], r["priorVal"] = "ok", c["v"]
                return
            try:
                h = parse_history(get(TABS[tab]["hist"](r["slug"])), "marketCap" if tab == "marketcap" else "earnings")
                if not h:
                    raise RuntimeError("yıllık tablo yok")
                if str(year - 1) in h:
                    r["priorState"], r["priorVal"] = "ok", h[str(year - 1)]
                    if suspicious_prior(r):
                        r["priorState"], r["priorVal"] = "error", None
                        print(f"  {r['slug']}: önceki yıl değeri şüpheli, atlandı", file=sys.stderr)
                    elif use_cache:
                        cache[key] = {"s": "ok", "v": h[str(year - 1)]}
                else:
                    r["priorState"], r["priorVal"] = "missing", None
            except Exception as e:  # noqa: BLE001
                r["priorState"], r["priorVal"] = "error", None
                print(f"  {r['slug']}: {e}", file=sys.stderr)
            time.sleep(0.15)

        with ThreadPoolExecutor(a.workers) as ex:
            for n, _ in enumerate(ex.map(work, rows), 1):
                if n % 50 == 0:
                    print(f"  {n}/{len(rows)}", flush=True)
        errs = sum(r["priorState"] == "error" for r in rows)
        print(f"[{tab}] bitti. hata: {errs}")
        if errs > len(rows) * 0.5:
            sys.exit(f"[{tab}] şirketlerin yarısından fazlası alınamadı; yayınlanmadı.")
        result["tabs"][tab] = {"rows": rows}
        if sec_summary is not None:
            result["tabs"][tab]["sec"] = sec_summary
            os.makedirs(a.out, exist_ok=True)
            json.dump({"generated": result["updated"], "summary": sec_summary,
                       "companies": sec_report},
                      open(os.path.join(a.out, "sec_report.json"), "w", encoding="utf-8"),
                      ensure_ascii=False, indent=1)
        if tab != "earnings":
            json.dump(cache, open(cache_path, "w", encoding="utf-8"))

    print("[allcompanies] ABD iki CompaniesMarketCap listesi birleştiriliyor…", flush=True)
    result["tabs"]["allcompanies"] = {"rows": collect_usa_all(year, workers=a.workers)}

    tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    blob = json.dumps(result, ensure_ascii=False).replace("</", "<\\/")
    os.makedirs(a.out, exist_ok=True)
    open(os.path.join(a.out, "index.html"), "w", encoding="utf-8").write(
        tpl.replace("/*__DATA__*/null", blob))
    open(os.path.join(a.out, "data.json"), "w", encoding="utf-8").write(
        json.dumps(result, ensure_ascii=False))
    print("Hazır:", os.path.join(a.out, "index.html"))


if __name__ == "__main__":
    main()
