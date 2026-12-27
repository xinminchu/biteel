// Biteel CP peak forecast: ERCOT public MIS, no key required.
// Seven-Day Load Forecast by Forecast Zone (NP3-560-CD, 12311), hourly SystemTotal.
// Actual System Load by Weather Zone (NP6-345-CD, 13101), daily files, TOTAL column.
// Calibration constants from backtest 2026-12-21..26 (forecast issued prior day 07:30 CT
// vs actual daily peak, n=6): bias -0.85 GW, MAE 0.93 GW, sd 0.95 GW.
// 3-day horizon (n=4): bias -1.16 GW, MAE 1.36 GW, sd 1.24 GW.
// ERCOT public MIS retains forecast docs ~7 days, so the sample is small;
// constants are labeled estimates and should be re-fit as the ledger grows.
import zlib from 'zlib';

const UA = { 'User-Agent': 'Mozilla/5.0 (Biteel public tool)' };
const BIAS_GW = 0.85; // add to forecast peak (forecast ran low in backtest)
const SIGMA = [0.95, 1.1, 1.35, 1.6, 1.8, 2.0, 2.2, 2.4]; // GW by horizon day 0..7 (estimate)

async function getBuffer(url) {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}
function unzipFirst(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip file');
  const cd = buf.readUInt32LE(eocd + 16);
  const method = buf.readUInt16LE(cd + 10);
  const compSize = buf.readUInt32LE(cd + 20);
  const localOff = buf.readUInt32LE(cd + 42);
  const nameLen = buf.readUInt16LE(localOff + 26);
  const extraLen = buf.readUInt16LE(localOff + 28);
  const start = localOff + 30 + nameLen + extraLen;
  const data = buf.subarray(start, start + compSize);
  if (method === 0) return data.toString('utf8');
  if (method === 8) return zlib.inflateRawSync(data).toString('utf8');
  throw new Error('unsupported zip method ' + method);
}
async function csvDocs(reportTypeId) {
  const url = 'https://www.ercot.com/misapp/servlets/IceDocListJsonWS?reportTypeId=' + reportTypeId;
  const j = JSON.parse((await getBuffer(url)).toString('utf8'));
  return j.ListDocsByRptTypeRes.DocumentList
    .map((x) => x.Document)
    .filter((d) => d.FriendlyName.endsWith('_csv'));
}
async function downloadCsv(doc) {
  return unzipFirst(await getBuffer(
    'https://www.ercot.com/misdownload/servlets/mirDownload?doclookupId=' + doc.DocID));
}
function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
function usToIso(us) {
  const [m, d, y] = us.split('/');
  return y + '-' + m + '-' + d;
}

async function build() {
  // Latest forecast issue
  const fDocs = await csvDocs(12311);
  const latest = fDocs[0];
  const fCsv = await downloadCsv(latest);
  const hours = []; // {date, hourEnding, gw}
  for (const line of fCsv.split('\n').slice(1)) {
    const p = line.split(',');
    if (p.length < 7) continue;
    hours.push({ date: usToIso(p[0].trim()), hourEnding: parseInt(p[1], 10), gw: parseFloat(p[6]) / 1000 });
  }
  // Actual daily peaks, last ~32 days (parallel, capped)
  const aDocs = (await csvDocs(13101)).slice(0, 32);
  const actual = {};
  await Promise.all(aDocs.map(async (doc) => {
    const c = await downloadCsv(doc);
    for (const line of c.split('\n').slice(1)) {
      const p = line.split(',');
      if (p.length < 11) continue;
      const d = usToIso(p[0].trim());
      const tot = parseFloat(p[10]) / 1000;
      if (!actual[d] || tot > actual[d].peakGw) actual[d] = { peakGw: tot, hourEnding: parseInt(p[1], 10) };
    }
  }));
  const actualDays = Object.keys(actual).sort().map((d) => ({ date: d, ...actual[d] }));
  // Month-to-date peak for the month of the latest actual day and current month
  const nowCt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' }));
  const curMonth = nowCt.getFullYear() + '-' + String(nowCt.getMonth() + 1).padStart(2, '0');
  const mtdDays = actualDays.filter((d) => d.date.startsWith(curMonth));
  const mtd = mtdDays.length
    ? mtdDays.reduce((a, b) => (b.peakGw > a.peakGw ? b : a))
    : null;
  // Daily forecast summary with probability of beating MTD peak
  const byDate = {};
  for (const h of hours) (byDate[h.date] = byDate[h.date] || []).push(h);
  const todayIso = curMonth + '-' + String(nowCt.getDate()).padStart(2, '0');
  const days = Object.keys(byDate).sort().map((date) => {
    const hs = byDate[date];
    const peak = hs.reduce((a, b) => (b.gw > a.gw ? b : a));
    const horizon = Math.max(0, Math.round((new Date(date) - new Date(todayIso)) / 864e5));
    const sigma = SIGMA[Math.min(horizon, SIGMA.length - 1)];
    const corrected = peak.gw + BIAS_GW;
    const probBeatMtd = (mtd && date.startsWith(curMonth))
      ? 1 - normCdf((mtd.peakGw - corrected) / sigma) : null; // new month resets MTD
    // Candidate window: hours within 1.5 GW of corrected peak, contiguous-ish list
    const window = hs.filter((h) => h.gw + BIAS_GW >= corrected - 1.5)
      .map((h) => h.hourEnding);
    return {
      date, horizon, forecastPeakGw: +peak.gw.toFixed(2), correctedPeakGw: +corrected.toFixed(2),
      peakHourEnding: peak.hourEnding, sigmaGw: sigma,
      probBeatMtd: probBeatMtd === null ? null : +probBeatMtd.toFixed(3),
      windowHoursEnding: window,
      hourly: hs.map((h) => ({ hourEnding: h.hourEnding, gw: +h.gw.toFixed(2) })),
    };
  });
  return {
    source: 'ERCOT public MIS: Seven-Day Load Forecast NP3-560-CD (12311); Actual System Load NP6-345-CD (13101)',
    fetchedAt: new Date().toISOString(),
    forecastIssued: latest.PublishDate,
    calibration: {
      biasCorrectionGw: BIAS_GW, sigmaByHorizonGw: SIGMA,
      backtest: '2026-12-21..26, forecast issued prior day 07:30 CT vs actual daily peak: n=6, bias -0.85 GW, MAE 0.93 GW, MAPE 1.5%, peak hour within 2h 6/6. 3-day horizon n=4: bias -1.16 GW, MAE 1.36 GW. Small sample (ERCOT public retention ~7 days); re-fit as ledger grows.',
      note: 'Hourly-average load; the 12CP settlement interval is 30 minutes, so the true CP peak is slightly above the hourly peak. Treat probabilities as estimates.',
    },
    monthToDatePeak: mtd ? { month: curMonth, ...mtd, peakGw: +mtd.peakGw.toFixed(2) } : null,
    actualDays: actualDays.map((d) => ({ ...d, peakGw: +d.peakGw.toFixed(2) })),
    days,
  };
}

export default async (req, res) => {
  const region = (req.query && req.query.region) || 'ercot';
  if (region !== 'ercot') {
    return res.status(501).json({ error: 'region not connected yet', region, status: 'planned' });
  }
  try {
    const data = await build();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(data));
  } catch (e) {
    res.status(502).json({ error: String((e && e.message) || e) });
  }
};
export { build };
