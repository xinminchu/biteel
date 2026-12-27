// Decision simulator UI. Requires core.js. Every element is optional so
// other pages (home verdict, roles split) can reuse render() partially.
function render(){
 var res=STRATS.map(calc);
 var best=res.reduce(function(a,b){return b.net>a.net?b:a});
 var a=res[0];
 var revPerKwh=TH*state.hashprice/(KW*24)*100; // cents
 var curtCost=best.hours*LOAD*(state.depth/100)*Math.max(0,revPerKwh-state.energy)/100;
 var verdict=document.getElementById('verdict');
 if(verdict)verdict.innerHTML=
  BT.t('结论：不躲峰一年损失约 ','Bottom line: skipping peak avoidance costs about ')+fmt$(best.net-a.net)+BT.t('；认真躲峰的限电成本约 ',' a year; serious peak avoidance curtails at a cost of about ')+fmt$(curtCost)+BT.t('，是可避免损失的零头。',' — a small fraction of the avoidable loss.')+
  '<small>'+BT.t('不躲峰输电费 ','Without peak avoidance, transmission charges run ')+fmt$(a.trans)+BT.t('/年（约 ','/year (about ')+(a.trans/(LOAD*8760)*100).toFixed(2)+BT.t('¢/kWh）；最优策略「','¢/kWh); the best strategy, “')+best.name+BT.t('」uptime ','”, keeps uptime at ')+(best.uptime*100).toFixed(1)+BT.t('%。谈判底线：输电费转嫁每多 0.1¢/kWh ≈ 一年多付 ','%. Negotiation floor: every extra 0.1¢/kWh of transmission pass-through ≈ ')+fmt$(LOAD*8760*0.001)+BT.t('，超过躲峰净收益的转嫁条款不应接受。',' more per year — do not accept a pass-through clause larger than the net gain from peak avoidance.')+'</small>';
 var sel=res[selected];
 var kpis=document.getElementById('kpis');
 if(kpis)kpis.innerHTML=
  [[BT.t('选中策略净收益','Selected strategy, net return'),fmt$(sel.net)],[BT.t('毛收入','Gross revenue'),fmt$(sel.gross)],[BT.t('能量电费','Energy cost'),fmt$(sel.energyCost)],[BT.t('输电费','Transmission charges'),fmt$(sel.trans)]]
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
(function(){
 var c=document.getElementById('controls');
 if(c)P.forEach(function(p){
  var d=document.createElement('div');d.className='ctl';
  d.innerHTML='<label><span>'+p.label+'</span><b id="v-'+p.id+'">'+p.fmt(p.val)+'</b></label><input type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+p.val+'" aria-label="'+p.label+'">';
  d.querySelector('input').oninput=function(e){state[p.id]=+e.target.value;document.getElementById('v-'+p.id).textContent=p.fmt(state[p.id]);render()};
  c.appendChild(d);
 });
 render();
})();
