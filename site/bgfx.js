// The living background around the globe: rounds of GeoGuessr playing out quietly.
// A flag marks the real spot, the duel's two players drop their guess pins (blue and orange), dashed lines run from
// each guess to the answer, and the round's points float up. Soft colours, low contrast: it never competes with the globe.
// Pauses when the tab is hidden or the map fills the page (a country open), and holds still for prefers-reduced-motion.
(() => {
  'use strict';
  const P1 = '#3b82f6', P2 = '#f97316', FLAG = '#16a34a', INK = '#2a2346';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const bounce = (t) => { t = Math.min(1, Math.max(0, t)); const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
  const pts = (km) => Math.max(0, Math.round(5000 * Math.exp(-km / 1500)));

  function attach(wrap) {
    if (!wrap || wrap.querySelector('canvas.gbg')) return;
    const cv = document.createElement('canvas'); cv.className = 'gbg'; cv.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(cv, wrap.firstChild);
    const ctx = cv.getContext('2d');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    let W = 0, H = 0, DPR = 1, rounds = [], last = 0, nextAt = 0, raf = 0, t0 = performance.now();
    const size = () => { DPR = Math.min(2, window.devicePixelRatio || 1); W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); };
    size();
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(wrap);

    function spawn(now) { // one round: the answer, then one or two guesses round it
      const x = rnd(40, W - 40), y = rnd(50, H - 40), duel = Math.random() < 0.7, g = [];
      const n = duel ? 2 : 1;
      for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), r = rnd(40, 170); g.push({x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, c: i ? P2 : P1, at: now + 500 + i * 380, km: Math.round(r * rnd(6, 22))}); }
      rounds.push({x, y, at: now, g, end: now + 4600});
    }
    function pin(x, y, c, s, a) { // a map pin, tip at (x, y)
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-3, -6, -8, -10, -8, -16); ctx.arc(0, -16, 8, Math.PI, 0); ctx.bezierCurveTo(8, -10, 3, -6, 0, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -16, 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    }
    function flag(x, y, s, a) { // the real location
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.5, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill();
      ctx.fillStyle = INK; ctx.fillRect(-1, -24, 2, 24);
      ctx.beginPath(); ctx.moveTo(1, -24); ctx.lineTo(15, -19.5); ctx.lineTo(1, -15); ctx.closePath(); ctx.fillStyle = FLAG; ctx.fill(); ctx.restore();
    }
    function frame(now) {
      raf = 0;
      if (!cv.isConnected) { if (ro) ro.disconnect(); return; } // the globe view was closed
      const hidden = document.hidden || document.querySelector('.body.immersive');
      if (!hidden && (reduce || now - last >= 33)) { // about 30 frames a second is plenty for this
        last = now; draw(now);
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    }
    function draw(now) {
      const dk = dark();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, W, H); // GeoGuessr's violet, washed out: pale by day, deep at night
      if (dk) { bg.addColorStop(0, '#16112b'); bg.addColorStop(1, '#0d1828'); } else { bg.addColorStop(0, '#f4f0ff'); bg.addColorStop(1, '#e8f3fb'); }
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // a slowly drifting dotted grid, like a map seen from far away
      const off = ((now - t0) / 140) % 28; ctx.fillStyle = dk ? 'rgba(160,150,255,.10)' : 'rgba(90,70,180,.10)';
      for (let y = -28 + off * 0.5; y < H + 28; y += 28) for (let x = -28 + off; x < W + 28; x += 28) { ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2); ctx.fill(); }
      if (reduce) { // one still round, nothing moving
        if (!rounds.length) { spawn(now - 3000); }
      } else if (now >= nextAt) { spawn(now); nextAt = now + rnd(1200, 2000); }
      rounds = rounds.filter((r) => now < r.end);
      ctx.save(); ctx.globalAlpha = dk ? 0.55 : 0.6;
      for (const r of rounds) {
        const life = (now - r.at) / (r.end - r.at), fade = life > 0.8 ? 1 - (life - 0.8) / 0.2 : 1;
        for (const g of r.g) { // guess pins drop in, then the dashed line draws to the answer
          const tg = (now - g.at) / 600; if (tg < 0) continue;
          const drop = bounce(tg), gy = g.y - (1 - drop) * 40;
          const tl = ease((now - g.at - 650) / 700);
          if (tl > 0) {
            ctx.save(); ctx.globalAlpha *= fade; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -(now / 40) % 10; ctx.strokeStyle = g.c; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + (r.x - g.x) * tl, g.y + (r.y - g.y) * tl); ctx.stroke(); ctx.restore();
          }
          pin(g.x, gy, g.c, 0.9, fade * Math.min(1, tg * 3));
          const ts = (now - g.at - 1300) / 1600; // the points float up
          if (ts > 0 && ts < 1) {
            ctx.save(); ctx.globalAlpha *= (1 - ts) * fade; ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = g.c; ctx.fillText('+' + pts(g.km).toLocaleString('en-US'), g.x, g.y - 30 - ts * 22); ctx.restore();
          }
        }
        const tf = (now - r.at) / 500; flag(r.x, r.y - (1 - bounce(tf)) * 30, 1, fade * Math.min(1, tf * 3));
        const tr = (now - r.at - 300) / 1400; // a ripple where the answer lands
        if (tr > 0 && tr < 1) { ctx.save(); ctx.globalAlpha *= (1 - tr) * 0.6 * fade; ctx.strokeStyle = FLAG; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(r.x, r.y, 6 + tr * 34, (6 + tr * 34) * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      }
      ctx.restore();
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf && !reduce) raf = requestAnimationFrame(frame); });
    if (reduce) { draw(performance.now()); } else raf = requestAnimationFrame(frame);
  }
  window.BGFX = {attach};
})();
