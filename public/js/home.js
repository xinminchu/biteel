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
  if(candidate)bits.push('候选日 '+candidate.date.slice(5)+'（超本月峰值概率 '+pct(candidate.probBeatMtd)+'，窗口 '
    +candidate.windowHoursEnding.map(function(h){return (h-1)+':00'}).join('/')+'）——按计划确认降载');
  else bits.push('未来 7 天无峰值候选日，不必为 12CP 降载');
  if(priceHot===true)bits.push('当前电价高于盈亏平衡线，降载候选');
  else if(priceHot===false)bits.push('电价在平衡线下，正常运行');
  judge.innerHTML='<b>今日判断：</b>'+bits.join('；')+'。'
   +'<small>细节与确认动作见<a href="/forecast">峰值预测</a>、<a href="/prices">电价与降载</a>、<a href="/ops">执行闭环</a>。概率是估计，阈值策略宁可多报、不可漏报。</small>';
 }

 fetch('/api/forecast').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var upcoming=d.days.filter(function(x){return x.date>=todayKey()});
  candidate=upcoming.filter(function(x){return (x.probBeatMtd||0)>=0.01})[0]||null;
  var today=upcoming[0];
  if(fcEl)fcEl.innerHTML='<div class="kpi"><div class="v">'+(today?pct(today.probBeatMtd):'—')+'</div>'
   +'<div class="k">今日超本月峰值概率</div></div>'
   +'<p class="card-note">'+(candidate
      ?'最近候选日 <b>'+candidate.date+'</b>，校正峰值 ≈ '+candidate.correctedPeakGw.toFixed(1)+' GW。'
      :'未来 7 天均低于 1% 报警阈值。')
   +(d.monthToDatePeak?' 本月至今峰值 '+d.monthToDatePeak.peakGw.toFixed(1)+' GW（'+d.monthToDatePeak.date.slice(5)+'）。':'')
   +'</p><a class="card-link" href="/forecast">看 7 天概率与候选窗口 →</a>';
 }).catch(function(){
  if(fcEl)fcEl.innerHTML='<p class="card-note">预测接口暂时拉取失败，请到<a href="/forecast">峰值预测</a>页看天气模型与官方 dashboard。</p>';
 }).then(function(){fcDone=true;maybeJudge()});

 fetch('/api/prices').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var be=TH*state.hashprice/(KW*24)*1000; // $/MWh
  var rt=d.rtLatest&&d.rtLatest.points&&d.rtLatest.points.LZ_NORTH;
  if(rt){
   priceHot=rt.price>=be;
   if(prEl)prEl.innerHTML='<div class="kpi"><div class="v">$'+rt.price.toFixed(2)+'/MWh</div>'
    +'<div class="k">实时价 LZ_NORTH（平衡线约 $'+be.toFixed(0)+'）</div></div>'
    +'<p class="card-note">'+(priceHot
       ?'<span class="risk hi">高于平衡线</span> 挖矿毛收入盖不住能量电费，是降载候选时段。'
       :'<span class="risk lo">低于平衡线</span> 不必为电价降载。')
    +'</p><a class="card-link" href="/prices">看今日/明日 24 小时日前价 →</a>';
  }else if(prEl)prEl.innerHTML='<p class="card-note">实时价暂缺，见<a href="/prices">电价与降载</a>页。</p>';
 }).catch(function(){
  if(prEl)prEl.innerHTML='<p class="card-note">电价接口暂时拉取失败，见<a href="/prices">电价与降载</a>页的官方链接与经验窗口。</p>';
 }).then(function(){prDone=true;maybeJudge()});
})();
