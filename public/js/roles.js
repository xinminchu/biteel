var ROLES=[
 {name:BT.t('自营 · 矿机主','Self-operated · miner owner'),share:0,note:BT.t('自营：输电费与躲峰收益全归自己。关注点：躲峰执行质量、需求响应变现、电价合同结构。','Self-operated: transmission charges and peak-avoidance gains are all yours. Watch: how well peak avoidance is executed, demand-response monetization, and the structure of your power contract.')},
 {name:BT.t('托管 · 矿机主','Hosted · miner owner'),share:20,note:BT.t('托管：托管费/电价打包时，输电费转嫁条款是总开关。关注点：固定价是否含输电费、uptime 考核是否豁免躲峰。','Hosted: when hosting fees and power are bundled, the clause that passes through transmission charges is the master switch. Watch: whether the fixed price includes transmission charges, and whether uptime targets exempt peak-avoidance curtailment.')},
 {name:BT.t('联合挖矿','Joint mining'),share:30,note:BT.t('联合挖矿：一方出场地电力、一方出矿机。关注点：分成基数（毛/净）、躲峰收益共享、限电执行权。','Joint mining: one side brings the site and power, the other brings the miners. Watch: what the revenue share is calculated on (gross or net), how peak-avoidance gains are shared, and who controls curtailment.')},
 {name:BT.t('场地方 · 场地主','Site host · site owner'),share:50,note:BT.t('场地方：输电费账单先到你手里。关注点：躲峰执行、转嫁上限、把灵活性卖给需求响应。','Site host: the transmission bill lands with you first. Watch: peak-avoidance execution, caps on pass-through, and selling flexibility into demand response.')},
 {name:BT.t('投资者','Investor'),share:30,note:BT.t('投资者：看净收益对 BTC 价/难度/电价的敏感度。拖动 hashprice 与电价，看结论在什么区间翻转。','Investor: watch how net returns respond to BTC price, difficulty, and power price. Drag hashprice and power price to see where the conclusion flips.')},
 {name:BT.t('运维','Operations'),share:30,note:BT.t('运维：看每日行动清单与候选窗口。你的 KPI 是躲对峰值半小时的次数，不是 uptime 数字本身。','Operations: watch the daily action list and candidate windows. Your KPI is how often you bypass the peak half-hour, not the uptime number itself.')}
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
