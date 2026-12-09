// Districts, step 3: writes the two sheet tables the dashboard's district files are built from.
//   data/csv/Districts.csv         one row per district (piece) with its country, state (region number and name), label spot and area
//   data/csv/District Borders.csv  District Key -> its border, simplified with shared borders kept identical (no gaps or overlaps)
// Border format: lon/lat at 1e-5 degrees, zig-zag deltas, 5 bits a character (+63), the same scheme as the arcs in site/shared/geo/geo.js;
// rings of one polygon are separated by a space (outer ring first), polygons by ';'.
// Simplification: topojson-simplify, triangles under CUT steradians dropped (default 1e-9, about 0.04 km2).
// Run from scripts/borders after step 2: node districts_3_sheet.mjs [CUT]      (--stats: print sizes for several CUT values, write nothing)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {topology} from 'topojson-server';
import {presimplify, sphericalTriangleArea} from 'topojson-simplify';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const WORK = path.join(process.env.BORDERS_WORK || path.join(HERE, 'work'), 'districts');
const stats = process.argv.includes('--stats');
const CUT = +(process.argv.find((a) => /^[0-9.e-]+$/i.test(a)) || 1e-9);
const vm = await import('node:vm'), ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['shared/data/data.js', 'shared/geo/regions.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'site', f), 'utf8'), ctx);
const NAME = {}; ctx.GEO_DATA.countries.forEach((c) => { NAME[c.code || c.dom.slice(1).toUpperCase()] = c.n; });
const RG = ctx.REGIONS;

const enc = (n) => { let v = n < 0 ? -2 * n - 1 : 2 * n, s = ''; while (v >= 32) { s += String.fromCharCode(63 + 32 + (v & 31)); v = Math.floor(v / 32); } return s + String.fromCharCode(63 + v); };
const encRing = (pts) => { let s = '', px = 0, py = 0; for (const [x, y] of pts) { const X = Math.round(x * 1e5), Y = Math.round(y * 1e5); if (s && X === px && Y === py) continue; s += enc(X - px) + enc(Y - py); px = X; py = Y; } return s; };
const csv = (v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };

// simplified rings of every piece in one country, for each cut level asked
function simplify(fc, cuts) {
  const topo = topology({d: fc}, 1e6), [kx, ky] = topo.transform.scale, [ox, oy] = topo.transform.translate;
  const abs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx), (y += dy)]); });
  const pre = presimplify(JSON.parse(JSON.stringify(topo)), sphericalTriangleArea);
  return cuts.map((cut) => {
    const arcs = pre.arcs.map((a, i) => a.filter((p, j) => j === 0 || j === a.length - 1 || p[2] >= cut).map((p, j, A) => { const k = a.indexOf(p); return [abs[i][k][0] * kx + ox, abs[i][k][1] * ky + oy]; }));
    const ring = (r) => { const out = []; for (const i of r) { const p = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; out.push(...(out.length ? p.slice(1) : p)); } return out; };
    return topo.objects.d.geometries.map((g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).map((p) => p.map(ring).filter((r) => r.length >= 4)).filter((p) => p.length));
  });
}

// countries left out for their source licence (see data/csv/Boundary Licences.csv, made by boundary_licences.py): Oman's file is a
// direct permission to geoBoundaries, not an open licence
const EXCLUDE = new Set(['OM']);
const files = fs.readdirSync(path.join(WORK, 'pieces')).filter((f) => f.endsWith('.geojson') && !EXCLUDE.has(f.slice(0, -8))).sort();
const CUTS = stats ? [1e-8, 3e-9, 1e-9, 3e-10, 1e-10] : [CUT];
const size = CUTS.map(() => 0), pts = CUTS.map(() => 0);
const rows = [['Country', 'Country Code', 'Region ID', 'Region', 'Region ISO', 'District', 'District Key', 'geoBoundaries ID', 'Label Lon', 'Label Lat', 'Area km2', 'Split', 'Source']];
const brows = [['District Key', 'Border']];
for (const f of files) {
  const fc = JSON.parse(fs.readFileSync(path.join(WORK, 'pieces', f), 'utf8')); if (!fc.features.length) continue;
  const levels = simplify(fc, CUTS);
  levels.forEach((geoms, li) => geoms.forEach((ps) => { const b = ps.map((p) => p.map(encRing).join(' ')).join(';'); size[li] += b.length; pts[li] += ps.flat().reduce((n, r) => n + r.length, 0); }));
  if (stats) continue;
  fc.features.forEach((ft, i) => {
    const p = ft.properties, r = RG[p.r], b = levels[0][i].map((pl) => pl.map(encRing).join(' ')).join(';');
    if (!b) return;
    rows.push([NAME[p.cc], p.cc, p.r, r.n, r.i || '', p.name, p.key, p.id, p.x, p.y, p.km2, p.split ? 'yes' : '', `geoBoundaries gbOpen ${p.lvl || 'ADM2'} (CC BY 4.0)`]);
    brows.push([p.key, b]);
  });
}
CUTS.forEach((c, i) => console.log(`cut ${c}: points ${pts[i]}, borders ${(size[i] / 1048576).toFixed(1)} MB`));
if (!stats) {
  fs.writeFileSync(path.join(ROOT, 'data', 'csv', 'Districts.csv'), rows.map((r) => r.map(csv).join(',')).join('\n') + '\n');
  fs.writeFileSync(path.join(ROOT, 'data', 'csv', 'District Borders.csv'), brows.map((r) => r.map(csv).join(',')).join('\n') + '\n');
  console.log('districts', rows.length - 1, 'cut', CUT);
}
