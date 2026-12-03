# Licence of every geoBoundaries file the site uses, from geoBoundaries' own metadata: states (ADM1, recipes.py) and districts
# (ADM2, or ADM3 for BE, DE, GR, IT). Writes data/csv/Boundary Licences.csv. geoBoundaries' gbOpen set mixes licences: many are
# CC BY, but some are ODbL or CC BY-SA (share-alike) and some national open licences, so each country's outlines keep their own.
# Run from scripts/borders: python3 boundary_licences.py      (metadata cached in work/meta)
import csv, json, os, re, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
WORK = os.path.join(os.environ.get('BORDERS_WORK', os.path.join(HERE, 'work')), 'meta'); os.makedirs(WORK, exist_ok=True)
URL = 'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/{a}/{l}/geoBoundaries-{a}-{l}-metaData.json'
ISO3 = dict(l.split() for l in open(os.path.join(HERE, 'iso3.txt')) if l.strip()); CC = {v: k for k, v in ISO3.items()}
ADM3 = {'BEL', 'GRC', 'ITA', 'DEU'}  # as districts_0_fetch.sh
EXCLUDED = {'OMN': 'licence is a direct permission to geoBoundaries (a 2020 post), not an open licence: districts left out'}
want = [(a, 'ADM1', 'states') for a in sorted(set(re.findall(r"gb\('([A-Z]{3})'", open(os.path.join(HERE, 'recipes.py')).read())))]
want += [(a, 'ADM3' if a in ADM3 else 'ADM2', 'districts') for a in sorted(ISO3.values())]

def meta(a, l):
    p = os.path.join(WORK, f'{a}_{l}.json')
    if not os.path.exists(p):
        try: urllib.request.urlretrieve(URL.format(a=a, l=l), p)
        except Exception: return None
    try: return json.load(open(p))
    except Exception: return None

missing = []
rows = [['Country Code', 'ISO3', 'Level', 'Used for', 'Licence', 'Licence source', 'Data source', 'Note']]
D = set(r['Country Code'] for r in csv.DictReader(open(os.path.join(ROOT, 'data', 'csv', 'Districts.csv'), encoding='utf-8')))
for a, l, use in want:
    if use == 'districts' and CC.get(a) not in D and a not in EXCLUDED: continue
    m = meta(a, l)
    if not m: missing.append(f'{a} {l}'); continue
    rows.append([CC.get(a, ''), a, l, use, (m.get('boundaryLicense') or '').strip(), m.get('licenseSource') or '', m.get('boundarySource') or '', EXCLUDED.get(a, '') if use == 'districts' else ''])
if missing:  # never replace the list with a partial one: a dropped row would hide that country's licence
    raise SystemExit(f'Licence metadata missing for {len(missing)} file(s): {", ".join(missing)}. CSV left unchanged; delete any bad file in {WORK} and rerun.')
with open(os.path.join(ROOT, 'data', 'csv', 'Boundary Licences.csv'), 'w', encoding='utf-8', newline='') as f:
    csv.writer(f, lineterminator='\n').writerows(rows)
from collections import Counter
print(len(rows) - 1, 'files;', ', '.join(f'{n} {k}' for k, n in Counter(r[4] for r in rows[1:]).most_common()))
