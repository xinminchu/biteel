// Home "today" summary: pulls the same public APIs as the detail pages
// and reduces them to one judgement line + two status cards.
(function(){
 function pct(p){return p===null||p===undefined?'—':(p*100<0.1&&p>0?'<0.1%':(p*100).toFixed(p*100<10?1:0)+'%')}
 function todayKey(){
  var d=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Chicago'}));
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 }
 var judge=document.getElementById('today-judge');
 var fcEl=document.getElementById('today-forecast');
 var prEl=document.getElementById('today-price');
 var fcDone=false, prDone=false, candidate=null, priceHot=null;

 function maybeJudge(){
  if(!fcDone||!prDone||!judge)return;
  var bits=[];
  if(candidate)bits.push(BT.t('候选日 ','Candidate day ')+candidate.date.slice(5)+BT.t('（超本月峰值概率 ',' (chance of beating this month’s peak: ')+pct(candidate.probBeatMtd)+BT.t('，窗口 ',', window ')
    +candidate.windowHoursEnding.map(function(h){return (h-1)+':00'}).join('/')+BT.t('）——按计划确认降载',') — confirm curtailment as planned'));
  else bits.push(BT.t('未来 7 天无峰值候选日，不必为 12CP 降载','No peak candidate day in the next 7 days; no need to curtail for 12CP'));
  if(priceHot===true)bits.push(BT.t('当前电价高于盈亏平衡线，降载候选','the power price is above the break-even line — a curtailment candidate'));
  else if(priceHot===false)bits.push(BT.t('电价在平衡线下，正常运行','the price is below the break-even line; run as normal'));
  judge.innerHTML=BT.t('<b>今日判断：</b>','<b>Today’s call:</b> ')+bits.join(BT.t('；','; '))+BT.t('。','.')
   +BT.t('<small>细节与确认动作见<a href="/forecast">峰值预测</a>、<a href="/prices">电价与降载</a>、<a href="/ops">执行确认</a>。概率是估计，阈值策略宁可多报、不可漏报。</small>','<small>Details and confirmation steps: <a href="/forecast">Peak forecast</a>, <a href="/prices">Prices &amp; curtailment</a>, <a href="/ops">Ops Confirmation</a>. Probabilities are estimates; the threshold is set to over-report rather than miss.</small>');
 }

 fetch(btApi('/api/forecast')).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var upcoming=d.days.filter(function(x){return x.date>=todayKey()});
  candidate=upcoming.filter(function(x){return (x.probBeatMtd||0)>=0.01&&!btWindowPassed(x)})[0]||null;
  var today=upcoming[0];
  if(fcEl)fcEl.innerHTML='<div class="kpi"><div class="v">'+(today?pct(today.probBeatMtd):'—')+'</div>'
   +'<div class="k">'+BT.t('今日超本月峰值概率','Chance today beats this month’s peak')+'</div></div>'
   +'<p class="card-note">'+(candidate
      ?BT.t('最近候选日 <b>','Nearest candidate day <b>')+candidate.date+BT.t('</b>，校正峰值 ≈ ','</b>, corrected peak ≈ ')+candidate.correctedPeakGw.toFixed(1)+' GW'+BT.t('。','.')
      :BT.t('未来 7 天均低于 1% 报警阈值。','All of the next 7 days sit below the 1% alert threshold.'))
   +(d.monthToDatePeak?BT.t(' 本月至今峰值 ',' Month-to-date peak: ')+d.monthToDatePeak.peakGw.toFixed(1)+' GW'+BT.t('（',' (')+d.monthToDatePeak.date.slice(5)+BT.t('）。',').'):'')
   +'</p><a class="card-link" href="/forecast">'+BT.t('看 7 天概率与候选窗口 →','See 7-day probabilities and candidate windows →')+'</a>';
 }).catch(function(){
  if(fcEl)fcEl.innerHTML=BT.t('<p class="card-note">预测接口暂时拉取失败，请到<a href="/forecast">峰值预测</a>页看天气模型与官方 dashboard。</p>','<p class="card-note">The forecast feed failed to load for now. See the weather model and official dashboard on the <a href="/forecast">Peak forecast</a> page.</p>');
 }).then(function(){fcDone=true;maybeJudge()});

 fetch(btApi('/api/prices')).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var be=btValueCents()*10; // $/MWh
  var zone=(d.zone&&d.rtLatest&&d.rtLatest.points[d.zone])?d.zone:BT_ZONE.id;
  var rt=d.rtLatest&&d.rtLatest.points&&d.rtLatest.points[zone];
  if(rt){
   priceHot=rt.price>=be;
   if(prEl)prEl.innerHTML='<div class="kpi"><div class="v">$'+rt.price.toFixed(2)+'/MWh</div>'
    +'<div class="k">'+BT.t('实时价 '+zone+'（平衡线约 $','Real-time price, '+zone+' (break-even ≈ $')+be.toFixed(0)+BT.t('）',')')+'</div></div>'
    +'<p class="card-note">'+(priceHot
       ?BT.t('<span class="risk hi">高于平衡线</span> 挖矿毛收入盖不住能量电费，是降载候选时段。','<span class="risk hi">Above break-even</span> Mining gross revenue does not cover the energy cost; this is a curtailment-candidate period.')
       :BT.t('<span class="risk lo">低于平衡线</span> 不必为电价降载。','<span class="risk lo">Below break-even</span> No need to curtail for price.'))
    +'</p><a class="card-link" href="/prices">'+BT.t('看今日/明日 24 小时日前价 →','See today’s and tomorrow’s 24-hour day-ahead prices →')+'</a>';
  }else if(prEl)prEl.innerHTML=BT.t('<p class="card-note">实时价暂缺，见<a href="/prices">电价与降载</a>页。</p>','<p class="card-note">Real-time price is unavailable for now; see the <a href="/prices">Prices &amp; curtailment</a> page.</p>');
 }).catch(function(){
  if(prEl)prEl.innerHTML=BT.t('<p class="card-note">电价接口暂时拉取失败，见<a href="/prices">电价与降载</a>页的官方链接与经验窗口。</p>','<p class="card-note">The price feed failed to load for now. See the official links and rule-of-thumb windows on the <a href="/prices">Prices &amp; curtailment</a> page.</p>');
 }).then(function(){prDone=true;maybeJudge()});
})();
