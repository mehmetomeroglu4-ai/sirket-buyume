"""Japonya (EDINET) ve Güney Kore (OpenDART) resmî ücretsiz API istemcileri.

Amaç: ABD dışı şirketlerin yıllık net kârını (güncel + önceki yıl) kendi
düzenleyicisinin açık verisinden almak. Değerler YEREL PARA BİRİMİNDE döner
(JPY / KRW); dolara çevirme ayrı bir adımdır.

Anahtarlar ortam değişkeninden okunur (kodda tutulmaz):
  DART_API_KEY    -> https://opendart.fss.or.kr  (ücretsiz, günde 20.000 istek)
  EDINET_API_KEY  -> https://disclosure.edinet-fsa.go.jp (ücretsiz, kayıt gerekir)
"""
import csv
import io
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import xml.etree.ElementTree as ET

DART_BASE = "https://opendart.fss.or.kr/api"
EDINET_BASE = "https://api.edinet-fsa.go.jp/api/v2"
ANNUAL_REPORT_DART = "11011"   # DART: iş yılı raporu
ANNUAL_REPORT_EDINET = "120"   # EDINET: yuka shoken hokokusho (yıllık rapor)


def _key(name):
    k = os.environ.get(name, "").strip()
    if not k:
        raise RuntimeError(f"{name} ayarlı değil")
    return k


def _get(url, tries=3, timeout=60):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "SirketBuyume/1.0"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError) as e:  # noqa: PERF203
            last = e
            time.sleep(1.5 * (i + 1))
    raise last


def to_number(s):
    """'1,234', '-1,234', '(1,234)', '△1,234' -> sayı; boş/'-' -> None."""
    if s is None:
        return None
    s = str(s).replace("\xa0", " ").replace(",", "").strip()
    if s in ("", "-", "－", "―"):
        return None
    neg = False
    if s.startswith("(") and s.endswith(")"):
        neg, s = True, s[1:-1]
    if s[:1] in ("△", "▲", "−", "-"):
        neg, s = True, s[1:]
    try:
        n = float(s)
    except ValueError:
        return None
    return -n if neg else n


# ------------------------------------------------------------------ OpenDART
def dart_corp_codes(api_key=None):
    """stock_code (6 hane) -> {corp_code, name}. Tek zip dosyası indirir."""
    key = api_key or _key("DART_API_KEY")
    raw = _get(f"{DART_BASE}/corpCode.xml?crtfc_key={urllib.parse.quote(key)}")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        xml = z.read(z.namelist()[0])
    out = {}
    for el in ET.fromstring(xml).iter("list"):
        stock = (el.findtext("stock_code") or "").strip()
        if stock:
            out[stock] = {"corp_code": el.findtext("corp_code").strip(),
                          "name": (el.findtext("corp_name") or "").strip()}
    return out


_DART_NET_IDS = (
    "ifrs-full_ProfitLossAttributableToOwnersOfParent",
    "ifrs_ProfitLossAttributableToOwnersOfParent",
    "ifrs-full_ProfitLoss",
    "ifrs_ProfitLoss",
)


def extract_dart_net_income(payload):
    """fnlttSinglAcntAll yanıtından net kâr (güncel, önceki yıl) çıkarır.

    Önce hissedar payına düşen kâr, yoksa toplam dönem kârı, yoksa hesap adı
    '당기순이익'. Yıllık raporda frmtrm_amount bir önceki yılın değeridir.
    """
    if not payload or payload.get("status") != "000":
        return None
    rows = payload.get("list") or []
    for want in _DART_NET_IDS:
        for r in rows:
            if r.get("account_id") == want and r.get("sj_div") in ("IS", "CIS"):
                cur, pri = to_number(r.get("thstrm_amount")), to_number(r.get("frmtrm_amount"))
                if cur is not None:
                    return {"current": cur, "prior": pri, "account_id": want}
    for r in rows:
        if r.get("sj_div") in ("IS", "CIS") and (r.get("account_nm") or "").replace(" ", "") in (
                "당기순이익", "당기순이익(손실)", "연결당기순이익", "당기순손익"):
            cur, pri = to_number(r.get("thstrm_amount")), to_number(r.get("frmtrm_amount"))
            if cur is not None:
                return {"current": cur, "prior": pri, "account_id": r.get("account_nm")}
    return None


def dart_net_income(corp_code, year, api_key=None):
    """Konsolide, yoksa ayrı tablo. year = iş yılı (örn. 2025). Hata -> None."""
    key = api_key or _key("DART_API_KEY")
    for fs_div in ("CFS", "OFS"):
        q = urllib.parse.urlencode({"crtfc_key": key, "corp_code": corp_code,
                                    "bsns_year": year, "reprt_code": ANNUAL_REPORT_DART,
                                    "fs_div": fs_div})
        payload = json.loads(_get(f"{DART_BASE}/fnlttSinglAcntAll.json?{q}"))
        got = extract_dart_net_income(payload)
        if got:
            got["fs_div"], got["year"], got["currency"] = fs_div, year, "KRW"
            return got
        if payload.get("status") == "020":  # istek sınırı
            raise RuntimeError("OpenDART istek sınırı aşıldı")
        time.sleep(0.1)
    return None


# -------------------------------------------------------------------- EDINET
def edinet_annual_reports(date_str, api_key=None):
    """Verilen günde yayımlanan yıllık raporların listesi (docTypeCode 120)."""
    key = api_key or _key("EDINET_API_KEY")
    q = urllib.parse.urlencode({"date": date_str, "type": 2, "Subscription-Key": key})
    payload = json.loads(_get(f"{EDINET_BASE}/documents.json?{q}"))
    return [d for d in payload.get("results") or []
            if d.get("docTypeCode") == ANNUAL_REPORT_EDINET and d.get("secCode")]


_EDINET_NET_KEYS = ("ProfitLossAttributableToOwnersOfParent", "NetIncomeLoss")


def extract_edinet_net_income(csv_text):
    """EDINET CSV'sinden (UTF-16 TSV, metne çevrilmiş) konsolide net kâr çıkarır.

    Bağlam: CurrentYearDuration / Prior1YearDuration (konsolide, üyesiz bağlam).
    """
    reader = csv.reader(io.StringIO(csv_text), delimiter="\t")
    header = next(reader, None)
    if not header:
        return None
    idx = {h.strip('"'): i for i, h in enumerate(header)}
    i_el, i_ctx, i_val = idx.get("要素ID"), idx.get("コンテキストID"), idx.get("値")
    if None in (i_el, i_ctx, i_val):
        return None
    found = {}
    for row in reader:
        if len(row) <= max(i_el, i_ctx, i_val):
            continue
        el, ctx, val = row[i_el], row[i_ctx], row[i_val]
        if ctx in ("CurrentYearDuration", "Prior1YearDuration") and any(k in el for k in _EDINET_NET_KEYS):
            n = to_number(val)
            if n is not None and ctx not in found:
                found[ctx] = (n, el)
    if "CurrentYearDuration" not in found:
        return None
    return {"current": found["CurrentYearDuration"][0],
            "prior": found.get("Prior1YearDuration", (None,))[0],
            "account_id": found["CurrentYearDuration"][1], "currency": "JPY"}


def edinet_net_income(doc_id, api_key=None):
    key = api_key or _key("EDINET_API_KEY")
    q = urllib.parse.urlencode({"type": 5, "Subscription-Key": key})
    raw = _get(f"{EDINET_BASE}/documents/{doc_id}?{q}", timeout=120)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names = [n for n in z.namelist() if n.lower().endswith(".csv") and "XBRL_TO_CSV" in n.upper()]
        for n in names:
            text = z.read(n).decode("utf-16", errors="replace")
            got = extract_edinet_net_income(text)
            if got:
                return got
    return None
