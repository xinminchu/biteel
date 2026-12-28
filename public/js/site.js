// Biteel site profile + load-type registry (Sam 2026-12-27).
// One initialization panel for the whole site: load type, capacity,
// unit count/power, prices, share. Defaults are the current example
// site (12 MW nameplate, 3,000 BTC miners); every value is editable
// and persisted in localStorage ('biteel-site'). All pages read the
// profile through BT_SITE / core.js globals — nothing hard-codes
// 12 MW or 3,000 units in calculations.
//
// Load types differ in flexibility and in what "revenue per kWh"
// means. Mining types price output via hashprice; other types use a
// plain value-of-running ¢/kWh estimate. Non-BTC defaults are rough
// starting estimates, labeled as such — replace with site numbers.
var BT_LOAD_TYPES=[
 {id:'btc', zh:'比特币矿场', en:'Bitcoin mining', mining:true,
  unitZh:'矿机（台）', unitEn:'Miners (units)', thruZh:'单机算力 TH/s', thruEn:'Hashrate per unit (TH/s)',
  focusZh:'灵活性最高：可秒级停机，躲峰与价格限电都适用；收入随币价/难度波动。',
  focusEn:'Most flexible: stops in seconds, fits both peak avoidance and price curtailment; revenue swings with coin price and difficulty.',
  defaults:{capacityMW:12,units:3000,unitKw:3.79,thru:255,hashprice:0.023,value:16,energy:5.0,tcrf:6.5,share:30,depth:95,success:90,hours:240,dr:20}},
 {id:'altcoin', zh:'其他币矿场', en:'Other-coin mining', mining:true,
  unitZh:'矿机/GPU（台）', unitEn:'Miners / GPUs (units)', thruZh:'单机算力 TH/s（等效）', thruEn:'Hashrate per unit, TH/s equiv.',
  focusZh:'同样可快速停机；收入波动更大，算法/币种切换本身也是调节手段。默认值粗略估计。',
  focusEn:'Also stops fast; revenue is more volatile, and switching coin/algorithm is itself a lever. Defaults are rough estimates.',
  defaults:{capacityMW:5,units:1500,unitKw:2.5,thru:120,hashprice:0.020,value:14,energy:5.0,tcrf:6.5,share:30,depth:95,success:90,hours:240,dr:20}},
 {id:'ai', zh:'AI 数据中心', en:'AI data center', mining:false,
  unitZh:'机柜（个）', unitEn:'Racks', thruZh:'单柜功率密度 kW（参考）', thruEn:'Rack density kW (reference)',
  focusZh:'训练任务可排队/迁移，推理服务不能停：可降载份额有限，价值密度高。默认值粗略估计。',
  focusEn:'Training jobs can queue or migrate, inference cannot stop: curtailable share is limited and value density is high. Defaults are rough estimates.',
  defaults:{capacityMW:20,units:200,unitKw:90,thru:90,hashprice:0.023,value:45,energy:6.0,tcrf:6.5,share:0,depth:30,success:85,hours:120,dr:25}},
 {id:'industrial', zh:'工业负荷', en:'Industrial load', mining:false,
  unitZh:'产线（条）', unitEn:'Production lines', thruZh:'单线产能（参考）', thruEn:'Line capacity (reference)',
  focusZh:'停产有重启成本与交付约束，适合提前通知型降载；关注需量电费与峰值分摊。默认值粗略估计。',
  focusEn:'Shutdowns carry restart cost and delivery constraints; fits advance-notice curtailment. Watch demand charges and peak allocation. Defaults are rough estimates.',
  defaults:{capacityMW:15,units:10,unitKw:1200,thru:1,hashprice:0.023,value:22,energy:6.0,tcrf:6.5,share:0,depth:40,success:80,hours:100,dr:20}},
 {id:'cold', zh:'冷库', en:'Cold storage', mining:false,
  unitZh:'冷库（座）', unitEn:'Cold stores', thruZh:'单座库容（参考）', thruEn:'Store volume (reference)',
  focusZh:'热惯性就是电池：预冷后可停机数小时，温度红线内灵活。默认值粗略估计。',
  focusEn:'Thermal inertia is the battery: pre-cool, then coast for hours inside the temperature limit. Defaults are rough estimates.',
  defaults:{capacityMW:3,units:4,unitKw:600,thru:1,hashprice:0.023,value:12,energy:6.5,tcrf:6.5,share:0,depth:70,success:90,hours:200,dr:20}},
 {id:'ev', zh:'充电站 / 车队充电', en:'EV charging / fleet depot', mining:false,
  unitZh:'充电桩（个）', unitEn:'Chargers', thruZh:'单桩功率 kW（参考）', thruEn:'Charger power kW (reference)',
  focusZh:'充电可移时不可取消：把电量挪出峰值窗口，关注离站时限。默认值粗略估计。',
  focusEn:'Charging can shift in time but not disappear: move energy out of the peak window, mind departure deadlines. Defaults are rough estimates.',
  defaults:{capacityMW:4,units:80,unitKw:50,thru:50,hashprice:0.023,value:18,energy:6.0,tcrf:6.5,share:0,depth:80,success:85,hours:180,dr:20}}
];
function btLoadType(id){return BT_LOAD_TYPES.filter(function(t){return t.id===id})[0]||BT_LOAD_TYPES[0]}
var BT_SITE=(function(){
 var saved={};
 try{saved=JSON.parse(localStorage.getItem('biteel-site')||'{}')}catch(e){}
 var type=btLoadType(saved.type);
 var site={type:type.id};
 var d=type.defaults;
 Object.keys(d).forEach(function(k){
   var v=parseFloat(saved[k]);
   site[k]=(isFinite(v)&&v>0||v===0&&k!=='units'&&k!=='unitKw')?v:d[k];
 });
 site.loadKw=site.units*site.unitKw; // actual load basis, not nameplate
 return site;
})();
function btSiteSave(site){
 try{localStorage.setItem('biteel-site',JSON.stringify(site))}catch(e){}
}
function btSiteSummary(){
 var t=btLoadType(BT_SITE.type);
 var load=(BT_SITE.loadKw/1000).toFixed(BT_SITE.loadKw%1000?2:0);
 return BT.t('当前场地：'+t.zh+' · 铭牌 '+BT_SITE.capacityMW+' MW · '+BT_SITE.units.toLocaleString('en-US')+' 个单元 · 实际负荷约 '+load+' MW（默认值可改，见顶部「场地设置」）',
             'Current site: '+t.en+' · '+BT_SITE.capacityMW+' MW nameplate · '+BT_SITE.units.toLocaleString('en-US')+' units · actual load about '+load+' MW (defaults are editable — see Site setup at the top)');
}
