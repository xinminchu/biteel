// Biteel electricity prices: ERCOT public MIS reports, no key required.
// DAM Settlement Point Prices (NP4-190-CD, reportTypeId 12331): hourly,
// published ~12:30 CT the day before delivery.
// RT Settlement Point Prices (NP6-905-CD, reportTypeId 12301): 15-minute.
// ?zone=LZ_NORTH|LZ_SOUTH|LZ_HOUSTON|LZ_WEST selects the load zone
// (default LZ_NORTH); response carries all four zones plus `zone`.
import zlib from 'zlib';

const ZONES = ['LZ_NORTH', 'LZ_SOUTH', 'LZ_HOUSTON', 'LZ_WEST'];
const POINTS = [...ZONES, 'HB_NORTH', 'HB_WEST'];
const UA = { 'User-Agent': 'Mozilla/5.0 (Biteel public tool)' };

async function getBuffer(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

// Minimal single-file zip reader via central directory (ERCOT zips use
// data descriptors, so local-header sizes are zero).
function unzipFirst(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip file');
  const cd = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cd) !== 0x02014b50) throw new Error('bad central directory');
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

async function latestCsvDocs(reportTypeId, count) {
  const url = 'https://www.ercot.com/misapp/servlets/IceDocListJsonWS?reportTypeId=' + reportTypeId;
  const j = JSON.parse((await getBuffer(url)).toString('utf8'));
  const docs = j.ListDocsByRptTypeRes.DocumentList
    .map((x) => x.Document)
    .filter((d) => d.FriendlyName.endsWith('_csv'));
  return docs.slice(0, count);
}

async function downloadCsv(doc) {
  const url = 'https://www.ercot.com/misdownload/servlets/mirDownload?doclookupId=' + doc.DocID;
  return unzipFirst(await getBuffer(url));
}

function parseDam(csv) {
  // DeliveryDate,HourEnding,SettlementPoint,SettlementPointPrice,DSTFlag
  const out = {};
  for (const line of csv.split('\n').slice(1)) {
    const p = line.split(',');
    if (p.length < 4 || !POINTS.includes(p[2])) continue;
    const date = p[0].trim();
    const hour = parseInt(p[1], 10); // hour ending 1..24
    out[date] = out[date] || {};
    out[date][p[2]] = out[date][p[2]] || [];
    out[date][p[2]].push({ hourEnding: hour, price: parseFloat(p[3]) });
  }
  for (const d of Object.values(out))
    for (const k of Object.keys(d)) d[k].sort((a, b) => a.hourEnding - b.hourEnding);
  return out;
}

function parseRt(csv) {
  // DeliveryDate,DeliveryHour,DeliveryInterval,SettlementPointName,SettlementPointType,SettlementPointPrice,DSTFlag
  const out = {};
  for (const line of csv.split('\n').slice(1)) {
    const p = line.split(',');
    if (p.length < 6 || !POINTS.includes(p[3])) continue;
    if (ZONES.includes(p[3]) && p[4] !== 'LZ') continue; // skip LZEW-style duplicates
    out[p[3]] = {
      date: p[0].trim(),
      hour: parseInt(p[1], 10),
      interval: parseInt(p[2], 10),
      price: parseFloat(p[5]),
    };
  }
  return out;
}

async function build(zone) {
  const damDocs = await latestCsvDocs(12331, 2); // newest = tomorrow after ~12:30 CT, else today
  const dam = {};
  const damPublished = [];
  for (const doc of damDocs) {
    Object.assign(dam, parseDam(await downloadCsv(doc)));
    damPublished.push(doc.PublishDate);
  }
  const rtDocs = await latestCsvDocs(12301, 8); // last ~2 hours of 15-min intervals
  const rtSeries = [];
  let rtLatest = null;
  for (const doc of rtDocs) {
    const parsed = parseRt(await downloadCsv(doc));
    if (parsed[zone]) rtSeries.push(parsed[zone]);
    if (!rtLatest) rtLatest = { published: doc.PublishDate, points: parsed };
  }
  rtSeries.sort((a, b) => (a.hour * 10 + a.interval) - (b.hour * 10 + b.interval));
  return {
    source: 'ERCOT public MIS: DAM SPP NP4-190-CD (12331), RT SPP NP6-905-CD (12301)',
    fetchedAt: new Date().toISOString(),
    unit: 'USD/MWh',
    zone, zones: ZONES, dam, damPublished, rtLatest, rtSeries,
  };
}

export default async (req, res) => {
  const region = (req.query && req.query.region) || 'ercot';
  if (region !== 'ercot') {
    return res.status(501).json({ error: 'region not connected yet', region, status: 'planned' });
  }
  const zone = (req.query && req.query.zone) || 'LZ_NORTH';
  if (!ZONES.includes(zone)) {
    return res.status(400).json({ error: 'unknown settlement zone', zone, zones: ZONES });
  }
  try {
    const data = await build(zone);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(data));
  } catch (e) {
    res.status(502).json({ error: String(e && e.message || e) });
  }
};
export { build };
