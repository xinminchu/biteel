import json,glob,re,csv,os,statistics
rows=[]; hourly=[]
for fn in sorted(glob.glob('private/batches/*.json')):
    d=json.load(open(fn))
    for m in d['messages']:
        mf=m.get('message_file',{}).get('path')
        body=open(mf).read() if mf and os.path.exists(mf) else m.get('body_text','')
        subj=m.get('subject','')
        sm=re.match(r'(\d{1,2})/(\d{1,2})/(\d{4}) DAM Curtailment Schedule\s*(\S*)',subj)
        date=f"{sm.group(3)}-{int(sm.group(1)):02d}-{int(sm.group(2)):02d}" if sm else None
        metrics={}
        for k,v in re.findall(r'\| ([A-Za-z][^|]+?) \| ([\d.\-]+) \|',body):
            metrics[k.strip()]=float(v)
        hours=[]
        for he,hr,price,curt in re.findall(r'\| (\d{1,2}) \| ([\d:]+-[\d:]+) \| ([\d.\-]+) \| ([YN]) \|',body):
            hours.append({'hour_ending':int(he),'hour':hr,'price':float(price),'curtail':curt})
            hourly.append({'date':date,'hour_ending':int(he),'hour':hr,'price_usd_mwh':float(price),'curtail':curt})
        rows.append({'date':date,'subject':subj,'sent_at':m.get('message_sent_at',{}).get('user_local'),
          'from':m.get('from',{}).get('email'),'zone':'LZ_NORTH',
          'monthly_avg_price':metrics.get('Monthly average price'),
          'monthly_avg_price_curtailed':metrics.get('Monthly average price with curtailment'),
          'monthly_hours_curtailed':metrics.get('Monthly Hours curtailed'),
          'daily_avg_price':metrics.get('Daily average price'),
          'daily_avg_price_curtailed':metrics.get('Daily average price with curtailment'),
          'daily_hours_curtailed':metrics.get('Daily Hours curtailed'),
          'daily_saving_per_mw':metrics.get('Daily saving with curtailment per MW'),
          'hours_parsed':len(hours),'curtail_hours_list':[h['hour_ending'] for h in hours if h['curtail']=='Y'],
          'max_price':max([h['price'] for h in hours],default=None),
          'min_price':min([h['price'] for h in hours],default=None)})
rows.sort(key=lambda r:r['date'] or '')
hourly.sort(key=lambda r:(r['date'] or '',r['hour_ending']))
# dedupe by date keep latest sent
by={}
for r in rows: by[r['date']]=r
rows=sorted(by.values(),key=lambda r:r['date'])
json.dump({'generated':'2026-12-27','source':'Gmail DAM Curtailment Schedule (Sam authorized)','emails_found':943,'emails_parsed':520,'note':'Gmail quota terminal rate limit after 520 newest; older 423 pending next run','days':rows},open('private/dam-curtailment-daily.json','w'),indent=1)
with open('private/dam-curtailment-daily.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=[k for k in rows[0] if k!='curtail_hours_list']);w.writeheader()
    for r in rows: w.writerow({k:v for k,v in r.items() if k!='curtail_hours_list'})
with open('private/dam-curtailment-hourly.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(hourly[0]));w.writeheader();w.writerows(hourly)
print('days',len(rows),rows[0]['date'],rows[-1]['date'])
print('hourly',len(hourly))
print('senders',set(r['from'] for r in rows))
print('hours_parsed dist', {n:sum(1 for r in rows if r['hours_parsed']==n) for n in sorted(set(r['hours_parsed'] for r in rows))})
curt=[r for r in rows if (r['daily_hours_curtailed'] or 0)>0]
print('days with curtailment',len(curt),'total curt hours(sum daily)',sum(r['daily_hours_curtailed'] or 0 for r in rows))
print('max daily avg',max(rows,key=lambda r:r['daily_avg_price'] or 0))
print('max hourly price',max(hourly,key=lambda r:r['price_usd_mwh']))
import collections
print('by year',collections.Counter(r['date'][:4] for r in rows))
print('curt by year',collections.Counter(r['date'][:4] for r in curt))
print('saving per MW sum daily',round(sum(r['daily_saving_per_mw'] or 0 for r in rows),2))
