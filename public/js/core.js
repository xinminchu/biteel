// Biteel shared core: parameters, state, economics. Loaded on every tool page.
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
 var kwh=LOAD*(8760-hours)+LOAD*hours*(1-depth);
 var energyCost=kwh*state.energy/100;
 var cpLoad=LOAD*(1-succ*depth);
 var trans=state.tcrf*12*cpLoad;
 var drRev=s.dr?state.dr*LOAD*depth:0;
 var net=gross-energyCost-trans+drRev;
 return {name:s.name,net:net,trans:trans,uptime:uptime,gross:gross,energyCost:energyCost,drRev:drRev,hours:hours};
}
