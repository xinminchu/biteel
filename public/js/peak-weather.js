// ---- Peak forecast + daily actions ----
var CITIES=[{n:'Dallas',lat:32.78,lon:-96.80,w:.30},{n:'Houston',lat:29.76,lon:-95.37,w:.35},{n:'Austin',lat:30.27,lon:-97.74,w:.20},{n:'San Antonio',lat:29.42,lon:-98.49,w:.15}];
var BASE=[62,58,55,58,68,78,85,86,80,68,58,60]; // typical monthly peak GW, estimate
var mtdEl=document.getElementById('mtd');
var peakEl=document.getElementById('peak');
var nowD=new Date(), mtdKey='cp12-mtd-'+nowD.getFullYear()+'-'+(nowD.getMonth()+1);
var mtdVal=localStorage.getItem(mtdKey)||(BASE[nowD.getMonth()]*0.97).toFixed(1);
if(mtdEl){mtdEl.value=mtdVal;mtdEl.onchange=function(){mtdVal=mtdEl.value;localStorage.setItem(mtdKey,mtdVal);loadPeak();};}
function windowFor(tmax,tmin){if(tmax>=30)return'15:00–19:00';if(tmin<=2)return'06:00–10:00（及 18:00–21:00）';return'17:00–20:00';}
function renderCheck(level){
 var items=['07:00 看风险表，确认今天是否候选日'];
 if(level==='hi')items=items.concat(['通知执行方：今日高风险，降载预案待命','窗口前 1 小时降载到目标深度','窗口后 30 分钟恢复并记录起止/深度/负荷','15:00 复查 ERCOT 负荷与天气，决定是否延长']);
 else if(level==='mid')items=items.concat(['通知执行方保持待命','15:00 复查：负荷冲高则临时降载','记录今日最高负荷，更新本月至今峰值']);
 else items=items.concat(['正常运行，不限电','记录今日最高负荷，更新本月至今峰值','有空推进：账单费率真数 / 合同条款 / 需求响应询价']);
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
   var label=lvl==='hi'?'高风险':(lvl==='mid'?'中风险':'低风险');
   if(idx===0)todayLevel=lvl;
   html+='<div class="day"><b>'+d.slice(5)+'</b> <span class="risk '+lvl+'">'+label+'</span><br>预测峰值 ≈ '+pred.toFixed(1)+' GW<br>本月至今 '+mtd.toFixed(1)+' GW<br>气温 '+tmin.toFixed(0)+'–'+tmax.toFixed(0)+'°C<br>候选窗口 '+windowFor(tmax,tmin)+'</div>';
  });
  html+='</div>';
  if(peakEl)peakEl.innerHTML=html;
  renderCheck(todayLevel);
 }).catch(function(){if(peakEl)peakEl.innerHTML='<p style="font-size:13px;color:#a93226">天气数据拉取失败（网络/CORS）。请直接看 ERCOT 官方 dashboard，并按季节窗口手动判断：夏季看 15:00–19:00，寒潮看 06:00–10:00。</p>';renderCheck('mid');});
 // ERCOT official dashboard attempt (may be CORS-blocked; failure is noted, not hidden)
 fetch('https://www.ercot.com/api/1/services/read/dashboards/todays-outlook.json').then(function(r){return r.json()}).then(function(j){
  var rows=(j&&j.data)||[],mx=0;rows.forEach(function(r){if(r.forecast===1&&r.demand>mx)mx=r.demand;});
  var en=document.getElementById('ercot-note');if(en)en.textContent=mx?('ERCOT 今日预测峰值 ≈ '+(mx/1000).toFixed(1)+' GW（官方 dashboard）'):'';
 }).catch(function(){var en=document.getElementById('ercot-note');if(en)en.textContent='（ERCOT dashboard 直连被浏览器跨域拦截时，以天气模型+官方页面为准）';});
}
loadPeak();
