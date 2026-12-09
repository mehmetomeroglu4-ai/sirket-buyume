"""Salt okunur sınama: OpenDART ve EDINET anahtarlarını ve ayrıştırmayı gerçek veriyle dener."""
import datetime as dt
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import foreign_filings as ff  # noqa: E402

ok = True
print("== OpenDART (Güney Kore) ==")
if not os.environ.get("DART_API_KEY"):
    print("DART_API_KEY yok, atlandı")
else:
    try:
        codes = ff.dart_corp_codes()
        print(f"Borsada işlem gören şirket kodu sayısı: {len(codes)}")
        for stock, label in (("005930", "Samsung Electronics"), ("000660", "SK Hynix"), ("005380", "Hyundai Motor")):
            c = codes.get(stock)
            if not c:
                print(f"{label}: kod bulunamadı"); ok = False; continue
            r = ff.dart_net_income(c["corp_code"], 2025)
            print(f"{label}: {r}")
            ok = ok and bool(r)
    except Exception as e:  # noqa: BLE001
        print("DART HATA:", e); ok = False

print("== EDINET (Japonya) ==")
if not os.environ.get("EDINET_API_KEY"):
    print("EDINET_API_KEY yok, atlandı")
else:
    try:
        targets = {"72030": "Toyota", "67580": "Sony Group", "99840": "SoftBank Group"}
        found = {}
        day = dt.date(2026, 6, 15)
        while day <= dt.date(2026, 6, 30) and len(found) < len(targets):
            for d in ff.edinet_annual_reports(day.isoformat()):
                if d["secCode"] in targets and d["secCode"] not in found:
                    found[d["secCode"]] = d
            day += dt.timedelta(days=1)
        for sec, label in targets.items():
            d = found.get(sec)
            if not d:
                print(f"{label}: 15-30 Haziran 2026 arasında yıllık rapor bulunamadı"); continue
            r = ff.edinet_net_income(d["docID"])
            print(f"{label} ({d['docID']}, dönem sonu {d.get('periodEnd')}): {r}")
            ok = ok and bool(r)
    except Exception as e:  # noqa: BLE001
        print("EDINET HATA:", e); ok = False

sys.exit(0 if ok else 1)
