#!/usr/bin/env python3
import csv,datetime as dt,json,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
OUT=Path("docs/preview-sec/yeni/data/market-data.json")
UA="FinSozlukMarketData/1.0"
def get(url):
 r=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=25);return r.read()
def number(v):
 if not v:return None
 s=str(v).strip().replace(" ","")
 if "," in s:s=s.replace(".","").replace(",",".")
 try:
  n=float(s);return n if n>0 else None
 except:return None
def main():
 old={}
 try:old=json.loads(OUT.read_text()).get("items",{})
 except:pass
 items={}
 def put(k,label,v,unit,date,source,url,digits):
  if v is not None:items[k]={"label":label,"value":v,"unit":unit,"date":date,"source":source,"url":url,"digits":digits}
 try:
  root=ET.fromstring(get("https://www.tcmb.gov.tr/kurlar/today.xml"));date=root.attrib.get("Tarih",dt.date.today().isoformat())
  for code,label in [("USD","USD/TRY"),("EUR","EUR/TRY"),("GBP","GBP/TRY")]:
   node=root.find(".//Currency[@CurrencyCode='%s']"%code)
   val=number(node.findtext("ForexSelling") if node is not None else None)
   put(code,label,val,"TRY",date,"TCMB","https://www.tcmb.gov.tr/kurlar/today.xml",4)
 except Exception as e:print("TCMB:",e)
 try:
  root=ET.fromstring(get("https://www.borsaistanbul.com/referans-fiyatlari.php?op=generateReferansFiyatlariXML"));date=root.findtext(".//IGE_GUN") or dt.date.today().isoformat()
  for tag,key,label in [("altindeger","XAU","GRAM ALTIN"),("gumusdeger","XAG","GRAM GÜMÜŞ"),("platindeger","XPT","GRAM PLATİN"),("paladyumdeger","XPD","GRAM PALADYUM")]:
   kg=number(root.findtext(".//"+tag));put(key,label,kg/1000 if kg else None,"TRY/gr",date,"Borsa İstanbul","https://www.borsaistanbul.com/veriler/kiymetli-madenler-ve-kiymetli-taslar-piyasasi/referans-fiyatlar",2)
 except Exception as e:print("BIST:",e)
 try:
  rows=list(csv.DictReader(get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILBRENTEU,DCOILWTICO").decode("utf-8-sig").splitlines()))
  for col,key,label in [("DCOILBRENTEU","BRENT","BRENT PETROL"),("DCOILWTICO","WTI","WTI PETROL")]:
   found=next(((r["DATE"],number(r.get(col))) for r in reversed(rows) if number(r.get(col))),None)
   if found:put(key,label,found[1],"USD/varil",found[0],"EIA · FRED","https://fred.stlouisfed.org/series/"+col,2)
 except Exception as e:print("EIA:",e)
 for k,v in old.items():
  if k not in items:items[k]=v
 for k,v in items.items():
  prev=old.get(k,{}).get("value");v["change"]=round(v["value"]-prev,8) if prev is not None else None
 OUT.parent.mkdir(parents=True,exist_ok=True)
 OUT.write_text(json.dumps({"updated_at":dt.datetime.now(dt.timezone.utc).isoformat(),"items":items},ensure_ascii=False,indent=2)+"\n")
 print("Market observations:",len(items))
 if not items:raise SystemExit("No observations")
if __name__=="__main__":main()
