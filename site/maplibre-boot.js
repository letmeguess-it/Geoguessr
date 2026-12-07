// MapLibre GL JS 6 is published only as an ES module. This module loads it and hands it to the classic scripts as
// window.maplibregl. index.html loads it as <script type="module"> and the scripts after it with defer, so they still run
// in order, after it. If modules cannot load (the page opened straight from disk), map.js finds no maplibregl and the
// drawn canvas globe is used instead. The worker (maplibre-gl-worker.mjs) is found next to maplibre-gl.mjs.
import * as maplibregl from './maplibre-gl.mjs?v=6.21.0';
window.maplibregl = maplibregl;
