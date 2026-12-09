# Districts, step 5: checks the sheet tables and the page's district files agree, and measures how well the districts fit their states.
#   - every District Key is unique and has a border; every Region ID belongs to its country in site/shared/geo/regions.js
#   - every site/shared/geo/districts/<CC>.js carries the regions.js build stamp and the district count in index.js
#   - per state: share of its outline covered by districts, and district overlap (both from the files the page loads)
#   - how many districts carry a calling code
#   - file sizes, raw and gzipped (GitHub Pages serves gzip)
# Run from scripts/borders after step 4: python3 districts_5_check.py      (exit code 1 on any failed check)
import csv, json, os, sys, gzip, collections, re
from shapely.geometry import Polygon, MultiPolygon, shape, Point
from shapely.ops import unary_union
from shapely import make_valid

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SITE = os.path.join(ROOT, 'site', 'shared', 'geo')
WORK = os.path.join(os.environ.get('BORDERS_WORK', os.path.join(HERE, 'work')), 'districts')
csv.field_size_limit(1 << 30)
fail = []
def check(ok, msg):
    if not ok: fail.append(msg); print('FAIL', msg)

def js_value(path, prefix):
    s = open(path, encoding='utf-8').read(); i = s.index(prefix) + len(prefix); j = s.find('\n', i); j = len(s) if j < 0 else j
    return json.loads(s[i:j].rstrip().rstrip(';'))  # the value ends its line; a build stamp may follow on the next
REG = js_value(os.path.join(SITE, 'regions.js'), 'window.REGIONS=')
BUILD = re.search(r'REGIONS_BUILD="([^"]+)"', open(os.path.join(SITE, 'regions.js'), encoding='utf-8').read()).group(1)
meta = list(csv.DictReader(open(os.path.join(ROOT, 'data', 'csv', 'Districts.csv'), encoding='utf-8')))
bord = {r['District Key']: r['Border'] for r in csv.DictReader(open(os.path.join(ROOT, 'data', 'csv', 'District Borders.csv'), encoding='utf-8'))}
keys = [m['District Key'] for m in meta]
check(len(keys) == len(set(keys)), 'District Key values are unique')
check(set(keys) == set(bord), 'Districts.csv and District Borders.csv have the same keys')
bad = [m['District Key'] for m in meta if REG[int(m['Region ID'])]['c'] != m['Country Code'] or REG[int(m['Region ID'])]['n'] != m['Region']]
check(not bad, f'every Region ID and name matches regions.js ({len(bad)} off, e.g. {bad[:5]})')

def dec(s, kx, ky, ox, oy):
    o = []; cur = sh = half = x = y = 0; have = False
    for ch in s:
        b = ord(ch) - 63; cur |= (b & 31) << sh
        if b >= 32: sh += 5; continue
        v = -((cur + 1) >> 1) if cur & 1 else cur >> 1; cur = sh = 0
        if not have: half = v; have = True; continue
        have = False; x += half; y += v; o.append((x * kx + ox, y * ky + oy))
    return o

index = js_value(os.path.join(SITE, 'districts', 'index.js'), 'window.DISTRICT_INDEX=')
check(index['build'] == BUILD, f'index.js build {index["build"]} = regions.js {BUILD}')
per_cc = collections.Counter(m['Country Code'] for m in meta)
check(index['n'] == dict(per_cc), 'index.js counts match Districts.csv')
regions = {f['properties']['r']: make_valid(shape(f['geometry'])) for f in json.load(open(os.path.join(WORK, 'regions.geojson')))['features']}
sizes = []; cover = []; overl = []; label_out = 0; total = 0
for cc in sorted(index['n']):
    path = os.path.join(SITE, 'districts', cc + '.js'); raw = open(path, 'rb').read()
    sizes.append((cc, len(raw), len(gzip.compress(raw, 9))))
    D = js_value(path, f'window.DISTRICTS["{cc}"]=')
    check(D['build'] == BUILD, f'{cc}.js build stamp')
    check(len(D['d']) == index['n'][cc], f'{cc}.js district count')
    kx, ky, ox, oy = D['t']; A = [dec(a, kx, ky, ox, oy) for a in D['a']]
    def ring(r):
        out = []
        for i in r:
            p = A[~i][::-1] if i < 0 else A[i]; out.extend(p[1:] if out else p)
        return out
    st = collections.defaultdict(list)
    for r, n, x, y, polys, *rest in D['d']:
        ps = [make_valid(Polygon(ring(p[0]), [ring(h) for h in p[1:]])) for p in polys if len(ring(p[0])) >= 4]
        g = unary_union(ps); st[r].append(g); total += 1
        if r in regions and not regions[r].buffer(0.01).contains(Point(x, y)): label_out += 1
    for r, gs in st.items():
        if r not in regions or regions[r].area == 0: continue
        u = unary_union(gs); cover.append(u.intersection(regions[r]).area / regions[r].area)
        overl.append(max(0.0, sum(g.area for g in gs) / u.area - 1) if u.area else 0)
cover.sort(); overl.sort()
print(f'districts {total} in {len(cover)} states of {len(index["n"])} countries')
print(f'state coverage by districts: median {cover[len(cover)//2]:.3f}, 10th percentile {cover[len(cover)//10]:.3f}, states under 95%: {sum(c < 0.95 for c in cover)}')
print(f'district overlap within a state: median {overl[len(overl)//2]:.4f}, worst {overl[-1]:.4f}')
print(f'label spots outside their state: {label_out}')
check(label_out <= total * 0.002, 'label spots inside their state (99.8%)')
coded = sum(1 for m in meta if m.get('Calling Code')); near = sum(1 for m in meta if m.get('Code Matched To', '').startswith('nearest'))
print(f'calling codes: {coded} of {len(meta)} districts ({coded / len(meta):.0%}), {near} from the nearest coded town')
raw = sum(s[1] for s in sizes); gz = sum(s[2] for s in sizes)
print(f'site/shared/geo/districts: {raw / 1048576:.1f} MB raw, {gz / 1048576:.1f} MB gzipped; largest (raw / gzip KB): ' +
      ', '.join(f'{cc} {r // 1024}/{g // 1024}' for cc, r, g in sorted(sizes, key=lambda s: -s[1])[:8]))
med = sorted(s[2] for s in sizes)[len(sizes) // 2]; print(f'median country file gzipped: {med // 1024} KB')
sys.exit(1 if fail else 0)
