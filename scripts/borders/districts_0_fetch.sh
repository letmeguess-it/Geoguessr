#!/usr/bin/env bash
# Districts, step 0: downloads geoBoundaries gbOpen ADM2 (CC BY 4.0) for every sheet country into work/districts/gb/<ISO3>.geojson.
# Small territories have no ADM2 file, which is fine. Run from scripts/borders: ./districts_0_fetch.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${BORDERS_WORK:-$HERE/work}/districts/gb"; mkdir -p "$OUT"
GB=https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen
while read -r cc a3; do
  f="$OUT/$a3.geojson"; [ -s "$f" ] && continue
  curl -sSL -m 300 -o "$f" "$GB/$a3/ADM2/geoBoundaries-$a3-ADM2_simplified.geojson" || true
  head -c 1 "$f" 2>/dev/null | grep -q '{' || rm -f "$f"   # no ADM2 for this territory
done < "$HERE/iso3.txt"
# Where ADM2 is the same level as the sheet's regions, the districts are one level down (ADM3): Belgium's arrondissements, Greece's
# municipalities, Italy's provinces, Germany's districts (Kreise). Step 2 uses <ISO3>_ADM3.geojson in place of <ISO3>.geojson when it exists.
for a3 in BEL GRC ITA DEU; do
  f="$OUT/${a3}_ADM3.geojson"; [ -s "$f" ] || curl -sSL -m 300 -o "$f" "$GB/$a3/ADM3/geoBoundaries-$a3-ADM3_simplified.geojson"
done
echo "district files: $(ls "$OUT" | wc -l)"
# Calling codes (step 3b): libphonenumber's geocoding data (Apache 2.0), dialling prefix -> place name, one file per country code
PH="$(dirname "$OUT")/phone"; mkdir -p "$PH"; LPN=https://raw.githubusercontent.com/google/libphonenumber/master/resources
[ -s "$PH/PhoneNumberMetadata.xml" ] || curl -sSL -o "$PH/PhoneNumberMetadata.xml" "$LPN/PhoneNumberMetadata.xml"
for c in $(python3 -c "import json,re;d=open('$HERE/../../site/shared/data/data.js').read();D=json.loads(d[d.index('=')+1:].rstrip().rstrip(';'));print(' '.join(sorted({re.sub(r'\\D','',x['call'].split()[0]) for x in D['countries'] if x.get('call')})))"); do
  [ -s "$PH/en_$c.txt" ] || curl -sSLf -o "$PH/en_$c.txt" "$LPN/geocoding/en/$c.txt" || rm -f "$PH/en_$c.txt"   # closed numbering plans have none
done
echo "calling-code files: $(ls "$PH" | wc -l)"
