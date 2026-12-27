// Smoke: summary data shape + multi-page files + nav shell. Run: node tests/smoke.mjs
import { readFileSync, existsSync } from 'fs';
const s = JSON.parse(readFileSync('public/data/dam-summary.json', 'utf8'));
console.assert(s.days > 0 && s.months.length > 0, 'summary empty');
console.assert(s.threshold_usd_mwh === 140, 'threshold');
const pages = ['index','forecast','prices','simulator','schedule','ops','roles','about'];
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
for (const href of ['/forecast','/prices','/simulator','/schedule','/ops','/roles','/about'])
  console.assert(shell.includes(href), 'nav missing ' + href);
console.log('smoke ok', s.days, 'days', s.months.length, 'months', pages.length, 'pages');

console.assert(!shell.includes("href:'/method'"), 'method must not be a nav item');
const aboutHtml = readFileSync('public/about.html', 'utf8');
console.assert(aboutHtml.includes('id="method"'), 'about missing method section');
const methodHtml = readFileSync('public/method.html', 'utf8');
console.assert(methodHtml.includes('/about#method'), 'method redirect missing');
