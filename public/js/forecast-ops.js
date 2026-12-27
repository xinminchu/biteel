// ---- Probabilistic peak forecast + ops confirmation loop + scenarios ----
(function(){
 var fcData=null, soundOn=false, demoMiss=false, alarmTimer=null;
 function $(id){return document.getElementById(id)}
 function pct(p){return p===null||p===undefined?'—':(p*100<0.1&&p>0?'<0.1%':(p*100).toFixed(p*100<10?1:0)+'%')}
 function economics(){
  var depth=state.depth/100;
  var miss=state.tcrf*LOAD*depth; // one month CP at full load vs curtailed
  var marginC=Math.max(0,TH*state.hashprice/(KW*24)*100-state.energy);
  var falseCost=4*LOAD*depth*marginC/100; // 4h curtailment lost margin
  return {miss:miss,falseCost:falseCost,breakeven:falseCost/(falseCost+miss),marginC:marginC};
 }
 function renderThreshold(){
  var e=economics();
  if(!$('threshold-note'))return;
  $('threshold-note').innerHTML='<b>阈值策略（宁可多报，不可漏报）</b>：漏躲一个月峰值的损失约 <b>'+fmt$(e.miss)+'</b>（输电费率 × 全场负荷 × 降载深度）；误报一次限电 4 小时的毛利损失约 <b>'+fmt$(e.falseCost)+'</b>。两者比约 '+Math.round(e.miss/Math.max(1,e.falseCost))+' : 1，所以只要成为本月峰值的概率超过约 <b>'+pct(e.breakeven)+'</b>，期望上就值得降载。报警阈值据此设在 1%（留安全边际），不是 50%。';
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
  var mtdLine=mtd?'<line x1="'+pad+'" x2="'+(W-8)+'" y1="'+Y(mtd.peakGw)+'" y2="'+Y(mtd.peakGw)+'" stroke="#c0392b" stroke-dasharray="5 4" stroke-width="1.5"/><text x="'+(pad+4)+'" y="'+(Y(mtd.peakGw)-5)+'" font-size="12" fill="#c0392b">本月至今峰值 '+mtd.peakGw.toFixed(1)+' GW（'+mtd.date.slice(5)+'）</text>':'';
  var labels=days.map(function(d,i){return '<text x="'+X(i*24+12)+'" y="'+(H-6)+'" font-size="11" fill="#666" text-anchor="middle">'+d.date.slice(5)+'</text>'}).join('');
  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="7天负荷预测曲线与概率带">'
   +'<path d="'+band+'" fill="#dcefe3"/><path d="'+line+'" fill="none" stroke="#1a7f4b" stroke-width="2"/>'+mtdLine+labels
   +'<text x="'+pad+'" y="14" font-size="12" fill="#555">校正预测负荷（GW），阴影为约 90% 概率带</text></svg>';
 }
 function renderProb(d){
  fcData=d;
  var e=economics();
  var html=curveSvg(d.days,d.monthToDatePeak);
  html+=d.days.map(function(day){
   var p=day.probBeatMtd;
   var lvl=p===null?'lo':(p>=0.2?'hi':(p>=e.breakeven?'mid':'lo'));
   var tag=p===null?'新月份重置':(p>=e.breakeven?'候选日：降载':'不降载');
   var w=p===null?0:Math.max(2,Math.min(100,p*100));
   return '<div class="prob-row"><span><b>'+day.date.slice(5)+'</b></span>'
    +'<div class="bar-track"><div class="bar-fill'+(lvl==='hi'?' neg':'')+'" style="width:'+w+'%"></div></div>'
    +'<span>超本月峰值 '+pct(p)+'</span></div>'
    +'<div style="font-size:12px;color:#555;margin:0 0 6px 94px">校正峰值 ≈ '+day.correctedPeakGw.toFixed(1)+' GW（官方 '+day.forecastPeakGw.toFixed(1)+'），峰值约 '+(day.peakHourEnding-1)+':00–'+day.peakHourEnding+':00，候选窗口 '+day.windowHoursEnding.map(function(h){return (h-1)+':00'}).join('/')+' <span class="risk '+lvl+'">'+tag+'</span></div>';
  }).join('');
  html+='<p class="note">预测发布：'+d.forecastIssued+'；来源：'+d.source+'。'+d.calibration.note+'</p>';
  if($('prob'))$('prob').innerHTML=html;
  var maxP=Math.max.apply(null,d.days.map(function(x){return x.probBeatMtd||0}));
  var slider=$('sc-p');if(slider){slider.value=Math.round(maxP*100);renderScenario();}
  renderOps();
 }
 function renderScenario(){
  if(!$('sc-p')||!$('scenario'))return;
  var p=+$('sc-p').value/100;$('sc-p-v').textContent=pct(p);
  var e=economics(),depth=state.depth/100;
  var rows=[
   ['不躲',p*e.miss],
   ['部分降载（深度 50%，4h）',p*e.miss*0.5+e.falseCost*0.5/depth],
   ['全降载（深度 '+state.depth+'%，4h）',p*e.miss*(1-depth)+e.falseCost]
  ];
  var best=Math.min.apply(null,rows.map(function(r){return r[1]}));
  $('scenario').innerHTML='<table><thead><tr><th>动作</th><th>期望成本（今日）</th></tr></thead><tbody>'
   +rows.map(function(r){return '<tr class="'+(r[1]===best?'best':'')+'"><td>'+r[0]+(r[1]===best?' ← 期望最优':'')+'</td><td>'+fmt$(r[1])+'</td></tr>'}).join('')
   +'</tbody></table><p class="note">漏躲损失 '+fmt$(e.miss)+'，误报限电成本 '+fmt$(e.falseCost)+'。概率高于约 '+pct(e.breakeven)+' 时全降载期望最优。</p>';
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
  var hit=upcoming.filter(function(d){return (d.probBeatMtd||0)>=e.breakeven})[0];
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
   new Notification('Biteel 降载确认未完成',{body:'候选日降载尚未确认，请立即确认或执行默认预案。'});
 }
 function renderOps(){
  if(!$('ops-status'))return;
  var c=candidate(),e=todayEntry(),st=e?e.state:'未确认';
  var html='';
  if(!fcData)html='等待预测数据…';
  else if(c)html='<b>候选日：'+c.date+'</b>，超本月峰值概率 '+pct(c.probBeatMtd)+'，候选窗口 '+c.windowHoursEnding.map(function(h){return (h-1)+':00–'+h+':00'}).join('、')+'。今日状态：<b>'+st+'</b>。确认截止：窗口前 2 小时；未确认将升级报警，窗口前 30 分钟仍未确认则默认执行降载（fail-safe）。';
  else html='未来 7 天无候选日（概率均低于阈值）。今日状态：<b>'+st+'</b>。正常运行，明日 07:00 重新判定。';
  $('ops-status').innerHTML=html;
  var alarm=$('ops-alarm');
  var needAlarm=demoMiss||(c&&st==='未确认'&&c.date===todayKey());
  if(needAlarm){alarm.style.display='block';alarm.className='ops-flash';
   alarm.textContent='⚠ 降载确认未完成'+(demoMiss?'（演练）':'')+'：请运维立即确认。真实部署中此状态触发闹铃/短信/电话升级，T−30min 默认降载。';
   if(!alarmTimer)alarmTimer=setInterval(beep,60000);beep();
  }else{alarm.style.display='none';alarm.className='';
   if(alarmTimer){clearInterval(alarmTimer);alarmTimer=null}}
  var l=ledger().slice(-7).reverse();
  $('ops-ledger').innerHTML=l.length?l.map(function(x){
   return '<div style="padding:5px 0;border-bottom:1px solid #f0f0ea"><b>'+x.date+'</b> '+x.state
    +' <span style="color:#888">'+x.history.map(function(h){return h.state+' '+h.ts.slice(11,16)}).join(' → ')+'</span></div>'}).join('')
   :'<span style="color:#888">暂无记录。确认后在此留痕，次日与实际峰值对账复盘（躲对/误报/漏躲）。</span>';
 }
 if($('ops-confirm-curtail'))$('ops-confirm-curtail').onclick=function(){setState('已确认降载')};
 if($('ops-confirm-run'))$('ops-confirm-run').onclick=function(){setState('已确认不降载')};
 if($('ops-done'))$('ops-done').onclick=function(){setState('执行完成')};
 if($('ops-demo'))$('ops-demo').onclick=function(){demoMiss=true;renderOps()};
 if($('ops-sound'))$('ops-sound').onclick=function(){soundOn=true;
  if(window.Notification&&Notification.permission==='default')Notification.requestPermission();
  $('ops-sound').textContent='声音报警已开启';beep();};
 if($('ops-export'))$('ops-export').onclick=function(){
  var blob=new Blob([JSON.stringify(ledger(),null,1)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='biteel-ops-ledger.json';a.click();};
 if($('sc-p'))$('sc-p').oninput=renderScenario;
 renderThreshold();renderScenario();renderOps();
 fetch('/api/forecast')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(renderProb)
  .catch(function(){if($('prob'))$('prob').innerHTML='<p style="font-size:13px;color:#a93226">ERCOT 预测接口拉取失败。请看下方天气模型与 ERCOT 官方 dashboard 手动判断；候选日宁可多躲。</p>'});
})();
