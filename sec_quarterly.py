"""SEC companyfacts'tan çeyreklik net kâr (Q1-Q4) ve geçen yılın aynı çeyreğine göre değişim.

Q1-Q3: 10-Q'daki 3 aylık dönem değerleri. Q4: yıllık değer - ilk 9 aylık değer
(SEC'te Q4 ayrı yayımlanmaz). Çeyrek numarası mali yıl başlangıcından hesaplanır,
bu yüzden mali yılı takvim yılından farklı şirketlerde de çalışır.
"""
from datetime import date, timedelta
import sec_edgar as sec


def _pick_concept(payload):
    root = payload.get("facts", {})
    cands = []
    for tax, tag in sec.CONCEPTS:
        c = root.get(tax, {}).get(tag)
        if not c or "USD" not in c.get("units", {}):
            continue
        facts = []
        for f in c["units"]["USD"]:
            if f.get("form") not in sec.ANNUAL_FORMS + sec.INTERIM_FORMS:
                continue
            d = sec.duration_days(f)
            if d is not None:
                facts.append({**f, "_days": d})
        if facts:
            cands.append((tax, tag, facts))
    if not cands:
        return None

    def fresh(c):
        tax, tag, fs = c
        ann = [f for f in fs if 330 <= f["_days"] <= 400 and f.get("form") in sec.ANNUAL_FORMS]
        if not ann:
            return ("0000-00-00", "", -sec.CONCEPTS.index((tax, tag)))
        last = max(ann, key=lambda f: (f["end"], f.get("filed", "")))
        return (last["end"], last.get("filed", ""), -sec.CONCEPTS.index((tax, tag)))
    return max(cands, key=fresh)


def _d(iso):
    return date.fromisoformat(iso)


def _trend(cur, prior):
    """İşaret değişimi: 'lp' = zarardan kâra, 'pl' = kârdan zarara, yoksa None."""
    if cur is None or prior is None:
        return None
    if prior < 0 < cur:
        return "lp"
    if cur < 0 < prior:
        return "pl"
    return None


def _pct(cur, prior):
    """Yüzde değişim; işaret değişiminde ya da çok küçük tabanda anlamsız olduğu için None."""
    if cur is None or prior in (None, 0):
        return None
    if _trend(cur, prior):
        return None
    if abs(prior) < 0.01 * abs(cur):
        return None
    return (cur - prior) / abs(prior) * 100


def analyze_quarters(payload, today=None):
    """-> {'fyEnd', 'last': {...}, 'quarters': [Q1..Q4 sözlükleri]} ya da None."""
    today = today or date.today()
    picked = _pick_concept(payload)
    if not picked:
        return None
    periods = sec.pick_latest_per_period(picked[2])
    annuals = sorted((f for f in periods if 330 <= f["_days"] <= 400
                      and f.get("form") in sec.ANNUAL_FORMS), key=lambda f: f["end"])
    if not annuals or (today - _d(annuals[-1]["end"])).days > 548:
        return None
    interim = [f for f in periods if f.get("form") in sec.INTERIM_FORMS]
    three = [f for f in interim if 80 <= f["_days"] <= 100]
    nine = [f for f in interim if 250 <= f["_days"] <= 290]

    # Mali yıllar: bilinen yıllıklar + devam eden (henüz yıllığı çıkmamış) yıl.
    fys = [{"start": _d(a["start"]), "end": _d(a["end"]), "annual": float(a["val"])} for a in annuals]
    nxt = fys[-1]["end"] + timedelta(days=1)
    fys.append({"start": nxt, "end": nxt + timedelta(days=364), "annual": None})
    fys = fys[-4:]

    for fy in fys:
        q = {}
        for f in three:
            s, e = _d(f["start"]), _d(f["end"])
            if not (fy["start"] - timedelta(days=5) <= s and e <= fy["end"] + timedelta(days=5)):
                continue
            k = round(((e - fy["start"]).days + 1) / 30.44 / 3)
            if 1 <= k <= 3:
                q[k] = (float(f["val"]), f["end"])
        if fy["annual"] is not None:
            n9 = [f for f in nine if abs((_d(f["start"]) - fy["start"]).days) <= 7
                  and fy["start"] <= _d(f["end"]) < fy["end"]]
            if n9:
                ytd = float(max(n9, key=lambda f: f["end"])["val"])
                q[4] = (fy["annual"] - ytd, fy["end"].isoformat())
            elif all(k in q for k in (1, 2, 3)):
                q[4] = (fy["annual"] - sum(q[k][0] for k in (1, 2, 3)), fy["end"].isoformat())
        fy["q"] = q

    cur_i = max((i for i, fy in enumerate(fys) if fy["q"]), default=None)
    if cur_i is None:
        return None
    cur = fys[cur_i]
    prev = fys[cur_i - 1] if cur_i > 0 and 355 <= (cur["end"] - fys[cur_i - 1]["end"]).days <= 375 else None
    quarters = []
    for k in (1, 2, 3, 4):
        c = cur["q"].get(k)
        p = prev["q"].get(k) if prev else None
        val = c[0] if c else None
        pv = p[0] if p else None
        quarters.append({"q": k, "val": val, "end": c[1] if c else None, "prior": pv,
                         "pct": _pct(val, pv), "trend": _trend(val, pv),
                         "diff": (val - pv) if (val is not None and pv is not None) else None})
    have = [x for x in quarters if x["val"] is not None]
    last = have[-1]
    return {"fyEnd": cur["end"].isoformat(), "last": last, "quarters": quarters}
