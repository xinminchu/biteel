// Smoke: summary data shape + multi-page files + nav shell. Run: node tests/smoke.mjs
import { readFileSync, existsSync } from 'fs';
const s = JSON.parse(readFileSync('public/data/dam-summary.json', 'utf8'));
console.assert(s.days > 0 && s.months.length > 0, 'summary empty');
console.assert(s.threshold_usd_mwh === 140, 'threshold');
const pages = ['index','forecast','prices','simulator','schedule','ops','roles','services','tools','about'];
for (const p of pages) {
  const f = `public/${p}.html`;
  console.assert(existsSync(f), 'missing ' + f);
  const html = readFileSync(f, 'utf8');
  console.assert(html.includes('/js/shell.js'), f + ' missing shell nav');
  console.assert(html.includes('width=device-width'), f + ' missing viewport');
}
for (const f of ['public/css/biteel.css','public/js/core.js','public/js/shell.js','public/js/home.js',
                 'public/js/schedule.js','api/prices.js','api/forecast.js'])
  console.assert(existsSync(f), 'missing ' + f);
const shell = readFileSync('public/js/shell.js', 'utf8');
for (const href of ['/forecast','/prices','/simulator','/schedule','/ops','/roles','/services','/tools','/about'])
  console.assert(shell.includes(href), 'nav missing ' + href);
console.log('smoke ok', s.days, 'days', s.months.length, 'months', pages.length, 'pages');

console.assert(!shell.includes("href:'/method'"), 'method must not be a nav item');
const aboutHtml = readFileSync('public/about.html', 'utf8');
console.assert(aboutHtml.includes('id="method"'), 'about missing method section');
const methodHtml = readFileSync('public/method.html', 'utf8');
console.assert(methodHtml.includes('/about#method'), 'method redirect missing');

// Batch 2026-12-27 evening: sticky header, simulator layers, regions
const css = readFileSync('public/css/biteel.css', 'utf8');
console.assert(css.includes('overflow-x:clip'), 'sticky fix missing (overflow-x:clip)');
console.assert(css.includes('.site-header{position:sticky'), 'header not sticky');
const regions = readFileSync('public/js/regions.js', 'utf8');
for (const id of ['ercot','spp','duke','pjm','miso','caiso'])
  console.assert(regions.includes("id:'"+id+"'"), 'region missing ' + id);
console.assert(shell.includes('region-select'), 'region selector missing in shell');
for (const p of pages) {
  const html = readFileSync(`public/${p}.html`, 'utf8');
  console.assert(html.includes('/js/regions.js'), p + ' missing regions.js');
}
const simHtml = readFileSync('public/simulator.html', 'utf8');
console.assert(simHtml.includes('today-choice') && simHtml.includes('policy-defs'), 'simulator layers missing');
const core = readFileSync('public/js/core.js', 'utf8');
for (const n of ['全负荷运行','选择性降载','系统性躲峰','躲峰加需求响应'])
  console.assert(core.includes(n), 'policy name missing ' + n);
console.assert(!core.includes('认真躲峰'), 'old policy name remains');
console.log('batch checks ok');

// BP corrections 2026-12-27: no default curtailment, p>K/(qB), actual-load basis, event definition
import { readdirSync } from 'fs';
for (const f of [...pages.map(p=>`public/${p}.html`),'public/js/forecast-ops.js','public/js/simulator.js']) {
  const t = readFileSync(f,'utf8');
  console.assert(!t.includes('默认降载') && !t.includes('fail-safe') && !t.includes('default curtailment'), f+' still has default-curtailment wording');
}
console.assert(readFileSync('public/js/forecast-ops.js','utf8').includes('K/(qB)'), 'threshold formula missing');
console.assert(aboutHtml.includes('actual load, not nameplate'), 'actual-load basis missing');
for (const f of [...pages.map(p=>`public/${p}.html`),'public/js/forecast-ops.js','public/js/roles.js','public/js/shell.js']) { const t=readFileSync(f,'utf8'); console.assert(!/dodge/i.test(t), f+' still says dodge'); console.assert(!/12 ?MW|3,000|11,370|A2 Pro/.test(t), f+' still hard-codes demo site'); }
console.assert(aboutHtml.includes('最终峰值落在哪个窗口'), 'event definition missing');
console.log('bp corrections ok');

// Aggregate site review + execution records + rename (2026-12-27)
const schedHtml = readFileSync('public/schedule.html','utf8');
console.assert(schedHtml.includes('id="site-review"') && schedHtml.includes('10 / 12'), 'site review card missing');
console.assert(!schedHtml.includes('Comanche') && !schedHtml.includes('Bitdeer') && !schedHtml.includes('BitDeer'), 'site review must stay anonymized');
const opsHtml = readFileSync('public/ops.html','utf8');
for (const id of ['exec-date','exec-curtailed','exec-type','exec-start','exec-end','exec-who','exec-save','exec-export','exec-reminder'])
  console.assert(opsHtml.includes('id="'+id+'"'), 'exec form missing ' + id);
const fops2 = readFileSync('public/js/forecast-ops.js','utf8');
console.assert(fops2.includes('biteel-exec-records'), 'exec records storage missing');
for (const f of pages.map(p=>`public/${p}.html`)) {
  const t = readFileSync(f,'utf8');
  console.assert(!t.includes('执行闭环') && !t.includes('Execution Loop'), f+' old ops name remains');
}
console.assert(opsHtml.includes('执行确认') && opsHtml.includes('Ops Confirmation'), 'ops rename missing');
console.log('site review + exec records ok');

// Settlement zone selector 2026-12-27
for (const z of ['LZ_NORTH','LZ_SOUTH','LZ_HOUSTON','LZ_WEST'])
  console.assert(regions.includes(z), 'zone missing ' + z);
console.assert(shell.includes('zone-select'), 'zone selector missing in shell');
const pricesApi = readFileSync('api/prices.js', 'utf8');
console.assert(pricesApi.includes('req.query.zone'), 'prices api zone param missing');
console.log('zone checks ok');

// Batch 2026-12-27 night: aligned selectors, site setup, load types, intl regions
const site = readFileSync('public/js/site.js','utf8');
for (const id of ['btc','altcoin','ai','industrial','cold','ev'])
  console.assert(site.includes("id:'"+id+"'"), 'load type missing ' + id);
console.assert(site.includes('biteel-site') && site.includes('capacityMW:12') && site.includes('units:3000'), 'site defaults missing');
console.assert(core.includes('BT_SITE') && core.includes('btValueCents'), 'core not reading site profile');
console.assert(!core.includes('MACHINES=3000'), 'core still hard-codes 3000');
for (const id of ['nyiso','isone','ieso','aeso','bchydro','entsoe-de','nordpool','neso','nem','jepx'])
  console.assert(regions.includes("id:'"+id+"'"), 'intl region missing ' + id);
console.assert(shell.includes('optgroup') && shell.includes('site-setup-btn') && shell.includes('site-type-select'), 'shell selectors missing');
console.assert(css.includes('.sel-group') && css.includes('.setup-grid'), 'selector alignment css missing');
for (const p of pages) {
  const html = readFileSync(`public/${p}.html`,'utf8');
  console.assert(html.includes('/js/site.js'), p + ' missing site.js');
}
console.log('site setup + load types + intl regions ok');

// Scroll-jank fix 2026-12-27 night: setup panel outside sticky header, no backdrop blur
console.assert(shell.includes("regionWrap.className='region-wrap'"), 'region wrap missing');
console.assert(shell.includes('insertBefore(regionWrap,header.nextSibling)'), 'region bar must be outside sticky header');
console.assert(!/backdrop-filter\s*:/.test(css), 'backdrop-filter repaint jank must stay out');
console.assert(css.includes('.region-wrap{background:#fff'), 'region wrap css missing');
console.log('scroll-jank fix ok');

// Time-aware recommendation 2026-12-28: passed window -> next day
const sim = readFileSync('public/js/simulator.js','utf8');
console.assert(core.includes('btNextActionDay') && core.includes('btWindowPassed'), 'time-aware helpers missing');
console.assert(sim.includes('btNextActionDay(days)'), 'simulator not time-aware');
console.assert(!sim.includes('今天降载') && !sim.includes('curtail today'), 'stale today wording remains');
console.assert(sim.includes('按当前场地设置计算') && sim.includes('from your site setup'), 'site-setup basis label missing');
const home = readFileSync('public/js/home.js','utf8');
const fopsTime = readFileSync('public/js/forecast-ops.js','utf8');
console.assert(home.includes('!btWindowPassed(x)') && fopsTime.includes('!btWindowPassed(d)'), 'candidate selection not time-aware');
console.log('time-aware recommendation ok');

// Founder + footer contact 2026-12-29
console.assert(aboutHtml.includes('id="founder"') && aboutHtml.includes('Xinmin Chu'), 'founder section missing');
console.assert(aboutHtml.includes('mailto:chuxinmin2015@gmail.com'), 'founder mailto missing');
console.assert(shell.includes('footer-contact') && shell.includes('mailto:chuxinmin2015@gmail.com'), 'footer contact missing');
console.assert(shell.includes('合作意向请联系') && shell.includes('For partnership inquiries, contact'), 'footer contact bilingual missing');
console.log('founder + footer contact ok');

// Roles differentiated + service map 2026-12-29
const rolesJs = readFileSync('public/js/roles.js','utf8');
for (const k of ['scene','pays','fears','daily','decides','ledger','ask'])
  console.assert((rolesJs.match(new RegExp(k+':', 'g'))||[]).length >= 6, 'role field missing x6: '+k);
const rolesHtml = readFileSync('public/roles.html','utf8');
console.assert(rolesHtml.includes('id="role-detail"') && rolesHtml.includes('/services'), 'roles detail/services link missing');
console.assert(existsSync('public/services.html'), 'services page missing');
const svcHtml = readFileSync('public/services.html','utf8');
for (const t of ['5CP','1CP','Global Adjustment','八层服务','Eight service layers','棘轮','ratchet'])
  console.assert(svcHtml.includes(t), 'services missing '+t);
console.assert(shell.includes("href:'/services'"), 'nav missing services');
for (const t of ['5CP','1CP','GA Class A','按电量收'])
  console.assert(regions.includes(t), 'region mechanism missing '+t);
console.log('roles + services ok');

// Layout protocol v1 2026-12-29: shared framework, no page-by-page patches
console.assert(css.includes('LAYOUT PROTOCOL v1'), 'layout protocol section missing');
for (const rule of ['table-layout:fixed','overflow-wrap:anywhere','minmax(0,1fr)',
                    '.mech-table th,.mech-table td','white-space:normal;text-align:left'])
  console.assert(css.includes(rule), 'layout protocol rule missing: ' + rule);
console.assert(existsSync('docs/LAYOUT-PROTOCOL.md'), 'layout protocol doc missing');
console.assert(existsSync('tests/layout-audit.mjs'), 'layout audit script missing');
// No horizontal scroll strips anywhere: css, pages, or page scripts.
const allPages = pages;
for (const f of ['public/css/biteel.css', ...allPages.map(p=>`public/${p}.html`),
                 ...readdirSync('public/js').map(f=>'public/js/'+f)]) {
  const t = readFileSync(f, 'utf8');
  console.assert(!/overflow-x\s*:\s*(auto|scroll)/.test(t), f + ' has horizontal scroll strip');
  console.assert(!/overflow-x-auto/.test(t), f + ' has overflow-x-auto');
}
// Every page ships viewport + shared stylesheet (protocol inheritance).
for (const p of allPages) {
  const html = readFileSync(`public/${p}.html`, 'utf8');
  console.assert(html.includes('/css/biteel.css'), p + ' missing shared stylesheet');
  console.assert(html.includes('width=device-width'), p + ' missing viewport');
  console.assert(!/<style[\s>]/.test(html), p + ' has page-local style block (protocol violation)');
}
console.log('layout protocol ok');

// Service tools (layers 1, 3-8) 2026-12-29: seven calculators live,
// services tags updated, mobile bottom nav stays 5.
const toolsHtml = readFileSync('public/tools.html','utf8');
const toolsJs = readFileSync('public/js/tools.js','utf8');
for (const id of ['tool-1','tool-3','tool-4','tool-5','tool-6','tool-7','tool-8'])
  console.assert(toolsHtml.includes('id="'+id+'"'), 'tools missing section ' + id);
for (const t of ['add-back','排放因子','官方','需报价','需你决定','不卖电','不抽分成'])
  console.assert(toolsHtml.includes(t) || toolsJs.includes(t), 'tools missing boundary text ' + t);
console.assert(toolsJs.includes('biteel-tools-portfolio'), 'portfolio localStorage missing');
console.assert(toolsHtml.includes('/js/tools.js'), 'tools page missing tools.js');
console.assert((svcHtml.match(/工具已上线·需你的输入/g)||[]).length === 7, 'services tool tags != 7');
console.assert((svcHtml.match(/Tool live/g)||[]).length === 7, 'services en tool tags != 7');
for (const id of ['tool-1','tool-3','tool-4','tool-5','tool-6','tool-7','tool-8'])
  console.assert(svcHtml.includes('/tools#'+id), 'services missing link ' + id);
console.assert(shell.includes("href:'/tools'"), 'nav missing tools');
console.assert(shell.includes("var MOBILE=['forecast','prices','schedule','ops','simulator']"),
  'mobile bottom nav must stay the 5 core pages');
console.assert(!/dodge/i.test(toolsHtml+toolsJs), 'tools still says dodge');
console.assert(!/12 ?MW|3,000|11,370|A2 Pro/.test(toolsHtml+toolsJs), 'tools hard-codes demo site');
console.log('service tools ok');

// IA v2 2026-12-29: grouped nav, tools 1-8 continuous, visual calculators, grid map
console.assert(shell.includes('GROUPS') && shell.includes('sub-nav') && shell.includes('每日决策') && shell.includes('服务与工具'), 'grouped nav missing');
const toolsHtml2 = readFileSync('public/tools.html','utf8');
for (let i=1;i<=8;i++) console.assert(toolsHtml2.includes('id="tool-'+i+'"'), 'tool layer missing '+i);
console.assert(toolsHtml2.indexOf('id="tool-1"') < toolsHtml2.indexOf('id="tool-2"') && toolsHtml2.indexOf('id="tool-2"') < toolsHtml2.indexOf('id="tool-3"'), 'tool numbering not continuous order');
const toolsJs2 = readFileSync('public/js/tools.js','utf8');
for (const n of ['addSliders','viz-stack','viz-bars','gridMap','tx-grid.json']) console.assert(toolsJs2.includes(n), 'visual layer missing '+n);
console.assert(toolsHtml2.includes('grid-map') && toolsHtml2.includes('电压不等于容量'), 'grid map honesty note missing');
console.assert(existsSync('public/data/tx-grid.json'), 'tx grid data missing');
console.log('ia v2 ok');
