"""Builds site/shared/data/landcover.js: the land colours under the zoomed-out globe (forests green, steppe and desert sand, tundra grey-green, ice).
Web Mercator tiles z0-3 (512 px, WebP) packed as base64 in one script (window.LANDCOVER = {"z/x/y": "..."}),
so they load from a local file as well as from GitHub Pages; map.js serves them to MapLibre through the lc:// protocol.

Source: the Köppen-Geiger climate map of Rubel et al. (2016), 100 arc-second grid, as shipped in the PyPI package kgcpy
(BSD-3, file kgcpy/kmz_int_reshape.png: one byte per pixel, the zone number 1-32, 32 = ocean).
Climate zones stand in for vegetation: rainforest deep green, savanna and temperate forest green, Mediterranean olive, tundra
grey-green, steppe straw, desert sand, ice blue-white, high mountains grey-brown. Strong colours (Dec 2026), so each reads at a glance. The map is smoothed (majority filter, then a soft blur) so it reads as broad areas, not speckles.
Ocean is transparent; the map's own water layer draws the coastline on top.

Run:  pip download --no-deps kgcpy && unzip kgcpy-*.whl 'kgcpy/kmz_int_reshape.png'
      python3 scripts/landcover/build_landcover.py kgcpy/kmz_int_reshape.png site/shared/data/landcover.js
"""
import base64
import io
import json
import math
import sys

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
TILE = 512
MAXZ = 3

# strong colours (Dec 2026; the earlier pastels, sampled from Google Maps, were '#90e0bc' '#a6e5ca' '#baebd6' '#cdeedd' '#e2f2e6',
# steppe '#f4efe3', desert '#f6f1e6', ice '#ffffff', high '#f3f4f1'): greens stay clear of the sea's blue, deserts clear of white
DENSE, GREEN, MID, LIGHT, PALE = '#2f9e5b', '#55b96f', '#7fca85', '#a9d58c', '#c3dbb8'
STEPPE, DESERT, ICE, HIGH = '#e8d396', '#efc477', '#eef6ff', '#d6cfc2'
ZONE = {  # Köppen zone number -> colour (None = leave the base land colour)
    1: DENSE, 2: DENSE, 3: MID, 4: GREEN,                      # Af Am As Aw
    5: STEPPE, 6: STEPPE, 7: DESERT, 8: DESERT,                # BSh BSk BWh BWk
    9: GREEN, 10: GREEN, 11: MID,                              # Cfa Cfb Cfc
    12: LIGHT, 13: LIGHT, 14: LIGHT,                           # Csa Csb Csc (Mediterranean)
    15: GREEN, 16: MID, 17: MID,                               # Cwa Cwb Cwc
    18: MID, 19: GREEN, 20: MID, 21: LIGHT,                    # Dfa Dfb Dfc Dfd
    22: LIGHT, 23: LIGHT, 24: LIGHT, 25: PALE,                 # Dsa Dsb Dsc Dsd
    26: MID, 27: MID, 28: LIGHT, 29: PALE,                     # Dwa Dwb Dwc Dwd
    30: ICE, 31: None,                                         # EF; ET is set by latitude below
}


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def main(src, out):
    im = Image.open(src)
    W0, H0 = im.size
    # 1. smaller grid (1/3 the size, about 9 km) by majority, then a majority filter against speckles
    small = im.resize((W0 // 3, H0 // 3), Image.NEAREST).filter(ImageFilter.ModeFilter(7))
    zones = np.asarray(small)
    H, W = zones.shape
    # 2. zone -> colour; tundra (ET) pale green in the far north and south, near-white on high mountains (Tibet, Andes)
    lat = 90 - (np.arange(H) + 0.5) * 180 / H
    rgba = np.zeros((H, W, 4), np.uint8)
    for z, col in ZONE.items():
        if col:
            m = zones == z
            rgba[m, :3] = rgb(col)
            rgba[m, 3] = 255
    et = zones == 31
    polar = np.abs(lat)[:, None] >= 55
    rgba[et & polar, :3] = rgb(PALE); rgba[et & ~polar, :3] = rgb(HIGH); rgba[et, 3] = 255
    # 3. soft edges between zones (not at the coast: alpha keeps its own blur, the water layer covers the sea)
    img = Image.fromarray(rgba, 'RGBA')
    base = Image.new('RGBA', img.size, rgb('#faf7f2') + (255,))
    soft = Image.alpha_composite(base, img).convert('RGB').filter(ImageFilter.GaussianBlur(2.2))
    alpha = img.getchannel('A').filter(ImageFilter.MaxFilter(5))  # land colour reaches a little past the coast
    soft.putalpha(alpha)
    eq = np.asarray(soft)

    # 4. cut Web Mercator tiles, WebP, into one script
    tiles = {}
    for z in range(MAXZ + 1):
        n = 2 ** z
        size = n * TILE
        ys = (np.arange(size) + 0.5) / size
        lats = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * ys))))
        rows = np.clip(((90 - lats) / 180 * H).astype(int), 0, H - 1)
        xs = (np.arange(size) + 0.5) / size
        cols = np.clip((xs * W).astype(int), 0, W - 1)
        for ty in range(n):
            r = rows[ty * TILE:(ty + 1) * TILE]
            for tx in range(n):
                tile = eq[r][:, cols[tx * TILE:(tx + 1) * TILE]]
                b = io.BytesIO()
                Image.fromarray(tile, 'RGBA').save(b, 'WEBP', quality=78, alpha_quality=100, method=6)  # quality 78 keeps the strong colours at the old 0.42 MB; one image per tile, full colour (a palette per tile shows as seams)
                tiles[f'{z}/{tx}/{ty}'] = base64.b64encode(b.getvalue()).decode()
    js = ('/* Land colours for the zoomed-out globe (Google Maps palette), from the Koppen-Geiger climate map of Rubel et al. (2016) via kgcpy (BSD-3).\n'
          '   Built by scripts/landcover/build_landcover.py. WebP tiles z0-3, 512 px, Web Mercator. */\n'
          'window.LANDCOVER = ' + json.dumps(tiles, separators=(',', ':')) + ';\n')
    with open(out, 'w') as f:
        f.write(js)
    total = len(js)
    print(f'wrote {len(tiles)} tiles to {out}: {total / 1e6:.2f} MB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
