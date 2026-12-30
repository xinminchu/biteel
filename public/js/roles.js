// Role views: switching role re-reads the whole page as that person —
// what they pay, fear, check each morning, decide, and which ledger
// column is theirs. Share % still feeds the split view below.
var ROLES=[
 {name:BT.t('自营 · 矿机主','Self-operated · miner owner'),share:0,
  scene:BT.t('机器是你的，电表也是你的。挖多少归你，账单也一分不少全归你。','The machines are yours and so is the meter. Every coin mined is yours; so is every line of the bill.'),
  pays:BT.t('能量电价 + 输电费（12CP 分摊）+ 场地与运维。没有中间层替你挡任何一项。','Energy + transmission (12CP allocation) + site and operations. No middleman absorbs any of it.'),
  fears:BT.t('漏躲一个月峰值：半小时没降下来，输电费按满负荷记一整年。','Missing one monthly peak: half an hour at full load, billed as if it lasted all year.'),
  daily:BT.t('今晚候选窗口的概率、电价是否过盈亏线、本月峰值还剩多少余量。','Tonight\u2019s candidate-window probability, whether price is past break-even, and how much headroom is left under this month\u2019s peak.'),
  decides:BT.t('降不降、降多深、降多久——开关在你手里，账也在你手里。','Whether to curtail, how deep, how long. The switch and the bill are both yours.'),
  ledger:BT.t('全账：净收益 = 挖矿收入 − 能量 − 输电 − 限电损失。','The whole book: net = mining revenue − energy − transmission − curtailment loss.'),
  ask:BT.t('问自己：我的降载深度和成功率是实测的，还是拍脑袋的？','Ask yourself: are my curtailment depth and success rate measured, or guessed?'),
  link:'/forecast',linkZh:'去看峰值预测',linkEn:'Open Peak Forecast'},
 {name:BT.t('托管 · 矿机主','Hosted · miner owner'),share:20,
  scene:BT.t('机器是你的，电是别人打包卖你的。你买的是省心，怕的是打包价里埋的转嫁条款。','The machines are yours; power comes bundled from someone else. You bought peace of mind — the risk is the pass-through clause buried in the bundle.'),
  pays:BT.t('托管费或打包电价。输电费、容量费在不在里面，决定你实际付多少。','A hosting fee or bundled power price. Whether transmission and capacity sit inside it decides what you really pay.'),
  fears:BT.t('12CP 这种规则变化被一句「成本上升」全额转嫁给你，而躲峰省下的钱归托管方。','A rule change like 12CP passed through to you in full as \u201Crising costs,\u201D while the savings from peak avoidance stay with the host.'),
  daily:BT.t('托管方今天躲没躲峰、你的机器在线率、打包价和市场价的差距。','Whether the host bypassed today\u2019s peak, your fleet\u2019s uptime, and the gap between your bundled price and the market.'),
  decides:BT.t('签不签、续不续、要不要把转嫁上限写进合同。日常开关不在你手里。','Sign, renew, or demand a pass-through cap in writing. The daily switch is not yours.'),
  ledger:BT.t('你的栏：挖矿收入 − 托管费。输电那一栏在托管方账上，但会以转嫁的形式回来找你。','Your column: mining revenue − hosting fee. Transmission sits on the host\u2019s book, but returns to you as pass-through.'),
  ask:BT.t('问托管方：固定价含不含输电费？规则变化转嫁有没有上限？躲峰省的钱分不分？','Ask the host: does the fixed price include transmission? Is pass-through capped? Do peak-avoidance savings get shared?'),
  link:'/simulator',linkZh:'去算转嫁值多少钱',linkEn:'Price the pass-through'},
 {name:BT.t('联合挖矿','Joint mining'),share:30,
  scene:BT.t('一方出场地和电，一方出机器。赚钱时是伙伴，分账时是对手——除非账本是同一本。','One side brings site and power, the other brings machines. Partners when earning, opponents when splitting — unless the ledger is shared.'),
  pays:BT.t('按分成比例分净收益；但输电费账单先落到场地方头上，限电损失先落到矿机方头上。','Net returns split by share; but the transmission bill lands on the site side first, and curtailment losses land on the miner side first.'),
  fears:BT.t('分成基数没写清（毛收入还是净收益）、躲峰收益归谁没写清——激励反着来，谁都不躲峰。','An undefined split base (gross or net) and unassigned peak-avoidance savings — incentives point backward and nobody bypasses the peak.'),
  daily:BT.t('双方看同一页：候选窗口、谁确认执行、本月对账数。','Both sides read the same page: candidate windows, who confirmed execution, this month\u2019s reconciliation.'),
  decides:BT.t('共同决策：降载深度、分成基数、uptime 考核豁不豁免躲峰时段。','Joint calls: curtailment depth, the split base, and whether uptime targets exempt peak-avoidance hours.'),
  ledger:BT.t('两栏并排：场地方栏与矿机方栏，输电与限电损失各自显形，不许藏在净额里。','Two columns side by side: site side and miner side, with transmission and curtailment loss shown openly, never buried in a net figure.'),
  ask:BT.t('问对方：躲峰省下的输电费，按什么比例分？写进合同哪一条？','Ask the other side: in what ratio do we split transmission savings, and in which contract clause?'),
  link:'/roles',linkZh:'看下方分成视角',linkEn:'See the split view below'},
 {name:BT.t('场地方 · 场地主','Site host · site owner'),share:50,
  scene:BT.t('电表在你名下，输电费账单先到你手里。机器是不是你的，不影响账单先找你。','The meter is in your name and the transmission bill reaches you first, whoever owns the machines.'),
  pays:BT.t('输电费（12CP 分摊）、场地成本；再通过租金、分成或转嫁收回来。','Transmission (12CP allocation) and site costs, recovered through rent, share, or pass-through.'),
  fears:BT.t('执行方不躲峰：省下的钱不归他，他就没有动力为那半小时停机——账却记在你头上。','The operator not bypassing: if the savings are not theirs, they have no reason to stop for that half-hour — and the bill is yours.'),
  daily:BT.t('候选日有没有人确认执行、本月峰值躲没躲过、转嫁额度还剩多少。','Whether anyone confirmed execution on candidate days, whether this month\u2019s peak was bypassed, and how much pass-through room remains.'),
  decides:BT.t('转嫁上限、激励分成、把灵活性卖给需求响应还是留给躲峰。','Pass-through caps, incentive shares, and whether flexibility is sold into demand response or kept for peak avoidance.'),
  ledger:BT.t('你的栏：分成/租金收入 − 输电费。躲峰质量直接改写这一栏。','Your column: share/rent income − transmission. Peak-avoidance quality rewrites this column directly.'),
  ask:BT.t('问执行方：候选日谁确认、几点前确认、漏躲一次谁承担？','Ask the operator: who confirms on candidate days, by what time, and who pays for a miss?'),
  link:'/ops',linkZh:'去看执行确认',linkEn:'Open Ops Confirmation'},
 {name:BT.t('投资者','Investor'),share:30,
  scene:BT.t('你不碰开关，也不接账单。你买的是未来几年的现金流，怕的是假设一变、结论翻面。','You touch no switch and receive no bill. You are buying future cash flow, and your risk is an assumption changing and flipping the conclusion.'),
  pays:BT.t('出资额。回报来自净收益分成，电价与输电费先从毛收入里扣掉再轮到你。','Your capital. Returns come from a share of net returns, after energy and transmission are taken out of gross revenue.'),
  fears:BT.t('电价结构变化（4CP→12CP 这种）、币价与难度双杀、合同里没写的转嫁与执行权。','Power-cost structure changes (4CP to 12CP is the type specimen), coin price and difficulty falling together, and unwritten pass-through or control rights.'),
  daily:BT.t('不用每天看。每月看对账：躲对几次、误报几次、净收益对假设偏了多少。','Not daily. Monthly reconciliation: clean bypasses, false alarms, and how far net returns drifted from assumptions.'),
  decides:BT.t('投不投、投多少、要什么保护条款（转嫁上限、信息权、退出）。','Whether to invest, how much, and which protections to demand (pass-through caps, information rights, exit).'),
  ledger:BT.t('你的栏：分成现金流与敏感度——币价、电价、躲峰成功率各动一格，结论在哪翻转。','Your column: share cash flow and sensitivities — move coin price, power price, and success rate one notch each and see where the conclusion flips.'),
  ask:BT.t('问项目方：把躲峰成功率从 90% 降到 50%，这笔账还成立吗？','Ask the project: drop the peak-avoidance success rate from 90% to 50% — does the deal still work?'),
  link:'/simulator',linkZh:'去拖敏感度',linkEn:'Drag the sensitivities'},
 {name:BT.t('运维','Operations'),share:30,
  scene:BT.t('账单不归你，半小时归你。老板一年多花几十万，往往就差你那天有没有确认。','The bill is not yours; the half-hour is. A year of extra cost often comes down to whether you confirmed that day.'),
  pays:BT.t('不付电费，付的是责任：候选日确认、执行记录、漏躲复盘。','Not the power bill — the responsibility: candidate-day confirmation, execution records, missed-peak reviews.'),
  fears:BT.t('没人确认、确认了没执行、执行了没记录——三种「以为躲了」。','Nobody confirmed, confirmed but not executed, executed but not recorded — three ways to only think you bypassed.'),
  daily:BT.t('今日候选窗口、确认截止时间、报警升级链、本月已躲/已漏清单。','Today\u2019s candidate window, the confirmation deadline, the escalation chain, and this month\u2019s bypassed/missed list.'),
  decides:BT.t('按预授权 SOP 执行降载，或明确记录「知情不降」及理由。','Execute curtailment under the pre-authorized SOP, or record an informed decision not to, with the reason.'),
  ledger:BT.t('你的栏：躲对次数、误报次数、确认时延。KPI 是躲对峰值半小时，不是 uptime 数字本身。','Your column: clean bypasses, false alarms, confirmation latency. The KPI is bypassing the peak half-hour, not the uptime number itself.'),
  ask:BT.t('问老板：uptime 考核豁不豁免躲峰时段？不豁免，我就不敢停机。','Ask the boss: do uptime targets exempt peak-avoidance hours? If not, I cannot afford to stop the machines.'),
  link:'/ops',linkZh:'去看每日行动',linkEn:'Open daily actions'}
];
var roleEl=document.getElementById('roles');
if(roleEl){
function row(label,val){
 return '<div class="role-row"><dt>'+label+'</dt><dd>'+val+'</dd></div>';
}
function setRole(i){
 roleEl.querySelectorAll('button').forEach(function(b,j){b.className=j===i?'on':'';b.setAttribute('aria-pressed',j===i?'true':'false')});
 var r=ROLES[i];
 var d=document.getElementById('role-detail');
 if(d){
  d.innerHTML='<p class="role-scene">'+r.scene+'</p><dl class="role-grid">'
   +row(BT.t('他付什么','What they pay'),r.pays)
   +row(BT.t('他怕什么','What they fear'),r.fears)
   +row(BT.t('每天看什么','What they check'),r.daily)
   +row(BT.t('他的决策','Their decision'),r.decides)
   +row(BT.t('账本哪一栏','Their ledger column'),r.ledger)
   +row(BT.t('谈判时问一句','One question to ask'),r.ask)
   +'</dl><p class="note"><a href="'+r.link+'">'+BT.t(r.linkZh,r.linkEn)+' →</a></p>';
 }
 state.share=r.share;
 var inp=document.querySelectorAll('#controls input')[7];
 if(inp){inp.value=r.share;document.getElementById('v-share').textContent=r.share+'%';}
 render();
}
roleEl.innerHTML=ROLES.map(function(r,i){return '<button type="button" data-i="'+i+'">'+r.name+'</button>'}).join('');
roleEl.querySelectorAll('button').forEach(function(b){b.onclick=function(){setRole(+b.dataset.i)}});
setRole(2);
}
