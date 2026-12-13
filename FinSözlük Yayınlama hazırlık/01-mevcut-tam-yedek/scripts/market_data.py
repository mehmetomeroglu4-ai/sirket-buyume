#!/usr/bin/env python3
"""Fetch dated official market observations for FinSozluk's public ticker."""
import csv, datetime as dt, json, re, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
OUT=Path("docs/preview-sec/yeni/data/market-data.json")
UA="FinSozlukMarketData/1.1 (+https://mehmetomeroglu4-ai.github.io/sirket-buyume/)"
def get(url,timeout=22):
    req=urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"*/*"})
    with urllib.request.urlopen(req,timeout=timeout) as response:return response.read()
def number(value):
    if value is None:return None
    s=str(value).strip().replace(" ","")
    if not s:return None
    if "," in s:s=s.replace(".","").replace(",",".")
    try:
        n=float(s)
        return n if n>0 else None
    except ValueError:return None
def xml_date(root):
    candidates=[]
    for node in root.iter():
        tag=str(node.tag).upper()
        if "GUN" in tag or "TARIH" in tag or "DATE" in tag:
            if node.text:candidates.append(node.text.strip())
            candidates.extend(str(v).strip() for v in node.attrib.values())
    for value in candidates:
        match=re.search(r"(20\d{2}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4}|\d{2}/\d{2}/20\d{2})",value)
        if match:return match.group(1)
    return None
def parse_tcmb_date(value):
    for fmt in ("%d.%m.%Y","%Y-%m-%d","%d/%m/%Y"):
        try:return dt.datetime.strptime(str(value),fmt).date()
        except (TypeError,ValueError):pass
    return None
def previous_tcmb_rates(current_date):
    # TCMB archive format: /kurlar/YYYYMM/DDMMYYYY.xml
    for offset in range(1,11):
        day=current_date-dt.timedelta(days=offset)
        url="https://www.tcmb.gov.tr/kurlar/%s/%s.xml"%(day.strftime("%Y%m"),day.strftime("%d%m%Y"))
        try:
            root=ET.fromstring(get(url))
            rates={}
            for code in ("USD","EUR","GBP"):
                node=root.find(".//Currency[@CurrencyCode='%s']"%code)
                rates[code]=number(node.findtext("ForexSelling") if node is not None else None)
            if any(v is not None for v in rates.values()):
                return day.strftime("%d.%m.%Y"),rates
        except Exception:
            continue
    return None,{}
def main():
    try:old=json.loads(OUT.read_text(encoding="utf-8")).get("items",{})
    except Exception:old={}
    items={}
    checked=dt.datetime.now(dt.timezone.utc).isoformat()
    def put(key,label,value,unit,date,source,url,digits):
        if value is not None:
            items[key]={"label":label,"value":value,"unit":unit,"date":date,"source":source,"url":url,"digits":digits,"fetched_at":checked,"stale":False}
    # TCMB daily indicative foreign-exchange rates.
    try:
        root=ET.fromstring(get("https://www.tcmb.gov.tr/kurlar/today.xml"))
        date=root.attrib.get("Tarih") or dt.date.today().isoformat()
        current_date=parse_tcmb_date(date)
        previous_date,previous_rates=previous_tcmb_rates(current_date) if current_date else (None,{})
        for code,label in [("USD","USD/TRY"),("EUR","EUR/TRY"),("GBP","GBP/TRY")]:
            node=root.find(".//Currency[@CurrencyCode='%s']"%code)
            value=number(node.findtext("ForexSelling") if node is not None else None)
            put(code,label,value,"TRY",date,"TCMB","https://www.tcmb.gov.tr/kurlar/today.xml",4)
            if code in items:
                previous_value=previous_rates.get(code)
                items[code]["change"]=round(value-previous_value,8) if previous_value is not None else None
                items[code]["comparison_date"]=previous_date
    except Exception as exc:print("TCMB unavailable:",exc)
    # Borsa Istanbul reference prices are TRY per kilogram; display the derived TRY/gram.
    try:
        root=ET.fromstring(get("https://www.borsaistanbul.com/referans-fiyatlari.php?op=generateReferansFiyatlariXML"))
        date=xml_date(root)
        for tag,key,label in [("altindeger","XAU","GRAM ALTIN"),("gumusdeger","XAG","GRAM GÜMÜŞ"),("platindeger","XPT","GRAM PLATİN"),("paladyumdeger","XPD","GRAM PALADYUM")]:
            per_kg=number(root.findtext(".//"+tag))
            put(key,label,per_kg/1000 if per_kg else None,"TRY/gr",date,"Borsa İstanbul","https://www.borsaistanbul.com/veriler/kiymetli-madenler-ve-kiymetli-taslar-piyasasi/referans-fiyatlar",2)
    except Exception as exc:print("BIST unavailable:",exc)
    # EIA daily spot series distributed by FRED. Fetch independently to avoid one slow series blocking the other.
    for series,key,label in [("DCOILBRENTEU","BRENT","BRENT PETROL"),("DCOILWTICO","WTI","WTI PETROL")]:
        try:
            url="https://fred.stlouisfed.org/graph/fredgraph.csv?id="+series+"&cosd="+(dt.date.today()-dt.timedelta(days=120)).isoformat()
            rows=list(csv.DictReader(get(url).decode("utf-8-sig").splitlines()))
            observations=[(row.get("DATE") or row.get("observation_date"),number(row.get(series))) for row in rows if number(row.get(series)) is not None]
            if observations:
                latest=observations[-1]
                previous=observations[-2] if len(observations)>1 else None
                put(key,label,latest[1],"USD/varil",latest[0],"EIA · FRED","https://fred.stlouisfed.org/series/"+series,2)
                items[key]["change"]=round(latest[1]-previous[1],8) if previous else None
                items[key]["comparison_date"]=previous[0] if previous else None
            else:print(series+": no recent observation")
        except Exception as exc:print(series+" unavailable:",exc)
    # Preserve outages transparently: old values keep their original observation date and are marked stale.
    for key,entry in old.items():
        if key not in items:
            entry=dict(entry)
            entry["stale"]=True
            entry["change"]=None
            items[key]=entry
    for key,entry in items.items():
        # Yön yalnızca kaynağın gerçek bir önceki iş günü/gözlemiyle karşılaştırıldığında üretilir.
        # Eski dosya anlık görüntüsü karşılaştırma kaynağı olarak kullanılmaz.
        if entry.get("stale"):
            entry["change"]=None
        else:
            entry.setdefault("change",None)
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps({"updated_at":checked,"items":items},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Market observations:",len(items),"fresh:",sum(not v.get("stale") for v in items.values()))
    if not items:raise SystemExit("No observations available")
if __name__=="__main__":main()
