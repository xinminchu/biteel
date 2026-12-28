// Biteel shared core: parameters, state, economics. Loaded on every tool page.
var BT_TYPE=btLoadType(BT_SITE.type);
var P=[
 BT_TYPE.mining
  ?{id:'hashprice',label:BT.t('算力收入 $/TH/天（估计）','Hashrate revenue $/TH/day (estimate)'),min:0.010,max:0.050,step:0.001,val:BT_SITE.hashprice,fmt:function(v){return '$'+v.toFixed(3)}}
  :{id:'value',label:BT.t('运行价值 分/kWh（估计）','Value of running ¢/kWh (estimate)'),min:2,max:80,step:1,val:BT_SITE.value,fmt:function(v){return v.toFixed(0)+'¢'}},
 {id:'energy',label:BT.t('能量电价 分/kWh（待核）','Energy price ¢/kWh (to verify)'),min:2,max:15,step:0.1,val:BT_SITE.energy,fmt:function(v){return v.toFixed(1)+'¢'}},
 {id:'tcrf',label:BT.t('输电费率 $/kW·月（待核）','Transmission rate $/kW·month (to verify)'),min:2,max:9,step:0.1,val:BT_SITE.tcrf,fmt:function(v){return '$'+v.toFixed(1)}},
 {id:'hours',label:BT.t('系统性躲峰限电 小时/年（估计）','Systematic peak-avoidance curtailment, hours/year (estimate)'),min:0,max:600,step:10,val:BT_SITE.hours,fmt:function(v){return v+' h'}},
 {id:'success',label:BT.t('躲峰成功率（估计）','Peak-avoidance success rate (estimate)'),min:0,max:100,step:5,val:BT_SITE.success,fmt:function(v){return v+'%'}},
 {id:'depth',label:BT.t('降载深度（估计）','Curtailment depth (estimate)'),min:10,max:100,step:5,val:BT_SITE.depth,fmt:function(v){return v+'%'}},
 {id:'dr',label:BT.t('需求响应补贴 $/kW·年（待询价）','Demand response payment $/kW·year (quote pending)'),min:0,max:60,step:2,val:BT_SITE.dr,fmt:function(v){return '$'+v}},
 {id:'share',label:BT.t('场地方分成（净收益）（待核）','Site host revenue share (of net returns) (to verify)'),min:0,max:80,step:5,val:BT_SITE.share,fmt:function(v){return v+'%'}}
];
var state={};P.forEach(function(p){state[p.id]=p.val});
var MACHINES=BT_SITE.units,TH=BT_SITE.thru,KW=BT_SITE.unitKw,LOAD=BT_SITE.loadKw; // kW, actual load from site profile
// Revenue value of one kWh of running, in cents. Mining derives it
// from hashprice; other load types set it directly in site setup.
function btValueCents(){return BT_TYPE.mining?TH*state.hashprice/(KW*24)*100:state.value}
// Four long-run POLICIES (a rule followed all year), not daily choices.
// The daily choice lives in the simulator's "today" layer.
var STRATS=[
 {name:BT.t('A 全负荷运行','A Full-load operation'),hours:0,success:0,depth:0,dr:false,
  def:BT.t('不躲峰，负荷全开，uptime 100%，输电费按全额峰值负荷计。零运维动作，账面最贵。','No peak avoidance: the load runs flat out at 100% uptime and transmission charges are billed on the full peak load. Zero operations effort, highest bill.')},
 {name:BT.t('B 选择性降载','B Selective curtailment'),hours:0.5,success:0.78,depth:0.9,dr:false,
  def:BT.t('只在最有把握的候选窗口降载，限电小时少。低误报、高漏报，省一部分输电费。','Curtail only in the highest-confidence candidate windows, with few curtailment hours. Few false alarms, more missed peaks; saves part of the transmission bill.')},
 {name:BT.t('C 系统性躲峰','C Systematic peak avoidance'),hours:1,success:1,depth:1,dr:false,
  def:BT.t('按概率阈值全月盯防，候选日系统降载。覆盖率优先，误报成本认了，输电费压得最低（不含补贴时）。','Watch every month against a probability threshold and curtail systematically on candidate days. Coverage first, false-alarm cost accepted; lowest transmission bill before subsidies.')},
 {name:BT.t('D 躲峰加需求响应','D Peak avoidance + demand response'),hours:1,success:1,depth:1,dr:true,
  def:BT.t('在 C 的基础上把降载能力卖给电网拿补贴，同一动作收两份钱。需过聚合商资质与基线考核，补贴数为估计待询价。','Policy C plus selling the curtailment capability to the grid: one action, two payments. Requires aggregator qualification and baseline assessment; the payment figure is an estimate pending quotes.')}
];
var selected=2;
// ---- Time awareness (ERCOT clock = America/Chicago) ----
// A candidate window that has already ended today must never be
// presented as "today": pick the next day whose window is still ahead.
function btNowCT(){
 var parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  .formatToParts(new Date());
 var g=function(t){return +parts.filter(function(p){return p.type===t})[0].value};
 var y=g('year'),mo=g('month'),d=g('day');
 return {date:y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0'),
         minutes:g('hour')*60+g('minute')};
}
function btWindowEndHour(day){
 var w=day.windowHoursEnding||[];
 return w.length?Math.max.apply(null,w):(day.peakHourEnding||24);
}
function btWindowPassed(day,now){
 now=now||btNowCT();
 if(day.date<now.date)return true;
 if(day.date>now.date)return false;
 return now.minutes>=btWindowEndHour(day)*60;
}
// First forecast day whose candidate window has not yet ended.
function btNextActionDay(days){
 var now=btNowCT();
 var list=(days||[]).filter(function(d){return d.probBeatMtd!==null&&d.probBeatMtd!==undefined});
 return list.filter(function(d){return !btWindowPassed(d,now)})[0]||null;
}
function btDayRelLabel(date){
 var now=btNowCT();
 if(date===now.date)return BT.t('今日','today');
 var t=new Date(now.date+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+1);
 if(date===t.toISOString().slice(0,10))return BT.t('明日','tomorrow');
 return '';
}
function fmt$(v){var s=v<0?'-$':'$';return s+Math.abs(Math.round(v)).toLocaleString('en-US')}
function calc(s){
 var hours=s.hours*state.hours;
 var succ=s.success*state.success/100, depth=s.depth*state.depth/100;
 var uptime=1-hours/8760;
 var kwh=LOAD*(8760-hours)+LOAD*hours*(1-depth);
 var gross=kwh*btValueCents()/100;
 var energyCost=kwh*state.energy/100;
 var cpLoad=LOAD*(1-succ*depth);
 var trans=state.tcrf*12*cpLoad;
 var drRev=s.dr?state.dr*LOAD*depth:0;
 var net=gross-energyCost-trans+drRev;
 return {name:s.name,net:net,trans:trans,uptime:uptime,gross:gross,energyCost:energyCost,drRev:drRev,hours:hours};
}
