// Phones turned sideways (desktop layout on a short touch screen, see mobile/mobile.css): the side panel is tucked away.
// The ☰ button over the map opens it; it closes again after picking a view, tapping outside it, or Esc.
// Does nothing elsewhere: the button is only shown by that CSS, and the panel is never hidden outside it.
(function () {
  'use strict';
  var side = document.querySelector('.side'), body = document.querySelector('.body'), root = document.documentElement;
  if (!side || !body) return;
  if (!side.id) side.id = 'side';
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'side-tg'; b.setAttribute('aria-controls', side.id); b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-label', 'Search, filters and views');
  b.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13"/></svg>';
  body.appendChild(b);
  var shown = function () { return getComputedStyle(b).display !== 'none'; };
  function set(open) {
    root.classList.toggle('side-open', open); b.setAttribute('aria-expanded', String(open));
    if (open) { var f = side.querySelector('.tab[aria-selected="true"]') || side.querySelector('button'); if (f) setTimeout(function () { f.focus({preventScroll: true}); }, 30); } // not the search box: that would pop up the keyboard
  }
  b.addEventListener('click', function () { set(!root.classList.contains('side-open')); });
  document.addEventListener('pointerdown', function (e) { // a tap outside closes it
    if (!root.classList.contains('side-open') || side.contains(e.target) || b.contains(e.target) || e.target.closest('.sug, .about, .sgn-pop')) return;
    set(false);
  }, true);
  side.addEventListener('click', function (e) { if (shown() && e.target.closest('.tab:not(.tab-link)')) set(false); }); // a view was picked
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('side-open')) { set(false); b.focus(); } });
  window.addEventListener('resize', function () { if (!shown() && root.classList.contains('side-open')) set(false); });
})();
