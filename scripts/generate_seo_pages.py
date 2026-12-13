#!/usr/bin/env python3
"""SEC EDGAR JSON verisinden arama motorlarına uygun statik şirket sayfaları üretir.

Kullanım:
  python scripts/generate_seo_pages.py --input docs/preview-sec/data.json --site-dir docs/preview-sec/yeni
"""
import argparse
import html
import json
import os
import re
from datetime import datetime, timezone
from xml.etree.ElementTree import Element, SubElement, ElementTree

SITE_URL = "https://mehmetomeroglu4-ai.github.io/sirket-buyume/preview-sec/yeni/"
DISCLAIMER = (
    "Bu içerik yalnızca bilgilendirme ve eğitim amacı taşır; yatırım tavsiyesi, "
    "alım-satım önerisi veya getiri vaadi değildir. Finansal veriler SEC EDGAR "
    "bildirimlerinden derlenmiştir; şirket bildirimleri, sınıflandırma veya "
    "hesaplama farklılıkları nedeniyle hata ya da gecikme içerebilir. Yatırım "
    "kararı vermeden önce şirketin resmî raporlarını inceleyin."
)


def esc(value):
    return html.escape(str(value if value is not None else ""), quote=True)


def money(value):
    if value is None:
        return "Veri bulunmuyor"
    value = float(value)
    sign = "−" if value < 0 else ""
    n = abs(value)
    if n >= 1e12:
        return f"{sign}${n / 1e12:,.2f} trilyon"
    if n >= 1e9:
        return f"{sign}${n / 1e9:,.2f} milyar"
    if n >= 1e6:
        return f"{sign}${n / 1e6:,.2f} milyon"
    return f"{sign}${n:,.0f}"


def percent(value):
    return "Veri bulunmuyor" if value is None else f"{float(value):+.2f}%"


def date_label(value):
    if not value:
        return "Belirtilmemiş"
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).astimezone(timezone.utc).strftime("%d.%m.%Y %H:%M UTC")
    except ValueError:
        return esc(value)


def safe_ticker(value):
    ticker = str(value or "").strip().lower()
    if not re.fullmatch(r"[a-z0-9.-]{1,15}", ticker):
        return None
    return ticker


def render_company(row, updated):
    name = esc(row.get("name") or row.get("ticker") or "Şirket")
    ticker = esc(row.get("ticker") or "")
    slug = safe_ticker(row.get("ticker"))
    cik = re.sub(r"\D", "", str(row.get("cik") or ""))
    net_income = money(row.get("ttm"))
    revenue = money((row.get("rev") or {}).get("rev"))
    fcf = money((row.get("fcf") or {}).get("fcf"))
    net_change = percent(row.get("pct"))
    revenue_change = percent((row.get("rev") or {}).get("pct"))
    fcf_change = percent((row.get("fcf") or {}).get("pct"))
    net_end = esc(row.get("ttmEnd") or "—")
    rev_end = esc((row.get("rev") or {}).get("end") or "—")
    fcf_end = esc((row.get("fcf") or {}).get("end") or "—")
    quarter = row.get("q") or {}
    lastq = quarter.get("last") or {}
    quarter_number = lastq.get("q")
    fiscal_end = str(quarter.get("fyEnd") or lastq.get("end") or "")
    fiscal_year = fiscal_end[:4] if re.match(r"^\d{4}-\d{2}-\d{2}$", fiscal_end) else ""
    if quarter_number in (1, 2, 3, 4):
        quarter_text = f"{fiscal_year} mali yılı {quarter_number}. çeyrek" if fiscal_year else f"{quarter_number}. çeyrek"
    else:
        quarter_text = "Dönem bilgisi bulunmuyor"
    quarter_label = esc(quarter_text)
    quarter_value = money(lastq.get("val"))
    quarter_change = percent(lastq.get("pct"))
    canonical = SITE_URL + "sirket/" + slug + "/"
    description = f"{row.get('name', row.get('ticker', 'Şirket'))} ({row.get('ticker', '')}) finansal verileri: SEC EDGAR kaynaklı net kâr, gelir ve serbest nakit akışı."
    sec_link = f"https://www.sec.gov/edgar/browse/?CIK={cik}" if cik else "https://www.sec.gov/edgar/search/"
    return f"""<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{ticker} Finansal Verileri ve Net Kâr | FinSözlük</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article"><meta property="og:title" content="{name} ({ticker}) finansal verileri">
<meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{canonical}">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Dataset","name":"{name} ({ticker}) finansal verileri","description":"SEC EDGAR bildirimlerinden derlenen finansal göstergeler.","url":"{canonical}","dateModified":"{esc(updated)}","temporalCoverage":"{net_end}","isAccessibleForFree":true,"creator":{{"@type":"Organization","name":"FinSözlük"}}}}</script>
<style>
:root{{color-scheme:dark;--bg:#0b1220;--panel:#111c2e;--text:#edf3fb;--muted:#9aabc1;--line:#26364d;--accent:#55b8ff}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--text);font:16px/1.65 Inter,system-ui,sans-serif}}
main{{max-width:900px;margin:0 auto;padding:32px 20px 64px}}a{{color:var(--accent)}}.eyebrow{{color:var(--accent);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}}
h1{{font-size:clamp(28px,5vw,44px);line-height:1.15;margin:8px 0}}.muted{{color:var(--muted)}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:28px 0}}
.card{{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px}}.card h2{{font-size:14px;color:var(--muted);margin:0 0 8px}}.value{{font-size:clamp(20px,3vw,28px);font-weight:750;overflow-wrap:anywhere}}.sub{{font-size:13px;color:var(--muted);margin-top:6px}}
section{{margin-top:28px}}h2{{font-size:20px}}footer{{border-top:1px solid var(--line);margin-top:38px;padding-top:20px;color:var(--muted);font-size:13px}}
</style></head><body><div class="company-language-control"></div><script type="module">import {{ initI18n }} from "../../assets/js/core/i18n.js?v=20261213-i18n-mobile1"; initI18n();</script><main>
<a href="../../index.html">← FinSözlük şirket terminali</a>
<p class="eyebrow">SEC EDGAR · ABD halka açık şirketleri</p>
<h1>{name} ({ticker})</h1>
<p class="muted">Şirketin yayımladığı SEC bildirimlerinden derlenen finansal göstergeler. Son güncelleme: {date_label(updated)}.</p>
<div class="grid">
<div class="card"><h2>Net kâr · Son 12 ay</h2><div class="value">{net_income}</div><div class="sub">Dönem sonu: {net_end} · Yıllık değişim: {net_change}</div></div>
<div class="card"><h2>Gelir · Son 12 ay</h2><div class="value">{revenue}</div><div class="sub">Dönem sonu: {rev_end} · Yıllık değişim: {revenue_change}</div></div>
<div class="card"><h2>Serbest nakit akışı · Son 12 ay</h2><div class="value">{fcf}</div><div class="sub">Dönem sonu: {fcf_end} · Yıllık değişim: {fcf_change}</div></div>
<div class="card"><h2>Son raporlanan çeyrek net kârı</h2><div class="value">{quarter_value}</div><div class="sub">{quarter_label} · Yıllık değişim: {quarter_change}</div></div>
</div>
<section><h2>Veri kaynağı ve hesaplama</h2>
<p>Bu sayfadaki şirket finansalları, ABD Menkul Kıymetler ve Borsa Komisyonu'nun (SEC) EDGAR sistemindeki şirket bildirimlerinden alınır. Son 12 aylık net kâr, mevcut raporlama dönemlerinden türetilir. Serbest nakit akışı, faaliyetlerden sağlanan nakitten yatırım harcamalarının çıkarılmasıyla hesaplanır. Şirketlerin mali yıl takvimleri farklı olabileceğinden dönem sonu tarihlerini dikkate alın.</p>
<p><a href="{sec_link}" rel="nofollow noopener" target="_blank">SEC EDGAR üzerinde resmî şirket bildirimlerini görüntüle</a></p>
</section>
<footer><strong>Yasal uyarı:</strong> {DISCLAIMER}<p>Veri kaynağı: SEC EDGAR. Son veri güncellemesi: {date_label(updated)}.</p><a href="{SITE_URL}">FinSözlük ana sayfasına dön</a></footer>
</main></body></html>"""


def render_directory(rows, updated):
    links = []
    for row in rows:
        slug = safe_ticker(row.get("ticker"))
        if not slug:
            continue
        links.append(f'<li><a href="../sirket/{slug}/">{esc(row.get("name"))} ({esc(row.get("ticker"))})</a> — Net kâr: {money(row.get("ttm"))}</li>')
    return f"""<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SEC Verisine Göre İlk 500 ABD Şirketi | FinSözlük</title>
<meta name="description" content="SEC EDGAR verilerine göre net kârı en yüksek ilk 500 ABD şirketinin finansal sayfaları.">
<link rel="canonical" href="{SITE_URL}sirketler/">
<style>body{{margin:0;background:#0b1220;color:#edf3fb;font:16px/1.6 system-ui}}main{{max-width:960px;margin:auto;padding:30px 20px}}a{{color:#55b8ff}}li{{padding:8px 0;border-bottom:1px solid #26364d}}.muted{{color:#9aabc1}}</style></head>
<body><div class="company-language-control"></div><script type="module">import {{ initI18n }} from "../assets/js/core/i18n.js?v=20261213-i18n-mobile1"; initI18n();</script><main><a href="../index.html">← FinSözlük</a><h1>SEC Verisine Göre Net Kârı En Yüksek 500 ABD Şirketi</h1>
<p class="muted">SEC EDGAR verileri · Net kâra göre azalan sıralama · Son güncelleme: {date_label(updated)}</p><ol>{''.join(links)}</ol>
<p>Veri kaynağı SEC EDGAR'dır. Bu içerik yatırım tavsiyesi değildir; veriler hata veya gecikme içerebilir.</p></main></body></html>"""


def select_seo_rows(source_rows, limit):
    """SEC kimliği/net kârı doğrulanmış benzersiz şirketleri net kâra göre seç."""
    rows, seen_tickers, seen_ciks = [], set(), set()
    for source in source_rows or []:
        row = dict(source)
        ticker = str(row.get("ticker") or "").strip().upper()
        cik = re.sub(r"\D", "", str(row.get("cik") or "")).zfill(10)
        try:
            net_income = float(row.get("ttm"))
        except (TypeError, ValueError):
            continue
        if not safe_ticker(ticker) or not cik.strip("0") or not row.get("name"):
            continue
        if ticker in seen_tickers or cik in seen_ciks:
            continue
        row["ticker"], row["cik"], row["ttm"] = ticker, cik, net_income
        rows.append(row)
        seen_tickers.add(ticker)
        seen_ciks.add(cik)
    rows.sort(key=lambda row: row["ttm"], reverse=True)
    limit = max(1, int(limit))
    if len(rows) < limit:
        raise ValueError(
            f"Yalnızca {len(rows)} geçerli SEC şirketi bulundu; istenen {limit} sayfa üretilemedi."
        )
    return rows[:limit]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--site-dir", required=True)
    parser.add_argument("--limit", type=int, default=500)
    args = parser.parse_args()
    with open(args.input, encoding="utf-8") as f:
        payload = json.load(f)
    source_rows = payload.get("rows") or []
    if not source_rows:
        raise SystemExit("SEC veri dosyasında şirket satırı bulunamadı; SEO sayfaları üretilmedi.")
    try:
        rows = select_seo_rows(source_rows, args.limit)
    except ValueError as exc:
        raise SystemExit(str(exc))
    updated = payload.get("updated") or datetime.now(timezone.utc).isoformat()
    company_root = os.path.join(args.site_dir, "sirket")
    os.makedirs(company_root, exist_ok=True)
    # Public, useful landing pages: keep member-only/admin pages out of the sitemap.
    urls = [
        SITE_URL,
        SITE_URL + "piyasalar/",
        SITE_URL + "sozluk/",
    ]
    for row in rows:
        slug = safe_ticker(row.get("ticker"))
        if not slug:
            continue
        folder = os.path.join(company_root, slug)
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, "index.html"), "w", encoding="utf-8") as f:
            f.write(render_company(row, updated))
        urls.append(SITE_URL + "sirket/" + slug + "/")
    directory = os.path.join(args.site_dir, "sirketler")
    os.makedirs(directory, exist_ok=True)
    with open(os.path.join(directory, "index.html"), "w", encoding="utf-8") as f:
        f.write(render_directory(rows, updated))
    urls.append(SITE_URL + "sirketler/")
    sitemap = Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for url in urls:
        item = SubElement(sitemap, "url")
        SubElement(item, "loc").text = url
        SubElement(item, "lastmod").text = datetime.now(timezone.utc).date().isoformat()
    os.makedirs(args.site_dir, exist_ok=True)
    ElementTree(sitemap).write(os.path.join(args.site_dir, "sitemap.xml"), encoding="utf-8", xml_declaration=True)
    with open(os.path.join(args.site_dir, "robots.txt"), "w", encoding="utf-8") as f:
        f.write("User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "sitemap.xml\n")
    print(f"{len(urls)} URL sitemap'e yazıldı; {len(rows)} şirket sayfası üretildi.")


if __name__ == "__main__":
    main()
