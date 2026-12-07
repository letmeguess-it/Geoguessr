/* deck.gl on the globe. deck.min.js (deck.gl 9.4, built by scripts/vendor/build_deck.sh) is fetched the first time one of
   these is needed, so the first page load is unchanged.
   1. Look-alike arcs: with a country open, arcs rise from it to each of its look-alike countries, a light runs along each and
      a ring pulses on the partner. Point at an arc or a ring: what tells the two apart. Click it: the two side by side.
   2. Globe drill (the target button): a Practice clue (pole, bollard, plate, road lines or language); click the country on
      the globe. An arc runs from your guess to the answer, the answer ripples, and the round scores as in GeoGuessr. Answers
      count towards Practice (same cards, same saved progress, same filters). "Choose from a list" answers with keys 1 to 4.
   3. Progress columns (in the drill): a column on each country, as tall as the share of its clues you have learnt, red to green.
   map.js calls DeckFX.attach(map, X, api) once the style is in. Without deck.gl (no WebGL2, the file blocked) the globe works
   as before. With reduced motion nothing moves: arcs, rings and columns are drawn still. */
(function () {
  'use strict';
  const R2D = 180 / Math.PI, EARTH_KM = 6371, ARC_LIVE = 12000; // ARC_LIVE: how long the arcs' lights and rings move after a country opens (ms)
  const ORANGE = [249, 115, 22], BLUE = [59, 130, 246], GREEN = [22, 163, 74], WHITE = [255, 255, 255];
  let deckP = null;
  const loadDeck = () => deckP || (deckP = new Promise((ok, no) => {
    if (window.deck) { ok(window.deck); return; }
    const el = document.createElement('script'); el.src = 'deck.min.js?v=9.4.2';
    el.onload = () => (window.deck && window.deck.MapLibreOverlay ? ok(window.deck) : no(new Error('deck.gl missing')));
    el.onerror = () => { deckP = null; no(new Error('deck.gl did not load')); };
    document.head.appendChild(el);
  }));

  const vec = ([lon, lat]) => { const l = lon / R2D, p = lat / R2D; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
  const angle = (a, b) => { const A = vec(a), B = vec(b); return Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))); };
  const km = (a, b) => angle(a, b) * EARTH_KM;
  // the great circle from a to b, lifted into an arch (height grows with the distance), as [lon, lat, metres] points
  function arcPath(a, b, n = 72, lift = 0.14) {
    const A = vec(a), B = vec(b), d = angle(a, b), sd = Math.sin(d), H = lift * d * EARTH_KM * 1000, out = [];
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, k1 = sd < 1e-6 ? 1 - t : Math.sin((1 - t) * d) / sd, k2 = sd < 1e-6 ? t : Math.sin(t * d) / sd;
      const v = [A[0] * k1 + B[0] * k2, A[1] * k1 + B[1] * k2, A[2] * k1 + B[2] * k2], r = Math.hypot(v[0], v[1], v[2]) || 1;
      let lon = Math.atan2(v[1], v[0]) * R2D; const lat = Math.asin(v[2] / r) * R2D;
      if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; } // no jump at the date line
      prev = lon; out.push([lon, lat, H * Math.sin(Math.PI * t)]);
    }
    return out;
  }
  const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const fmt = (n) => Math.round(n).toLocaleString('en');

  window.DeckFX = {attach(map, X, api) {
    const {esc, C, BY, S, select, showTip, hideTip, reduceMotion, isMobile, sideOf, twinsOf, openCompare, QTYPES, QBY, QS, qLoad, qSave, matches, regionOf, isTop50} = X;
    if (!document.createElement('canvas').getContext('webgl2')) return null;
    let dead = false, overlay = null, raf = 0;
    const still = () => reduceMotion();

    /* ----- the overlay, created on first use ----- */
    let overlayP = null;
    const ensure = () => overlayP || (overlayP = loadDeck().then((deck) => {
      if (dead) return null;
      overlay = new deck.MapLibreOverlay({interleaved: true, layers: [], pickingRadius: 6});
      map.addControl(overlay);
      return overlay;
    }).catch((e) => { overlayP = null; if (window.__mapDebug) console.warn('deck.gl', e); return null; }));

    /* ----- 1. look-alike arcs ----- */
    let arcs = [], arcKey = '';
    function syncArcs() {
      const c = S.sel && !S.cmp && !drill.on ? BY.get(S.sel) : null;
      const key = c ? c.n : '';
      if (key === arcKey) return; arcKey = key; arcs = [];
      if (!c) { draw(); return; }
      const from = api.llOf(c.n); if (!from) { draw(); return; }
      const t0 = performance.now();
      arcs = twinsOf(c).map((t, i) => { const to = api.llOf(t.o.n); return to ? {a: c, b: t.o, why: t.t, from, to, path: arcPath(from, to), t0: t0 + i * 140} : null; }).filter(Boolean);
      if (arcs.length) ensure().then(() => { if (!dead) kick(); });
      else draw();
    }

    /* ----- 2. the globe drill ----- */
    const drill = {on: false, cur: null, done: false, list: false, pts: 0, n: 0, ok: 0, recent: [], guess: null, t0: 0, cols: false};
    const memInit = () => { // the same saved cards and filters as the Practice tab
      if (QS.mem) return; const m = qLoad(); QS.mem = m.cards || {};
      if (m.prefs) { QS.types = new Set((m.prefs.types || []).filter((t) => QBY[t])); if (!QS.types.size) QS.types = new Set(QTYPES.map((q) => q.id)); QS.region = m.prefs.region || 'all'; QS.top = !!m.prefs.top; }
    };
    const memSave = () => qSave({cards: QS.mem, prefs: {types: [...QS.types], region: QS.region, top: QS.top}});
    const inPool = (c) => matches(c) && (QS.region === 'all' || regionOf(c) === QS.region) && (!QS.top || isTop50(c)) && !!api.llOf(c.n);
    const weight = (k, c) => { const m = QS.mem[k]; if (!m) return isTop50(c) ? 3 : 1.5; return [0, 5, 2.5, 1.2, 0.5, 0.2][m.box] || 0.2; }; // as in Practice: missed cards come back sooner
    function nextCard() {
      const all = []; for (const c of C) if (inPool(c) && !drill.recent.includes(c.n)) for (const t of QS.types) if (QBY[t].has(c)) all.push([c, t]);
      if (!all.length) return null;
      let sum = 0; const w = all.map(([c, t]) => (sum += weight(c.code + ':' + t, c)));
      const r = Math.random() * sum, i = w.findIndex((x) => x >= r); return all[i < 0 ? 0 : i];
    }
    function options(c, t) { // for "Choose from a list": look-alikes first, then the same continent and driving side
      const q = QBY[t], spec = q.spec(c), tw = new Set(twinsOf(c).map((x) => x.o.n));
      const cand = C.filter((d) => d !== c && q.has(d) && q.spec(d) !== spec).map((d) => [d, Math.random() * 2 + (tw.has(d.n) ? 6 : 0) + (regionOf(d) === regionOf(c) ? 2.5 : 0) + (sideOf(d) === sideOf(c) ? 1 : 0)]).sort((a, b) => b[1] - a[1]);
      const o = [c, ...cand.slice(0, 3).map((x) => x[0])];
      for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      return o;
    }

    const ctl = api.wrap.querySelector('.gctl');
    const btn = document.createElement('button');
    btn.className = 'ib'; btn.id = 'g-drill'; btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Globe drill: find the country for a clue on the globe'); btn.title = 'Globe drill: find the country on the globe';
    btn.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="10" r="1.1" fill="currentColor"/></svg>';
    if (ctl) ctl.appendChild(btn);
    const panel = document.createElement('section');
    panel.className = 'gdrill'; panel.hidden = true; panel.setAttribute('aria-label', 'Globe drill');
    api.wrap.appendChild(panel);

    function openDrill() {
      memInit(); drill.on = true; drill.pts = drill.n = drill.ok = 0; btn.setAttribute('aria-pressed', 'true');
      if (S.sel) select(null);
      panel.hidden = false; syncArcs(); ensure(); ask(); room(); // the panel's size on opening sets the room kept for it
    }
    const room = () => { if (!api.setInset) return; // keep the globe clear of the panel: beside it on a wide screen, under it on a phone
      if (!drill.on) api.setInset({}); else if (isMobile()) api.setInset({top: panel.offsetHeight + 10}); else api.setInset({left: panel.offsetWidth + 12}); };
    function closeDrill(back) {
      drill.on = false; drill.cur = null; drill.guess = null; panel.hidden = true; btn.setAttribute('aria-pressed', 'false'); room();
      arcKey = '-'; syncArcs(); draw(); if (back) btn.focus();
    }
    function ask() {
      const nc = nextCard(); drill.done = false; drill.list = false; drill.guess = null;
      if (!nc) { drill.cur = null; paintPanel(); draw(); return; }
      const [c, t] = nc; drill.cur = {c, t, opts: null}; drill.recent.push(c.n); if (drill.recent.length > 6) drill.recent.shift();
      paintPanel(); draw();
      const h = panel.querySelector('.gd-ask'); if (h) h.focus({preventScroll: true});
    }
    function answer(name, ll) { // name: the country picked (null: the open sea); ll: where the guess landed
      if (!drill.cur || drill.done) return;
      const {c, t} = drill.cur, ok = name === c.n, target = api.llOf(c.n);
      const at = ll || (name && api.llOf(name)) || target, dist = ok ? 0 : km(at, target);
      const pts = ok ? 5000 : Math.round(4000 * Math.exp(-dist / 1500));
      drill.done = true; drill.n++; drill.pts += pts; if (ok) drill.ok++;
      const k = c.code + ':' + t, m = QS.mem[k] || {box: 0, s: 0, r: 0}; // Practice's spaced repetition: right moves the card up a box, wrong back to box 1
      m.s++; if (ok) { m.r++; m.box = Math.min(5, (m.box || 0) + 1); } else m.box = 1; QS.mem[k] = m; memSave();
      QS.n++; if (ok) { QS.ok++; QS.streak++; QS.best = Math.max(QS.best, QS.streak); } else QS.streak = 0;
      const bt = QS.byType[t] || (QS.byType[t] = {n: 0, ok: 0}); bt.n++; if (ok) bt.ok++;
      drill.guess = {name, ll: at, target, ok, dist, pts, path: ok ? null : arcPath(at, target, 72, 0.1), t0: performance.now()};
      paintPanel(); ensure().then(() => { if (!dead) kick(); });
      if (!ok) api.fitTo([at, target], 5.5, undefined, 0.7); else api.goTo({center: target, zoom: Math.max(map.getZoom(), 2.2)});
      const nx = panel.querySelector('#gd-next'); if (nx) nx.focus({preventScroll: true});
    }
    function paintPanel() {
      const head = `<div class="gd-head"><b>Globe drill</b><span class="gd-score">${fmt(drill.pts)} pts · ${drill.ok}/${drill.n}</span><button class="ib gd-x" aria-label="Close the drill" title="Close (Esc)">×</button></div>`;
      const foot = `<label class="gd-prog"><input type="checkbox" id="gd-cols"${drill.cols ? ' checked' : ''}> Show my progress on the globe</label>`;
      if (!drill.cur) { panel.innerHTML = head + `<p class="gd-empty"><b>No clues match these filters.</b> Change the clue types, region or Top 50 in the Practice tab, or clear the Right / Left chip.</p>` + foot; wirePanel(); return; }
      const {c, t} = drill.cur, q = QBY[t], g = drill.guess;
      let fb = '';
      if (g) {
        const picked = g.name ? BY.get(g.name) : null;
        fb = g.ok ? `<div class="gd-fb ok"><b>Correct: <span class="fl">${c.flag}</span> ${esc(c.short)}</b> <span class="gd-pts">+5,000</span></div>`
          : `<div class="gd-fb bad"><b>It was <span class="fl">${c.flag}</span> ${esc(c.short)}</b> <span class="gd-pts">+${fmt(g.pts)}</span><p>${picked ? `You picked ${esc(picked.short)}, ` : 'Your guess landed '}${fmt(g.dist)} km away.</p></div>`;
        const why = q.why(c); if (why) fb += `<p class="gd-why">${esc(why)}</p>`;
      }
      const list = drill.list && !g ? `<div class="gd-opts" role="group" aria-label="Answers">${(drill.cur.opts || (drill.cur.opts = options(c, t))).map((d, i) => `<button class="qz-a" data-n="${esc(d.n)}"><span class="qz-k">${i + 1}</span><span class="fl">${d.flag}</span><span class="qz-an">${esc(d.short)}</span></button>`).join('')}</div>` : '';
      const acts = g ? `<div class="gd-acts">${!g.ok && g.name && BY.get(g.name) ? `<button class="btn" id="gd-vs">Compare</button>` : ''}<button class="btn" id="gd-card">Key Card</button><button class="btn pri" id="gd-next">Next <span class="muted">Enter</span></button></div>`
        : `<div class="gd-acts">${drill.list ? '' : '<button class="btn" id="gd-list">Choose from a list</button>'}<button class="btn" id="gd-skip">Skip</button></div>`;
      panel.innerHTML = head + `<div class="gd-kind">${esc(q.label)}</div><p class="gd-ask" tabindex="-1">${esc(q.ask)} ${g ? '' : drill.list ? 'Pick one (keys 1 to 4).' : 'Click it on the globe.'}</p>
        <div class="gd-art gd-art-${t}">${q.show(c)}</div>${list}<div role="status" aria-live="polite">${fb}</div>${acts}` + foot;
      wirePanel();
    }
    function wirePanel() {
      const on = (sel, f) => { const el = panel.querySelector(sel); if (el) el.onclick = f; };
      on('.gd-x', () => closeDrill(true));
      on('#gd-list', () => { drill.list = true; paintPanel(); const b = panel.querySelector('.gd-opts .qz-a'); if (b) b.focus(); });
      on('#gd-skip', ask); on('#gd-next', ask);
      on('#gd-card', () => { const n = drill.cur && drill.cur.c.n; closeDrill(false); if (n) select(n); });
      on('#gd-vs', () => { const g = drill.guess, n = drill.cur && drill.cur.c.n; if (g && n && g.name) openCompare(n, g.name); });
      panel.querySelectorAll('.gd-opts .qz-a').forEach((b) => { b.onclick = () => answer(b.dataset.n, null); });
      const cb = panel.querySelector('#gd-cols'); if (cb) cb.onchange = () => { drill.cols = cb.checked; ensure().then(() => { if (!dead) kick(); }); draw(); };
    }
    btn.onclick = () => (drill.on ? closeDrill(true) : openDrill());
    const onKey = (e) => {
      if (!drill.on || S.cmp) return;
      if (e.target.closest && e.target.closest('input:not([type=checkbox]),select,textarea')) return;
      if (e.key === 'Escape') { closeDrill(true); return; }
      if (!drill.cur) return;
      if (!drill.done && drill.list && /^[1-4]$/.test(e.key)) { const o = drill.cur.opts && drill.cur.opts[+e.key - 1]; if (o) { e.preventDefault(); answer(o.n, null); } }
      else if (drill.done && e.key === 'Enter' && !(e.target.closest && e.target.closest('#gd-card,#gd-vs,.gd-x'))) { e.preventDefault(); ask(); }
    };
    document.addEventListener('keydown', onKey);

    /* ----- 3. progress columns: the share of each country's clues learnt (answered right three times running) ----- */
    let progKey = -1, progCache = [];
    function progressData() { // rebuilt only after an answer
      if (progKey === QS.n && progCache.length) return progCache;
      memInit(); const out = [];
      for (const c of C) {
        const ll = api.llOf(c.n); if (!ll) continue;
        const ts = QTYPES.filter((q) => q.has(c)); if (!ts.length) continue;
        let learnt = 0, seen = 0; ts.forEach((q) => { const m = QS.mem[c.code + ':' + q.id]; if (m) { seen++; if (m.box >= 3) learnt++; } });
        out.push({c, ll, f: learnt / ts.length, learnt, seen, total: ts.length});
      }
      progKey = QS.n; progCache = out; return out;
    }

    /* ----- drawing: one frame of every layer; a frame loop runs only while something moves ----- */
    function layers(now) {
      const deck = window.deck, L = [];
      if (!deck) return L;
      if (drill.on && drill.cols) {
        const P = progressData();
        L.push(new deck.ColumnLayer({id: 'fx-cols', data: P, pickable: true, extruded: true, diskResolution: 12, radius: 90000, getPosition: (d) => d.ll,
          getElevation: (d) => (d.seen ? 60000 + d.f * 1400000 : 25000),
          getFillColor: (d) => (d.seen ? [...mix([239, 68, 68], [34, 197, 94], d.f), 225] : [180, 176, 168, 150]),
          material: {ambient: 0.55, diffuse: 0.6, shininess: 24}, updateTriggers: {getElevation: QS.n, getFillColor: QS.n}}));
      }
      if (arcs.length) {
        const live = !still() && now - arcs[0].t0 < ARC_LIVE;
        const vis = arcs.map((a) => { const k = still() ? 1 : easeOut((now - a.t0) / 900); return Object.assign({}, a, {shown: a.path.slice(0, Math.max(2, Math.round(a.path.length * k)))}); });
        L.push(new deck.PathLayer({id: 'fx-arc', data: vis, pickable: true, getPath: (d) => d.shown, getColor: [...ORANGE, 240], getWidth: 3.5, widthUnits: 'pixels', capRounded: true, jointRounded: true, updateTriggers: {getPath: now}}));
        if (live) { // a light running along each arc, every 2.4 s, for the first seconds
          const dots = vis.filter((a) => now - a.t0 > 900).map((a) => { const ph = ((now - a.t0 - 900) % 2400) / 2400, i = Math.min(a.path.length - 1, Math.floor(ph * a.path.length)); return {p: a.path[i]}; });
          L.push(new deck.ScatterplotLayer({id: 'fx-arc-dot', data: dots, getPosition: (d) => d.p, getRadius: 4, radiusUnits: 'pixels', getFillColor: WHITE, stroked: true, getLineColor: ORANGE, lineWidthUnits: 'pixels', getLineWidth: 2, updateTriggers: {getPosition: now}}));
        }
        const pulse = live ? (now % 1600) / 1600 : 0.35;
        L.push(new deck.ScatterplotLayer({id: 'fx-ring', data: arcs, pickable: true, getPosition: (d) => d.to, radiusUnits: 'pixels', getRadius: 7 + 16 * pulse, stroked: true, filled: false,
          getLineColor: [...ORANGE, Math.round(230 * (1 - pulse))], lineWidthUnits: 'pixels', getLineWidth: 2.5, updateTriggers: {getRadius: pulse, getLineColor: pulse}}));
        L.push(new deck.ScatterplotLayer({id: 'fx-end', data: arcs, pickable: true, getPosition: (d) => d.to, radiusUnits: 'pixels', getRadius: 5, getFillColor: ORANGE, stroked: true, getLineColor: WHITE, lineWidthUnits: 'pixels', getLineWidth: 2}));
      }
      const g = drill.on && drill.guess;
      if (g) {
        const k = still() ? 1 : easeOut((now - g.t0) / 1100);
        if (g.path) L.push(new deck.PathLayer({id: 'fx-guess-arc', data: [{p: g.path.slice(0, Math.max(2, Math.round(g.path.length * k)))}], getPath: (d) => d.p, getColor: [...BLUE, 230], getWidth: 3, widthUnits: 'pixels', capRounded: true, updateTriggers: {getPath: now}}));
        const rip = still() ? [0.6] : [0, 1, 2].map((i) => ((now - g.t0) / 1800 + i / 3) % 1).filter(() => now - g.t0 < 5400);
        L.push(new deck.ScatterplotLayer({id: 'fx-ripple', data: rip, getPosition: () => g.target, radiusUnits: 'pixels', getRadius: (r) => 8 + 34 * r, stroked: true, filled: false,
          getLineColor: (r) => [...GREEN, Math.round(220 * (1 - r))], lineWidthUnits: 'pixels', getLineWidth: 2.5, updateTriggers: {getRadius: now, getLineColor: now}}));
        L.push(new deck.ScatterplotLayer({id: 'fx-pins', data: g.ok ? [{p: g.target, c: GREEN}] : [{p: g.ll, c: BLUE}, {p: g.target, c: GREEN}], getPosition: (d) => d.p, getFillColor: (d) => d.c,
          getRadius: 6, radiusUnits: 'pixels', stroked: true, getLineColor: WHITE, lineWidthUnits: 'pixels', getLineWidth: 2}));
      }
      return L;
    }
    const moving = (now) => !still() && !document.hidden && ((arcs.length && now - arcs[0].t0 < ARC_LIVE + 200) || (drill.on && drill.guess && now - drill.guess.t0 < 5600));
    function draw() { if (overlay) overlay.setProps({layers: layers(performance.now())}); }
    function frame() { raf = 0; if (dead) return; const now = performance.now(); draw(); if (moving(now)) raf = requestAnimationFrame(frame); }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);

    /* ----- pointer: map.js asks here first ----- */
    const pick = (e) => (overlay ? overlay.pickObject({x: e.point.x, y: e.point.y, radius: 6, layerIds: ['fx-arc', 'fx-ring', 'fx-end', 'fx-cols']}) : null);
    function hover(e) {
      const p = pick(e); if (!p || !p.object) return false;
      const o = p.object;
      if (p.layer.id === 'fx-cols') showTip(`<div class="h"><span class="fl">${o.c.flag}</span>${esc(o.c.short)}</div><div class="tp">${o.learnt} of ${o.total} clues learnt${o.seen ? ` · ${o.seen} seen` : ' · not practised yet'}</div>`, e.originalEvent);
      else showTip(`<div class="h"><span class="fl">${o.a.flag}</span>${esc(o.a.short)} ↔ <span class="fl">${o.b.flag}</span>${esc(o.b.short)}</div><div class="tp">${esc(o.why || 'Look-alikes')}</div><div class="tp">Click to compare</div>`, e.originalEvent);
      map.getCanvas().style.cursor = 'pointer';
      return true;
    }
    function click(e) {
      if (drill.on && drill.cur && !drill.done) { // a guess: the country under the click, or the open sea
        if (api.onGlobe && !api.onGlobe(e.point)) return true;
        const fs = map.queryRenderedFeatures(e.point, {layers: ['o-micro', 'o-cov']}), f = fs.find((x) => x.properties && x.properties.n);
        hideTip(); answer(f ? f.properties.n : null, [e.lngLat.lng, e.lngLat.lat]); return true;
      }
      const p = pick(e); if (!p || !p.object) return false;
      hideTip();
      if (p.layer.id === 'fx-cols') { if (drill.on) closeDrill(false); select(p.object.c.n); return true; }
      openCompare(p.object.a.n, p.object.b.n); return true;
    }

    return {
      update() { syncArcs(); if (drill.on && S.sel && !drill.done) { /* a country opened from the search: the drill steps aside */ closeDrill(false); } },
      hover, click,
      destroy() {
        dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis);
        if (overlay) { try { map.removeControl(overlay); overlay.finalize(); } catch (e) { /* the map is going too */ } }
        btn.remove(); panel.remove();
      }
    };
  }};
})();
