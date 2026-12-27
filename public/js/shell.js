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
  {id:'ops',      href:'/ops',       label:BT.t('执行闭环','Ops'), short:BT.t('执行','Ops')},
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

 var langBtns=document.querySelectorAll('.lang-toggle button');
 for(var i=0;i<langBtns.length;i++){langBtns[i].onclick=function(){BT.setLang(this.getAttribute('data-lang'))}}
})();
