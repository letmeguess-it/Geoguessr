// Desktop layout, "command bar" (Option A, 12 Dec): the left sidebar is replaced by one slim bar across the top, so the map
// gets the whole page under it. The bar holds the title (home), the search, the views, a Filters popover (driving side)
// and a ⋯ menu (GitHub, About & help). The map's own buttons become one stack with a Layers popover (Terrain, 3D view).
// Nothing is rebuilt: the existing elements move into the bar, so app.js keeps every listener and id it set on them.
// The mobile layout keeps its own top bar: switching to it puts every element back where it came from.
// Styles: desktop/cmdbar.css (html.cmdbar).
(function () {
  'use strict';
  var root = document.documentElement, app = document.querySelector('.app'), body = document.querySelector('.body'), side = document.querySelector('.side');
  var $ = function (s) { return document.querySelector(s); };
  if (!app || !body || !side || !window.LAYOUT) return;
  var desktop = function () { return root.getAttribute('data-ui') === 'desktop'; };
  var icon = function (d, fill) { return '<svg viewBox="0 0 20 20" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true">' + d + '</svg>'; };

  // ----- the bar, built once -----
  var bar = document.createElement('header'); bar.className = 'cbar'; bar.id = 'cbar';
  var brandSlot = document.createElement('div'); brandSlot.className = 'cb-brand';
  var searchSlot = document.createElement('div'); searchSlot.className = 'cb-search';
  var navSlot = document.createElement('div'); navSlot.className = 'cb-nav';
  var gap = document.createElement('div'); gap.className = 'cb-gap';
  var acts = document.createElement('div'); acts.className = 'cb-acts';
  // Filters: the driving-side box (#fgrp) moves into this popover
  var fWrap = document.createElement('div'); fWrap.className = 'cb-pw';
  var fBtn = document.createElement('button'); fBtn.type = 'button'; fBtn.className = 'cb-btn'; fBtn.id = 'cb-filter';
  fBtn.setAttribute('aria-expanded', 'false'); fBtn.setAttribute('aria-controls', 'cb-fpop'); fBtn.title = 'Filter the map and lists by driving side';
  fBtn.innerHTML = icon('<path d="M3.5 5h13M6 10h8M8.5 15h3"/>') + '<span>Filters</span><span class="cb-n" hidden></span>';
  var fPop = document.createElement('div'); fPop.className = 'cb-pop'; fPop.id = 'cb-fpop'; fPop.hidden = true;
  fWrap.append(fBtn, fPop);
  // ⋯ menu: GitHub and About & help
  var mWrap = document.createElement('div'); mWrap.className = 'cb-pw';
  var mBtn = document.createElement('button'); mBtn.type = 'button'; mBtn.className = 'cb-btn cb-ico'; mBtn.id = 'cb-more';
  mBtn.setAttribute('aria-expanded', 'false'); mBtn.setAttribute('aria-controls', 'cb-mpop'); mBtn.setAttribute('aria-label', 'More: GitHub, About and help'); mBtn.title = 'More';
  mBtn.innerHTML = icon('<circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/>', true);
  var mPop = document.createElement('div'); mPop.className = 'cb-pop cb-menu'; mPop.id = 'cb-mpop'; mPop.hidden = true;
  mWrap.append(mBtn, mPop);
  acts.append(fWrap, mWrap);
  bar.append(brandSlot, searchSlot, navSlot, gap, acts);

  // ----- moving the existing elements in and back out -----
  var MOVES = [ // [element, slot in the bar]
    function () { return [$('#home'), brandSlot]; },
    function () { return [$('#sbar'), searchSlot]; },
    function () { return [$('#tabs'), navSlot]; },
    function () { return [$('#fgrp'), fPop]; },
    function () { return [$('#info'), mPop]; },
    function () { return [$('#about'), mWrap]; }];
  var home = []; // where each moved element came from
  var on = false;
  function enter() {
    if (on) return; on = true;
    home = MOVES.map(function (f) { var m = f(), el = m[0]; return el ? [el, el.parentNode, el.nextSibling, m[1]] : null; });
    home.forEach(function (h) { if (h) h[3].appendChild(h[0]); });
    var tabs = $('#tabs'); if (tabs) tabs.setAttribute('aria-orientation', 'horizontal');
    app.insertBefore(bar, body);
    root.classList.add('cmdbar');
    moveLink(); sync();
    if (started) relayout(); // at page load the map is not drawn yet: it sizes itself to the bar layout
  }
  // the GitHub link is written into #tabs by app.js (buildChrome): it goes to the ⋯ menu, and back to its place after Table
  var link = null;
  function moveLink() {
    var a = $('#tabs .tab-link'); if (!a || !on) return;
    link = a; mPop.insertBefore(a, mPop.firstChild);
  }
  function returnLink() {
    if (!link || link.parentNode !== mPop) return;
    var t = $('#tabs .tab[data-v="table"]'), tabs = $('#tabs');
    if (t && t.nextSibling) tabs.insertBefore(link, t.nextSibling); else if (tabs) tabs.appendChild(link);
  }
  var tabsEl = $('#tabs'); if (tabsEl && window.MutationObserver) new MutationObserver(moveLink).observe(tabsEl, {childList: true});
  function leave() {
    if (!on) return; on = false;
    closeAll(); returnLink();
    for (var i = home.length - 1; i >= 0; i--) { var h = home[i]; if (!h || !h[1] || h[0].parentNode !== h[3]) continue; /* already moved by app.js (placeChrome) */ h[1].insertBefore(h[0], h[2] && h[2].parentNode === h[1] ? h[2] : null); }
    var tabs = $('#tabs'); if (tabs) tabs.setAttribute('aria-orientation', 'vertical');
    if (bar.parentNode) bar.remove();
    root.classList.remove('cmdbar');
    relayout();
  }
  function relayout() { setTimeout(function () { window.dispatchEvent(new Event('resize')); document.dispatchEvent(new CustomEvent('geo-relayout')); }, 0); }
  function apply() { if (desktop()) enter(); else leave(); }

  // ----- popovers -----
  var pops = [[fBtn, fPop], [mBtn, mPop]];
  function closeAll(except) {
    pops.forEach(function (p) { if (p[1] !== except && !p[1].hidden) { p[1].hidden = true; p[0].setAttribute('aria-expanded', 'false'); } });
    var ab = $('#about'), info = $('#info');
    if (ab && !ab.hidden && except !== mPop) { ab.hidden = true; if (info) info.setAttribute('aria-expanded', 'false'); }
  }
  pops.forEach(function (p) {
    p[0].addEventListener('click', function () {
      var open = p[1].hidden; closeAll(open ? p[1] : null);
      p[1].hidden = !open; p[0].setAttribute('aria-expanded', String(open));
      if (open) { var f = p[1].querySelector('button, a[href]'); if (f) setTimeout(function () { f.focus({preventScroll: true}); }, 20); }
    });
  });
  mPop.addEventListener('click', function (e) { // About opens beside the menu; the menu itself closes
    if (e.target.closest('#info')) setTimeout(function () { mPop.hidden = true; mBtn.setAttribute('aria-expanded', 'false'); }, 0);
  });
  document.addEventListener('pointerdown', function (e) {
    if (!on) return;
    pops.forEach(function (p) { if (!p[1].hidden && !p[1].contains(e.target) && !p[0].contains(e.target)) { p[1].hidden = true; p[0].setAttribute('aria-expanded', 'false'); } });
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!on) return;
    if (e.key === 'Escape') { pops.forEach(function (p) { if (!p[1].hidden) { p[1].hidden = true; p[0].setAttribute('aria-expanded', 'false'); p[0].focus(); } }); }
    // Ctrl K / ⌘ K: jump to the search from anywhere
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { var q = $('#sq'); if (q) { e.preventDefault(); q.focus(); q.select(); } }
  });

  // the Filters button shows how many filters are on (the driving side is the only one for now)
  function sync() {
    var g = $('#fgrp'), n = g && g.classList.contains('on') ? 1 : 0, b = fBtn.querySelector('.cb-n');
    b.hidden = !n; b.textContent = String(n); fBtn.classList.toggle('on', !!n);
  }
  var fg = $('#fgrp'); if (fg && window.MutationObserver) new MutationObserver(sync).observe(fg, {attributes: true, attributeFilter: ['class']});

  // ----- the map's buttons: one stack (globe, +, −, Back, Layers); Terrain and 3D move into the Layers popover -----
  // map.js writes the buttons each time the map view mounts, so this runs again whenever a new .gctl appears.
  var LAYERS = icon('<path d="m10 3 7.5 4L10 11 2.5 7z"/><path d="m2.5 11 7.5 4 7.5-4"/>');
  function rowFor(btn, label, hint) {
    var row = document.createElement('div'); row.className = 'gl-row';
    var t = document.createElement('div'); t.className = 'gl-t'; t.innerHTML = '<b></b><span></span>';
    t.firstChild.textContent = label; t.lastChild.textContent = hint;
    btn.classList.add('gl-sw'); row.append(t, btn); return row;
  }
  function enhanceControls() {
    var ctl = $('.gctl'); if (!ctl || ctl.dataset.cb) return;
    var ter = $('#g-ter'), d3 = $('#g-3d'); if (!ter || !d3) return;
    ctl.dataset.cb = '1';
    var wrap = document.createElement('div'); wrap.className = 'gl-pw';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ib gl-b'; b.id = 'g-lay';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'g-lpop'); b.setAttribute('aria-label', 'Map layers: Terrain and 3D view'); b.title = 'Map layers';
    b.innerHTML = LAYERS;
    var pop = document.createElement('div'); pop.className = 'gl-pop'; pop.id = 'g-lpop'; pop.hidden = true; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', 'Map layers');
    var hd = document.createElement('div'); hd.className = 'gl-hd'; hd.textContent = 'Map';
    pop.append(hd, rowFor(ter, 'Terrain', 'Shade mountains, tint land by height'), rowFor(d3, '3D view', 'Tilt as you zoom in, raise mountains and buildings'));
    var cr = document.createElement('div'); cr.className = 'gl-cr'; cr.textContent = 'Terrain: Terrain Tiles (Mapzen, AWS Open Data). Saved in this browser.';
    pop.appendChild(cr);
    wrap.append(pop, b); ctl.appendChild(wrap);
    b.addEventListener('click', function () { var open = pop.hidden; pop.hidden = !open; b.setAttribute('aria-expanded', String(open)); });
    document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !wrap.contains(e.target)) { pop.hidden = true; b.setAttribute('aria-expanded', 'false'); } }, true);
    pop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); pop.hidden = true; b.setAttribute('aria-expanded', 'false'); b.focus(); } });
  }
  var view = $('#view');
  if (view && window.MutationObserver) new MutationObserver(enhanceControls).observe(view, {childList: true, subtree: true});
  enhanceControls();

  var started = false;
  apply(); started = true;
  // after app.js has moved its own pieces for the new layout (placeChrome), which listens to the same change
  window.LAYOUT.phone.addEventListener('change', function () { setTimeout(apply, 0); });
})();
