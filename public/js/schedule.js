// DAM curtailment schedule: public aggregate view only.
// Data: /data/dam-summary.json (monthly aggregates; no site-level daily schedule).
(function(){
  var el=document.getElementById('dam-summary'); if(!el) return;
  fetch('/data/dam-summary.json').then(function(r){return r.json()}).then(function(d){
    var maxH=Math.max.apply(null,d.months.map(function(m){return m.curtail_hours}).concat([1]));
    var html='<div class="kpis">'
      +'<div class="kpi"><div class="v">'+d.days+'</div><div class="k">'+BT.t('整理天数（'+d.from+' 至 '+d.to+'）','Days covered ('+d.from+' to '+d.to+')')+'</div></div>'
      +'<div class="kpi"><div class="v">'+d.curtail_days+BT.t(' 天 / ',' days / ')+d.curtail_hours+BT.t(' 小时',' hours')+'</div><div class="k">'+BT.t('发生限电','with curtailment')+'</div></div>'
      +'<div class="kpi"><div class="v">$'+d.threshold_usd_mwh+'/MWh</div><div class="k">'+BT.t('实测限电阈值（日前价）','Observed curtailment threshold (day-ahead price)')+'</div></div>'
      +'<div class="kpi"><div class="v">$'+Math.round(d.saving_per_mw_total).toLocaleString()+'/MW</div><div class="k">'+BT.t('期间限电节省合计（SLA 口径）','Total curtailment savings over the period (SLA basis)')+'</div></div></div>';
    html+='<p style="font-size:13px;margin:4px 0">'+BT.t('规律：限电集中在傍晚时段（19–22 时占多数）与极端天气日；最高单日节省 $','Pattern: curtailment clusters in the evening (mostly 19:00–22:00) and on extreme-weather days; the biggest single-day saving was $')+Math.round(d.max_daily_saving_per_mw).toLocaleString()+BT.t('/MW（','/MW (')+d.max_daily_saving_date+BT.t('）。阈值判定无一例外：限电小时最低价 $','). The threshold held without exception: the lowest price in a curtailed hour was $')+d.min_curtail_price.toFixed(2)+BT.t('，不限电小时最高价 $',', and the highest price in a running hour was $')+d.max_run_price.toFixed(2)+BT.t('。','.')+'</p>';
    html+='<div class="month-bars">'+d.months.map(function(m){
      var w=Math.round(m.curtail_hours/maxH*100);
      return '<div class="month-row"><span>'+m.month+'</span><div class="bar-track"><div class="bar-fill" style="width:'+w+'%"></div></div><span>'+m.curtail_hours+BT.t(' 小时 · $',' hours · $')+Math.round(m.saving_per_mw).toLocaleString()+'/MW</span></div>';
    }).join('')+'</div>';
    el.innerHTML=html;
  }).catch(function(){el.innerHTML=BT.t('<p style="font-size:13px;color:#a93226">聚合数据加载失败，请刷新。</p>','<p style="font-size:13px;color:#a93226">Aggregate data failed to load. Please refresh.</p>')});
})();
