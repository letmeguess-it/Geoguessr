// Offline use (12 Dec): registers sw.js and adds an "Offline use" section at the top of About & help.
// - After the first visit the site opens without internet: sw.js keeps every file the page loads.
// - "Save the app for offline" also fetches what loads later (fine borders, regions, towns, routes, every country's Plonk It list).
// - Plonk It photos are kept as they are shown; "Save photos" fetches a whole country's, or every country's, ahead of time.
//   They come from plonkit.net, stay in this browser only and keep their credit (© Plonk It contributors, CC BY-NC-SA 4.0).
// - Offline, html.is-offline is set and a small note says that the map shows its own countries and land colours.
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var root = document.documentElement;
  var swOK = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
  var IMG = function (path, w) { return 'https://www.plonkit.net/images/resize/' + w + '/80/' + path.split('/').map(encodeURIComponent).join('/'); };
  var abs = function (u) { return new URL(u, location.href).href; };

  // ----- offline note -----
  var note = document.createElement('div'); note.className = 'offl'; note.id = 'offl'; note.setAttribute('role', 'status'); note.hidden = true;
  note.textContent = 'Offline: saved photos and data only; the map shows its own countries and land colours.';
  document.body.appendChild(note);
  function online() { var off = navigator.onLine === false; root.classList.toggle('is-offline', off); note.hidden = !off; }
  window.addEventListener('online', online); window.addEventListener('offline', online); online();

  if (!swOK) return;
  var reg = null, jobN = 0, jobs = {};
  navigator.serviceWorker.register('sw.js').then(function (r) { reg = r; return navigator.serviceWorker.ready; }).then(function () {
    stats();
    // the first visit loaded before the service worker took over: keep what is already loaded now (once per page version)
    setTimeout(function () { send(loaded(), null); }, 4000);
  }).catch(function () { /* no offline support here (private mode, file://): the site works as before */ });
  navigator.serviceWorker.addEventListener('message', function (e) {
    var m = e.data || {};
    if (m.type === 'stats') { show(m); return; }
    if (m.type === 'progress' && jobs[m.id]) jobs[m.id](m);
  });
  function sw() { return navigator.serviceWorker.controller || (reg && reg.active); }
  function send(urls, onProgress) {
    var w = sw(); if (!w || !urls.length) return null;
    var id = 'j' + (++jobN); if (onProgress) jobs[id] = onProgress;
    w.postMessage({type: 'save', id: id, urls: urls}); return id;
  }
  function stats() { var w = sw(); if (w) w.postMessage({type: 'stats'}); }
  function loaded() { // every file of ours the page has loaded so far
    var set = {}; var add = function (u) { if (!u) return; var a = abs(u); if (new URL(a).origin === location.origin && !/\/sw\.js/.test(a)) set[a] = 1; };
    add(location.href.split('#')[0]);
    document.querySelectorAll('script[src], link[rel="stylesheet"][href], link[rel="modulepreload"][href]').forEach(function (el) { add(el.src || el.href); });
    (performance.getEntriesByType('resource') || []).forEach(function (e) { add(e.name); });
    return Object.keys(set);
  }
  function pkLists() { var ix = window.PLONKIT_INDEX || {}, v = (window.__app && window.__app.pkV) || ''; return Object.keys(ix).map(function (k) { return abs('shared/data/plonkit/' + k + '.js?v=' + v); }); }
  function loadPk(code) { // a country's Plonk It list (already loaded when its card was opened)
    return new Promise(function (ok) {
      if (window.PLONKIT && window.PLONKIT[code]) { ok(window.PLONKIT[code]); return; }
      var el = document.createElement('script'); el.src = 'shared/data/plonkit/' + code + '.js?v=' + ((window.__app && window.__app.pkV) || '');
      el.onload = function () { el.remove(); ok((window.PLONKIT || {})[code] || null); }; el.onerror = function () { el.remove(); ok(null); };
      document.head.appendChild(el);
    });
  }
  function photosOf(P, both) { var out = []; (P ? P.tips : []).forEach(function (r) { var p = r[2].split('|')[0]; out.push(IMG(p, 450)); if (both) out.push(IMG(p, 600)); }); return out; }
  function openCode() { var m = /^#[a-z-]+\/([a-z]{2})\b/.exec(location.hash); return m ? m[1].toUpperCase() : null; }

  // ----- the section in About & help -----
  var box = document.createElement('section'); box.className = 'offu'; box.setAttribute('aria-label', 'Offline use');
  box.innerHTML = '<p class="offu-h"><b>Offline use</b> <span class="offu-st" id="offu-st">Checking…</span></p>'
    + '<p>After one visit the dashboard opens without internet. Photos you have looked at are kept too. Save more ahead of a trip or a flight:</p>'
    + '<div class="offu-b"><button type="button" class="btn" data-off="app">Save the app and all data</button>'
    + '<button type="button" class="btn" data-off="one">Save this country\'s photos</button>'
    + '<button type="button" class="btn" data-off="all">Save every country\'s photos</button>'
    + '<button type="button" class="btn offu-x" data-off="clear">Delete saved photos</button></div>'
    + '<div class="offu-p" hidden><progress max="1" value="0"></progress><span></span><button type="button" class="btn" data-off="stop" hidden>Stop</button></div>'
    + '<p class="offu-cr">Photos are fetched from <a href="https://www.plonkit.net" target="_blank" rel="noopener noreferrer">Plonk It</a> and kept only in this browser for your own study; they stay © Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, credited on every card. Every country\'s photos: about 5,000 photos, roughly 80 MB. Offline the map shows our own countries, regions and land colours (no street map, terrain or place search).</p>';
  function mount() { var ab = $('#about'); if (!ab) return; if (!ab.contains(box)) ab.insertBefore(box, ab.firstChild); }
  mount(); setTimeout(mount, 0);
  var stEl = box.querySelector('#offu-st'), pBox = box.querySelector('.offu-p'), bar = pBox.querySelector('progress'), pTxt = pBox.querySelector('span'), stopB = pBox.querySelector('[data-off="stop"]');
  var cur = null;
  function show(s) { stEl.textContent = s.app ? 'Ready: ' + s.app + ' app files and ' + s.photos + ' photo' + (s.photos === 1 ? '' : 's') + ' saved in this browser.' : 'Not saved yet.'; }
  function run(label, urls) {
    if (cur) return;
    pBox.hidden = false; bar.value = 0; pTxt.textContent = label + ': starting…';
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    stopB.hidden = false;
    cur = send(urls, function (m) {
      bar.value = m.total ? m.done / m.total : 1;
      pTxt.textContent = label + ': ' + m.done + ' of ' + m.total + (m.failed ? ' (' + m.failed + ' could not be fetched)' : '');
      if (m.end) {
        cur = null; stopB.hidden = true; show(m);
        pTxt.textContent = m.quota ? 'The browser ran out of storage space: saved what fit.' : m.stopped ? label + ': stopped at ' + m.done + ' of ' + m.total + '.' : label + ': done.' + (m.failed ? ' ' + m.failed + ' could not be fetched (offline?).' : '');
      }
    });
    if (!cur) { stopB.hidden = true; pTxt.textContent = 'Offline saving is not available yet: reload the page once and try again.'; }
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-off]'); if (!b) return; e.stopPropagation();
    var k = b.getAttribute('data-off');
    if (k === 'stop') { var w = sw(); if (w && cur) w.postMessage({type: 'stop', id: cur}); return; }
    if (k === 'clear') { var w2 = sw(); if (w2) w2.postMessage({type: 'clear-photos'}); return; }
    if (k === 'app') { if (window.__app && window.__app.warm) window.__app.warm(); setTimeout(function () { run('App and data', loaded().concat(pkLists())); }, 2500); return; }
    if (k === 'one') {
      var code = openCode(); if (!code || !(window.PLONKIT_INDEX || {})[code]) { pBox.hidden = false; pTxt.textContent = 'Open a country with a Plonk It guide first (click it on the map).'; return; }
      loadPk(code).then(function (P) { run('Photos of ' + code, photosOf(P, true)); }); return;
    }
    if (k === 'all') {
      var codes = Object.keys(window.PLONKIT_INDEX || {}); pBox.hidden = false; pTxt.textContent = 'Reading the photo lists…';
      Promise.all(codes.map(loadPk)).then(function (ps) { var u = []; ps.forEach(function (P) { u = u.concat(photosOf(P, false)); }); run('Every country\'s photos', u.concat(pkLists())); });
    }
  });
})();
