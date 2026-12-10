"""Salt okunur tanı: FCF bulunamayan şirketlerde hangi CapEx etiketleri var?"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import sec_edgar as sec

CIKS = {"Verizon": "0000732712", "AT&T": "0000732717", "Valero": "0001035002",
        "Phillips 66": "0001534701", "ConocoPhillips": "0001163165", "Walmart": "0000104169",
        "Exxon Mobil": "0000034088", "Comcast": "0001166691"}
KW = ("Property", "Capital", "Productive", "Software", "OilAndGas", "Plant", "Expenditure")
for name, cik in CIKS.items():
    try:
        p = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{cik}.json")
    except Exception as e:  # noqa: BLE001
        print(name, "HATA", e); continue
    print(f"== {name}")
    ug = p["facts"].get("us-gaap", {})
    for tag, c in sorted(ug.items()):
        if tag.startswith("Payments") and any(k in tag for k in KW):
            usd = c.get("units", {}).get("USD", [])
            ann = [f for f in usd if f.get("form") == "10-K" and f.get("start") and f.get("end")]
            if ann:
                last = max(ann, key=lambda f: f["end"])
                print(f"  {tag}: son yıllık bitiş {last['end']} değer {last['val']}")
    ocf = ug.get("NetCashProvidedByUsedInOperatingActivities", {}).get("units", {}).get("USD", [])
    print("  OCF kayıt sayısı:", len(ocf))

print("\n=== analyze_fcf nedenleri ===")
import sec_fcf as sf
for name, cik in CIKS.items():
    p = sec.get_json(f"{sec.BASE}/api/xbrl/companyfacts/CIK{cik}.json")
    o = sf._best(p, sf.OCF_TAGS, 2025, None)
    c = sf._best(p, sf.CAPEX_TAGS + ["PaymentsToAcquireOtherProductiveAssets"], 2025, None)
    print(name, "| OCF:", (o[0], o[1]["ttm_end"], o[1]["ttm"]) if o else None,
          "| CAPEX:", (c[0], c[1]["ttm_end"], c[1]["ttm"]) if c else None,
          "| sonuç:", bool(sf.analyze_fcf(p)))
    for t in sf.CAPEX_TAGS + ["PaymentsToAcquireOtherProductiveAssets"]:
        a = sf._analyze_tag(p, t, 2025, None)
        if a: print("   ", t, a["ttm_end"], a["ttm"])
