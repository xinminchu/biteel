// ---- Electricity price module (ERCOT public data) ----
window.addEventListener('DOMContentLoaded',function(){
 var el=document.getElementById('price');
 function breakeven(){return TH*state.hashprice/(KW*24)*1000;} // $/MWh
 function fmtD(s){var p=s.split('/');return p[0]+'/'+p[1];}
 function bars(day,label,be){
  var mx=Math.max(be*1.2,Math.max.apply(null,day.map(function(x){return x.price})));
  var hi=day.filter(function(x){return x.price>=be});
  var h='<p style="font-size:13px;margin:10px 0 4px"><b>'+label+'</b> 最高 $'+Math.max.apply(null,day.map(function(x){return x.price})).toFixed(0)+'/MWh，最低 $'+Math.min.apply(null,day.map(function(x){return x.price})).toFixed(0)+'/MWh；高于平衡线 $'+be.toFixed(0)+' 的时段：'+(hi.length?hi.map(function(x){return (x.hourEnding-1)+':00–'+x.hourEnding+':00（$'+x.price.toFixed(0)+'）'}).join('、'):'无，不必为电价降载')+'</p>';
  h+='<div style="display:grid;grid-template-columns:repeat(24,1fr);gap:2px;align-items:end;height:74px">';
  day.forEach(function(x){
   var pct=Math.max(3,Math.min(100,Math.abs(x.price)/mx*100));
   var col=x.price>=be?'#c0392b':(x.price>=be*0.6?'#e67e22':'#1a7f4b');
   h+='<div title="'+(x.hourEnding-1)+':00 $'+x.price.toFixed(2)+'/MWh" style="background:'+col+';height:'+pct+'%;border-radius:2px 2px 0 0;min-height:3px"></div>';
  });
  h+='</div><div style="display:flex;justify-content:space-between;font-size:11px;color:#888"><span>0时</span><span>6时</span><span>12时</span><span>18时</span><span>24时</span></div>';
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
  if(d.rtLatest&&d.rtLatest.points.LZ_NORTH){
   var rt=d.rtLatest.points.LZ_NORTH;
   html+='<p style="font-size:14px;margin:8px 0"><b>实时价 LZ_NORTH：$'+rt.price.toFixed(2)+'/MWh</b>（'+fmtD(rt.date)+' '+rt.hour+'时第'+rt.interval+'个15分钟）'+(rt.price>=be?' <span class="risk hi">高于平衡线，降载候选</span>':' <span class="risk lo">低于平衡线，正常挖</span>')+'</p>';
  }
  dates.forEach(function(dt){
   var day=d.dam[dt]&&d.dam[dt].LZ_NORTH;if(!day)return;
   var label=dt===tkey?'今日日前价（'+fmtD(dt)+'）':(new Date(dt)>new Date(tkey)?'明日日前价（'+fmtD(dt)+'）':'昨日日前价（'+fmtD(dt)+'）');
   if(new Date(dt)<new Date(tkey)&&dates.length>1)return; // skip yesterday when today/tomorrow present
   html+=bars(day,label,be);
  });
  html+='<p class="note">来源：'+d.source+'；拉取时间 '+new Date(d.fetchedAt).toLocaleString('zh-CN')+'（'+srcLabel+'）。明日日前价约中午 12:30 CT 后出现。</p>';
  el.innerHTML=html;
 }
 function fail(){
  el.innerHTML='<p style="font-size:13px;color:#a93226">电价数据拉取失败。官方页面：<a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-190-CD" target="_blank" rel="noopener">ERCOT DAM Settlement Point Prices</a>。经验窗口：夏季 15:00–19:00、寒潮 06:00–10:00 为高电价候选时段。</p>';
 }
 function getJ(u,ms){var c=new AbortController();setTimeout(function(){c.abort()},ms||8000);
  return fetch(u,{signal:c.signal}).then(function(r){if(!r.ok)throw 0;return r.json()});}
 getJ('/api/prices',10000)
  .then(function(d){show(d,'实时接口')})
  .catch(function(){
   getJ('prices.json',5000).then(function(d){show(d,'静态快照，可能过期')})
    .catch(function(){
     getJ('https://www.xinminchu.com/biteel/prices.json',8000)
      .then(function(d){show(d,'静态快照，可能过期')}).catch(fail);
    });
  });
});
