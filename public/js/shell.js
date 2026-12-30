// Biteel shared shell: header nav (desktop, 10 pages), one-row bottom nav
// (mobile, 5 core pages), footer. One source for all pages; page identity via
// <body data-page="forecast">. Nav labels are short so nothing scrolls.
(function(){
 var PAGES=[
  {id:'home',     href:'/',          label:BT.t('首页','Home'),     short:BT.t('首页','Home')},
  {id:'forecast', href:'/forecast',  label:BT.t('峰值预测','Peak'), short:BT.t('峰值','Peak')},
  {id:'prices',   href:'/prices',    label:BT.t('电价','Prices'), short:BT.t('电价','Prices')},
  {id:'simulator',href:'/simulator', label:BT.t('决策模拟','Simulator'), short:BT.t('模拟','Sim')},
  {id:'schedule', href:'/schedule',  label:BT.t('限电日程','Schedule'), short:BT.t('日程','Schedule')},
  {id:'ops',      href:'/ops',       label:BT.t('执行确认','Ops Confirmation'), short:BT.t('执行','Ops')},
  {id:'roles',    href:'/roles',     label:BT.t('角色','Roles'), short:BT.t('角色','Roles')},
  {id:'services', href:'/services', label:BT.t('服务','Services'), short:BT.t('服务','Services')},
  {id:'tools',    href:'/tools',    label:BT.t('工具','Tools'),    short:BT.t('工具','Tools')},
  {id:'about',    href:'/about',     label:BT.t('关于','About'),     short:BT.t('关于','About')}
 ];
 var cur=document.body.getAttribute('data-page')||'home';
 // IA v2 (2026-12-29, Sam): peers side by side, levels by logic.
 // Level 1 groups; level 2 pages inside each group (subnav row).
 var GROUPS=[
  {id:'home',href:'/',label:BT.t('首页','Home'),pages:['home']},
  {id:'daily',href:'/forecast',label:BT.t('每日决策','Daily Decisions'),pages:['forecast','prices','schedule','ops','simulator']},
  {id:'service',href:'/services',label:BT.t('服务与工具','Services & Tools'),pages:['services','tools']},
  {id:'roles',href:'/roles',label:BT.t('角色','Roles'),pages:['roles']},
  {id:'about',href:'/about',label:BT.t('关于','About'),pages:['about']}
 ];
 var curGroup=GROUPS.filter(function(g){return g.pages.indexOf(cur)>=0})[0]||GROUPS[0];

 var header=document.createElement('header');
 header.className='site-header';
 header.innerHTML='<div class="header-in">'
  +'<a class="brand" href="/" aria-label="Biteel home">'
  +'<img class="brand-mark" src="/assets/logo/icon-blue.svg" alt="" width="42" height="42">'
  +'<span class="brand-text">Biteel<small>'+BT.t('每一度电都可控','Every watt under control')+'</small></span></a>'
  +'<nav class="top-nav" aria-label="'+BT.t('主导航','Main navigation')+'">'
  +GROUPS.map(function(g){
     return '<a href="'+g.href+'"'+(g.id===curGroup.id?' class="on" aria-current="page"':'')+'>'+g.label+'</a>';
   }).join('')
  +'</nav>'
  +'<div class="lang-toggle" role="group" aria-label="Language / 语言">'
  +'<button type="button" data-lang="zh"'+(BT.lang==='zh'?' class="on" aria-current="true"':'')+'>中文</button>'
  +'<button type="button" data-lang="en"'+(BT.lang==='en'?' class="on" aria-current="true"':'')+'>EN</button></div></div>';
 // Region bar + site setup live OUTSIDE the sticky header, in normal
 // flow below it. Inside the header they made the sticky element 932px
 // tall on a phone (viewport 844px): the panel could not be scrolled
 // at all and its save button sat below the fold, unreachable — the
 // "stuck, janky swipe" Sam reported 2026-12-27. Sticky keeps only
 // logo + language, per his earlier requirement.
 var regionWrap=document.createElement('div');
 regionWrap.className='region-wrap';
 regionWrap.innerHTML=
  // Region bar: current selection is explicit; planned regions are
  // listed but disabled — data not connected, never faked as available.
  '<div class="region-bar">'
  +'<span class="sel-group"><label for="region-select">'+BT.t('区域','Region')+'</label>'
  +'<select id="region-select" aria-label="'+BT.t('选择电网区域','Select grid region')+'">'
  +BT_REGION_GROUPS.map(function(g){
     return '<optgroup label="'+(BT.lang==='en'?g.en:g.zh)+'">'
      +BT_REGIONS.filter(function(r){return r.group===g.id}).map(function(r){
         var live=r.status==='live';
         return '<option value="'+r.id+'"'+(r.id===BT_REGION.id?' selected':'')+(live?'':' disabled')+'>'
           +btRegionLabel(r)+(live?BT.t('（已接数据）',' (live data)'):BT.t('（规划中）',' (planned)'))
           +'</option>';
       }).join('')+'</optgroup>';
   }).join('')
  +'</select></span>'
  +(BT_REGION.id==='ercot'
    ?'<span class="sel-group"><label for="zone-select">'+BT.t('结算点','Zone')+'</label>'
     +'<select id="zone-select" aria-label="'+BT.t('选择结算点负荷区','Select settlement load zone')+'">'
     +BT_ZONES.map(function(z){
        return '<option value="'+z.id+'"'+(z.id===BT_ZONE.id?' selected':'')+'>'+btZoneLabel(z)+'</option>';
      }).join('')
     +'</select></span>'
    :'')
  +'<span class="sel-group"><label for="site-type-select">'+BT.t('负荷类型','Load type')+'</label>'
  +'<select id="site-type-select" aria-label="'+BT.t('选择负荷类型','Select load type')+'">'
  +BT_LOAD_TYPES.map(function(t){
     return '<option value="'+t.id+'"'+(t.id===BT_SITE.type?' selected':'')+'>'+(BT.lang==='en'?t.en:t.zh)+'</option>';
   }).join('')
  +'</select></span>'
  +'<button type="button" id="site-setup-btn" class="setup-btn" aria-expanded="false">'+BT.t('场地设置','Site setup')+'</button>'
  +'<span class="region-note">'+BT.t('峰值机制：','Peak mechanism: ')
  +(BT.lang==='en'?BT_REGION.peakMechanismEn:BT_REGION.peakMechanismZh)
  +BT.t('。规划中区域数据未接，不出数。',' Planned regions have no data connected and show no numbers.')
  +'</span></div>'
  +'<div id="site-setup" class="site-setup" hidden></div>';
 document.body.insertBefore(header,document.body.firstChild);
 if(curGroup.pages.length>1){
  var sub=document.createElement('nav'); sub.className='sub-nav';
  sub.setAttribute('aria-label',BT.t('本组页面','Pages in this group'));
  sub.innerHTML='<div class="sub-nav-in"><span class="sub-nav-group">'+curGroup.label+'</span>'
   +curGroup.pages.map(function(id){var p=PAGES.filter(function(x){return x.id===id})[0];
      return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>'}).join('')
   +'</div>';
  document.body.insertBefore(sub,header.nextSibling);
  document.body.insertBefore(regionWrap,sub.nextSibling);
 }else{
  document.body.insertBefore(regionWrap,header.nextSibling);
 }

 var footer=document.createElement('footer');
 footer.className='site-footer';
 footer.innerHTML='<div class="footer-in">'
  +'<p><b>Biteel</b> '+BT.t('是公开工具与方法论演示：所有参数为示例估计，不含任何具体场地合同信息。决策估算不是财务或法律意见。','is a public tool and methodology demo: all parameters are sample estimates, with no site-specific contract information. Decision estimates are not financial or legal advice.')+'</p>'
  +'<p class="footer-contact">'+BT.t('合作意向请联系','For partnership inquiries, contact')
  +' <a href="mailto:chuxinmin2015@gmail.com">chuxinmin2015@gmail.com</a></p>'
  +'<nav aria-label="'+BT.t('页脚导航','Footer navigation')+'">'
  +GROUPS.map(function(g){return '<span class="footer-group"><b>'+g.label+'</b>'
     +g.pages.map(function(id){var p=PAGES.filter(function(x){return x.id===id})[0];
        return '<a href="'+p.href+'">'+p.label+'</a>'}).join('')+'</span>'}).join('')
  +'</nav><p class="footer-note">'+BT.t('数据：'+BT_REGION.grid+' 公开报告 · Open-Meteo 天气 · 聚合复盘。biteel.com','Data: '+BT_REGION.grid+' public reports · Open-Meteo weather · aggregate reviews. biteel.com')+'</p></div>';
 document.body.appendChild(footer);

 // Mobile bottom nav: one row, 5 core pages of the daily decision loop
 // (Sam 2026-12-27). Home returns via the logo; Roles lives inside the
 // simulator page; About/method stay in desktop nav and footer links.
 var MOBILE=['forecast','prices','schedule','ops','simulator'];
 var bottom=document.createElement('nav');
 bottom.className='bottom-nav';
 bottom.setAttribute('aria-label',BT.t('手机导航','Mobile navigation'));
 bottom.innerHTML=MOBILE.map(function(id){
     var p=PAGES.filter(function(x){return x.id===id})[0];
     return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.short+'</a>';
   }).join('');
 document.body.appendChild(bottom);

 var zoneSel=document.getElementById('zone-select');
 if(zoneSel)zoneSel.onchange=function(){
   try{localStorage.setItem('biteel-zone',this.value)}catch(e){}
   location.reload();
 };
 var regionSel=document.getElementById('region-select');
 if(regionSel)regionSel.onchange=function(){
   try{localStorage.setItem('biteel-region',this.value)}catch(e){}
   location.reload();
 };
 var langBtns=document.querySelectorAll('.lang-toggle button');
 for(var i=0;i<langBtns.length;i++){langBtns[i].onclick=function(){BT.setLang(this.getAttribute('data-lang'))}}

 // Site setup panel: every initialization parameter in one place.
 // Defaults are the current example site; edits persist and reload so
 // every page recomputes from the same profile.
 var setupBtn=document.getElementById('site-setup-btn');
 var setupBox=document.getElementById('site-setup');
 function siteFields(){
  var t=btLoadType(BT_SITE.type);
  var F=[
   ['capacityMW',BT.t('铭牌容量 MW','Nameplate capacity (MW)'),'0.1'],
   ['units',BT.lang==='en'?t.unitEn:t.unitZh,'1'],
   ['unitKw',BT.t('单机/单柜功率 kW','Power per unit (kW)'),'0.01'],
   ['thru',BT.lang==='en'?t.thruEn:t.thruZh,'1']
  ];
  if(t.mining)F.push(['hashprice',BT.t('算力收入 $/TH/天（估计）','Hashrate revenue $/TH/day (estimate)'),'0.001']);
  else F.push(['value',BT.t('运行价值 分/kWh（估计）','Value of running ¢/kWh (estimate)'),'1']);
  F=F.concat([
   ['energy',BT.t('能量电价 分/kWh','Energy price ¢/kWh'),'0.1'],
   ['tcrf',BT.t('输电费率 $/kW·月','Transmission rate $/kW·month'),'0.1'],
   ['share',BT.t('场地方分成 %','Site host share %'),'1'],
   ['depth',BT.t('降载深度 %','Curtailment depth %'),'1'],
   ['success',BT.t('躲峰成功率 %','Peak-avoidance success %'),'1'],
   ['hours',BT.t('系统性躲峰限电 小时/年','Systematic curtailment hours/year'),'10'],
   ['dr',BT.t('需求响应补贴 $/kW·年','Demand response $/kW·year'),'1']
  ]);
  return F;
 }
 function renderSetup(){
  var t=btLoadType(BT_SITE.type);
  setupBox.innerHTML='<div class="setup-in"><p class="setup-focus"><b>'
   +(BT.lang==='en'?t.en:t.zh)+'</b> — '+(BT.lang==='en'?t.focusEn:t.focusZh)+'</p>'
   +'<div class="setup-grid">'
   +siteFields().map(function(f){
      return '<label>'+f[1]+'<input type="number" inputmode="decimal" step="'+f[2]+'" min="0" data-site="'+f[0]+'" value="'+BT_SITE[f[0]]+'"></label>';
    }).join('')
   +'</div><p class="setup-note">'+btSiteSummary()+'</p>'
   +'<div class="setup-actions"><button type="button" id="site-save" class="setup-save">'+BT.t('保存并全站生效','Save for the whole site')+'</button>'
   +'<button type="button" id="site-reset" class="setup-reset">'+BT.t('恢复默认设置','Reset to defaults')+'</button></div></div>';
  document.getElementById('site-save').onclick=function(){
   var site={type:BT_SITE.type};
   setupBox.querySelectorAll('[data-site]').forEach(function(inp){
     var v=parseFloat(inp.value); if(isFinite(v)&&v>=0)site[inp.getAttribute('data-site')]=v;
   });
   btSiteSave(site); location.reload();
  };
  document.getElementById('site-reset').onclick=function(){
   try{localStorage.removeItem('biteel-site')}catch(e){}
   location.reload();
  };
 }
 if(setupBtn&&setupBox){
  setupBtn.onclick=function(){
   var open=setupBox.hidden;
   if(open)renderSetup();
   setupBox.hidden=!open;
   setupBtn.setAttribute('aria-expanded',open?'true':'false');
   if(open){ // bring panel top under the slim sticky header
     var y=setupBox.getBoundingClientRect().top+window.scrollY-72;
     window.scrollTo(0,Math.max(0,y));
   }
  };
 }
 var typeSel=document.getElementById('site-type-select');
 if(typeSel)typeSel.onchange=function(){
   btSiteSave({type:this.value}); location.reload();
 };
 document.querySelectorAll('[data-site-summary]').forEach(function(el){el.textContent=btSiteSummary()});
})();
