// Layout protocol acceptance: real renders of every page, zh+en,
// 390x844 / 844x390 landscape / 1280x900. See docs/LAYOUT-PROTOCOL.md.
// Usage: serve public/ (e.g. python3 -m http.server 8919 -d public),
// then `node tests/layout-audit.mjs` with playwright installed.
// BASE env overrides the origin. Exits 1 on any failure.
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:8919';
const pages = ['index','forecast','prices','simulator','schedule','ops','roles','services','tools','about'];
const views = [{n:'390',w:390,h:844},{n:'844land',w:844,h:390},{n:'1280',w:1280,h:900}];
const browser = await chromium.launch();
let fails = 0, total = 0;
for (const lang of ['zh','en']) for (const v of views) for (const p of pages) {
  total++;
  const page = await browser.newPage({ viewport: { width: v.w, height: v.h } });
  const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  await page.goto(`${BASE}/${p}.html` + (lang === 'en' ? '?lang=en' : ''), { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const btn = await page.$('#site-setup-btn');
  if (btn) { await btn.click(); await page.waitForTimeout(300); }
  const r = await page.evaluate(() => {
    const iw = innerWidth, out = [];
    if (document.documentElement.scrollWidth > iw)
      out.push('page-scroll sw=' + document.documentElement.scrollWidth + ' iw=' + iw);
    for (const e of document.querySelectorAll('*')) {
      const cs = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 1 && ['auto','scroll'].includes(cs.overflowX))
        out.push('inner-scroller ' + e.tagName + '.' + (e.className || ''));
      const b = e.getBoundingClientRect();
      if (b.width > 0 && b.right > iw + 1 && cs.position !== 'fixed')
        out.push('clipped-right ' + e.tagName + '.' + (e.className || '') +
                 ' right=' + Math.round(b.right) + ' "' + (e.innerText || '').slice(0, 24).replace(/\n/g, ' ') + '"');
      if (out.length >= 6) break;
    }
    for (const e of document.querySelectorAll('td,th,.kpi .v,.stat b,select,button')) {
      if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'auto')
        out.push('clipped-text ' + e.tagName + ' "' + (e.innerText || '').slice(0, 30).replace(/\n/g, ' ') + '"');
    }
    for (const e of document.querySelectorAll('td,th')) {
      const b = e.getBoundingClientRect();
      if (b.width > 0 && b.width < 34 && (e.innerText || '').trim().length > 3)
        out.push('narrow-column w=' + Math.round(b.width) + ' "' + e.innerText.slice(0, 20) + '"');
    }
    return [...new Set(out)].slice(0, 8);
  });
  if (r.length || errs.length) { fails++; console.log('FAIL', lang, v.n, p, JSON.stringify(r), 'errs', errs); }
  else console.log('ok', lang, v.n, p);
  await page.close();
}
await browser.close();
console.log(`layout audit: ${total - fails}/${total} ok`);
process.exit(fails ? 1 : 0);
