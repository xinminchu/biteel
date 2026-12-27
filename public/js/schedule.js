// DAM curtailment schedule: public aggregate view only.
// Data: /data/dam-summary.json (monthly aggregates; no site-level daily schedule).
(function(){
  var el=document.getElementById('dam-summary'); if(!el) return;
  fetch('/data/dam-summary.json').then(function(r){return r.json()}).then(function(d){
    var maxH=Math.max.apply(null,d.months.map(function(m){return m.curtail_hours}).concat([1]));
    var html='<div class="kpis">'
      +'<div class="kpi"><div class="v">'+d.days+'</div><div class="k">整理天数（'+d.from+' 至 '+d.to+'）</div></div>'
      +'<div class="kpi"><div class="v">'+d.curtail_days+' 天 / '+d.curtail_hours+' 小时</div><div class="k">发生限电</div></div>'
      +'<div class="kpi"><div class="v">$'+d.threshold_usd_mwh+'/MWh</div><div class="k">实测限电阈值（日前价）</div></div>'
      +'<div class="kpi"><div class="v">$'+Math.round(d.saving_per_mw_total).toLocaleString()+'/MW</div><div class="k">期间限电节省合计（SLA 口径）</div></div></div>';
    html+='<p style="font-size:13px;margin:4px 0">规律：限电集中在傍晚时段（19–22 时占多数）与极端天气日；最高单日节省 $'+Math.round(d.max_daily_saving_per_mw).toLocaleString()+'/MW（'+d.max_daily_saving_date+'）。阈值判定无一例外：限电小时最低价 $'+d.min_curtail_price.toFixed(2)+'，不限电小时最高价 $'+d.max_run_price.toFixed(2)+'。</p>';
    html+='<div class="month-bars">'+d.months.map(function(m){
      var w=Math.round(m.curtail_hours/maxH*100);
      return '<div class="month-row"><span>'+m.month+'</span><div class="bar-track"><div class="bar-fill" style="width:'+w+'%"></div></div><span>'+m.curtail_hours+' 小时 · $'+Math.round(m.saving_per_mw).toLocaleString()+'/MW</span></div>';
    }).join('')+'</div>';
    el.innerHTML=html;
  }).catch(function(){el.innerHTML='<p style="font-size:13px;color:#a93226">聚合数据加载失败，请刷新。</p>'});
})();
