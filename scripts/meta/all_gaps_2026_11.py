# Pole and bollard drawings for the remaining countries, release 2026-11-30.
# After top50_2026_11.py, the gaps left were 63 poles and 70 bollards. This fills every gap that a source documents.
# Sources: Plonk It country guides (https://www.plonkit.net), photos looked at in a browser; Geometas
# (https://geometas.com/metas/categories/poles/) for Tunisia. GeoCoach's bollard and pole pages cover none of these.
# All text is in our own words. Countries no source documents keep their text tile (see README Known gaps).
# Run after top50_2026_11.py: python3 -I scripts/meta/all_gaps_2026_11.py, then build_data.py.
import csv, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geocoach_2026_11 as gc
import top50_2026_11 as t50

IT_PO = 'mat=concrete; form=round; top=crossarm; ins=3; topins=yes'
IT_BO = 'body=white; top=angled; cap=black; f=rect:red; b=rect:white'
AU_BO = 'body=white; top=dome; w=thin; f=rect:red; b=rect:silver'

PO = {
 'AL': ('mat=concrete; form=round; top=braced',
        "Albania: concrete poles. An upside-down triangle of braces under the crossbar is a good Albania clue (Serbia, Czechia, Slovakia and Romania have it too); simpler tops have short horizontal bars."),
 'BO': ('mat=concrete; form=round; holes=pin-upper; top=crossarm',
        "Bolivia: round concrete poles, often with small pinholes near the top, or wooden poles; tops vary a lot. Very curvy tree-trunk wooden poles in the east are a strong Bolivia clue."),
 'CY': ('mat=darkwood; form=round; top=crossarm; ins=3',
        "Cyprus: tall dark brown wooden poles like Greece's. Tops: a crossbar with three insulators (the symmetrical three-insulator top is specific to Cyprus), five insulators on the side, or a harp-shaped frame."),
 'GU': ('mat=concrete; form=round; top=crossarm',
        "Guam: almost always concrete poles, often very thick. The Northern Mariana Islands use wood."),
 'HK': ('mat=wood; form=round; top=crossarm',
        "Hong Kong: no utility poles in the city. Rural areas have round wooden poles, single or doubled, sometimes with meters or transformers. Grey cylindrical lamp posts with a wide base, often with a white sticker."),
 'JO': ('mat=concrete; form=round; strut=yes; top=crossarm; ins=3',
        "Jordan: round concrete poles with a diagonal support, or with three Y-shaped tops; thin two-legged metal poles also appear. Insulators sit further apart than on the UAE's similar tops."),
 'KG': ('mat=concrete; form=round; base=white; top=crossarm',
        "Kyrgyzstan: concrete poles (and trees) painted white at the bottom. Yellow-green-white bands in towns near Bishkek; red and yellow stripes over a white base in Talas."),
 'LB': ('form=lattice; paint=yellow',
        "Lebanon: metal mesh (lattice) poles, sometimes painted bright yellow; plain wooden poles are common too."),
 'TN': ('form=lattice',
        "Tunisia: the most common poles are metal lattice poles."),
 'LU': ('mat=concrete; form=rect; top=trident',
        "Luxembourg: concrete poles with an upside-down trident top are the most common (also common in France, Spain and Portugal)."),
 'MN': ('mat=wood; form=round; foot=concrete; top=crossarm',
        "Mongolia: Russian-style wooden poles bolted to a concrete block at the base; white lamp posts, with a different lamp design in each town."),
 'ME': ('mat=concrete; form=round',
        "Montenegro: simple round concrete or wooden poles."),
 'NP': ('mat=concrete; form=square; top=trident',
        "Nepal: square concrete poles in the lowlands, thin metal poles in the mountains, usually with a trident top. A trident with triangle supports, or two side insulators far apart, is almost unique to Nepal."),
 'MP': ('mat=wood; form=round; top=crossarm',
        "Northern Mariana Islands: wooden poles, often with a crossbar at the top (Guam uses concrete)."),
 'PA': ('mat=concrete; form=round; top=crossarm; ins=3; tag=white-small',
        "Panama: mostly round concrete poles with a varying number of insulators, often with plates or painted blue, white or red numbers. Tall vertical yellow or white plates in the east, horizontal plates in the west."),
 'SM': (IT_PO,
        "San Marino: like Italy, mostly round concrete poles; wooden ones too."),
 'AQ': ('none=yes',
        "Antarctica: no street poles; coverage is around research stations, ice and rock."),
 'ST': ('mat=concrete; form=rect; holes=ladder; top=crossarm',
        "São Tomé and Príncipe: Portuguese-style concrete ladder poles; some wooden poles are painted blue at the bottom with the letters CST."),
}

BO = {
 'AD': ('body=white; top=angled; w=thin; cap=black-band; f=rect:orange',
        "Andorra: occasional on main roads: a thin white post with a black band and an orange reflector, also found in parts of Spain."),
 'CX': (AU_BO,
        "Christmas Island: the standard Australian post: white, red reflector on the front, grey on the back."),
 'CY': ('body=white; top=angled; f=square:red; b=square:white',
        "Cyprus: like Türkiye's (red front, white back) but triangular with a slanted top rather than flat. Black-topped posts like Slovenia's appear in the north-east; almost none in the Paphos Forest."),
 'FO': ('body=yellow; top=flat; w=thin; f=thin:white',
        "Faroe Islands: small wooden sticks painted yellow, sometimes red at the top."),
 'HK': ('body=yellow; top=pointed; w=wide; short=yes; f=circle:blue',
        "Hong Kong: no roadside posts. Yellow keep-left bollards with a white arrow in a blue circle stand at crossings and traffic islands (flat and box-shaped versions)."),
 'IM': ('body=blue; top=round; cyl=yes; w=thin',
        "Isle of Man: blue round bollards are common in towns."),
 'LI': ('body=white; top=round; cyl=yes; band=black-straight; f=thin:white; b=2dot:white',
        "Liechtenstein: black-and-white round posts with a rounded top and a white or grey reflector, often with a blue attachment on the side; nearly identical to Switzerland's round type."),
 'NA': ('body=stone; top=round; short=yes; w=wide',
        "Namibia: small stone markers at junctions and road edges. On the C34 coast road: white posts with two yellow reflectors on the front and a red one on the back."),
 'NP': ('body=stone; cyl=yes; short=yes; band=stripes-bw; cap=red-fifth',
        "Nepal: black-and-white striped concrete posts (three to five stripes), often with a red mark on top."),
 'CR': ('body=orange; top=flat; w=wide; f=dots3:black',
        "Costa Rica: instead of bollards, upright orange boards with three black circles. Yellow bollards between the centre lines on Route 32."),
 'RW': ('body=white; top=flat; cyl=yes; band=red-2ring',
        "Rwanda: round white posts with red bands, in several variants."),
 'AQ': ('none=yes',
        "Antarctica: no roadside posts."),
 'SM': (IT_BO,
        "San Marino: the same posts as Italy: triangular, white with a black top, red reflector on the front and white on the back."),
}

NEW_LEGEND = {
    'Utility Poles 2D|form': gc.LEGEND[1][2] + ' | lattice (steel mesh)',
    'Utility Poles 2D|extras (=yes)': t50.NEW_LEGEND['Utility Poles 2D|extras (=yes)'] + '; paint=yellow; foot=concrete (wooden pole on a concrete stub)',
    'Bollards 2D|body': t50.NEW_LEGEND['Bollards 2D|body'] + ' | blue',
    'Bollards 2D|f / b (reflector)': gc.LEGEND[14][2] + ' | dots3 (three dots on a board)',
}


def main():
    # legend: top-50 values plus this release's additions; gc.main() rewrites the GeoCoach cells (unchanged) and the legend
    legend = dict(t50.NEW_LEGEND); legend.update(NEW_LEGEND)
    sec = ''
    for i, (a, b, c) in enumerate(gc.LEGEND):
        sec = a or sec
        if sec + '|' + b in legend: gc.LEGEND[i] = (a, b, legend[sec + '|' + b])
    gc.main()
    path = os.path.join(gc.CSV, '2D Visual Clues.csv')
    rows = list(csv.reader(open(path, encoding='utf-8-sig')))
    col = {h.lstrip('\ufeff'): i for i, h in enumerate(rows[0])}
    ac = list(csv.reader(open(os.path.join(gc.CSV, 'All Countries.csv'), encoding='utf-8-sig')))
    dcol = [h.lstrip('\ufeff') for h in ac[0]].index('Domain')
    by_dom = {r[dcol].strip().lstrip('.').upper(): r[0] for r in ac[1:] if r and r[0]}
    idx = {r[0]: i for i, r in enumerate(rows) if i and r}
    assert rows[idx[by_dom['NO']]][col['Bollards 2D']], 'run top50_2026_11.py first'
    n = 0
    for table, (cs, ct) in ((BO, ('Bollards 2D', 'Bollards 2D Insight')), (PO, ('Utility Poles 2D', 'Utility Poles 2D Insight'))):
        for code, (spec, text) in table.items():
            r = rows[idx[by_dom[code]]]
            assert not r[col[cs]] or r[col[cs]] == spec, (code, cs, r[col[cs]])  # only fill gaps (re-runs are fine)
            r[col[cs]], r[col[ct]] = spec, text
            n += 1
    with open(path, 'w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f).writerows(rows)
    print('remaining-gap cells written for', n, 'entries')


if __name__ == '__main__':
    main()
