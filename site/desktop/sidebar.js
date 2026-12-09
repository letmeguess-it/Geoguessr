// The side panel (search, filter, views) in the desktop layout can be folded away (styles in index.html):
// - Wide screens: the « handle on the panel's edge folds it; the ☰ button over the map brings it back. The map, its buttons and
//   the title use the freed space. The choice is remembered in localStorage geo.side.v1 ('0' = folded).
// - Short touch screens (a phone turned sideways, height ≤ 500 px): it starts folded; ☰ opens it over the map, and it closes
//   after picking a view, a tap outside it, Esc or the « handle.
// - Mobile layout: nothing (the panel is the top bar there).
// app.js re-frames the map on the 'geo-relayout' event.
(function () {
  'use strict';
  var side = document.querySelector('.side'), body = document.querySelector('.body'), root = document.documentElement;
  if (!side || !body) return;
  if (!side.id) side.id = 'side';
  var KEY = 'geo.side.v1';
  var mm = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var mode = function () { return root.getAttribute('data-ui') !== 'desktop' ? 'none' : (root.hasAttribute('data-touch') && mm('(max-height: 500px)')) ? 'overlay' : 'dock'; };
  var stored = function () { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  var svg = function (d) { return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };

  var tg = document.createElement('button'); // ☰: open
  tg.type = 'button'; tg.className = 'side-tg'; tg.setAttribute('aria-controls', side.id); tg.setAttribute('aria-expanded', 'false');
  tg.setAttribute('aria-label', 'Show search, filters and views'); tg.title = 'Show the side panel';
  tg.innerHTML = svg('M3.5 5.5h13M3.5 10h13M3.5 14.5h13');
  body.appendChild(tg);
  var x = document.createElement('button'); // «: fold
  x.type = 'button'; x.className = 'side-x'; x.setAttribute('aria-controls', side.id);
  x.setAttribute('aria-label', 'Hide the side panel'); x.title = 'Hide the side panel';
  x.innerHTML = svg('M12 5 7 10l5 5');
  side.appendChild(x);

  var relayout = function () { setTimeout(function () { window.dispatchEvent(new Event('resize')); document.dispatchEvent(new CustomEvent('geo-relayout')); }, 0); };
  function apply() { // put the page in the state the current mode and choice describe
    var m = mode();
    root.classList.toggle('side-closed', m === 'dock' && !stored());
    if (m !== 'overlay') root.classList.remove('side-open');
    tg.setAttribute('aria-expanded', String(m === 'overlay' ? root.classList.contains('side-open') : m === 'dock' && stored()));
  }
  function setOpen(open) {
    var m = mode(); if (m === 'none') return;
    if (m === 'overlay') {
      root.classList.toggle('side-open', open); tg.setAttribute('aria-expanded', String(open));
      if (open) { var f = side.querySelector('.tab[aria-selected="true"]') || side.querySelector('button'); if (f) setTimeout(function () { f.focus({preventScroll: true}); }, 30); } // not the search box: that would pop up the keyboard
      return;
    }
    try { localStorage.setItem(KEY, open ? '1' : '0'); } catch (e) { /* storage off: this visit only */ }
    apply(); relayout();
    setTimeout(function () { (open ? x : tg).focus({preventScroll: true}); }, 30);
  }
  apply();
  tg.addEventListener('click', function () { setOpen(mode() === 'overlay' ? !root.classList.contains('side-open') : true); });
  x.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('pointerdown', function (e) { // overlay: a tap outside closes it
    if (mode() !== 'overlay' || !root.classList.contains('side-open') || side.contains(e.target) || tg.contains(e.target) || e.target.closest('.sug, .about, .sgn-pop')) return;
    setOpen(false);
  }, true);
  side.addEventListener('click', function (e) { if (mode() === 'overlay' && e.target.closest('.tab:not(.tab-link)')) setOpen(false); }); // a view was picked
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mode() === 'overlay' && root.classList.contains('side-open')) { setOpen(false); tg.focus(); } });
  var last = mode();
  var check = function () { var m = mode(); if (m !== last) { last = m; apply(); } };
  window.addEventListener('resize', check);
  if (window.LAYOUT) window.LAYOUT.phone.addEventListener('change', check);
})();
