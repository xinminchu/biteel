// Biteel region registry — the single place regions are defined.
// Adding a region = add one entry here (status:'live') + its data source
// behind /api/forecast?region=<id> and /api/prices?region=<id>.
// Planned regions are listed honestly as not connected; the UI disables
// them instead of pretending their data exists. Page code must read the
// current region from BT_REGION, never hard-code a grid or state name.
var BT_REGIONS=[
 {id:'ercot', group:'us', grid:'ERCOT', areaZh:'德克萨斯', areaEn:'Texas', status:'live',
  settlement:'LZ_NORTH', peakMechanismZh:'12CP 月峰值分摊', peakMechanismEn:'12CP monthly-peak allocation'},
 {id:'spp', group:'us',   grid:'SPP',   areaZh:'Oklahoma 等', areaEn:'Oklahoma & neighbors', status:'planned',
  settlement:null, peakMechanismZh:'待核（区域输电费机制不同）', peakMechanismEn:'TBD (different transmission mechanism)'},
 {id:'duke', group:'us',  grid:'Duke',  areaZh:'北卡罗来纳', areaEn:'North Carolina', status:'planned',
  settlement:null, peakMechanismZh:'待核（公用事业费率结构）', peakMechanismEn:'TBD (utility tariff structure)'},
 {id:'pjm', group:'us',   grid:'PJM',   areaZh:'中大西洋/中西部', areaEn:'Mid-Atlantic / Midwest', status:'planned',
  settlement:null, peakMechanismZh:'待核（5CP 等机制）', peakMechanismEn:'TBD (5CP-style mechanism)'},
 {id:'miso', group:'us',  grid:'MISO',  areaZh:'中西部/南部', areaEn:'Midwest / South', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'caiso', group:'us', grid:'CAISO', areaZh:'加利福尼亚', areaEn:'California', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'nyiso', group:'us', grid:'NYISO', areaZh:'纽约', areaEn:'New York', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'isone', group:'us', grid:'ISO-NE', areaZh:'新英格兰', areaEn:'New England', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'ieso', group:'ca', grid:'IESO', areaZh:'安大略（加拿大）', areaEn:'Ontario (Canada)', status:'planned',
  settlement:null, peakMechanismZh:'待核（Global Adjustment 峰值分摊类机制）', peakMechanismEn:'TBD (Global Adjustment peak allocation)'},
 {id:'aeso', group:'ca', grid:'AESO', areaZh:'阿尔伯塔（加拿大）', areaEn:'Alberta (Canada)', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'bchydro', group:'ca', grid:'BC Hydro', areaZh:'不列颠哥伦比亚（加拿大）', areaEn:'British Columbia (Canada)', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'entsoe-de', group:'eu', grid:'ENTSO-E', areaZh:'德国（欧洲）', areaEn:'Germany (Europe)', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'nordpool', group:'eu', grid:'Nord Pool', areaZh:'北欧（欧洲）', areaEn:'Nordics (Europe)', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'neso', group:'eu', grid:'NESO', areaZh:'英国', areaEn:'Great Britain', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'nem', group:'other', grid:'NEM', areaZh:'澳大利亚东部', areaEn:'Eastern Australia', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'},
 {id:'jepx', group:'other', grid:'JEPX', areaZh:'日本', areaEn:'Japan', status:'planned',
  settlement:null, peakMechanismZh:'待核', peakMechanismEn:'TBD'}
];
var BT_REGION_GROUPS=[
 {id:'us', zh:'美国', en:'United States'},
 {id:'ca', zh:'加拿大', en:'Canada'},
 {id:'eu', zh:'欧洲', en:'Europe'},
 {id:'other', zh:'其他国家', en:'Other countries'}
];
var BT_REGION=(function(){
 var saved=null;
 try{saved=localStorage.getItem('biteel-region')}catch(e){}
 var live=BT_REGIONS.filter(function(r){return r.status==='live'});
 var cur=live.filter(function(r){return r.id===saved})[0]||live[0];
 return cur;
})();
function btRegionLabel(r){
 return r.grid+' · '+(BT.lang==='en'?r.areaEn:r.areaZh);
}
// ERCOT load-zone settlement points. LZ_NORTH is the current default
// (site contract basis); the user can switch, choice is remembered.
var BT_ZONES=[
 {id:'LZ_NORTH',   zh:'北区',   en:'North'},
 {id:'LZ_SOUTH',   zh:'南区',   en:'South'},
 {id:'LZ_HOUSTON', zh:'休斯顿区', en:'Houston'},
 {id:'LZ_WEST',    zh:'西区',   en:'West'}
];
var BT_ZONE=(function(){
 var saved=null;
 try{saved=localStorage.getItem('biteel-zone')}catch(e){}
 return BT_ZONES.filter(function(z){return z.id===saved})[0]||BT_ZONES[0];
})();
function btZoneLabel(z){
 z=z||BT_ZONE;
 return z.id+' · '+(BT.lang==='en'?z.en:z.zh);
}
function btApi(path){ // region+zone-scoped data endpoint
 return path+(path.indexOf('?')>=0?'&':'?')+'region='+BT_REGION.id+'&zone='+BT_ZONE.id;
}
