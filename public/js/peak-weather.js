// ---- Peak forecast + daily actions ----
var CITIES=[{n:'Dallas',lat:32.78,lon:-96.80,w:.30},{n:'Houston',lat:29.76,lon:-95.37,w:.35},{n:'Austin',lat:30.27,lon:-97.74,w:.20},{n:'San Antonio',lat:29.42,lon:-98.49,w:.15}];
var BASE=[62,58,55,58,68,78,85,86,80,68,58,60]; // typical monthly peak GW, estimate
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var WD_ZH=['周日','周一','周二','周三','周四','周五','周六'];
var WD_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function dateParts(iso){var p=iso.split('-');return{y:+p[0],m:+p[1],d:+p[2]}}
function weekday(iso){var p=dateParts(iso);var i=new Date(Date.UTC(p.y,p.m-1,p.d)).getUTCDay();return BT.t(WD_ZH[i],WD_EN[i])}
function dateLabel(iso){var p=dateParts(iso);return BT.t(iso.slice(5),MON[p.m-1]+' '+p.d)}
var mtdEl=document.getElementById('mtd');
var peakEl=document.getElementById('peak');
var nowD=new Date(), mtdKey='cp12-mtd-'+nowD.getFullYear()+'-'+(nowD.getMonth()+1);
var mtdVal=localStorage.getItem(mtdKey)||(BASE[nowD.getMonth()]*0.97).toFixed(1);
if(mtdEl){mtdEl.value=mtdVal;mtdEl.onchange=function(){mtdVal=mtdEl.value;localStorage.setItem(mtdKey,mtdVal);loadPeak();};}
function windowFor(tmax,tmin){
 if(tmax>=30)return'15:00–19:00';
 if(tmin<=2)return BT.t('06:00–10:00（及 18:00–21:00）','06:00–10:00 (and 18:00–21:00)');
 return'17:00–20:00';
}
function renderCheck(level){
 var items=[BT.t('07:00 看风险表，确认今天是否候选日',
  '07:00 Check the risk table and confirm whether today is a candidate day')];
 if(level==='hi')items=items.concat([
  BT.t('通知执行方：今日高风险，降载预案待命','Notify the operator: high risk today, curtailment plan on standby'),
  BT.t('窗口前 1 小时降载到目标深度','Curtail to target depth 1 hour before the window'),
  BT.t('窗口后 30 分钟恢复并记录起止/深度/负荷','Restore 30 minutes after the window; log start/end, depth, and load'),
  BT.t('15:00 复查 ERCOT 负荷与天气，决定是否延长','15:00 Recheck ERCOT load and weather; decide whether to extend')]);
 else if(level==='mid')items=items.concat([
  BT.t('通知执行方保持待命','Tell the operator to stay on standby'),
  BT.t('15:00 复查：负荷冲高则临时降载','15:00 Recheck: if load spikes, curtail on the spot'),
  BT.t('记录今日最高负荷，更新本月至今峰值','Record today\'s highest load and update the month-to-date peak')]);
 else items=items.concat([
  BT.t('正常运行，不限电','Run normally, no curtailment'),
  BT.t('记录今日最高负荷，更新本月至今峰值','Record today\'s highest load and update the month-to-date peak'),
  BT.t('有空推进：账单费率真数 / 合同条款 / 需求响应询价','If time allows: real billing rates / contract terms / demand-response quotes')]);
 var key='cp12-check-'+new Date().toISOString().slice(0,10);
 var saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}
 var tc=document.getElementById('today-check'); if(!tc)return;
 tc.innerHTML=items.map(function(t,i){
  return '<li><label><input type="checkbox" data-i="'+i+'"'+(saved[i]?' checked':'')+'>'+t+'</label></li>'}).join('');
 document.querySelectorAll('#today-check input').forEach(function(b){b.onchange=function(){saved[b.dataset.i]=b.checked;localStorage.setItem(key,JSON.stringify(saved));}});
}
function loadPeak(){
 var lat=CITIES.map(function(c){return c.lat}).join(','),lon=CITIES.map(function(c){return c.lon}).join(',');
 var url='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&hourly=temperature_2m&forecast_days=7&timezone=America%2FChicago';
 fetch(url).then(function(r){return r.json()}).then(function(data){
  var arr=Array.isArray(data)?data:[data];
  var days={};
  arr.forEach(function(loc,ci){
   var times=loc.hourly.time,temps=loc.hourly.temperature_2m;
   times.forEach(function(t,i){var d=t.slice(0,10);days[d]=days[d]||{tmax:-99,tmin:99};
    // weighted temp per hour accumulated via city weight on extremes approx: track weighted sums separately
    days[d].hours=days[d].hours||{};var h=t.slice(11,13);
    days[d].hours[h]=(days[d].hours[h]||0)+temps[i]*CITIES[ci].w;});
  });
  var mtd=parseFloat(mtdVal)||BASE[nowD.getMonth()];
  var html='<div class="days">',todayLevel='lo';
  Object.keys(days).sort().forEach(function(d,idx){
   var hs=Object.values(days[d].hours),tmax=Math.max.apply(null,hs),tmin=Math.min.apply(null,hs);
   var dt=new Date(d+'T12:00:00'),base=BASE[dt.getMonth()];
   var pred=base+(tmax>32?(tmax-32)*1.8:0)+(tmin<0?(0-tmin)*1.2:0)+((dt.getDay()===0||dt.getDay()===6)?-3:2);
   var lvl=pred>=mtd?'hi':(pred>=mtd-3?'mid':'lo');
   var label=lvl==='hi'?BT.t('高风险','High risk'):(lvl==='mid'?BT.t('中风险','Medium risk'):BT.t('低风险','Low risk'));
   if(idx===0)todayLevel=lvl;
   html+='<div class="day"><b>'+dateLabel(d)+' '+weekday(d)+'</b> <span class="risk '+lvl+'">'+label+'</span><br>'
    +BT.t('预测峰值 ≈ '+pred.toFixed(1)+' GW','Forecast peak ≈ '+pred.toFixed(1)+' GW')+'<br>'
    +BT.t('本月至今 '+mtd.toFixed(1)+' GW','Month-to-date '+mtd.toFixed(1)+' GW')+'<br>'
    +BT.t('气温 '+tmin.toFixed(0)+'–'+tmax.toFixed(0)+'°C','Temp '+tmin.toFixed(0)+'–'+tmax.toFixed(0)+'°C')+'<br>'
    +BT.t('候选窗口 '+windowFor(tmax,tmin),'Candidate window '+windowFor(tmax,tmin))+'</div>';
  });
  html+='</div>';
  if(peakEl)peakEl.innerHTML=html;
  renderCheck(todayLevel);
 }).catch(function(){if(peakEl)peakEl.innerHTML='<p style="font-size:13px;color:#a93226">'
  +BT.t('天气数据拉取失败（网络/CORS）。请直接看 ERCOT 官方 dashboard，并按季节窗口手动判断：夏季看 15:00–19:00，寒潮看 06:00–10:00。',
        'Weather data failed to load (network/CORS). Check ERCOT\'s official dashboard and judge by the seasonal windows: 15:00–19:00 in summer, 06:00–10:00 in a cold snap.')
  +'</p>';renderCheck('mid');});
 // ERCOT official dashboard attempt (may be CORS-blocked; failure is noted, not hidden)
 fetch('https://www.ercot.com/api/1/services/read/dashboards/todays-outlook.json').then(function(r){return r.json()}).then(function(j){
  var rows=(j&&j.data)||[],mx=0;rows.forEach(function(r){if(r.forecast===1&&r.demand>mx)mx=r.demand;});
  var en=document.getElementById('ercot-note');
  if(en)en.textContent=mx?BT.t('ERCOT 今日预测峰值 ≈ '+(mx/1000).toFixed(1)+' GW（官方 dashboard）',
   'ERCOT forecast peak today ≈ '+(mx/1000).toFixed(1)+' GW (official dashboard)'):'';
 }).catch(function(){var en=document.getElementById('ercot-note');
  if(en)en.textContent=BT.t('（ERCOT dashboard 直连被浏览器跨域拦截时，以天气模型+官方页面为准）',
   '(If the browser blocks the direct ERCOT dashboard feed, rely on the weather model plus the official page.)');});
}
loadPeak();
