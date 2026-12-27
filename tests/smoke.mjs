// Smoke: summary data shape + module files exist. Run: node tests/smoke.mjs
import { readFileSync, existsSync } from 'fs';
const s = JSON.parse(readFileSync('public/data/dam-summary.json', 'utf8'));
console.assert(s.days > 0 && s.months.length > 0, 'summary empty');
console.assert(s.threshold_usd_mwh === 140, 'threshold');
for (const f of ['public/index.html','public/css/biteel.css','public/js/schedule.js','api/prices.js','api/forecast.js'])
  console.assert(existsSync(f), 'missing ' + f);
const html = readFileSync('public/index.html', 'utf8');
for (const id of ['sec-forecast','sec-prices','schedule','sec-simulator','sec-ops','sec-daily','sec-roles'])
  console.assert(html.includes('id="' + id + '"'), 'missing section ' + id);
console.log('smoke ok', s.days, 'days', s.months.length, 'months');
