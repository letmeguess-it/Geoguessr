// Districts, step 1: the state (region) shapes exactly as the page draws them, read back from site/shared/geo/geo.js and site/regions.js.
// Writes work/districts/regions.geojson: one feature per region number, properties {r, cc, n, iso}. The district build clips to these
// shapes, so district lines always fall inside the state outline the user sees. Run from scripts/borders: node districts_1_regions.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = process.env.SITE_DIR || path.join(__dirname, '..', '..', 'site');
const WORK = path.join(process.env.BORDERS_WORK || path.join(__dirname, 'work'), 'districts');
fs.mkdirSync(WORK, {recursive: true});
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['geo.js', 'regions.js']) vm.runInContext(fs.readFileSync(path.join(SITE, 'shared', 'geo', f), 'utf8'), ctx, {filename: f});
const t = ctx.UNIT_TOPO, RG = ctx.REGIONS;
if (!t || t.lite) throw new Error('site/shared/geo/geo.js must be the full topology');
if (t.build !== ctx.REGIONS_BUILD) throw new Error(`build stamps differ: geo.js ${t.build}, regions.js ${ctx.REGIONS_BUILD}`);
const [kx, ky] = t.transform.scale, [ox, oy] = t.transform.translate;
const arcs = t.arcs.map(([s]) => { // same arc encoding as step4_topo.mjs: quantized deltas, zig-zag, 5 bits a character (+63)
  const o = []; let cur = 0, sh = 0, half = 0, have = false, ax = 0, ay = 0;
  for (let j = 0; j < s.length; j++) {
    const b = s.charCodeAt(j) - 63; cur |= (b & 31) << sh; if (b >= 32) { sh += 5; continue; }
    const v = cur & 1 ? -((cur + 1) >> 1) : cur >> 1; cur = 0; sh = 0;
    if (!have) { half = v; have = true; continue; } have = false; ax += half; ay += v;
    o.push([ax * kx + ox, ay * ky + oy]);
  }
  return o;
});
const ring = (r) => { const out = []; for (const i of r) { const p = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; out.push(...(out.length ? p.slice(1) : p)); } return out; };
const polys = new Map();
for (const g of t.objects.u.geometries) {
  const r = g.properties.r; if (r == null || r < 0) continue;
  const ps = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  if (!polys.has(r)) polys.set(r, []);
  ps.forEach((p) => { const rs = p.map(ring).filter((x) => x.length >= 4); if (rs.length) polys.get(r).push(rs); }); // drop rings quantized to nothing
}
const features = [...polys].map(([r, ps]) => ({type: 'Feature', properties: {r, cc: RG[r].c, n: RG[r].n, iso: RG[r].i || ''}, geometry: {type: 'MultiPolygon', coordinates: ps}}));
fs.writeFileSync(path.join(WORK, 'regions.geojson'), JSON.stringify({type: 'FeatureCollection', build: t.build, features}));
console.log('regions with an outline', features.length, 'of', RG.length, 'build', t.build);
