// Biteel shared shell: header nav (desktop), bottom nav + "more" sheet
// (mobile), footer. One source for all pages; page identity via
// <body data-page="forecast">. Nav labels are short so nothing scrolls.
(function(){
 var PAGES=[
  {id:'home',     href:'/',          label:'首页',     short:'首页'},
  {id:'forecast', href:'/forecast',  label:'峰值预测', short:'峰值'},
  {id:'prices',   href:'/prices',    label:'电价与降载', short:'电价'},
  {id:'simulator',href:'/simulator', label:'决策模拟', short:'模拟'},
  {id:'schedule', href:'/schedule',  label:'限电日程', short:'日程'},
  {id:'ops',      href:'/ops',       label:'执行闭环', short:'执行'},
  {id:'roles',    href:'/roles',     label:'多角色视角', short:'角色'},
  {id:'method',   href:'/method',    label:'方法与报告', short:'方法'},
  {id:'about',    href:'/about',     label:'关于',     short:'关于'}
 ];
 var cur=document.body.getAttribute('data-page')||'home';
 var primary=['home','forecast','prices','simulator'];
 var inMore=primary.indexOf(cur)<0;

 var header=document.createElement('header');
 header.className='site-header';
 header.innerHTML='<div class="header-in">'
  +'<a class="brand" href="/" aria-label="Biteel 首页"><span class="brand-mark">B</span>'
  +'<span class="brand-text">Biteel<small>大负荷电力决策层</small></span></a>'
  +'<nav class="top-nav" aria-label="主导航">'
  +PAGES.map(function(p){
     return '<a href="'+p.href+'"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>';
   }).join('')
  +'</nav></div>';
 document.body.insertBefore(header,document.body.firstChild);

 var footer=document.createElement('footer');
 footer.className='site-footer';
 footer.innerHTML='<div class="footer-in">'
  +'<p><b>Biteel</b> 是公开工具与方法论演示：所有参数为示例估计，不含任何具体场地合同信息。决策估算不是财务或法律意见。</p>'
  +'<nav aria-label="页脚导航">'
  +PAGES.map(function(p){return '<a href="'+p.href+'">'+p.label+'</a>'}).join('')
  +'</nav><p class="footer-note">数据：ERCOT 公开报告 · Open-Meteo 天气 · 聚合复盘。biteel.com</p></div>';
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
  +(inMore?' class="on"':'')+'>更多</button>';
 document.body.appendChild(bottom);

 var sheet=document.createElement('div');
 sheet.className='more-sheet';
 sheet.id='more-sheet';
 sheet.hidden=true;
 sheet.innerHTML='<div class="more-backdrop" id="more-backdrop"></div>'
  +'<div class="more-panel" role="menu" aria-label="更多页面">'
  +PAGES.filter(function(p){return primary.indexOf(p.id)<0})
    .map(function(p){
      return '<a href="'+p.href+'" role="menuitem"'+(p.id===cur?' class="on" aria-current="page"':'')+'>'+p.label+'</a>';
    }).join('')
  +'<button type="button" id="more-close">关闭</button></div>';
 document.body.appendChild(sheet);

 function setSheet(open){
  sheet.hidden=!open;
  document.getElementById('more-btn').setAttribute('aria-expanded',open?'true':'false');
  document.body.style.overflow=open?'hidden':'';
 }
 document.getElementById('more-btn').onclick=function(){setSheet(sheet.hidden)};
 document.getElementById('more-close').onclick=function(){setSheet(false)};
 document.getElementById('more-backdrop').onclick=function(){setSheet(false)};
 document.addEventListener('keydown',function(e){if(e.key==='Escape')setSheet(false)});
})();
