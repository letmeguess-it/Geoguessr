// Mobile layout: the Key Card as a sheet that snaps to three heights (peek, half, full). Does nothing in the desktop layout.
// - It opens at peek: flag, name and the first row of clues, so most of the map stays visible.
// - The grab bar on top: tap (or Enter) for the next height, peek → half → full → peek.
// - Drag the grab bar or the header up or down; on release the sheet goes to the nearest height (a flick goes one further).
//   In peek, the whole sheet can be dragged up.
// - Swipe the header left or right: next or previous country (same as the arrow keys on a keyboard).
// app.js renders the card into #card; this file only adds the bar and the gestures, then tells app.js with two events:
// geo-card-snap (the sheet height changed, so the map can re-frame) and geo-card-step (detail: +1 or -1).
(function () {
  'use strict';
  var card = document.getElementById('card'); if (!card || !window.LAYOUT) return;
  var SNAPS = ['peek', 'half', 'full'], snap = 'peek';
  var LABEL = {peek: 'Show more of the Key Card', half: 'Show the whole Key Card', full: 'Show less of the Key Card'};
  var mobile = function () { return window.LAYOUT.mobile; };
  var tell = function () { setTimeout(function () { document.dispatchEvent(new CustomEvent('geo-card-snap')); }, 260); };
  // the map's zoom buttons and hints sit just above the sheet (mobile.css reads --sheet-h); at full height they hide
  function lift(h) {
    var open = card.classList.contains('open');
    document.documentElement.style.setProperty('--sheet-h', (open ? Math.round(h == null ? heightOf(snap) : h) : 0) + 'px');
    document.documentElement.classList.toggle('sheet-full', open && snap === 'full' && h == null);
  }
  function setSnap(s, quiet) {
    snap = s;
    SNAPS.forEach(function (k) { card.classList.toggle('snap-' + k, k === s); });
    var g = card.querySelector('.kc-grab'); if (g) g.setAttribute('aria-label', LABEL[s]);
    lift();
    if (!quiet) tell();
  }
  function addGrab() {
    if (card.querySelector('.kc-grab')) return;
    var g = document.createElement('button');
    g.type = 'button'; g.className = 'kc-grab'; g.setAttribute('aria-label', LABEL[snap]);
    g.addEventListener('click', function () { if (mobile()) setSnap(SNAPS[(SNAPS.indexOf(snap) + 1) % 3]); });
    card.insertBefore(g, card.firstChild);
  }
  // app.js replaces the card's content for each country: put the bar back; a card that closes opens at peek next time
  var wasOpen = card.classList.contains('open');
  new MutationObserver(function () {
    if (card.firstChild && !card.querySelector('.kc-grab')) addGrab();
    var open = card.classList.contains('open');
    if (open && !wasOpen) setSnap('peek', true);
    if (open !== wasOpen) lift();
    wasOpen = open;
  }).observe(card, {childList: true, attributes: true, attributeFilter: ['class']});
  setSnap('peek', true); addGrab();

  var d = null, eat = false;
  // the three heights, as in mobile/mobile.css (computed, not measured: toggling classes to measure would animate the sheet)
  function heightOf(s) { var H = window.innerHeight, nav = document.querySelector('.mnav'), nh = nav ? nav.offsetHeight : 0; return s === 'peek' ? Math.min(262, H * 0.42) : s === 'half' ? H * 0.58 : nav && nh ? H - nh - 60 : H - 100; } // the bottom tab bar (nav.js) takes nh
  card.addEventListener('pointerdown', function (e) {
    if (!mobile() || !card.classList.contains('open') || e.button > 0) return;
    var onBar = e.target.closest('.kc-grab, .kc-h'), inPeek = snap === 'peek';
    if (!onBar && !inPeek) return; // half and full: the content scrolls as usual
    if (e.target.closest('.kc-h button, .kc-h .pill, a, input, select')) return; // Close and the chips keep their taps
    d = {x: e.clientX, y: e.clientY, t: e.timeStamp, h: card.getBoundingClientRect().height, header: !!e.target.closest('.kc-h'), id: e.pointerId, moved: false,
      hs: SNAPS.map(heightOf)};
  });
  card.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.moved = true; d.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
      if (d.axis === 'y') card.classList.add('dragging');
    }
    if (d.axis === 'y') { var nh = Math.max(d.hs[0] * 0.6, Math.min(d.hs[2], d.h - dy)); card.style.height = nh + 'px'; lift(nh); }
  });
  function end(e) {
    if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(1, e.timeStamp - d.t), was = d; d = null;
    card.classList.remove('dragging');
    if (!was.moved) return; // a tap: the bar's own click handles it
    eat = true; setTimeout(function () { eat = false; }, 0);
    if (was.axis === 'x') {
      if (was.header && Math.abs(dx) > 60) document.dispatchEvent(new CustomEvent('geo-card-step', {detail: dx < 0 ? 1 : -1}));
      return;
    }
    var h = parseFloat(card.style.height) || was.h; card.style.height = '';
    var v = dy / dt, i; // px per ms; negative = upwards
    if (Math.abs(v) > 0.5) i = Math.max(0, Math.min(2, SNAPS.indexOf(snap) + (v < 0 ? 1 : -1)));
    else { i = 0; was.hs.forEach(function (x, k) { if (Math.abs(x - h) < Math.abs(was.hs[i] - h)) i = k; }); }
    if (i === 0 && h < was.hs[0] * 0.75 && dy > 0) { // pulled well below peek: close, like the ✕
      var x = card.querySelector('[data-a="close"]'); if (x) { setTimeout(function () { x.click(); }, 10); return; } // after the drag's own click is swallowed
    }
    setSnap(SNAPS[i]);
  }
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', function (e) { if (d && e.pointerId === d.id) { d = null; card.classList.remove('dragging'); card.style.height = ''; lift(); } });
  // a tap that ends a drag must not also press what is under the finger
  card.addEventListener('click', function (e) { if (eat) { e.stopPropagation(); e.preventDefault(); } }, true);
  // leaving the mobile layout (a tablet turned to landscape): drop the sheet heights
  window.LAYOUT.phone.addEventListener('change', function () { card.style.height = ''; lift(); });
  window.addEventListener('resize', function () { lift(); });
})();
