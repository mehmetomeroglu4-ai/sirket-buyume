"""Serbest nakit akışı (FCF) = faaliyetlerden nakit akışı - yatırım harcamaları (CapEx).

SEC'te hazır FCF kalemi yoktur; iki kalem SEC companyfacts verisinden alınır ve
net kârdaki son-12-ay yöntemiyle (yıllık + YTD - geçen yılın YTD'si) toplanır.
CapEx bulunamazsa FCF tahmin edilmez (None).
"""
import re
import sec_edgar as sec
import sec_quarterly as secq

OCF_TAGS = ["NetCashProvidedByUsedInOperatingActivities",
            "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"]
CAPEX_TAGS = ["PaymentsToAcquirePropertyPlantAndEquipment",
              "PaymentsToAcquireProductiveAssets",
              "PaymentsForCapitalImprovements",
              "PaymentsToAcquireOtherPropertyPlantAndEquipment",
              "PaymentsToAcquireOtherProductiveAssets"]

_FIN_RE = re.compile(r"Bancorp|Bancshares|\bBanc\b|\bBank|Insurance|Assurance|Mortgage|Savings|Lending|Financial", re.I)


def is_financial_like(name):
    """Banka/sigorta/kredi benzeri adlar: nakit akışı işletme mantığıyla yorumlanamaz."""
    return bool(_FIN_RE.search(name or ""))


def _analyze_tag(payload, tag, prior_year, today):
    """companyfacts'taki tek bir etiketi, net kâr analiz kodunu yeniden kullanarak çözer."""
    units = payload.get("facts", {}).get("us-gaap", {}).get(tag, {}).get("units", {}).get("USD")
    if not units:
        return None
    synthetic = {"entityName": payload.get("entityName"),
                 "facts": {"us-gaap": {"NetIncomeLoss": {"units": {"USD": units}}}}}
    a = sec.analyze_company("", "", synthetic, prior_year=prior_year, today=today)
    return a if a.get("status") == "ok" and a.get("ttm") is not None else None


def _best(payload, tags, prior_year, today):
    found = []
    for i, tag in enumerate(tags):
        a = _analyze_tag(payload, tag, prior_year, today)
        if a:
            found.append((a["ttm_end"], -i, tag, a))
    if not found:
        return None
    end, _, tag, a = max(found, key=lambda t: (t[0], t[1]))
    return tag, a


def analyze_fcf(payload, prior_year=2025, today=None):
    """-> {'ocf','capex','fcf','end','prior','diff','pct','trend', ...} ya da None."""
    ocf = _best(payload, OCF_TAGS, prior_year, today)
    cap = _best(payload, CAPEX_TAGS, prior_year, today)
    if not ocf or not cap:
        return None
    (ocf_tag, o), (cap_tag, c) = ocf, cap
    if o["ttm_end"] != c["ttm_end"]:
        return None  # iki kalem aynı dönemi göstermiyorsa birleştirme
    ocf_v, cap_v = float(o["ttm"]), abs(float(c["ttm"]))
    fcf = ocf_v - cap_v
    prior = None
    po, pc = o.get("prior_fy"), c.get("prior_fy")
    if po and pc and po.get("end") == pc.get("end") and po.get("value") is not None and pc.get("value") is not None:
        prior = float(po["value"]) - abs(float(pc["value"]))
    diff = fcf - prior if prior is not None else None
    return {"ocf": ocf_v, "capex": cap_v, "fcf": fcf, "end": o["ttm_end"],
            "prior": prior, "diff": diff, "pct": secq._pct(fcf, prior), "trend": secq._trend(fcf, prior),
            "stale": bool(o.get("ttm_may_be_stale") or c.get("ttm_may_be_stale")),
            "tags": [ocf_tag, cap_tag]}
