// ---- Electricity price module (ERCOT public data) ----
window.addEventListener('DOMContentLoaded',function(){
 var el=document.getElementById('price');
 function breakeven(){return TH*state.hashprice/(KW*24)*1000;} // $/MWh
 function fmtD(s){var p=s.split('/');return p[0]+'/'+p[1];}
 function bars(day,label,be){
  var mx=Math.max(be*1.2,Math.max.apply(null,day.map(function(x){return x.price})));
  var hi=day.filter(function(x){return x.price>=be});
  var h='<p style="font-size:13px;margin:10px 0 4px"><b>'+label+'</b>'+BT.t(' 最高 $',': high $')+Math.max.apply(null,day.map(function(x){return x.price})).toFixed(0)+BT.t('/MWh，最低 $','/MWh, low $')+Math.min.apply(null,day.map(function(x){return x.price})).toFixed(0)+BT.t('/MWh；高于平衡线 $','/MWh; hours above the $')+be.toFixed(0)+BT.t(' 的时段：',' break-even line: ')+(hi.length?hi.map(function(x){return (x.hourEnding-1)+':00–'+x.hourEnding+BT.t(':00（$',':00 ($')+x.price.toFixed(0)+BT.t('）',')')}).join(BT.t('、',', ')):BT.t('无，不必为电价降载','none — no need to curtail for price'))+'</p>';
  h+='<div style="display:grid;grid-template-columns:repeat(24,1fr);gap:2px;align-items:end;height:74px">';
  day.forEach(function(x){
   var pct=Math.max(3,Math.min(100,Math.abs(x.price)/mx*100));
   var col=x.price>=be?'#c0392b':(x.price>=be*0.6?'#e67e22':'#1a7f4b');
   h+='<div title="'+(x.hourEnding-1)+':00 $'+x.price.toFixed(2)+'/MWh" style="background:'+col+';height:'+pct+'%;border-radius:2px 2px 0 0;min-height:3px"></div>';
  });
  h+='</div><div style="display:flex;justify-content:space-between;font-size:11px;color:#888"><span>'+BT.t('0时','00:00')+'</span><span>'+BT.t('6时','06:00')+'</span><span>'+BT.t('12时','12:00')+'</span><span>'+BT.t('18时','18:00')+'</span><span>'+BT.t('24时','24:00')+'</span></div>';
  return h;
 }
 function show(d,srcLabel){
  var be=breakeven();
  var dates=Object.keys(d.dam).sort(function(a,b){return new Date(a)-new Date(b)});
  var today=new Date();var tkey=(today.getMonth()+1)+'/'+today.getDate()+'/'+today.getFullYear();
  // ERCOT dates are MM/DD/YYYY zero-padded
  function pad(s){var p=s.split('/');return ('0'+p[0]).slice(-2)+'/'+('0'+p[1]).slice(-2)+'/'+p[2];}
  tkey=pad(tkey);
  var html='';
  var zone=(d.zone&&d.rtLatest&&d.rtLatest.points[d.zone])?d.zone:BT_ZONE.id;
  if(d.rtLatest&&d.rtLatest.points[zone]){
   var rt=d.rtLatest.points[zone];
   html+='<p style="font-size:14px;margin:8px 0"><b>'+BT.t('实时价 '+zone+'：$','Real-time price, '+zone+': $')+rt.price.toFixed(2)+'/MWh</b>'+BT.t('（'+fmtD(rt.date)+' '+rt.hour+'时第'+rt.interval+'个15分钟）',' ('+fmtD(rt.date)+', interval '+rt.interval+' of hour '+rt.hour+')')+(rt.price>=be?BT.t(' <span class="risk hi">高于平衡线，降载候选</span>',' <span class="risk hi">Above break-even — curtailment candidate</span>'):BT.t(' <span class="risk lo">低于平衡线，正常挖</span>',' <span class="risk lo">Below break-even — keep mining</span>'))+'</p>';
  }
  dates.forEach(function(dt){
   var day=d.dam[dt]&&d.dam[dt][zone];if(!day)return;
   var label=dt===tkey?BT.t('今日日前价（'+fmtD(dt)+'）','Today’s day-ahead prices ('+fmtD(dt)+')'):(new Date(dt)>new Date(tkey)?BT.t('明日日前价（'+fmtD(dt)+'）','Tomorrow’s day-ahead prices ('+fmtD(dt)+')'):BT.t('昨日日前价（'+fmtD(dt)+'）','Yesterday’s day-ahead prices ('+fmtD(dt)+')'));
   if(new Date(dt)<new Date(tkey)&&dates.length>1)return; // skip yesterday when today/tomorrow present
   html+=bars(day,label,be);
  });
  html+='<p class="note">'+BT.t('来源：','Source: ')+d.source+BT.t('；拉取时间 ','; fetched ')+new Date(d.fetchedAt).toLocaleString(BT.t('zh-CN','en-US'))+BT.t('（',' (')+srcLabel+BT.t('）。明日日前价约中午 12:30 CT 后出现。','). Tomorrow’s day-ahead prices usually appear after about 12:30 p.m. CT.')+'</p>';
  el.innerHTML=html;
 }
 function fail(){
  el.innerHTML=BT.t('<p style="font-size:13px;color:#a93226">电价数据拉取失败。官方页面：<a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-190-CD" target="_blank" rel="noopener">ERCOT DAM Settlement Point Prices</a>。经验窗口：夏季 15:00–19:00、寒潮 06:00–10:00 为高电价候选时段。</p>','<p style="font-size:13px;color:#a93226">Price data failed to load. Official page: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-190-CD" target="_blank" rel="noopener">ERCOT DAM Settlement Point Prices</a>. Rule-of-thumb windows: summer 15:00–19:00 and cold snaps 06:00–10:00 are high-price candidate periods.</p>');
 }
 function getJ(u,ms){var c=new AbortController();setTimeout(function(){c.abort()},ms||8000);
  return fetch(u,{signal:c.signal}).then(function(r){if(!r.ok)throw 0;return r.json()});}
 getJ(btApi('/api/prices'),10000)
  .then(function(d){show(d,BT.t('实时接口','live feed'))})
  .catch(function(){
   getJ('prices.json',5000).then(function(d){show(d,BT.t('静态快照，可能过期','static snapshot, may be stale'))})
    .catch(function(){
     getJ('https://www.xinminchu.com/biteel/prices.json',8000)
      .then(function(d){show(d,BT.t('静态快照，可能过期','static snapshot, may be stale'))}).catch(fail);
    });
  });
});
