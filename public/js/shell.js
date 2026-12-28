// Biteel shared shell: header nav (desktop, 8 pages), one-row bottom nav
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
  {id:'about',    href:'/about',     label:BT.t('关于','About'),     short:BT.t('关于','About')}
 ];
 var cur=document.body.getAttribute('data-page')||'home';

 var header=document.createElement('header');
 header.className='site-header';
 header.innerHTML='<div class="header-in">'
  +'<a class="brand" href="/" aria-label="Biteel home">'
  +'<img class="brand-mark" src="/assets/logo/icon-blue.svg" alt="" width="42" height="42">'
  +'<span class="brand-text">Biteel<small>'+BT.t('每一度电都可控','Every watt under control')+'</small></span></a>'
  +'<nav class="top-nav" aria-label="'+BT.t('主导航','Main navigation')+'">'
  +PAGES.map(function(p){
     return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>';
   }).join('')
  +'</nav>'
  +'<div class="lang-toggle" role="group" aria-label="Language / 语言">'
  +'<button type="button" data-lang="zh"'+(BT.lang==='zh'?' class="on" aria-current="true"':'')+'>中文</button>'
  +'<button type="button" data-lang="en"'+(BT.lang==='en'?' class="on" aria-current="true"':'')+'>EN</button></div></div>'
  // Region bar: current selection is explicit; planned regions are
  // listed but disabled — data not connected, never faked as available.
  +'<div class="region-bar"><label for="region-select">'+BT.t('当前选择','Current region')+'</label>'
  +'<select id="region-select" aria-label="'+BT.t('选择电网区域','Select grid region')+'">'
  +BT_REGIONS.map(function(r){
     var live=r.status==='live';
     return '<option value="'+r.id+'"'+(r.id===BT_REGION.id?' selected':'')+(live?'':' disabled')+'>'
       +btRegionLabel(r)+(live?BT.t('（已接数据）',' (live data)'):BT.t('（规划中 · 数据未接）',' (planned · no data yet)'))
       +'</option>';
   }).join('')
  +'</select>'
  +(BT_REGION.id==='ercot'
    ?'<label for="zone-select">'+BT.t('结算点','Settlement zone')+'</label>'
     +'<select id="zone-select" aria-label="'+BT.t('选择结算点负荷区','Select settlement load zone')+'">'
     +BT_ZONES.map(function(z){
        return '<option value="'+z.id+'"'+(z.id===BT_ZONE.id?' selected':'')+'>'+btZoneLabel(z)+'</option>';
      }).join('')
     +'</select>'
    :'')
  +'<span class="region-note">'+BT.t('峰值机制：','Peak mechanism: ')
  +(BT.lang==='en'?BT_REGION.peakMechanismEn:BT_REGION.peakMechanismZh)
  +BT.t('。其他区域在规划中，接入后在此切换。',' Other regions are planned; switch here once connected.')
  +'</span></div>';
 document.body.insertBefore(header,document.body.firstChild);

 var footer=document.createElement('footer');
 footer.className='site-footer';
 footer.innerHTML='<div class="footer-in">'
  +'<p><b>Biteel</b> '+BT.t('是公开工具与方法论演示：所有参数为示例估计，不含任何具体场地合同信息。决策估算不是财务或法律意见。','is a public tool and methodology demo: all parameters are sample estimates, with no site-specific contract information. Decision estimates are not financial or legal advice.')+'</p>'
  +'<nav aria-label="'+BT.t('页脚导航','Footer navigation')+'">'
  +PAGES.map(function(p){return '<a href="'+p.href+'">'+p.label+'</a>'}).join('')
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
})();
