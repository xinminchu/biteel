// ---- Probabilistic peak forecast + ops confirmation loop + scenarios ----
(function(){
 var fcData=null, soundOn=false, demoMiss=false, alarmTimer=null;
 function $(id){return document.getElementById(id)}
 var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 var WD_ZH=['周日','周一','周二','周三','周四','周五','周六'];
 var WD_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 function dateParts(iso){var p=iso.split('-');return{y:+p[0],m:+p[1],d:+p[2]}}
 function weekday(iso){var p=dateParts(iso);var i=new Date(Date.UTC(p.y,p.m-1,p.d)).getUTCDay();return BT.t(WD_ZH[i],WD_EN[i])}
 function dateLabel(iso){var p=dateParts(iso);return BT.t(iso.slice(5),MON[p.m-1]+' '+p.d)}
 function dateLabelFull(iso){var p=dateParts(iso);return BT.t(iso+'（'+weekday(iso)+'）',weekday(iso)+', '+MON[p.m-1]+' '+p.d+', '+p.y)}
 // Ledger state values stay in Chinese in storage (logic compares them);
 // only the display layer is translated.
 function stateLabel(s){
  var m={'未确认':'Not confirmed','已确认降载':'Curtailment confirmed',
   '已确认不降载':'Confirmed: no curtailment','执行完成':'Done'};
  return m[s]?BT.t(s,m[s]):s;
 }
 function pct(p){return p===null||p===undefined?'—':(p*100<0.1&&p>0?'<0.1%':(p*100).toFixed(p*100<10?1:0)+'%')}
 function economics(){
  var depth=state.depth/100;
  var miss=state.tcrf*LOAD*depth; // one month CP at full load vs curtailed
  var marginC=Math.max(0,btValueCents()-state.energy);
  var falseCost=4*LOAD*depth*marginC/100; // 4h curtailment lost margin
  var q=state.success/100; // execution success probability
  // Action rule p > K/(qB): K = curtailment cost paid hit or miss,
  // B = avoidable transmission charge, q = execution success rate.
  return {miss:miss,falseCost:falseCost,q:q,breakeven:falseCost/Math.max(1e-9,q*miss),marginC:marginC};
 }
 function renderThreshold(){
  var e=economics();
  if(!$('threshold-note'))return;
  var ratio=Math.round(e.miss/Math.max(1,e.falseCost));
  $('threshold-note').innerHTML=BT.t(
   '<b>阈值策略（宁可多报，不可漏报）</b>：行动条件是 p &gt; K/(qB)——K 是每次降载都要付的成本（命中误报都付，4 小时毛利损失约 <b>'+fmt$(e.falseCost)+'</b>），B 是躲对可避免的输电费（费率 × 实际负荷 '+Math.round(LOAD).toLocaleString('en-US')+' kW × 降载深度，约 <b>'+fmt$(e.miss)+'</b>），q 是执行成功率（当前参数 '+Math.round(e.q*100)+'%）。代入得阈值约 <b>'+pct(e.breakeven)+'</b>，报警阈值据此设在 1%，不是 50%。旧说法「漏躲与误报比约 '+ratio+' : 1」是忽略 q 与命中也要付 K 的简化口径，只作量级参考。这里的 p 是「超过本月至今峰值」的近似概率；结算真正看的是最终峰值落在哪个窗口，两者关系见关于页方法一节。',
   '<b>Threshold policy (better to over-alert than to miss)</b>: act when p &gt; K/(qB) — K is the curtailment cost paid hit or miss (4 hours of lost margin, about <b>'+fmt$(e.falseCost)+'</b>), B is the transmission charge a clean bypass avoids (rate × actual load '+Math.round(LOAD).toLocaleString('en-US')+' kW × curtailment depth, about <b>'+fmt$(e.miss)+'</b>), and q is the execution success rate (currently '+Math.round(e.q*100)+'%). That gives a threshold of about <b>'+pct(e.breakeven)+'</b>, so the alert threshold sits at 1%, not 50%. The older “missed peak vs false alarm ≈ '+ratio+' : 1” line is a simplification that ignores q and the fact that K is paid even on a hit — use it only as an order of magnitude. Here p approximates the chance of beating the month-to-date peak; settlement actually depends on which window the final peak lands in — see the method section on the About page.');
 }
 function curveSvg(days,mtd){
  var pts=[];days.forEach(function(d){d.hourly.forEach(function(h){pts.push({x:pts.length,y:h.gw,lo:h.gw+0.85-1.65*d.sigmaGw,hi:h.gw+0.85+1.65*d.sigmaGw})})});
  if(!pts.length)return'';
  var W=920,H=220,pad=34;
  var ys=pts.map(function(p){return p.hi}).concat(pts.map(function(p){return p.lo}));
  if(mtd)ys.push(mtd.peakGw);
  var mn=Math.min.apply(null,ys)-2,mx=Math.max.apply(null,ys)+2;
  function X(i){return pad+i/(pts.length-1)*(W-pad-8)}
  function Y(v){return H-24-(v-mn)/(mx-mn)*(H-44)}
  var band='M'+pts.map(function(p,i){return X(i).toFixed(1)+' '+Y(p.hi).toFixed(1)}).join(' L')
    +' L'+pts.slice().reverse().map(function(p,i){return X(pts.length-1-i).toFixed(1)+' '+Y(p.lo).toFixed(1)}).join(' L')+' Z';
  var line='M'+pts.map(function(p,i){return X(i).toFixed(1)+' '+Y(p.y+0.85).toFixed(1)}).join(' L');
  var mtdLine=mtd?'<line x1="'+pad+'" x2="'+(W-8)+'" y1="'+Y(mtd.peakGw)+'" y2="'+Y(mtd.peakGw)+'" stroke="#c0392b" stroke-dasharray="5 4" stroke-width="1.5"/><text x="'+(pad+4)+'" y="'+(Y(mtd.peakGw)-5)+'" font-size="12" fill="#c0392b">'
   +BT.t('本月至今峰值 '+mtd.peakGw.toFixed(1)+' GW（'+dateLabel(mtd.date)+'）',
         'Month-to-date peak '+mtd.peakGw.toFixed(1)+' GW ('+dateLabel(mtd.date)+')')+'</text>':'';
  var labels=days.map(function(d,i){return '<text x="'+X(i*24+12)+'" y="'+(H-6)+'" font-size="11" fill="#666" text-anchor="middle">'+dateLabel(d.date)+'</text>'}).join('');
  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="'
   +BT.t('7天负荷预测曲线与概率带','7-day load forecast curve with probability band')+'">'
   +'<path d="'+band+'" fill="#dcefe3"/><path d="'+line+'" fill="none" stroke="#1a7f4b" stroke-width="2"/>'+mtdLine+labels
   +'<text x="'+pad+'" y="14" font-size="12" fill="#555">'
   +BT.t('校正预测负荷（GW），阴影为约 90% 概率带','Bias-corrected forecast load (GW); shading is the ~90% probability band')
   +'</text></svg>';
 }
 // The API returns source/calibration note in English. Translate the known
 // strings for Chinese mode; pass anything new through unchanged.
 var SRC_ZH={'ERCOT public MIS: Seven-Day Load Forecast NP3-560-CD (12311); Actual System Load NP6-345-CD (13101)':
  'ERCOT 公开 MIS：七日负荷预测 NP3-560-CD（12311）；实际系统负荷 NP6-345-CD（13101）'};
 var NOTE_ZH={'Hourly-average load; the 12CP settlement interval is 30 minutes, so the true CP peak is slightly above the hourly peak. Treat probabilities as estimates.':
  '小时平均负荷；12CP 结算区间为 30 分钟，真实 CP 峰值略高于小时峰值。概率仅为估计值。'};
 function renderProb(d){
  fcData=d;
  var e=economics();
  var html=curveSvg(d.days,d.monthToDatePeak);
  html+=d.days.map(function(day){
   var p=day.probBeatMtd;
   var lvl=p===null?'lo':(p>=0.2?'hi':(p>=e.breakeven?'mid':'lo'));
   var tag=p===null?BT.t('新月份重置','New month — reset')
    :(p>=e.breakeven?BT.t('候选日：降载','Candidate day: curtail'):BT.t('不降载','No curtailment'));
   var w=p===null?0:Math.max(2,Math.min(100,p*100));
   var win=day.windowHoursEnding.map(function(h){return (h-1)+':00'}).join('/');
   return '<div class="prob-row"><span><b>'+dateLabel(day.date)+'</b></span>'
    +'<div class="bar-track"><div class="bar-fill'+(lvl==='hi'?' neg':'')+'" style="width:'+w+'%"></div></div>'
    +'<span>'+BT.t('超本月峰值 '+pct(p),'Beat MTD '+pct(p))+'</span></div>'
    +'<div style="font-size:12px;color:#555;margin:0 0 6px 94px">'
    +BT.t('校正峰值 ≈ '+day.correctedPeakGw.toFixed(1)+' GW（官方 '+day.forecastPeakGw.toFixed(1)+'），峰值约 '+(day.peakHourEnding-1)+':00–'+day.peakHourEnding+':00，候选窗口 '+win+' ',
          'Corrected peak ≈ '+day.correctedPeakGw.toFixed(1)+' GW (official '+day.forecastPeakGw.toFixed(1)+'), peaking around '+(day.peakHourEnding-1)+':00–'+day.peakHourEnding+':00; candidate window '+win+' ')
    +'<span class="risk '+lvl+'">'+tag+'</span></div>';
  }).join('');
  html+='<p class="note">'+BT.t(
   '预测发布：'+d.forecastIssued+'；来源：'+(SRC_ZH[d.source]||d.source)+'。'+(NOTE_ZH[d.calibration.note]||d.calibration.note),
   'Forecast issued: '+d.forecastIssued+'; source: '+d.source+'. '+d.calibration.note)+'</p>';
  if($('prob'))$('prob').innerHTML=html;
  var maxP=Math.max.apply(null,d.days.map(function(x){return x.probBeatMtd||0}));
  var slider=$('sc-p');if(slider){slider.value=Math.round(maxP*100);renderScenario();}
  renderOps();renderExec();
 }
 function renderScenario(){
  if(!$('sc-p')||!$('scenario'))return;
  var p=+$('sc-p').value/100;$('sc-p-v').textContent=pct(p);
  var e=economics(),depth=state.depth/100;
  var rows=[
   [BT.t('不躲','Do not curtail'),p*e.miss],
   [BT.t('部分降载（深度 50%，4h）','Partial curtailment (50% depth, 4h)'),e.falseCost*0.5/depth+p*e.miss*(1-e.q*0.5/depth)],
   [BT.t('全降载（深度 '+state.depth+'%，4h）','Full curtailment ('+state.depth+'% depth, 4h)'),e.falseCost+p*e.miss*(1-e.q)]
  ];
  var best=Math.min.apply(null,rows.map(function(r){return r[1]}));
  $('scenario').innerHTML='<table><thead><tr><th>'+BT.t('动作','Action')+'</th><th>'
   +BT.t('期望成本（今日）','Expected cost (today)')+'</th></tr></thead><tbody>'
   +rows.map(function(r){return '<tr class="'+(r[1]===best?'best':'')+'"><td>'+r[0]+(r[1]===best?BT.t(' ← 期望最优',' ← lowest expected cost'):'')+'</td><td>'+fmt$(r[1])+'</td></tr>'}).join('')
   +'</tbody></table><p class="note">'
   +BT.t('口径：K（每次降载成本）'+fmt$(e.falseCost)+'，B（可避免输电费）'+fmt$(e.miss)+'，q（执行成功率）'+Math.round(e.q*100)+'%。行动条件 p &gt; K/(qB) ≈ '+pct(e.breakeven)+'；期望成本 = K + p×B×(1−q)。',
         'Basis: K (cost per curtailment) '+fmt$(e.falseCost)+', B (avoidable transmission charge) '+fmt$(e.miss)+', q (execution success rate) '+Math.round(e.q*100)+'%. Act when p &gt; K/(qB) ≈ '+pct(e.breakeven)+'; expected cost = K + p×B×(1−q).')
   +'</p>';
 }
 // ---- Ops confirmation state machine (local ledger) ----
 function todayKey(){var d=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Chicago'}));
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function ledger(){try{return JSON.parse(localStorage.getItem('biteel-ops-ledger')||'[]')}catch(e){return[]}}
 function saveLedger(l){localStorage.setItem('biteel-ops-ledger',JSON.stringify(l))}
 function todayEntry(){var l=ledger(),k=todayKey();return l.filter(function(x){return x.date===k})[0]}
 function setState(s,note){
  var l=ledger(),k=todayKey(),e=l.filter(function(x){return x.date===k})[0];
  if(!e){e={date:k,history:[]};l.push(e)}
  e.state=s;e.history.push({ts:new Date().toISOString(),state:s,note:note||''});
  saveLedger(l);demoMiss=false;renderOps();
 }
 function candidate(){
  if(!fcData)return null;
  var e=economics();
  var upcoming=fcData.days.filter(function(d){return d.date>=todayKey()});
  var hit=upcoming.filter(function(d){return (d.probBeatMtd||0)>=e.breakeven&&!btWindowPassed(d)})[0];
  return hit||null;
 }
 function beep(){
  if(!soundOn)return;
  try{var ctx=new (window.AudioContext||window.webkitAudioContext)();
   [0,0.35,0.7].forEach(function(t){var o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.value=880;o.connect(g);g.connect(ctx.destination);
    g.gain.setValueAtTime(0.25,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+t+0.3);
    o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+0.32);});}catch(e){}
  if(navigator.vibrate)navigator.vibrate([300,150,300]);
  if(window.Notification&&Notification.permission==='granted')
   new Notification(BT.t('Biteel 降载确认未完成','Biteel: curtailment confirmation pending'),
    {body:BT.t('候选日降载尚未确认，请立即确认；未确认只升级通知，不自动关机。',
               'Curtailment for this candidate day is still unconfirmed. Confirm now; unconfirmed means escalation only, never an automatic shutdown.')});
 }
 function renderOps(){
  if(!$('ops-status'))return;
  var c=candidate(),e=todayEntry(),st=e?e.state:'未确认';
  var html='';
  if(!fcData)html=BT.t('等待预测数据…','Waiting for forecast data…');
  else if(c){
   var win=c.windowHoursEnding.map(function(h){return (h-1)+':00–'+h+':00'});
   html=BT.t('<b>候选日：'+dateLabelFull(c.date)+'</b>，超本月峰值概率 '+pct(c.probBeatMtd)+'，候选窗口 '+win.join('、')+'。今日状态：<b>'+stateLabel(st)+'</b>。确认截止：窗口前 2 小时；未确认将升级报警，窗口前 30 分钟仍未确认则二级升级通知值班负责人，并按已签署的预授权 SOP 处置——不无人确认强制关机。',
    '<b>Candidate day: '+dateLabelFull(c.date)+'</b> — '+pct(c.probBeatMtd)+' chance of beating the month-to-date peak; candidate window '+win.join(', ')+'. Today\'s status: <b>'+stateLabel(st)+'</b>. Confirm by 2 hours before the window; if unconfirmed, an escalation alert fires, and at 30 minutes before the window it escalates to the duty lead and follows the signed pre-authorized SOP — never an unconfirmed forced shutdown.');
  }
  else html=BT.t('未来 7 天无候选日（概率均低于阈值）。今日状态：<b>'+stateLabel(st)+'</b>。正常运行，明日 07:00 重新判定。',
   'No candidate day in the next 7 days (all probabilities below threshold). Today\'s status: <b>'+stateLabel(st)+'</b>. Run normally; reassess tomorrow at 07:00.');
  $('ops-status').innerHTML=html;
  var alarm=$('ops-alarm');
  var needAlarm=demoMiss||(c&&st==='未确认'&&c.date===todayKey());
  if(needAlarm){alarm.style.display='block';alarm.className='ops-flash';
   alarm.textContent=BT.t('⚠ 降载确认未完成'+(demoMiss?'（演练）':'')+'：请运维立即确认。真实部署中此状态触发闹铃/短信/电话升级，T−30min 二级升级并按预授权 SOP 处置，不自动关机。',
    '⚠ Curtailment confirmation pending'+(demoMiss?' (drill)':'')+': operations, please confirm now. In a live deployment this state triggers alarm/SMS/call escalation; at T−30 min it escalates to the duty lead and follows the pre-authorized SOP, with no automatic shutdown.');
   if(!alarmTimer)alarmTimer=setInterval(beep,60000);beep();
  }else{alarm.style.display='none';alarm.className='';
   if(alarmTimer){clearInterval(alarmTimer);alarmTimer=null}}
  var l=ledger().slice(-7).reverse();
  $('ops-ledger').innerHTML=l.length?l.map(function(x){
   return '<div style="padding:5px 0;border-bottom:1px solid #f0f0ea"><b>'+x.date+'</b> '+weekday(x.date)+' '+stateLabel(x.state)
    +' <span style="color:#888">'+x.history.map(function(h){return stateLabel(h.state)+' '+h.ts.slice(11,16)}).join(' → ')+'</span></div>'}).join('')
   :'<span style="color:#888">'+BT.t('暂无记录。确认后在此留痕，次日与实际峰值对账复盘（躲对/误报/漏躲）。',
    'No records yet. Confirmations are logged here and reconciled against the actual peak the next day (caught / false alarm / missed peak).')+'</span>';
 }
 if($('ops-confirm-curtail'))$('ops-confirm-curtail').onclick=function(){setState('已确认降载')};
 if($('ops-confirm-run'))$('ops-confirm-run').onclick=function(){setState('已确认不降载')};
 if($('ops-done'))$('ops-done').onclick=function(){setState('执行完成')};
 if($('ops-demo'))$('ops-demo').onclick=function(){demoMiss=true;renderOps()};
 if($('ops-sound'))$('ops-sound').onclick=function(){soundOn=true;
  if(window.Notification&&Notification.permission==='default')Notification.requestPermission();
  $('ops-sound').textContent=BT.t('声音报警已开启','Sound alarm on');beep();};
 if($('ops-export'))$('ops-export').onclick=function(){
  var blob=new Blob([JSON.stringify(ledger(),null,1)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='biteel-ops-ledger.json';a.click();};

 // ---- Actual execution records (user-entered, this device) ----
 function execRecords(){try{return JSON.parse(localStorage.getItem('biteel-exec-records')||'[]')}catch(e){return[]}}
 function saveExecRecords(r){localStorage.setItem('biteel-exec-records',JSON.stringify(r))}
 function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function renderExec(){
  if(!$('exec-list'))return;
  var r=execRecords().slice().sort(function(a,b){return b.date<a.date?-1:1}).slice(0,10);
  $('exec-list').innerHTML=r.length?r.map(function(x){
   var what=x.curtailed?BT.t('已限电','Curtailed')+' · '+esc(x.type)+' '+esc(x.start)+'–'+esc(x.end)
                        :BT.t('未限电（知情）','No curtailment (informed)');
   return '<div style="padding:5px 0;border-bottom:1px solid #f0f0ea"><b>'+esc(x.date)+'</b> '+weekday(x.date)+' '+what
    +' <span style="color:#888">'+BT.t('确认人 ','by ')+esc(x.who)+'</span></div>'}).join('')
   :'<span style="color:#888">'+BT.t('暂无实际执行记录。今天动没动手，记一笔。',
    'No execution records yet. Log what actually happened today.')+'</span>';
  // Candidate-day reminder: a forecast candidate day at or before today
  // with no record for that date = possible missed peak. Say so loudly.
  var rem=$('exec-reminder');if(!rem)return;
  var missing=[];
  if(fcData){var e=economics(),have={};
   execRecords().forEach(function(x){have[x.date]=1});
   missing=fcData.days.filter(function(d){return d.date<=todayKey()
    &&(d.probBeatMtd||0)>=e.breakeven&&!have[d.date]})
    .map(function(d){return dateLabelFull(d.date)});}
  if(missing.length){rem.style.display='block';
   rem.textContent=BT.t('⚠ 候选日尚无实际执行记录：'+missing.join('、')+'。请立即补记——是漏躲还是漏记，今天说清。',
    '⚠ Candidate day(s) with no execution record: '+missing.join(', ')+'. Log it now — missed peak or missing log, settle it today.');}
  else rem.style.display='none';
 }
 function syncExecForm(){
  var yes=$('exec-curtailed')&&$('exec-curtailed').value==='yes';
  ['exec-type','exec-start','exec-end'].forEach(function(id){if($(id))$(id).disabled=!yes});
 }
 if($('exec-date')){
  $('exec-date').value=todayKey();syncExecForm();renderExec();
  $('exec-curtailed').onchange=syncExecForm;
  $('exec-save').onclick=function(){
   var date=$('exec-date').value,yes=$('exec-curtailed').value==='yes',
       who=$('exec-who').value.trim(),msg=$('exec-msg');
   function fail(zh,en){msg.style.color='#a93226';msg.textContent=BT.t(zh,en)}
   if(!date)return fail('请填日期。','Please pick a date.');
   if(!who)return fail('请填确认人——没有确认人的记录不算确认。','Please name who confirms this — an unnamed record is not a confirmation.');
   var rec={date:date,curtailed:yes,type:yes?$('exec-type').value:'',
    start:yes?$('exec-start').value:'',end:yes?$('exec-end').value:'',
    who:who,ts:new Date().toISOString()};
   if(yes&&(!rec.start||!rec.end||rec.end<=rec.start))
    return fail('限电时段要填完整，且结束晚于开始。','Fill in the curtailment window, with end after start.');
   var r=execRecords().filter(function(x){return !(x.date===date&&x.type===rec.type)});
   r.push(rec);saveExecRecords(r);renderExec();
   msg.style.color='#1a7f4b';
   msg.textContent=BT.t('已记录：'+date+' '+(yes?'已限电 '+rec.type+' '+rec.start+'–'+rec.end:'未限电')+'，确认人 '+who+'。',
    'Recorded: '+date+' '+(yes?'curtailed ('+rec.type+' '+rec.start+'–'+rec.end+')':'no curtailment')+', confirmed by '+who+'.');
  };
  $('exec-export').onclick=function(){
   var blob=new Blob([JSON.stringify(execRecords(),null,1)],{type:'application/json'});
   var a=document.createElement('a');a.href=URL.createObjectURL(blob);
   a.download='biteel-exec-records.json';a.click();};
 }
 if($('sc-p'))$('sc-p').oninput=renderScenario;
 renderThreshold();renderScenario();renderOps();
 fetch(btApi('/api/forecast'))
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(renderProb)
  .catch(function(){if($('prob'))$('prob').innerHTML='<p style="font-size:13px;color:#a93226">'
   +BT.t('ERCOT 预测接口拉取失败。请看下方天气模型与 ERCOT 官方 dashboard 手动判断；候选日宁可多躲。',
         'Failed to load the ERCOT forecast. Use the weather model below and ERCOT\'s official dashboard to judge manually; when in doubt, curtail on candidate days.')
   +'</p>'});
})();
