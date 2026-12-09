/* STREET DRAG RACE - 1v1 QTE racer (shell, unthemed).
   FAIRNESS MODEL: the race is a deterministic fixed-step simulation (RaceSim). A player's only influence is a
   log of inputs {type, t} where t = ms relative to the GREEN light on the shared race clock. The same seed gives
   the same nitro pickups. Final times come from replaying the logs (RaceSim.replay), so latency never changes who wins. */
(function (ED) {
  'use strict';
  const STEP = 10;                                                    // ms per sim step

  function makePickups(cfg, seed) {
    const r = ED.rng(seed ^ 0xD4A6), n = cfg.nitro, out = [];
    for (let i = 0; i < n.pickups; i++) out.push(Math.round(n.firstAt + i * n.spacing + (r() - .5) * 2 * n.jitter));
    return out;
  }

  class RaceSim {
    constructor(cfg, pickups, tag) {
      this.cfg = cfg; this.tms = -cfg.lightsSec * 1000; this.dist = 0; this.speed = 0; this.gear = 1; this.gearStart = 0;
      this.launched = false; this.launchAt = null; this.mult = 1;
      // boost tank in SECONDS of burn time (config: boostSeconds per grab,
      // maxBoostSeconds cap). NITRO burns whatever is banked - no minimum.
      this.boostSec = 0; this.nitroOn = false; this.lockUntil = 0;
      this.tag = tag || 'you';            // who drives the fx:glow flash
      this.effects = [];                  // grab pops (cosmetic, wall-ish time)
      this.finishT = null; this.queue = []; this.log = []; this.events = [];
      this.pickups = pickups.map(d => ({ d, taken: false }));
    }
    input(type, t) { const q = { type, t: Math.round(t) }; this.queue.push(q); this.log.push(q); }
    ev(text, kind) { this.events.push({ t: this.tms / 1000, text, kind }); }
    rpm() { const g = this.cfg.gears[this.gear - 1]; return (!this.launched || !g.dur) ? 0 : Math.min(1, ((this.tms / 1000) - this.gearStart) / g.dur); }
    get finished() { return this.finishT !== null; }

    apply(q) {
      const c = this.cfg, t = q.t / 1000;
      if (q.type === 'primary') {
        if (!this.launched) {
          if (this.launchAt !== null) return;                                  // already committed
          if (t < 0) { this.launchAt = c.launch.falseStartDelay; this.mult = c.launch.falseMult; this.ev('FALSE START', 'bad'); }
          else {
            const L = c.launch, k = t <= L.perfect ? 'perfect' : t <= L.great ? 'great' : t <= L.good ? 'good' : 'slow';
            this.launchAt = t; this.mult = L.mult[k]; this.ev(k === 'perfect' ? 'PERFECT LAUNCH' : k === 'slow' ? 'SLOW LAUNCH' : k.toUpperCase() + ' LAUNCH', k === 'slow' ? 'bad' : 'good');
          }
        } else if (this.gear < c.gears.length) {
          const S = c.shift, r = (t - this.gearStart) / c.gears[this.gear - 1].dur;
          if (r < S.goodFrom) { this.speed = Math.max(0, this.speed - S.earlyLoss); this.ev('EARLY SHIFT', 'bad'); }
          else if (r < S.perfectFrom) this.ev('GOOD SHIFT', 'good');
          else if (r <= S.perfectTo) { this.speed += S.perfectBoost; this.ev('PERFECT SHIFT', 'good'); }
          else { this.speed = Math.max(0, this.speed - S.lateLoss); this.ev('LATE SHIFT', 'bad'); }
          this.gear++; this.gearStart = t;
        }
      } else if (q.type === 'grab') {
        if (t < this.lockUntil || !this.launched) return;
        const N = this.cfg.nitro; let best = null;
        this.pickups.forEach(p => { if (!p.taken && Math.abs(p.d - this.dist) <= N.grabWindow && (!best || Math.abs(p.d - this.dist) < Math.abs(best.d - this.dist))) best = p; });
        if (best) {
          best.taken = true;
          const perfect = Math.abs(best.d - this.dist) <= N.perfectWindow;
          this.boostSec = Math.min(N.maxBoostSeconds, this.boostSec + N.boostSeconds);
          // POP: explosion ring + sparks at the pickup, plus a screen glow
          this.effects.push({ t: this.tms, x: W / 2, y: CAR_Y - (best.d - this.dist) * PPM, perfect });
          this.ev(perfect ? 'PERFECT GRAB' : 'NITRO GRAB', 'good');
          ED.Bus.emit('fx:glow', { kind: perfect ? 'grab-perfect' : 'grab', who: this.tag });
        }
        else { this.lockUntil = t + N.missLockSec; this.ev('MISSED GRAB', 'bad'); }
      } else if (q.type === 'nitro') {
        if (this.nitroOn) { this.nitroOn = false; this.ev('NITRO OFF', 'dim'); }
        else if (this.boostSec > 0) { this.nitroOn = true; this.ev('NITRO!', 'good'); }
        else this.ev('BOOST TANK EMPTY', 'dim');
      }
    }

    step() {
      const c = this.cfg, dt = STEP / 1000;
      while (this.queue.length && this.queue[0].t <= this.tms + STEP) this.apply(this.queue.shift());
      this.tms += STEP; const t = this.tms / 1000;
      if (!this.launched) {
        if (this.launchAt === null && t >= c.autoLaunchSec) { this.launchAt = c.autoLaunchSec; this.mult = c.launch.mult.slow; this.ev('SLOW LAUNCH', 'bad'); }
        if (this.launchAt !== null && t >= this.launchAt) { this.launched = true; this.gearStart = t; }
        return;
      }
      const g = c.gears[this.gear - 1]; let accel = g.accel * (this.gear === 1 ? this.mult : 1);
      if (g.dur && (t - this.gearStart) / g.dur >= 1) accel = 0;               // rev limiter: shift!
      if (this.nitroOn) { accel *= c.nitro.accelMult; this.boostSec -= dt; if (this.boostSec <= 0) { this.boostSec = 0; this.nitroOn = false; this.ev('BOOST EMPTY', 'dim'); } }
      this.speed += accel * dt; const prev = this.dist; this.dist += this.speed * dt;
      if (this.finishT === null && this.dist >= c.distance) { this.finishT = t - dt + dt * (c.distance - prev) / (this.dist - prev); this.ev('FINISH', 'good'); }
    }
    advanceTo(targetMs, agent) {
      while (!this.finished && this.tms + STEP <= targetMs) { if (agent) agent(this); this.step(); }
    }
    static replay(cfg, pickups, log, maxMs) {
      const s = new RaceSim(cfg, pickups); s.queue = log.map(x => ({ type: x.type, t: x.t })).sort((a, b) => a.t - b.t);
      s.advanceTo(maxMs || 60000); return s.finishT;
    }
  }

  /* MOCK opponent. Real opponent = remote input log streamed over the network. */
  function makeBot(cfg, seed, skill) {
    const r = ED.rng(seed ^ 0xB07), st = { rt: 0.14 + r() * 0.3 * (1.2 - skill), shift: [], grab: [], last: 0 };
    cfg.gears.forEach(() => st.shift.push(0.89 + (r() - .5) * 0.30 * (1 - skill)));
    for (let i = 0; i < cfg.nitro.pickups; i++) st.grab.push((r() - .5) * 14 * (1 - skill));
    return function (sim) {
      const t = (sim.tms + STEP) / 1000, at = sim.tms + STEP;
      if (!sim.launched) { if (sim.launchAt === null && t >= st.rt) sim.input('primary', at); return; }
      const g = cfg.gears[sim.gear - 1];
      if (g.dur && (t - sim.gearStart) / g.dur >= st.shift[sim.gear - 1]) sim.input('primary', at);
      sim.pickups.forEach((p, i) => { if (!p.taken && !p.tried && sim.dist >= p.d + st.grab[i]) { p.tried = true; sim.input('grab', at); } });
      if (!sim.nitroOn && sim.boostSec >= 3 && t - st.last > 0.5 && (sim.dist > cfg.distance * 0.5 || sim.boostSec >= 5.5)) { st.last = t; sim.input('nitro', at); }
    };
  }

  /* ---------- rendering (placeholders only) ---------- */
  const W = 300, H = 520, PPM = 6, CAR_Y = 400;
  function draw(g, sim, cfg, label, carKey, track) {
    const T = ED.Theme, A = ED.Assets, d = sim.dist * PPM;
    g.clearRect(0, 0, W, H); g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    A.draw(g, 'drag.bg', 0, 0, W, H, { noX: true });
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(60, 0, 180, H); g.fillStyle = T.dim; g.fillRect(58, 0, 3, H); g.fillRect(239, 0, 3, H);
    for (let y = -48 + d % 48; y < H; y += 48) g.fillRect(148, y, 4, 24);
    for (let y = -120 + d % 120; y < H; y += 120) { A.draw(g, 'drag.sideline.plot', 2, y + 5, 54, 110, { noX: true, noLabel: true }); A.draw(g, 'drag.sideline.plot', 244, y + 5, 54, 110, { noX: true, noLabel: true }); }
    sim.pickups.forEach(p => { if (p.taken) return; const y = CAR_Y - (p.d - sim.dist) * PPM; if (y > -30 && y < H + 30) A.draw(g, 'drag.pickup.nitro', W / 2 - 16, y - 16, 32, 32, { noLabel: true }); });
    const fy = CAR_Y - (cfg.distance - sim.dist) * PPM; if (fy > -30 && fy < H) A.draw(g, 'drag.finish', 60, fy - 12, 180, 24);
    if (sim.nitroOn) A.draw(g, 'drag.nitro.flame', W / 2 - 10, CAR_Y + 40, 20, 40, { noLabel: true, fill: 'rgba(255,213,74,.5)', stroke: T.accent });
    A.draw(g, carKey, W / 2 - 22, CAR_Y - 40, 44, 80);
    // GRAB POP: expanding ring + radial sparks where the pickup exploded.
    sim.effects = sim.effects.filter(e => sim.tms - e.t < 650);
    sim.effects.forEach(e => {
      const age = sim.tms - e.t, k = age / 650, col = e.perfect ? '255,215,112' : '79,214,196';
      g.lineWidth = 3.5 * (1 - k) + 0.5;
      g.strokeStyle = `rgba(${col},${(1 - k).toFixed(3)})`;
      g.beginPath(); g.arc(e.x, e.y, 10 + age * 0.12, 0, 7); g.stroke();
      g.beginPath(); g.arc(e.x, e.y, 4 + age * 0.05, 0, 7); g.stroke();
      g.fillStyle = `rgba(${col},${(1 - k).toFixed(3)})`;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 6.2832 + (e.perfect ? 0.26 : 0), dd = age * 0.17 * (0.55 + (i % 3) * 0.25);
        g.beginPath(); g.arc(e.x + Math.cos(a) * dd, e.y + Math.sin(a) * dd, 2.6 * (1 - k) + 0.4, 0, 7); g.fill();
      }
      if (age < 130) { g.fillStyle = `rgba(255,255,255,${(0.75 * (1 - age / 130)).toFixed(3)})`; g.beginPath(); g.arc(e.x, e.y, 15, 0, 7); g.fill(); }
    });
    // lights tree
    if (sim.tms < 1500) { const lit = sim.tms >= 0 ? 4 : Math.min(3, Math.floor((sim.tms + cfg.lightsSec * 1000) / 1000) + 1);
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W / 2 - 30 + i * 30, 90, 10, 0, 7); g.fillStyle = lit === 4 ? T.good : (i < lit ? T.accent : '#333'); g.fill(); } }
    // HUD
    g.textAlign = 'left'; g.fillStyle = T.fg; g.font = 'bold 18px monospace'; g.fillText(Math.round(sim.speed * 3.6) + ' km/h', 10, 24);
    g.font = '12px monospace'; g.fillStyle = T.dim; g.fillText(label + '  G' + sim.gear + (sim.finished ? '  ' + sim.finishT.toFixed(3) + 's' : ''), 10, 42);
    if (track) { g.textAlign = 'right'; g.fillText(track, W - 10, 24); }
    const S = cfg.shift, bx = 8, by = 150, bh = 200;                       // rev bar
    g.strokeStyle = T.dim; g.strokeRect(bx, by, 16, bh);
    g.fillStyle = 'rgba(255,213,74,.35)'; g.fillRect(bx, by + bh * (1 - S.perfectTo), 16, bh * (S.perfectTo - S.perfectFrom));
    g.fillStyle = T.fg; g.fillRect(bx + 2, by + bh * (1 - sim.rpm()), 12, bh * sim.rpm()); g.fillStyle = T.dim; g.textAlign = 'left'; g.fillText('RPM', bx, by + bh + 14);
    const nx = W - 24; g.strokeStyle = T.dim; g.strokeRect(nx, by, 16, bh);                          // nitro bar (SECONDS of boost)
    const boostMax = cfg.nitro.maxBoostSeconds;
    g.fillStyle = sim.nitroOn ? T.accent : T.good; g.fillRect(nx + 2, by + bh * (1 - sim.boostSec / boostMax), 12, bh * sim.boostSec / boostMax);
    g.fillStyle = T.dim; g.fillText('N2O', nx - 4, by + bh + 14);
    if (sim.boostSec > 0) { g.fillStyle = sim.nitroOn ? T.accent : T.good; g.textAlign = 'right'; g.fillText(sim.boostSec.toFixed(1) + 's', nx + 16, by + bh + 26); g.textAlign = 'left'; }
    g.fillStyle = T.dim; g.fillRect(W / 2 - 60, H - 14, 120, 4); g.fillStyle = T.accent; g.fillRect(W / 2 - 60, H - 14, 120 * Math.min(1, sim.dist / cfg.distance), 4);
    const last = sim.events[sim.events.length - 1];
    if (last && sim.tms / 1000 - last.t < 1.1) { g.textAlign = 'center'; g.font = 'bold 18px monospace'; g.fillStyle = last.kind === 'good' ? T.good : last.kind === 'bad' ? T.bad : T.fg; g.fillText(last.text, W / 2, 150 - (sim.tms / 1000 - last.t) * 20); }
  }

  ED.Games.drag = {
    create(stage, match, cfg, cb) {
      const h = ED.h, cv1 = h('canvas', { width: W, height: H }), cv2 = h('canvas', { width: W, height: H });
      const pickups = makePickups(cfg, match.seed), me = new RaceSim(cfg, pickups, 'you'), rv = new RaceSim(cfg, pickups, 'rival');
      const bot = makeBot(cfg, match.seed, ED.CONFIG.dev.botSkill), trackName = match.track ? match.track.name : '';
      const bPrimary = h('button', { class: 'primary' }, 'LAUNCH / SHIFT'), bGrab = h('button', {}, 'GRAB'), bNitro = h('button', {}, 'NITRO');
      stage.append(h('div', { class: 'split' }, cv1, cv2), h('div', { class: 'controls' }, bGrab, bPrimary, bNitro),
        h('div', { class: 'hint' }, 'Keys: G = grab, Space = launch/shift, N = nitro.  ' + cfg.rules));
      let greenAt = 0, startAt = 0, raf = 0, dead = false, done = false;

      function press(type) {
        const t = performance.now() - greenAt;
        if (dead || done || performance.now() < startAt || t < me.tms || me.finished) return;
        me.input(type, t); ED.Bus.emit('drag:localInput', { matchId: match.matchId, type, t: Math.round(t) });   // NET HOOK
        if (type === 'nitro') ED.sfx('drag.nitro');
      }
      const ptr = (b, type) => b.addEventListener('pointerdown', e => { e.preventDefault(); press(type); });
      ptr(bPrimary, 'primary'); ptr(bGrab, 'grab'); ptr(bNitro, 'nitro');
      const KEYS = { Space: 'primary', Enter: 'primary', KeyG: 'grab', KeyN: 'nitro' };
      const key = e => { if (KEYS[e.code] && !e.repeat) { e.preventDefault(); press(KEYS[e.code]); } };
      window.addEventListener('keydown', key);

      function loop() {
        if (dead) return; const now = performance.now(), tgt = now - greenAt;
        me.advanceTo(tgt); rv.advanceTo(tgt, bot);
        draw(cv1.getContext('2d'), me, cfg, 'YOU', 'drag.car.player', trackName);
        draw(cv2.getContext('2d'), rv, cfg, match.opponent.name, 'drag.car.rival', '');
        const g = cv1.getContext('2d'); if (now < startAt) { g.fillStyle = ED.Theme.accent; g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.fillText('GET READY', W / 2, H / 2); }
        const first = Math.min(me.finishT == null ? Infinity : me.finishT, rv.finishT == null ? Infinity : rv.finishT);
        const over = (me.finished && rv.finished) || (first < Infinity && tgt / 1000 > first + cfg.graceAfterFirstFinishSec);
        if (!done && over) {
          done = true;
          const mt = me.finished ? RaceSim.replay(cfg, pickups, me.log) : Infinity, ot = rv.finished ? RaceSim.replay(cfg, pickups, rv.log) : Infinity;
          const fmt = x => x === Infinity ? 'DNF' : x.toFixed(3) + 's', diff = mt - ot;
          const result = (mt === Infinity && ot === Infinity) || Math.abs(diff) < 0.0005 ? 'draw' : mt < ot ? 'win' : 'loss';
          setTimeout(() => cb.onFinish({ result, summary: 'You ' + fmt(mt) + ' vs ' + match.opponent.name + ' ' + fmt(ot) + '  (replay-verified)' }), 900);
        }
        raf = requestAnimationFrame(loop);
      }
      return { start(at) { startAt = at; greenAt = at + cfg.lightsSec * 1000; raf = requestAnimationFrame(loop); },
               destroy() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); } };
    },
    _RaceSim: RaceSim, _makePickups: makePickups, _makeBot: makeBot     // exposed for server-side/unit testing
  };
})(window.ED);
