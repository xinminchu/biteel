// Decision simulator UI. Requires core.js. Every element is optional so
// other pages (home verdict, roles split) can reuse render() partially.
function render(){
 var res=STRATS.map(calc);
 var best=res.reduce(function(a,b){return b.net>a.net?b:a});
 var a=res[0];
 var revPerKwh=btValueCents(); // cents
 var curtCost=best.hours*LOAD*(state.depth/100)*Math.max(0,revPerKwh-state.energy)/100;
 var verdict=document.getElementById('verdict');
 if(verdict)verdict.innerHTML=
  BT.t('政策结论：全负荷运行一年多花约 ','Policy bottom line: full-load operation costs about ')+fmt$(best.net-a.net)+BT.t('；系统性躲峰的限电成本约 ',' a year more; systematic peak avoidance curtailment costs about ')+fmt$(curtCost)+BT.t('，是可避免损失的零头。',' — a small fraction of the avoidable loss.')+
  '<small>'+BT.t('全负荷运行输电费 ','Under full-load operation, transmission charges run ')+fmt$(a.trans)+BT.t('/年（约 ','/year (about ')+(a.trans/(LOAD*8760)*100).toFixed(2)+BT.t('¢/kWh）；最优政策「','¢/kWh); the best policy, “')+best.name+BT.t('」uptime ','”, keeps uptime at ')+(best.uptime*100).toFixed(1)+BT.t('%。谈判底线：输电费转嫁每多 0.1¢/kWh ≈ 一年多付 ','%. Negotiation floor: every extra 0.1¢/kWh of transmission pass-through ≈ ')+fmt$(LOAD*8760*0.001)+BT.t('，超过躲峰净收益的转嫁条款不应接受。',' more per year — do not accept a pass-through clause larger than the net gain from peak avoidance.')+'</small>';
 var sel=res[selected];
 var kpis=document.getElementById('kpis');
 if(kpis)kpis.innerHTML=
  [[BT.t('选中政策净收益','Selected policy, net return'),fmt$(sel.net)],[BT.t('毛收入','Gross revenue'),fmt$(sel.gross)],[BT.t('能量电费','Energy cost'),fmt$(sel.energyCost)],[BT.t('输电费','Transmission charges'),fmt$(sel.trans)]]
  .map(function(x){return '<div class="kpi"><div class="v">'+x[1]+'</div><div class="k">'+x[0]+BT.t(' / 年',' / year')+'</div></div>'}).join('');
 var tbl=document.querySelector('#tbl tbody');
 if(tbl)tbl.innerHTML=res.map(function(r){
  return '<tr class="'+(r===best?'best':'')+'"><td>'+r.name+'</td><td>'+fmt$(r.net)+'</td><td>'+fmt$(r.trans)+'</td><td>'+(r.uptime*100).toFixed(1)+'%</td></tr>'}).join('');
 var bars=document.getElementById('bars');
 if(bars){
  var max=Math.max.apply(null,res.map(function(r){return Math.abs(r.net)}))||1;
  bars.innerHTML=res.map(function(r){
   var w=Math.max(2,Math.abs(r.net)/max*100);
   return '<div class="bar-row"><span>'+r.name+'</span><div class="bar-track"><div class="bar-fill'+(r.net<0?' neg':'')+'" style="width:'+w+'%"></div></div><span>'+fmt$(r.net)+'</span></div>'}).join('');
 }
 var defs=document.getElementById('policy-defs');
 if(defs)defs.innerHTML=STRATS.map(function(st){return '<li><b>'+st.name+'</b> — '+st.def+'</li>'}).join('');
 renderToday();
 var presets=document.getElementById('presets');
 if(presets){
  presets.innerHTML=STRATS.map(function(s,i){
   return '<button data-i="'+i+'" class="'+(i===selected?'on':'')+'">'+s.name+'</button>'}).join('');
  presets.querySelectorAll('button').forEach(function(b){b.onclick=function(){selected=+b.dataset.i;render()}});
 }
 var split=document.getElementById('split');
 if(split){
  var site=sel.net*state.share/100, bit=sel.net-site;
  split.textContent=BT.t('按净收益分成假设：场地方 ','Assuming the revenue share is split on net returns: site host ')+state.share+'% ≈ '+fmt$(site)+BT.t('/年，矿机方 ≈ ','/year, miner side ≈ ')+fmt$(bit)+BT.t('/年。注意：若输电费由场地方单担、分成按毛收入算，激励完全不同——躲峰省下的钱归谁，必须在合同里写清（见方法与报告）。','/year. Note: if the site host alone bears transmission charges while the share is calculated on gross revenue, the incentives flip entirely — who keeps the money saved by peak avoidance must be spelled out in the contract (see Methods & reports).');
 }
}

// ---- Layer 1: today's choice (daily call, not a policy) ----
var todayForecast=null;
function renderToday(){
 var el=document.getElementById('today-choice'); if(!el)return;
 if(!todayForecast){return}
 var days=todayForecast.days||[];
 // Time-aware: if today's candidate window has already ended, the
 // recommendation moves to the next day whose window is still ahead.
 var day=btNextActionDay(days);
 var todayPassed=days.some(function(d){return d.date===btNowCT().date&&btWindowPassed(d)});
 if(!day){el.innerHTML='<p class="card-note">'+BT.t('未来窗口概率暂无数据，请看峰值页手动判断。','No probability data for upcoming windows; judge manually on the Peak page.')+'</p>';return}
 var p=(day.probBeatMtd===null?0:day.probBeatMtd);
 var depth=state.depth/100;
 var miss=state.tcrf*LOAD*depth; // one month of transmission share at stake
 var revPerKwh=btValueCents();
 var winH=Math.max(1,(day.windowHoursEnding||[]).length||4);
 var falseCost=LOAD*depth*winH*Math.max(0,revPerKwh-state.energy)/100;
 var q=state.success/100; var thresh=falseCost/Math.max(1e-9,q*miss); // p > K/(qB)
 var act=p>=thresh;
 var winH2=day.windowHoursEnding||[];
 var win=winH2.map(function(h){return (h-1)+':00–'+h+':00'}).join(BT.t('、',', '));
 var winSpan=winH2.length?(Math.min.apply(null,winH2)-1)+':00–'+Math.max.apply(null,winH2)+':00':'—';
 var rel=btDayRelLabel(day.date);
 var whenZh=day.date.slice(5).replace('-','月')+'日'+(rel?'（'+rel+'）':'')+' '+winSpan;
 var whenEn=day.date+(rel?' ('+rel+')':'')+' '+winSpan;
 el.innerHTML='<p class="today-call">'
  +(act?BT.t('建议动作：'+whenZh+' 降载','Recommended action: curtail '+whenEn)
       :BT.t('建议动作：'+whenZh+' 正常运行','Recommended action: run normally '+whenEn))
  +'</p>'
  +(todayPassed&&day.date!==btNowCT().date
    ?'<p class="card-note">'+BT.t('今日候选窗口已过，以下概率与成本对应下一个未过窗口的候选日。','Today’s candidate window has already passed; the probability and costs below are for the next candidate day whose window is still ahead.')+'</p>':'')
  +'<div class="today-grid2">'
  +[[BT.t('超本月峰值概率','Chance of beating month-to-date peak'),(p*100).toFixed(1)+'%'],
    [BT.t('行动阈值','Action threshold'),(thresh*100).toFixed(1)+'%'],
    [BT.t('漏躲一个月峰值（按当前场地设置计算）','Missing one monthly peak (from your site setup)'),fmt$(miss)],
    [BT.t('误报降载成本（按当前场地设置计算）','False-alarm curtailment cost (from your site setup)'),fmt$(falseCost)]]
   .map(function(x){return '<div class="kpi"><div class="v">'+x[1]+'</div><div class="k">'+x[0]+'</div></div>'}).join('')
  +'</div><p class="card-note">'
  +BT.t('当前区域 '+btRegionLabel(BT_REGION)+'；候选日 '+day.date+'，校正预测峰值约 '+day.correctedPeakGw.toFixed(1)+' GW，候选窗口 '+(win||'—')+'。行动条件 p &gt; K/(qB)：K 是每次降载成本，B 是可避免输电费（按当前场地设置计算，实际负荷 '+Math.round(LOAD).toLocaleString('en-US')+' kW 计），q 是执行成功率；「约 '+Math.round(miss/Math.max(1,falseCost))+':1」只是忽略 q 的简化量级。概率是「超本月至今峰值」的近似，结算看最终峰值窗口。改顶部「场地设置」或下方参数，本卡数字随之更新。执行确认走「执行」页。',
        'Current region '+btRegionLabel(BT_REGION)+'; candidate day '+day.date+', corrected forecast peak about '+day.correctedPeakGw.toFixed(1)+' GW, candidate window '+(win||'—')+'. Act when p &gt; K/(qB): K is the cost per curtailment, B the avoidable transmission charge (computed from your site setup, actual load '+Math.round(LOAD).toLocaleString('en-US')+' kW), q the execution success rate; “about '+Math.round(miss/Math.max(1,falseCost))+':1” is only the simplified ratio ignoring q. The probability approximates beating the month-to-date peak; settlement depends on the final peak window. Change Site setup at the top or the parameters below and these figures update. Confirm execution on the Ops page.')
  +'</p>';
}

(function(){
 var tc=document.getElementById('today-choice');
 if(tc)fetch(btApi('/api/forecast')).then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(d){todayForecast=d;renderToday()})
  .catch(function(){tc.innerHTML='<p class="card-note">'+BT.t('今日概率拉取失败，请看峰值页手动判断；候选日宁可多躲。','Failed to load today\'s probability; judge manually on the Peak page and err toward curtailing on candidate days.')+'</p>'});
 var c=document.getElementById('controls');
 if(c)P.forEach(function(p){
  var d=document.createElement('div');d.className='ctl';
  d.innerHTML='<label><span>'+p.label+'</span><b id="v-'+p.id+'">'+p.fmt(p.val)+'</b></label><input type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+p.val+'" aria-label="'+p.label+'">';
  d.querySelector('input').oninput=function(e){state[p.id]=+e.target.value;document.getElementById('v-'+p.id).textContent=p.fmt(state[p.id]);render()};
  c.appendChild(d);
 });
 render();
})();
