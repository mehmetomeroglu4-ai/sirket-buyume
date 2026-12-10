"""Gelir ve marjlar: gelir, brüt kâr, faaliyet kârı (son 12 ay) ve bunlardan marjlar.

Her kalem net kârdaki son-12-ay yöntemiyle (yıllık + YTD - geçen yılın YTD'si) hesaplanır.
Bir kalem bulunamazsa ya da dönemleri gelirle aynı değilse o kalem boş (None) kalır; tahmin edilmez.
"""
import sec_fcf as secf
import sec_quarterly as secq

REV_TAGS = ["Revenues",
            "RevenueFromContractWithCustomerExcludingAssessedTax",
            "SalesRevenueNet",
            "RevenueFromContractWithCustomerIncludingAssessedTax",
            "SalesRevenueGoodsNet"]
GP_TAGS = ["GrossProfit"]
OP_TAGS = ["OperatingIncomeLoss"]


def _ratio(a, b):
    if a is None or b is None or b <= 0:
        return None
    return a / b * 100.0


def _prior(a):
    p = a.get("prior_fy") if a else None
    return (float(p["value"]), p.get("end")) if p and p.get("value") is not None else (None, None)


def analyze_revenue(payload, prior_year=2025, today=None, ni=None):
    """-> {'rev','prior','diff','pct','trend','end','stale','gp','gm','gmPrior','op','om','omPrior',
    'nm','nmPrior'} ya da None (gelir bulunamadıysa).
    ni: {'ttm','end','prior','priorEnd'} - net kâr satırından, net marj için."""
    r = secf._best(payload, REV_TAGS, prior_year, today)
    if not r:
        return None
    tag, a = r
    rev, end = float(a["ttm"]), a["ttm_end"]
    if rev <= 0:
        return None
    prior, prior_end = _prior(a)
    out = {"rev": rev, "end": end, "tag": tag, "prior": prior, "priorEnd": prior_end,
           "diff": rev - prior if prior is not None else None,
           "pct": secq._pct(rev, prior), "trend": secq._trend(rev, prior),
           "stale": bool(a.get("ttm_may_be_stale"))}

    def part(tags):
        b = secf._best(payload, tags, prior_year, today)
        if not b or b[1]["ttm_end"] != end:
            return None, None
        v = float(b[1]["ttm"])
        pv, pend = _prior(b[1])
        pm = _ratio(pv, prior) if (pv is not None and pend == prior_end) else None
        return v, pm

    gp, gm_prior = part(GP_TAGS)
    if gp is not None and gp > rev * 1.0001:   # brüt kâr gelirden büyük olamaz: veri tutarsız
        gp, gm_prior = None, None
    op, om_prior = part(OP_TAGS)
    out.update({"gp": gp, "gm": _ratio(gp, rev), "gmPrior": gm_prior,
                "op": op, "om": _ratio(op, rev), "omPrior": om_prior,
                "nm": None, "nmPrior": None})
    if ni and ni.get("ttm") is not None and ni.get("end") == end:
        out["nm"] = _ratio(float(ni["ttm"]), rev)
    if ni and ni.get("prior") is not None and prior is not None and ni.get("priorEnd") == prior_end:
        out["nmPrior"] = _ratio(float(ni["prior"]), prior)
    return out
