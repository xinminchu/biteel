var P=[
 {id:'hashprice',label:'算力收入 $/TH/天（估计）',min:0.010,max:0.050,step:0.001,val:0.023,fmt:function(v){return '$'+v.toFixed(3)}},
 {id:'energy',label:'能量电价 分/kWh（待核）',min:2,max:10,step:0.1,val:5.0,fmt:function(v){return v.toFixed(1)+'¢'}},
 {id:'tcrf',label:'输电费率 $/kW·月（待核）',min:2,max:9,step:0.1,val:6.5,fmt:function(v){return '$'+v.toFixed(1)}},
 {id:'hours',label:'认真躲峰限电 小时/年（估计）',min:0,max:600,step:10,val:240,fmt:function(v){return v+' h'}},
 {id:'success',label:'躲峰成功率（估计）',min:0,max:100,step:5,val:90,fmt:function(v){return v+'%'}},
 {id:'depth',label:'降载深度（估计）',min:50,max:100,step:5,val:95,fmt:function(v){return v+'%'}},
 {id:'dr',label:'需求响应补贴 $/kW·年（待询价）',min:0,max:60,step:2,val:20,fmt:function(v){return '$'+v}},
 {id:'share',label:'场地方分成（净收益）（待核）',min:0,max:80,step:5,val:30,fmt:function(v){return v+'%'}}
];
var state={};P.forEach(function(p){state[p.id]=p.val});
var MACHINES=3000,TH=255,KW=3.79,LOAD=MACHINES*KW; // kW
var STRATS=[
 {name:'A 不躲峰',hours:0,success:0,depth:0,dr:false},
 {name:'B 轻躲峰',hours:0.5,success:0.78,depth:0.9,dr:false},
 {name:'C 认真躲峰',hours:1,success:1,depth:1,dr:false},
 {name:'D 认真躲+需求响应',hours:1,success:1,depth:1,dr:true}
];
var selected=2;
function fmt$(v){var s=v<0?'-$':'$';return s+Math.abs(Math.round(v)).toLocaleString('en-US')}
function calc(s){
 var hours=s.hours*state.hours;
 var succ=s.success*state.success/100, depth=s.depth*state.depth/100;
 var uptime=1-hours/8760;
 var gross=MACHINES*TH*state.hashprice*365*uptime;
 var kwh=LOAD*8760*uptime*(1-0) - LOAD*hours*depth + LOAD*hours; // energy saved only on curtailed depth
 kwh=LOAD*(8760-hours)+LOAD*hours*(1-depth);
 var energyCost=kwh*state.energy/100;
 var cpLoad=LOAD*(1-succ*depth);
 var trans=state.tcrf*12*cpLoad;
 var drRev=s.dr?state.dr*LOAD*depth:0;
 var net=gross-energyCost-trans+drRev;
 return {name:s.name,net:net,trans:trans,uptime:uptime,gross:gross,energyCost:energyCost,drRev:drRev,hours:hours};
}
function render(){
 var res=STRATS.map(calc);
 var best=res.reduce(function(a,b){return b.net>a.net?b:a});
 var a=res[0];
 var revPerKwh=TH*state.hashprice/(KW*24)*100; // cents
 var curtCost=best.hours*LOAD*(state.depth/100)*Math.max(0,revPerKwh-state.energy)/100;
 document.getElementById('verdict').innerHTML=
  '结论：不躲峰一年损失约 '+fmt$(best.net-a.net)+'；认真躲峰的限电成本约 '+fmt$(curtCost)+'，是可避免损失的零头。'+
  '<small>不躲峰输电费 '+fmt$(a.trans)+'/年（约 '+(a.trans/(LOAD*8760)*100).toFixed(2)+'¢/kWh）；最优策略「'+best.name+'」uptime '+(best.uptime*100).toFixed(1)+'%。谈判底线：输电费转嫁每多 0.1¢/kWh ≈ 一年多付 '+fmt$(LOAD*8760*0.001)+'，超过躲峰净收益的转嫁条款不应接受。</small>';
 var sel=res[selected];
 document.getElementById('kpis').innerHTML=
  [['选中策略净收益',fmt$(sel.net)],['毛收入',fmt$(sel.gross)],['能量电费',fmt$(sel.energyCost)],['输电费',fmt$(sel.trans)]]
  .map(function(x){return '<div class="kpi"><div class="v">'+x[1]+'</div><div class="k">'+x[0]+' / 年</div></div>'}).join('');
 document.querySelector('#tbl tbody').innerHTML=res.map(function(r,i){
  return '<tr class="'+(r===best?'best':'')+'"><td>'+r.name+'</td><td>'+fmt$(r.net)+'</td><td>'+fmt$(r.trans)+'</td><td>'+(r.uptime*100).toFixed(1)+'%</td></tr>'}).join('');
 var max=Math.max.apply(null,res.map(function(r){return Math.abs(r.net)}))||1;
 document.getElementById('bars').innerHTML=res.map(function(r){
  var w=Math.max(2,Math.abs(r.net)/max*100);
  return '<div class="bar-row"><span>'+r.name+'</span><div class="bar-track"><div class="bar-fill'+(r.net<0?' neg':'')+'" style="width:'+w+'%"></div></div><span>'+fmt$(r.net)+'</span></div>'}).join('');
 document.getElementById('presets').innerHTML=STRATS.map(function(s,i){
  return '<button data-i="'+i+'" class="'+(i===selected?'on':'')+'">'+s.name+'</button>'}).join('');
 document.querySelectorAll('#presets button').forEach(function(b){b.onclick=function(){selected=+b.dataset.i;render()}});
 var site=sel.net*state.share/100, bit=sel.net-site;
 document.getElementById('split').textContent='按净收益分成假设：场地方 '+state.share+'% ≈ '+fmt$(site)+'/年，矿机方 ≈ '+fmt$(bit)+'/年。注意：若输电费由场地方单担、分成按毛收入算，激励完全不同——躲峰省下的钱归谁，必须在合同里写清（见报告）。';
}
var c=document.getElementById('controls');
P.forEach(function(p){
 var d=document.createElement('div');d.className='ctl';
 d.innerHTML='<label><span>'+p.label+'</span><b id="v-'+p.id+'">'+p.fmt(p.val)+'</b></label><input type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+p.val+'">';
 d.querySelector('input').oninput=function(e){state[p.id]=+e.target.value;document.getElementById('v-'+p.id).textContent=p.fmt(state[p.id]);render()};
 c.appendChild(d);
});
render();
