/* ============================================================================
   theme-ee.js — Elden Earth theme layer for the Arcade Diversions shell.
   (Preview build, 2026-12-09. Does not touch gameplay logic.)

   1. THEDMED ART — every ED.Assets placeholder key gets a hand-drawn vector
      painter (no image files needed): dark territory-grid courts, gold/teal
      EE plots, gold hover ball, top-down cars. If a key ever gets a real
      `src` image via ED.Assets.set(), the image wins (painter steps aside).
   2. FULLSCREEN FIT — the games are fixed-size canvases scaled by CSS; this
      scales each .split canvas to fill the viewport height while preserving
      aspect ratio, on load, resize and every screen change flow makes.
   ========================================================================== */
(function (ED) {
  'use strict';
  const G = ED.Theme;                    // captured once — core.js loads first
  const GOLD = '#ffd770', GOLD_DEEP = '#f2b84b', TEAL = '#4fd6c4',
        INK = '#0a0e15', PANEL = '#0e131c';

  /* ---------------------------------------------------------------- art -- */
  const Painters = {

    /* ---- HOOPS: EE NIGHT ARENA — floodlights, crowd shimmer, painted key,
       center sigil. Animated: painters run every frame, so the lights breathe
       and the crowd flickers for free. ---- */
    'hoops.bg'(g, x, y, w, h) {
      const t = performance.now() / 1000;
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, '#0a0f18'); grd.addColorStop(.45, '#0b1019'); grd.addColorStop(1, '#070a10');
      g.fillStyle = grd; g.fillRect(x, y, w, h);

      // crowd band along the top — dim supporter dots, gentle shimmer
      g.fillStyle = 'rgba(4,6,10,.92)'; g.fillRect(x, y, w, 34);
      for (let i = 0; i < 46; i++) {
        const cx2 = x + ((i * 37) % w), row = i % 2;
        if (i % 7 === 0) g.fillStyle = `rgba(255,215,112,${(0.22 + 0.28 * Math.sin(t * 2 + i)).toFixed(3)})`;
        else g.fillStyle = `rgba(150,165,190,${(0.10 + 0.10 * Math.sin(t * 3 + i * 1.7)).toFixed(3)})`;
        g.beginPath(); g.arc(cx2, y + 8 + row * 13, 2.2, 0, 7); g.fill();
      }

      // floodlight cones from the top corners, gently breathing
      const breathe = 0.72 + 0.28 * Math.sin(t * 1.4);
      [x + w * 0.18, x + w * 0.82].forEach(lx => {
        const cone = g.createLinearGradient(lx, y, lx, y + h * 0.8);
        cone.addColorStop(0, `rgba(255,244,214,${(0.11 * breathe).toFixed(3)})`);
        cone.addColorStop(1, 'rgba(255,244,214,0)');
        g.fillStyle = cone;
        g.beginPath(); g.moveTo(lx - 14, y); g.lineTo(lx + 14, y);
        g.lineTo(lx + w * 0.30, y + h * 0.8); g.lineTo(lx - w * 0.30, y + h * 0.8);
        g.closePath(); g.fill();
      });

      // territory grid (dimmed — the arena is the star now)
      g.strokeStyle = 'rgba(79,214,196,.06)'; g.lineWidth = 1;
      g.beginPath();
      for (let gx = x; gx <= x + w; gx += 36) { g.moveTo(gx + .5, y); g.lineTo(gx + .5, y + h); }
      for (let gy = y + 36; gy <= y + h; gy += 36) { g.moveTo(x, gy + .5); g.lineTo(x + w, gy + .5); }
      g.stroke();

      // painted key + baseline + free-throw arc
      g.strokeStyle = 'rgba(255,215,112,.22)'; g.lineWidth = 2;
      g.strokeRect(x + w / 2 - 70, y + 132, 140, 150);
      g.beginPath(); g.arc(x + w / 2, y + 282, 52, Math.PI, 0); g.stroke();
      g.strokeStyle = 'rgba(255,215,112,.34)';
      g.beginPath(); g.moveTo(x + 20, y + 96); g.lineTo(x + w - 20, y + 96); g.stroke();

      // EE center sigil — gold ring + teal diamond, bottom court
      const sx = x + w / 2, sy = y + h * 0.74, sr = 44;
      g.strokeStyle = 'rgba(255,215,112,.16)'; g.lineWidth = 2;
      g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.stroke();
      g.save(); g.translate(sx, sy); g.rotate(Math.PI / 4);
      g.strokeStyle = 'rgba(79,214,196,.22)'; g.lineWidth = 2.5;
      g.strokeRect(-sr * 0.38, -sr * 0.38, sr * 0.76, sr * 0.76);
      g.restore();

      // polished-floor sheen bands
      g.fillStyle = 'rgba(255,255,255,.015)';
      for (let i = 0; i < 4; i++) g.fillRect(x, y + 60 + i * 110, w, 40);

      // vignette
      const v = g.createRadialGradient(x + w / 2, y + h / 2, h * .3, x + w / 2, y + h / 2, h * .75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
      g.fillStyle = v; g.fillRect(x, y, w, h);
    },

    'hoops.backboard'(g, x, y, w, h) {
      // dark glass slab, gold frame, teal target square, top shine
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, '#141b28'); grd.addColorStop(1, PANEL);
      g.fillStyle = grd;
      g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill();
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,215,112,.9)'; g.stroke();
      g.lineWidth = 2; g.strokeStyle = TEAL;
      g.strokeRect(x + w / 2 - 22, y + h - 40, 44, 30);
      g.strokeStyle = 'rgba(255,255,255,.20)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x + 10, y + 12); g.lineTo(x + w - 26, y + 12); g.stroke();
      // EE corner tick
      g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath();
      g.moveTo(x + 8, y + 8); g.lineTo(x + 24, y + 8); g.moveTo(x + 8, y + 8); g.lineTo(x + 8, y + 24); g.stroke();
    },

    'hoops.hoop'(g, x, y, w, h, o) {
      const cx = x + w / 2, rimY = y + 3;
      const sw = (o && o.sway) || 0;                 // net impulse — shears the strand bottoms
      // net: tapering strands that swing with the impulse
      g.strokeStyle = 'rgba(232,238,246,.55)'; g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, sx = x + 4 + (w - 8) * t;
        g.moveTo(sx, rimY + 2);
        g.quadraticCurveTo(cx + (sx - cx) * 0.45 + sw * 0.5, rimY + 9,
                           cx + (sx - cx) * 0.45 + sw, y + h - 1);
      }
      g.moveTo(x + 4 + (w - 8) * 0.15 + sw * 0.7, y + h * .62);
      g.lineTo(x + 4 + (w - 8) * 0.85 + sw * 0.7, y + h * .62);
      g.stroke();
      // rim: bright EE gold ellipse
      g.lineWidth = 4; g.strokeStyle = '#ff9d3d';
      g.beginPath(); g.ellipse(cx, rimY, w / 2 - 2, 5.5, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(cx, rimY, w / 2 - 2, 5.5, 0, 0, Math.PI * 2); g.stroke();
    },

    'hoops.ball'(g, x, y, w, h, o) {
      const r = Math.min(w, h) / 2;
      g.save();
      g.translate(x + w / 2, y + h / 2);
      if (o && o.rot) g.rotate(o.rot);              // REAL SPIN — seams rotate with the shot
      const grd = g.createRadialGradient(-r * .35, -r * .4, r * .15, 0, 0, r);
      grd.addColorStop(0, '#ffe9a8'); grd.addColorStop(.55, GOLD); grd.addColorStop(1, GOLD_DEEP);
      g.fillStyle = grd;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = Math.max(1, r * .08); g.strokeStyle = '#7a5a12';
      g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
      g.beginPath(); g.ellipse(0, 0, r * .55, r, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = Math.max(.75, r * .06); g.strokeStyle = 'rgba(20,16,10,.85)';
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.restore();
      // specular highlight — world-fixed, light does not rotate with the ball
      const hi = g.createRadialGradient(x + w * .32, y + h * .28, 0, x + w * .32, y + h * .28, r * .85);
      hi.addColorStop(0, 'rgba(255,255,255,.5)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hi; g.beginPath(); g.arc(x + w / 2, y + h / 2, r * .95, 0, 7); g.fill();
    },

    /* ---- DRAG: EE strip — ground + the player's own plots scrolling by ---- */
    'drag.bg'(g, x, y, w, h) {
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, '#0b0f16'); grd.addColorStop(1, '#070a10');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(79,214,196,.07)'; g.lineWidth = 1;
      g.beginPath();
      for (let gx = x; gx <= x + w; gx += 30) { g.moveTo(gx + .5, y); g.lineTo(gx + .5, y + h); }
      for (let gy = y; gy <= y + h; gy += 30) { g.moveTo(x, gy + .5); g.lineTo(x + w, gy + .5); }
      g.stroke();
    },

    'drag.sideline.plot'(g, x, y, w, h) {
      // the EE land plot: teal fill + stroke exactly like the game's grid,
      // with gold corner ticks marking it as claimable/owned
      g.fillStyle = 'rgba(79,214,196,.14)';
      g.fillRect(x, y, w, h);
      g.lineWidth = 1.5; g.strokeStyle = TEAL;
      g.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5);
      g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath();
      const t = 12;
      g.moveTo(x + 3, y + 3 + t); g.lineTo(x + 3, y + 3); g.lineTo(x + 3 + t, y + 3);
      g.moveTo(x + w - 3 - t, y + h - 3); g.lineTo(x + w - 3, y + h - 3); g.lineTo(x + w - 3, y + h - 3 - t);
      g.stroke();
    },

    'drag.car.player'(g, x, y, w, h) { drawCar(g, x, y, w, h, GOLD, GOLD_DEEP, TEAL); },
    'drag.car.rival'(g, x, y, w, h) { drawCar(g, x, y, w, h, '#aeb8ca', '#7c8798', '#ff6b6b'); },

    'drag.pickup.nitro'(g, x, y, w, h) {
      const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2;
      const glow = g.createRadialGradient(cx, cy, r * .2, cx, cy, r);
      glow.addColorStop(0, 'rgba(79,214,196,.55)'); glow.addColorStop(1, 'rgba(79,214,196,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(10,24,26,.9)';
      g.beginPath(); g.arc(cx, cy, r * .68, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2; g.strokeStyle = TEAL;
      g.beginPath(); g.arc(cx, cy, r * .68, 0, Math.PI * 2); g.stroke();
      // gold bolt
      g.fillStyle = GOLD; g.beginPath();
      const s = r * .62;
      g.moveTo(cx + s * .25, cy - s); g.lineTo(cx - s * .5, cy + s * .15);
      g.lineTo(cx - s * .05, cy + s * .15); g.lineTo(cx - s * .25, cy + s);
      g.lineTo(cx + s * .5, cy - s * .15); g.lineTo(cx + s * .02, cy - s * .15);
      g.closePath(); g.fill();
    },

    'drag.finish'(g, x, y, w, h) {
      const n = 12, sz = Math.ceil(h / 1) ; // square cells sized to the strip height
      for (let i = 0; i * sz < w; i++) {
        g.fillStyle = i % 2 ? '#e8eef6' : '#10141c';
        g.fillRect(x + i * sz, y, Math.min(sz, w - i * sz), h / 2);
        g.fillStyle = i % 2 ? '#10141c' : '#e8eef6';
        g.fillRect(x + i * sz, y + h / 2, Math.min(sz, w - i * sz), h / 2);
      }
      g.strokeStyle = GOLD; g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    },

    'drag.nitro.flame'(g, x, y, w, h) {
      // exhaust plume pointing down/back — EE teal, hot white core
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, 'rgba(255,255,255,.95)');
      grd.addColorStop(.35, 'rgba(79,214,196,.85)');
      grd.addColorStop(1, 'rgba(79,214,196,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(x + w * .18, y); g.lineTo(x + w * .82, y);
      g.quadraticCurveTo(x + w * .6, y + h * .6, x + w * .5, y + h);
      g.quadraticCurveTo(x + w * .4, y + h * .6, x + w * .18, y);
      g.closePath(); g.fill();
    }
  };

  /* Top-down car: body gradient, glass, wheels, headlights, identity stripe. */
  function drawCar(g, x, y, w, h, bodyA, bodyB, stripe) {
    const r = 9;
    g.fillStyle = '#05070b';                                   // wheels
    g.fillRect(x - 3, y + h * .18, 5, h * .16); g.fillRect(x + w - 2, y + h * .18, 5, h * .16);
    g.fillRect(x - 3, y + h * .66, 5, h * .16); g.fillRect(x + w - 2, y + h * .66, 5, h * .16);
    const grd = g.createLinearGradient(x, y, x + w, y + h);
    grd.addColorStop(0, bodyA); grd.addColorStop(1, bodyB);
    g.fillStyle = grd;
    g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(5,7,11,.9)'; g.stroke();
    g.fillStyle = 'rgba(20,28,42,.95)';                        // windshield + rear glass
    g.beginPath(); g.roundRect(x + 5, y + h * .3, w - 10, h * .17, 4); g.fill();
    g.beginPath(); g.roundRect(x + 6, y + h * .62, w - 12, h * .12, 4); g.fill();
    g.fillStyle = stripe;                                      // identity stripe
    g.fillRect(x + w / 2 - 2, y + 6, 4, h * .2);
    g.fillRect(x + w / 2 - 2, y + h * .78, 4, h * .14);
    g.fillStyle = '#fff7d0';                                   // headlights
    g.beginPath(); g.arc(x + w * .28, y + 7, 2.4, 0, 7); g.arc(x + w * .72, y + 7, 2.4, 0, 7); g.fill();
    g.fillStyle = '#ff6b6b';                                   // taillights
    g.beginPath(); g.arc(x + w * .3, y + h - 6, 2, 0, 7); g.arc(x + w * .7, y + h - 6, 2, 0, 7); g.fill();
  }

  /* ------------------------------------------------------------- wrapper -- */
  const orig = ED.Assets.draw.bind(ED.Assets);
  ED.Assets.draw = function (g, key, x, y, w, h, o) {
    const m = ED.Assets.manifest[key];
    if (m && m.src) return orig(g, key, x, y, w, h, o);       // real image wins
    const p = Painters[key];
    if (p) { g.save(); try { p(g, x, y, w, h, o || {}); } finally { g.restore(); } return; }
    return orig(g, key, x, y, w, h, o);
  };

  /* ---------------------------------------------------------- fullscreen -- */
  function fitCanvases() {
    const screen = document.getElementById('screen');
    if (!screen || screen.hidden) return;

    const arena = screen.querySelector('.hoops-arena');
    if (arena) {
      const frame = arena.querySelector('.hoops-frame');
      const cv = frame && frame.querySelector('canvas');
      const box = arena.getBoundingClientRect();
      if (frame && cv && box.height >= 60 && box.width >= 60) {
        const ar = (cv.width || 360) / (cv.height || 520);
        let w = box.width - 8, h = w / ar;
        if (h > box.height - 8) { h = box.height - 8; w = h * ar; }
        frame.style.width = Math.floor(w) + 'px';
        frame.style.height = Math.floor(h) + 'px';
      }
      return;
    }

    const split = screen.querySelector('.split');
    if (!split) return;
    const box = split.getBoundingClientRect();
    if (box.height < 60 || box.width < 60) return;
    const cs = split.querySelectorAll('canvas');
    if (!cs.length) return;
    const gap = 10, padX = 6, padY = 8;
    const availW = (box.width - padX * 2 - gap * (cs.length - 1)) / cs.length;
    const availH = box.height - padY * 2;
    cs.forEach(c => {
      const ar = (c.width || 360) / (c.height || 520);        // intrinsic ratio (attributes)
      let w = availW, h = w / ar;
      if (h > availH) { h = availH; w = h * ar; }
      c.style.width = Math.floor(w) + 'px';
      c.style.height = Math.floor(h) + 'px';
    });
  }

  // flow.js replaces #screen's children on every screen change; observe it.
  window.addEventListener('resize', fitCanvases);
  new MutationObserver(() => requestAnimationFrame(fitCanvases))
    .observe(document.getElementById('screen'), { childList: true, subtree: true });
  if (window.ResizeObserver) new ResizeObserver(fitCanvases).observe(document.getElementById('screen'));

  /* -------------------------------------------------------- screen glow --- */
  // Gameplay bursts flash the whole screen: swish/make = gold, nitro grab =
  // teal (rival events = a subtle red). Element lives on <body> because
  // flow.js replaces #screen's children on every screen change.
  function flashGlow(kind, who) {
    let el = document.getElementById('ee-glow');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ee-glow';
      document.body.appendChild(el);
    }
    let css;
    if (who === 'rival') css = 'radial-gradient(ellipse at 50% 60%, rgba(255,107,107,.26), rgba(255,107,107,0) 55%)';
    else if (kind === 'swish') css = 'radial-gradient(ellipse at 50% 55%, rgba(255,215,112,.60), rgba(255,215,112,0) 62%)';
    else if (kind === 'make') css = 'radial-gradient(ellipse at 50% 55%, rgba(255,215,112,.36), rgba(255,215,112,0) 58%)';
    else if (kind === 'grab-perfect') css = 'radial-gradient(ellipse at 50% 60%, rgba(79,214,196,.65), rgba(79,214,196,0) 60%)';
    else css = 'radial-gradient(ellipse at 50% 60%, rgba(79,214,196,.45), rgba(79,214,196,0) 58%)';
    el.style.background = css;
    el.classList.remove('flash'); void el.offsetWidth;   // restart the CSS animation
    el.classList.add('flash');
  }
  if (ED.Bus) ED.Bus.on('fx:glow', e => flashGlow(e && e.kind, e && e.who));

  ED.ThemeEE = { fit: fitCanvases, painters: Painters, flashGlow };
})(window.ED);
