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
