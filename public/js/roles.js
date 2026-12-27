var ROLES=[
 {name:'自营 · 矿机主',share:0,note:'自营：输电费与躲峰收益全归自己。关注点：躲峰执行质量、需求响应变现、电价合同结构。'},
 {name:'托管 · 矿机主',share:20,note:'托管：托管费/电价打包时，输电费转嫁条款是总开关。关注点：固定价是否含输电费、uptime 考核是否豁免躲峰。'},
 {name:'联合挖矿',share:30,note:'联合挖矿：一方出场地电力、一方出矿机。关注点：分成基数（毛/净）、躲峰收益共享、限电执行权。'},
 {name:'场地方 · 场地主',share:50,note:'场地方：输电费账单先到你手里。关注点：躲峰执行、转嫁上限、把灵活性卖给需求响应。'},
 {name:'投资者',share:30,note:'投资者：看净收益对 BTC 价/难度/电价的敏感度。拖动 hashprice 与电价，看结论在什么区间翻转。'},
 {name:'运维',share:30,note:'运维：看每日行动清单与候选窗口。你的 KPI 是躲对峰值半小时的次数，不是 uptime 数字本身。'}
];
var roleEl=document.getElementById('roles');
if(roleEl){
function setRole(i){
 roleEl.querySelectorAll('button').forEach(function(b,j){b.className=j===i?'on':''});
 document.getElementById('role-note').textContent=ROLES[i].note;
 state.share=ROLES[i].share;
 var inp=document.querySelectorAll('#controls input')[7];
 if(inp){inp.value=ROLES[i].share;document.getElementById('v-share').textContent=ROLES[i].share+'%';}
 render();
}
roleEl.innerHTML=ROLES.map(function(r,i){return '<button data-i="'+i+'">'+r.name+'</button>'}).join('');
roleEl.querySelectorAll('button').forEach(function(b){b.onclick=function(){setRole(+b.dataset.i)}});
setRole(2);
}
