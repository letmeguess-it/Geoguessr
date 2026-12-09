// Districts, step 4: builds the page's district files from the two sheet tables (data/csv/Districts.csv, District Borders.csv).
//   site/shared/geo/districts/<CC>.js    one file per country: its districts' names, state (region number), label spot, calling code and borders as a topology
//                             (shared borders stored once). Fetched by map.js the first time a state of that country is selected.
//   site/shared/geo/districts/index.js   which countries have districts and how many, read before any country file (avoids requests for none).
// Each file carries the build stamp of site/shared/geo/regions.js (region numbers point into it); map.js ignores a file whose stamp differs.
// Run from scripts/borders after step 3: node districts_4_site.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {topology} from 'topojson-server';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), OUT = path.join(ROOT, 'site', 'shared', 'geo', 'districts');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'site', 'shared', 'geo', 'regions.js'), 'utf8'), ctx);
const BUILD = ctx.REGIONS_BUILD;
const STEP = 1e-4; // grid of the stored points, degrees (about 11 m)

function parseCSV(text) { // RFC 4180: quoted fields may hold commas, quotes ("") and line breaks
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (ch !== '\r') f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...rest] = rows; return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const dec = (s) => { const o = []; let cur = 0, sh = 0, half = 0, have = false, x = 0, y = 0;
  for (let j = 0; j < s.length; j++) { const b = s.charCodeAt(j) - 63; cur |= (b & 31) << sh; if (b >= 32) { sh += 5; continue; }
    const v = cur & 1 ? -((cur + 1) >> 1) : cur >> 1; cur = 0; sh = 0; if (!have) { half = v; have = true; continue; } have = false; x += half; y += v; o.push([x / 1e5, y / 1e5]); }
  return o; };
const enc = (n) => { let v = n < 0 ? -2 * n - 1 : 2 * n, s = ''; while (v >= 32) { s += String.fromCharCode(63 + 32 + (v & 31)); v = Math.floor(v / 32); } return s + String.fromCharCode(63 + v); };

const meta = parseCSV(fs.readFileSync(path.join(ROOT, 'data', 'csv', 'Districts.csv'), 'utf8'));
const border = new Map(parseCSV(fs.readFileSync(path.join(ROOT, 'data', 'csv', 'District Borders.csv'), 'utf8')).map((r) => [r['District Key'], r.Border]));
const by = new Map();
for (const m of meta) {
  const b = border.get(m['District Key']); if (!b) continue;
  const r = +m['Region ID']; if (!ctx.REGIONS[r] || ctx.REGIONS[r].c !== m['Country Code']) throw new Error(`${m['District Key']}: region ${r} is not in ${m['Country Code']} (regions.js ${BUILD})`);
  if (!by.has(m['Country Code'])) by.set(m['Country Code'], []);
  const near = (m['Code Matched To'] || '').startsWith('nearest'); // a code taken from a nearby town is marked ≈ (shown as approximate)
  by.get(m['Country Code']).push({type: 'Feature', properties: {r, n: m.District, x: +m['Label Lon'], y: +m['Label Lat'], k: m['Calling Code'] ? (near ? '≈' : '') + m['Calling Code'] : ''},
    geometry: {type: 'MultiPolygon', coordinates: b.split(';').map((p) => p.split(' ').map(dec))}});
}
fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT, {recursive: true});
const index = {}; let total = 0;
for (const [cc, features] of [...by].sort()) {
  let w = 180, e = -180, s = 90, n = -90;
  features.forEach((f) => f.geometry.coordinates.flat(2).forEach(([x, y]) => { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }));
  const Q = Math.max(2, Math.ceil(Math.max(e - w, n - s) / STEP));
  const topo = topology({d: {type: 'FeatureCollection', features}}, Q);
  const arcs = topo.arcs.map((a) => a.map(([dx, dy]) => enc(dx) + enc(dy)).join('')); // already delta-coded by topojson-server
  const d = topo.objects.d.geometries.map((g) => { const p = g.properties; return [p.r, p.n, p.x, p.y, g.type === 'Polygon' ? [g.arcs] : g.arcs || [], p.k]; }); // [state, name, label lon, lat, polygons, calling code]
  const body = {build: BUILD, cc, t: [...topo.transform.scale, ...topo.transform.translate], a: arcs, d};
  const js = `window.DISTRICTS=window.DISTRICTS||{};window.DISTRICTS[${JSON.stringify(cc)}]=${JSON.stringify(body)};\n`;
  fs.writeFileSync(path.join(OUT, cc + '.js'), js); total += js.length;
  index[cc] = d.length;
}
fs.writeFileSync(path.join(OUT, 'index.js'), `// Countries with district files in this folder (districts per country). Built by scripts/borders/districts_4_site.mjs.\nwindow.DISTRICT_INDEX=${JSON.stringify({build: BUILD, n: index})};\n`);
console.log('countries', Object.keys(index).length, 'districts', Object.values(index).reduce((a, b) => a + b, 0), 'total', (total / 1048576).toFixed(1), 'MB', 'build', BUILD);
