#!/usr/bin/env python3
"""SEC EDGAR Company Facts adapter. Does not overwrite application data."""
from __future__ import annotations
import json, os, re, time, urllib.request
from typing import Any

TICKERS_URL = "https://www.sec.gov/files/company_tickers.json"
FACTS_URL = "https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"
CONCEPTS = {
 "revenue":[("us-gaap","RevenueFromContractWithCustomerExcludingAssessedTax"),("us-gaap","Revenues"),("us-gaap","SalesRevenueNet")],
 "net_income":[("us-gaap","NetIncomeLoss"),("us-gaap","ProfitLoss")],
 "assets":[("us-gaap","Assets")],
 "liabilities":[("us-gaap","Liabilities")],
 "equity":[("us-gaap","StockholdersEquity"),("us-gaap","StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest")],
 "cash":[("us-gaap","CashAndCashEquivalentsAtCarryingValue"),("us-gaap","CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents")],
 "operating_cash_flow":[("us-gaap","NetCashProvidedByUsedInOperatingActivities")],
 "capex":[("us-gaap","PaymentsToAcquirePropertyPlantAndEquipment")]
}
def headers():
 ua=os.getenv("SEC_USER_AGENT","").strip()
 if not ua or "@" not in ua:
  raise RuntimeError("SEC_USER_AGENT ortam değişkenine gerçek iletişim e-postanı eklemelisin.")
 return {"User-Agent":ua,"Accept-Encoding":"gzip, deflate"}
def get_json(url):
 req=urllib.request.Request(url,headers=headers())
 with urllib.request.urlopen(req,timeout=40) as r: return json.loads(r.read().decode("utf-8"))
def ticker_index():
 data=get_json(TICKERS_URL); out={}
 for row in data.values():
  t=str(row.get("ticker","")).strip().upper()
  if t: out[t]={"cik":str(row["cik_str"]).zfill(10),"title":row.get("title"),"exchange":row.get("exchange")}
 return out
def pick_fact(facts, taxonomy, concept):
 node=facts.get("facts",{}).get(taxonomy,{}).get(concept,{})
 candidates=[]
 for unit, rows in node.get("units",{}).items():
  for row in rows:
   if row.get("form") not in {"10-K","10-Q","20-F","40-F","6-K"} or not row.get("end"): continue
   candidates.append((row,unit))
 if not candidates: return None
 candidates.sort(key=lambda x:(x[0].get("end",""),x[0].get("filed","")),reverse=True)
 row,unit=candidates[0]
 return {"value":row.get("val"),"unit":unit,"period_start":row.get("start"),"period_end":row.get("end"),
  "filed_at":row.get("filed"),"form":row.get("form"),"provider":"SEC EDGAR",
  "source_url":FACTS_URL.format(cik=str(facts.get("cik","")).zfill(10)),
  "taxonomy":taxonomy,"concept":concept,"status":"needs_review"}
def fetch_company(cik):
 cik=re.sub(r"\D","",str(cik)).zfill(10)
 url=FACTS_URL.format(cik=cik); facts=get_json(url)
 metrics={}
 for metric, candidates in CONCEPTS.items():
  metrics[metric]=None
  for taxonomy,concept in candidates:
   val=pick_fact(facts,taxonomy,concept)
   if val:
    val["source_url"]=url; metrics[metric]=val; break
 return {"cik":cik,"company":facts.get("entityName"),"provider":"SEC EDGAR Company Facts",
  "source_url":url,"retrieved_at":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"metrics":metrics}
def enrich_ticker(ticker):
 match=ticker_index().get(ticker.strip().upper())
 return fetch_company(match["cik"]) if match else None
if __name__=="__main__":
 import argparse
 p=argparse.ArgumentParser(description="Resmî SEC EDGAR şirket verisi")
 p.add_argument("--ticker",required=True); a=p.parse_args()
 result=enrich_ticker(a.ticker)
 print(json.dumps(result,ensure_ascii=False,indent=2) if result else "SEC ticker eşleşmesi bulunamadı.")
