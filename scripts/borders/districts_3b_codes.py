# Districts, step 3b: each district's own calling (area) code, added to data/csv/Districts.csv as three columns:
#   Calling Code       as dialled inside the country (0431 in India, 089 in Germany, 8 495 in Russia; +1 201 where there is no trunk prefix)
#   Calling Code Intl  with the country code (+91 431)
#   Code Matched To    the place in the source the code was taken from, to check by hand
# Source: libphonenumber's geocoding data (Apache 2.0), dialling prefix -> place name, fetched by districts_0_fetch.sh into
# work/districts/phone. A district takes the code of the place matching its own name, else of its largest town that matches (towns from
# site/shared/geo/places.js inside the district's outline). Only places in the same state count when the source names a state. Spelling variants
# (Tiruchchirappalli / Tiruchirappalli) match when they are 88% alike. A district still without a code takes the code of the nearest town
# that has one (by name), in the same state and at most 50 km from the district's label spot: area codes cover areas around their towns.
# Those rows say "nearest: <place>" in Code Matched To. Countries with closed numbering plans have no area codes: blank.
# Run from scripts/borders after step 3: python3 districts_3b_codes.py
import csv, json, os, re, math, unicodedata, difflib, collections, xml.etree.ElementTree as ET
from shapely.geometry import shape, Point
from shapely.strtree import STRtree
from shapely import make_valid

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
WORK = os.path.join(os.environ.get('BORDERS_WORK', os.path.join(HERE, 'work')), 'districts'); PH = os.path.join(WORK, 'phone')
CSV = os.path.join(ROOT, 'data', 'csv', 'Districts.csv')
# area code length where the source lists longer prefixes (exchanges) than the area code itself
FIXED = {'1': 3, '55': 2, '57': 3, '7': 3, '261': 2}
GENERIC = r'\b(district|districts|kreis|landkreis|kreisfreie|stadt|county|province|provincia|municipality|municipio|municipal|rural|urban|city|region|regional|zila|zilla|department|departamento|prefecture|okrug|rayon|raion|oblast|governorate|amphoe|khet|muang|mueang|nagar|metropolitan|borough|unitary|authority|of|the|and)\b'

def fold(s):
    s = unicodedata.normalize('NFKD', str(s or '').lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'\(.*?\)', ' ', s); return re.sub(r'[^a-z0-9]', '', s)
def core(s):
    s = unicodedata.normalize('NFKD', str(s or '').lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'\(.*?\)', ' ', s); s = re.sub(r'[-/,.]', ' ', s); return re.sub(r'[^a-z0-9]', '', re.sub(GENERIC, ' ', s))

def area_of(cc, p, prefixes):
    n = p[len(cc):]
    if cc in FIXED: return n[:FIXED[cc]]
    if cc == '86': return n[:2] if n[:1] in '12' else n[:3]
    if cc == '61': return n[:1]
    if cc == '43' and n.startswith('1'): return '1'
    for k in range(len(cc) + 1, len(p)):  # the shortest listed prefix this one starts with
        if p[:k] in prefixes: return p[k - len(p):] if False else p[len(cc):k]
    return n

TRUNK = {}
for e in ET.parse(os.path.join(PH, 'PhoneNumberMetadata.xml')).getroot().iter('territory'):
    TRUNK.setdefault(e.get('countryCode'), e.get('nationalPrefix') or '')
def show(cc, a):
    t = TRUNK.get(cc, '')
    if cc == '55': return f'({a})'
    if a.startswith('0'): return a  # the 0 belongs to the area code (Italy, San Marino)
    if t == '0': return a if a.startswith('0') else '0' + a
    if t and t != '1': return f'{t} {a}'
    return f'+{cc} {a}'

# places per calling code: folded place name -> [(prefix, qualifier, original)]
book = {}
for fn in os.listdir(PH):
    m = re.match(r'en_(\d+)\.txt$', fn)
    if not m: continue
    cc = m.group(1); idx = collections.defaultdict(list); prefixes = set()
    rows = [l.rstrip('\n').split('|', 1) for l in open(os.path.join(PH, fn), encoding='utf-8') if l[:1].isdigit() and '|' in l]
    prefixes = {p for p, _ in rows}
    for p, desc in rows:
        place, qual = desc, ''
        if ' - ' in desc: place, qual = desc.rsplit(' - ', 1)
        elif ',' in desc: place, qual = desc.split(',', 1)
        for name in place.split('/'):
            for key in {fold(name), core(name)} - {''}:
                idx[key].append((p, qual.strip(), desc))
    book[cc] = (idx, prefixes)

def qual_ok(qual, reg):
    if not qual: return True
    q = fold(qual); iso = (reg.get('i') or '').split('-')[-1].lower()
    return q in (fold(reg['n']), fold(re.sub(r'\(.*?\)', '', reg['n'])), iso) or fold(reg['n']).startswith(q) or q.startswith(fold(reg['n']))

def pick(cc, hits):
    """One prefix for a place: the prefix its entries share when they are all one length (Mumbai is listed as 91222-91228: 9122),
    else its shortest entry (Turin: 39011, not the 0122 and 0125 areas also labelled Turin).
    Entries shorter than a fixed-length area code are ignored (Brazil lists São Paulo once as 551)."""
    n0 = len(cc) + FIXED.get(cc, 1)
    hs = [h for h in hits if len(h[0]) >= n0] or hits
    ps = [h[0] for h in hs]; lcp = os.path.commonprefix(ps)
    best = min(hs, key=lambda h: len(h[0]))
    same = len({len(x) for x in ps}) == 1  # siblings under one area code (Mumbai); mixed lengths list neighbouring areas too (Turin)
    return (lcp, best[1], best[2]) if same and len(ps) > 1 and len(lcp) >= n0 else best


def find(cc, names, reg):
    """names: the district's own name, then its largest towns. Each name is tried exactly, then as a spelling variant, before the next."""
    idx, prefixes = book[cc]; keys = None
    for nm in names:
        for key in (fold(nm), core(nm)):
            hits = [h for h in idx.get(key, []) if qual_ok(h[1], reg)]
            if hits: return pick(cc, hits), nm
        k = core(nm) or fold(nm)
        if len(k) < 5: continue
        keys = keys or list(idx)
        for c in difflib.get_close_matches(k, keys, n=3, cutoff=0.88):
            hits = [h for h in idx[c] if qual_ok(h[1], reg)]
            if hits: return pick(cc, hits), nm
    return None, None


def js_value(path, prefix):
    s = open(path, encoding='utf-8').read(); i = s.index(prefix) + len(prefix); j = s.find('\n', i); j = len(s) if j < 0 else j
    return json.loads(s[i:j].rstrip().rstrip(';'))
REG = js_value(os.path.join(ROOT, 'site', 'shared', 'geo', 'regions.js'), 'window.REGIONS=')
T = js_value(os.path.join(ROOT, 'site', 'shared', 'geo', 'places.js'), 'window.TOWNS=')
D = js_value(os.path.join(ROOT, 'site', 'shared', 'data', 'data.js'), 'window.GEO_DATA=')
CALL = {(c.get('code') or c['dom'][1:].upper()): re.sub(r'\D', '', c['call'].split()[0]) for c in D['countries'] if c.get('call')}
towns_by_cc = collections.defaultdict(list)
for j, n in enumerate(T['n']): towns_by_cc[T['cc'][T['c'][j]]].append(j)

rows = list(csv.DictReader(open(CSV, encoding='utf-8'))); fields = list(rows[0].keys())
for c in ('Calling Code', 'Calling Code Intl', 'Code Matched To'):
    if c not in fields: fields.append(c)
by_cc = collections.defaultdict(list)
for r in rows: by_cc[r['Country Code']].append(r)
stats = {}
for cc, rs in sorted(by_cc.items()):
    call = CALL.get(cc)
    if not call or call not in book:
        for r in rs: r['Calling Code'] = r['Calling Code Intl'] = r['Code Matched To'] = ''
        stats[cc] = (0, len(rs), 0); continue
    pieces = {f['properties']['key']: make_valid(shape(f['geometry'])) for f in json.load(open(os.path.join(WORK, 'pieces', cc + '.geojson')))['features']}
    keys = list(pieces); tree = STRtree([pieces[k] for k in keys]); inside = collections.defaultdict(list)
    for j in towns_by_cc.get(cc, []):
        pt = Point(T['x'][j], T['y'][j])
        for k in tree.query(pt):
            if pieces[keys[k]].contains(pt): inside[keys[k]].append(j); break
    # towns that carry a code by their own name, for the nearest-town fallback
    coded = []
    for j in towns_by_cc.get(cc, []):
        rj = T['r'][j]
        if rj is None or rj < 0: continue
        idx = book[call][0]; hits = [h for h in idx.get(fold(T['n'][j]), []) if qual_ok(h[1], REG[rj])]
        if hits: coded.append((T['x'][j], T['y'][j], rj, pick(call, hits), T['n'][j]))
    got = near = 0
    for r in rs:
        reg = REG[int(r['Region ID'])]
        big = sorted(inside.get(r['District Key'], []), key=lambda j: -T['p'][j])[:5]
        h, nm = find(call, [r['District']] + [T['n'][j] for j in big], reg)
        if h:
            a = area_of(call, h[0], book[call][1]); r['Calling Code'] = show(call, a); r['Calling Code Intl'] = f'+{call} {a}'; r['Code Matched To'] = h[2]; got += 1
        else:
            x, y, rid = float(r['Label Lon']), float(r['Label Lat']), int(r['Region ID']); best = None
            for cx, cy, cr, ch, cn in coded:
                if cr != rid: continue
                dkm = math.hypot((cx - x) * 111.32 * math.cos(math.radians(y)), (cy - y) * 110.57)
                if dkm <= 50 and (best is None or dkm < best[0]): best = (dkm, ch, cn)
            if best:
                a = area_of(call, best[1][0], book[call][1]); r['Calling Code'] = show(call, a); r['Calling Code Intl'] = f'+{call} {a}'
                r['Code Matched To'] = f'nearest: {best[1][2]} ({best[2]}, {best[0]:.0f} km)'; got += 1; near += 1
            else: r['Calling Code'] = r['Calling Code Intl'] = r['Code Matched To'] = ''
    stats[cc] = (got, len(rs), near)
with open(CSV, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=fields, lineterminator='\n'); w.writeheader(); w.writerows(rows)
tot = sum(v[0] for v in stats.values()); n = sum(v[1] for v in stats.values()); nr = sum(v[2] for v in stats.values())
print(f'districts with a calling code: {tot} of {n} ({tot / n:.0%}); by name {tot - nr}, nearest coded town {nr}')
print('by country (with / districts):', ' '.join(f'{cc} {v[0]}/{v[1]}' for cc, v in stats.items()))
json.dump(stats, open(os.path.join(WORK, 'report_codes.json'), 'w'))
