// Biteel shared shell: header nav (desktop), bottom nav + "more" sheet
// (mobile), footer. One source for all pages; page identity via
// <body data-page="forecast">. Nav labels are short so nothing scrolls.
(function(){
 var PAGES=[
  {id:'home',     href:'/',          label:BT.t('首页','Home'),     short:BT.t('首页','Home')},
  {id:'forecast', href:'/forecast',  label:BT.t('峰值预测','Peak forecast'), short:BT.t('峰值','Peak')},
  {id:'prices',   href:'/prices',    label:BT.t('电价与降载','Prices & curtailment'), short:BT.t('电价','Prices')},
  {id:'simulator',href:'/simulator', label:BT.t('决策模拟','Decision simulator'), short:BT.t('模拟','Sim')},
  {id:'schedule', href:'/schedule',  label:BT.t('限电日程','Curtailment schedule'), short:BT.t('日程','Sched')},
  {id:'ops',      href:'/ops',       label:BT.t('执行闭环','Execution loop'), short:BT.t('执行','Ops')},
  {id:'roles',    href:'/roles',     label:BT.t('多角色视角','Roles & viewpoints'), short:BT.t('角色','Roles')},
  {id:'method',   href:'/method',    label:BT.t('方法与报告','Method & reports'), short:BT.t('方法','Method')},
  {id:'about',    href:'/about',     label:BT.t('关于','About'),     short:BT.t('关于','About')}
 ];
 var cur=document.body.getAttribute('data-page')||'home';
 var primary=['home','forecast','prices','simulator'];
 var inMore=primary.indexOf(cur)<0;

 var header=document.createElement('header');
 header.className='site-header';
 header.innerHTML='<div class="header-in">'
  +'<a class="brand" href="/" aria-label="Biteel home">'
  +'<img class="brand-mark" src="/assets/logo/icon-blue.svg" alt="" width="42" height="42">'
  +'<span class="brand-text">Biteel<small>'+BT.t('每一度电，算清楚再用。','Every megawatt, decided.')+'</small></span></a>'
  +'<nav class="top-nav" aria-label="'+BT.t('主导航','Main navigation')+'">'
  +PAGES.map(function(p){
     return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>';
   }).join('')
  +'</nav>'
  +'<div class="lang-toggle" role="group" aria-label="Language / 语言">'
  +'<button type="button" data-lang="zh"'+(BT.lang==='zh'?' class="on" aria-current="true"':'')+'>中文</button>'
  +'<button type="button" data-lang="en"'+(BT.lang==='en'?' class="on" aria-current="true"':'')+'>EN</button></div></div>';
 document.body.insertBefore(header,document.body.firstChild);

 var footer=document.createElement('footer');
 footer.className='site-footer';
 footer.innerHTML='<div class="footer-in">'
  +'<p><b>Biteel</b> '+BT.t('是公开工具与方法论演示：所有参数为示例估计，不含任何具体场地合同信息。决策估算不是财务或法律意见。','is a public tool and methodology demo: all parameters are sample estimates, with no site-specific contract information. Decision estimates are not financial or legal advice.')+'</p>'
  +'<nav aria-label="'+BT.t('页脚导航','Footer navigation')+'">'
  +PAGES.map(function(p){return '<a href="'+p.href+'">'+p.label+'</a>'}).join('')
  +'</nav><p class="footer-note">'+BT.t('数据：ERCOT 公开报告 · Open-Meteo 天气 · 聚合复盘。biteel.com','Data: ERCOT public reports · Open-Meteo weather · aggregate reviews. biteel.com')+'</p></div>';
 document.body.appendChild(footer);

 // Mobile bottom nav: 4 primary + more sheet (no horizontal scrolling).
 var bottom=document.createElement('nav');
 bottom.className='bottom-nav';
 bottom.setAttribute('aria-label','手机导航');
 bottom.innerHTML=PAGES.filter(function(p){return primary.indexOf(p.id)>=0})
   .map(function(p){
     return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.short+'</a>';
   }).join('')
  +'<button type="button" id="more-btn" aria-haspopup="true" aria-expanded="false"'
  +(inMore?' class="on"':'')+'>'+BT.t('更多','More')+'</button>';
 document.body.appendChild(bottom);

 var sheet=document.createElement('div');
 sheet.className='more-sheet';
 sheet.id='more-sheet';
 sheet.hidden=true;
 sheet.innerHTML='<div class="more-backdrop" id="more-backdrop"></div>'
  +'<div class="more-panel" role="menu" aria-label="'+BT.t('更多页面','More pages')+'">'
  +PAGES.filter(function(p){return primary.indexOf(p.id)<0})
    .map(function(p){
      return '<a href="'+p.href+'" role="menuitem"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>';
    }).join('')
  +'<button type="button" id="more-close">'+BT.t('关闭','Close')+'</button></div>';
 document.body.appendChild(sheet);

 function setSheet(open){
  sheet.hidden=!open;
  document.getElementById('more-btn').setAttribute('aria-expanded',open?'true':'false');
  document.body.style.overflow=open?'hidden':'';
 }
 document.getElementById('more-btn').onclick=function(){setSheet(sheet.hidden)};
 document.getElementById('more-close').onclick=function(){setSheet(false)};
 document.getElementById('more-backdrop').onclick=function(){setSheet(false)};
 var langBtns=document.querySelectorAll('.lang-toggle button');
 for(var i=0;i<langBtns.length;i++){langBtns[i].onclick=function(){BT.setLang(this.getAttribute('data-lang'))}}
 document.addEventListener('keydown',function(e){if(e.key==='Escape')setSheet(false)});
})();
