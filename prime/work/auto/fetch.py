import requests,json,os,time,sys
T=open('/home/user/.deploy/oanda-token').read().strip(); H={'Authorization':'Bearer '+T}
FX=['EUR_USD','GBP_USD','USD_JPY','AUD_USD','USD_CAD','USD_CHF','NZD_USD','EUR_JPY','GBP_JPY','EUR_GBP','AUD_JPY','EUR_AUD','EUR_CAD','GBP_CAD','GBP_CHF','CAD_JPY','CHF_JPY','NZD_JPY','AUD_CAD','EUR_CHF','GBP_AUD','GBP_NZD','EUR_NZD','AUD_NZD','AUD_CHF','NZD_CAD','NZD_CHF','CAD_CHF','USD_NOK','EUR_NOK','USD_SEK','USD_ZAR','USD_MXN']
OT=['XAU_USD','XAG_USD','XPT_USD','XPD_USD','WTICO_USD','BCO_USD','NATGAS_USD','SPX500_USD','NAS100_USD','US30_USD','UK100_GBP','DE30_EUR','JP225_USD','BTC_USD','ETH_USD']
G={'M5':90,'M15':365,'H1':1100,'D':3650}
now=time.time()
for ins in FX+OT:
  for g,days in G.items():
    f=f'/tmp/ab/{ins}_{g}.json'
    if os.path.exists(f): continue
    out=[]; frm=now-days*86400; ok=True
    while frm<now-60:
      try: r=requests.get(f'https://api-fxpractice.oanda.com/v3/instruments/{ins}/candles',params={'granularity':g,'from':str(int(frm)),'count':5000,'price':'M'},headers=H,timeout=30)
      except Exception as e: time.sleep(2); continue
      if r.status_code!=200: print(ins,g,'ERR',r.status_code,r.text[:80],flush=True); ok=False; break
      cs=[c for c in r.json().get('candles',[]) if c['complete']]
      if not cs: break
      for c in cs:
        t=time.mktime(time.strptime(c['time'][:19],'%Y-%m-%dT%H:%M:%S'))-time.timezone
        out.append([int(t*1000),float(c['mid']['o']),float(c['mid']['h']),float(c['mid']['l']),float(c['mid']['c'])])
      nf=out[-1][0]/1000+1
      if nf<=frm: break
      frm=nf
      if len(cs)<4999: break
    if ok and out: json.dump(out,open(f,'w')); print(ins,g,len(out),flush=True)
print('DONE',flush=True)
