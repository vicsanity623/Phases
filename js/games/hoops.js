/* STREET HOOPS - real-time 1v1 flick shooter (shell, unthemed).
   Sync model: a shot's OUTCOME is a pure function of {power, slope, release time} -> evaluate().
   Clients only need to exchange shot events {t, power, slope}; the server can re-evaluate them. */
(function (ED) {
  'use strict';
  const W = 360, H = 520, HOOP_Y = 150, RIM_W = 76, BX = W / 2, BY = H - 80, BR = 24, FLIGHT = 0.75, DIST = BY - HOOP_Y, IDEAL = 1500;
  const GRAV = 1600;                 // px/s^2 — the ball integrator uses real gravity
  const FLOOR = BY + 12;             // settle line after the bounces

  function hoopXAt(cfg, mt) {
    const from = (cfg.matchSeconds - cfg.swayLastSeconds) * 1000;
    return (!cfg.swayAmp || mt < from) ? W / 2 : W / 2 + cfg.swayAmp * Math.sin((mt - from) / 1000 * 2.4);
  }
  function evaluate(cfg, power, slope, hoopX) {
    const x = BX + slope * DIST + (power - 1) * 60, off = x - hoopX; let kind;
    if (power < 0.6) kind = 'short'; else if (power > 1.7) kind = 'backboard';
    else if (Math.abs(off) < 12) kind = 'swish'; else if (Math.abs(off) < RIM_W / 2 - 8) kind = 'make'; else kind = 'rim';
    return { kind, x, off, pts: kind === 'swish' ? cfg.points.swish : kind === 'make' ? cfg.points.normal : 0 };
  }
  const LABEL = { swish: 'SWISH!', make: 'BUCKET', rim: 'RIM OUT', short: 'AIRBALL', backboard: 'BRICK' };

  /* Where the ball must ARRIVE for each decided outcome. evaluate() stays the
     authority (server re-evaluates the same pure function); the visual solves
     a ballistic arc TO this point, so the flight is real physics but the
     outcome can never drift from the authoritative result. */
  function targetFor(r, hoopX) {
    if (r.kind === 'swish' || r.kind === 'make') return { x: r.x, y: HOOP_Y };
    if (r.kind === 'rim') { const s = r.off >= 0 ? 1 : -1; return { x: hoopX + s * (RIM_W / 2 - 2), y: HOOP_Y - 4 }; }
    if (r.kind === 'backboard') { const s = r.off >= 0 ? 1 : -1; return { x: hoopX + s * 56, y: HOOP_Y - 52 }; }
    return { x: r.x, y: HOOP_Y + 120 };                                  // short / airball
  }

  function Panel(canvas, name, cfg) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.name = name; this.cfg = cfg;
    this.score = 0; this.shots = []; this.last = -1e9; this.toasts = [];
    this.fx = [];                    // spark / dust bursts
    this.netSway = 0;                // net impulse, decays each frame
    this.bbFlash = 0;                // backboard white flash on impact
    this.lastMt = null;              // wall clock for the integrator
    this.isLocal = false;            // only the local panel fires fx:glow
  }
  Panel.prototype.canShoot = function (mt) { return mt - this.last >= this.cfg.cooldownMs; };
  Panel.prototype.shoot = function (mt, power, slope) {
    const hoopX = hoopXAt(this.cfg, mt + FLIGHT * 1000);
    const r = evaluate(this.cfg, power, slope, hoopX);
    // Ballistic solve TO the decided point: v0 from (dx, dy, FLIGHT, GRAV).
    // Real gravity arc, exact authoritative arrival.
    const tgt = targetFor(r, hoopX);
    const sim = { x: BX, y: BY,
                  vx: (tgt.x - BX) / FLIGHT,
                  vy: (tgt.y - BY) / FLIGHT - 0.5 * GRAV * FLIGHT,
                  phase: 'flight' };
    sim.vx0 = sim.vx; sim.vy0 = sim.vy;               // ballistic seeds (never mutated)
    this.last = mt;
    this.shots.push({ t: mt, r, done: false, sim, bounces: 0, angle: 0, spinRate: -(7 + power * 4), trail: [] });
    ED.sfx('hoops.shoot'); return r;
  };
  Panel.prototype.update = function (mt) {
    const dt = this.lastMt == null ? 0 : Math.max(0, Math.min(0.05, (mt - this.lastMt) / 1000));
    this.lastMt = mt;
    this.netSway += (0 - this.netSway) * Math.min(1, dt * 5);           // net settles
    if (this.bbFlash > 0) this.bbFlash = Math.max(0, this.bbFlash - dt * 3.5);

    this.shots.forEach(s => {
      const sim = s.sim;
      // score toast fires on arrival (same timing as before)
      if (!s.done && mt >= s.t + FLIGHT * 1000) {
        s.done = true; this.score += s.r.pts;
        this.toasts.push({ t: mt, text: LABEL[s.r.kind] + (s.r.pts ? ' +' + s.r.pts : ''), good: !!s.r.pts });
        ED.sfx('hoops.' + s.r.kind);
        if (this.isLocal && s.r.pts) ED.Bus.emit('fx:glow', { kind: s.r.pts >= 3 ? 'swish' : 'make', who: 'you' });
      }
      // arrival: closed-form ballistic flight, then the DECIDED reaction.
      // (Exact position from t — no Euler drift, so the ball arrives EXACTLY
      // at the evaluate()-decided point at exactly FLIGHT.)
      if (sim.phase === 'flight') {
        const e = Math.max(0, Math.min(FLIGHT, (mt - s.t) / 1000));
        sim.x = BX + sim.vx0 * e;
        sim.y = BY + sim.vy0 * e + 0.5 * GRAV * e * e;
        if (mt >= s.t + FLIGHT * 1000) {
          sim.vx = sim.vx0;                          // impact velocity
          sim.vy = sim.vy0 + GRAV * FLIGHT;
          if (s.r.kind === 'swish' || s.r.kind === 'make') {
            sim.phase = 'net'; sim.vy *= 0.28; sim.vx *= 0.35;            // net catches it
            this.netSway = s.r.kind === 'swish' ? 8 : 5.5;
            this.spawnBurst(sim.x, HOOP_Y + 6, s.r.pts >= 3 ? '#ffd770' : '#4fd6c4', 14);
          } else if (s.r.kind === 'rim') {
            sim.phase = 'free';
            const sgn = s.r.off >= 0 ? 1 : -1;
            sim.vx = sgn * (150 + Math.abs(s.r.off) * 2.4); sim.vy = -Math.abs(sim.vy) * 0.45 - 30;
            this.spawnBurst(sim.x, HOOP_Y, '#ff9d3d', 10);
          } else if (s.r.kind === 'backboard') {
            sim.phase = 'free'; sim.vx = -sim.vx * 0.55; sim.vy = Math.abs(sim.vy) * 0.5;
            this.spawnBurst(sim.x, sim.y, '#e8eef6', 8); this.bbFlash = 1;
          } else { sim.phase = 'free'; }                                    // airball keeps falling
        }
      } else {
        // free flight: gravity + floor bounces + wall rebounds
        sim.vy += GRAV * dt; sim.x += sim.vx * dt; sim.y += sim.vy * dt;
        if (sim.phase === 'net' && sim.y > HOOP_Y + 34) sim.phase = 'free';
        if (sim.y >= FLOOR && sim.vy > 0) {
          if (Math.abs(sim.vy) > 110 && s.bounces < 3) {
            s.bounces++; sim.vy = -sim.vy * 0.48; sim.vx *= 0.72;
            this.spawnBurst(sim.x, FLOOR, '#8095ad', 4);
          } else { sim.y = FLOOR; sim.vy = 0; sim.vx *= 0.86; if (Math.abs(sim.vx) < 8) sim.vx = 0; }
        }
        if (sim.x < BR) { sim.x = BR; sim.vx = Math.abs(sim.vx) * 0.5; }
        if (sim.x > W - BR) { sim.x = W - BR; sim.vx = -Math.abs(sim.vx) * 0.5; }
      }
      // spin: constant backspin airborne, rolls with vx once grounded
      if (sim.phase !== 'flight') s.spinRate += (sim.vx * 0.05 - s.spinRate) * Math.min(1, dt * 5);
      s.angle += s.spinRate * dt;
      // motion trail while airborne
      if (sim.phase === 'flight') { s.trail.push({ x: sim.x, y: sim.y }); if (s.trail.length > 9) s.trail.shift(); }
      else s.trail.length = 0;
    });
    this.shots = this.shots.filter(s => mt < s.t + (FLIGHT + 2.6) * 1000);
    this.toasts = this.toasts.filter(t => mt - t.t < 900);

    // particle bursts
    this.fx = this.fx.filter(p => (p.age += dt) < p.life);
    this.fx.forEach(p => { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
  };

  Panel.prototype.spawnBurst = function (x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, sp = 55 + Math.random() * 190;
      this.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
                     age: 0, life: 0.5 + Math.random() * 0.4, color, size: 1.5 + Math.random() * 2.5 });
    }
    if (this.fx.length > 100) this.fx.splice(0, this.fx.length - 100);
  };
  Panel.prototype.draw = function (mt, matchMs, local) {
    const g = this.g, T = ED.Theme, hx = hoopXAt(this.cfg, Math.max(0, mt));
    g.clearRect(0, 0, W, H); g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    ED.Assets.draw(g, 'hoops.bg', 0, 0, W, H, { noX: true });
    ED.Assets.draw(g, 'hoops.backboard', hx - 60, HOOP_Y - 80, 120, 70);
    if (this.bbFlash > 0) {                                  // impact flash on the glass
      g.save(); g.globalAlpha = 0.75 * this.bbFlash; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.strokeRect(hx - 60, HOOP_Y - 80, 120, 70); g.restore();
    }
    ED.Assets.draw(g, 'hoops.hoop', hx - RIM_W / 2, HOOP_Y - 8, RIM_W, 16, { noLabel: true, sway: this.netSway });
    this.shots.forEach(s => {
      const sim = s.sim;
      if (s.trail.length > 1 && sim.phase === 'flight') {    // fading motion trail
        s.trail.forEach((p, i) => {
          const k = (i + 1) / s.trail.length;
          g.globalAlpha = 0.20 * k; g.fillStyle = '#ffd770';
          g.beginPath(); g.arc(p.x, p.y, BR * (0.30 + 0.5 * k), 0, 7); g.fill();
        });
        g.globalAlpha = 1;
      }
      const prog = Math.min(1, Math.max(0, (mt - s.t) / (FLIGHT * 1000)));
      const r = BR * (sim.phase === 'flight' ? 1 - 0.28 * prog : 0.72);
      ED.Assets.draw(g, 'hoops.ball', sim.x - r, sim.y - r, r * 2, r * 2, { noLabel: true, rot: s.angle });
    });
    if (mt >= 0 && mt <= matchMs && this.canShoot(mt)) ED.Assets.draw(g, 'hoops.ball', BX - BR, BY - BR, BR * 2, BR * 2);
    this.fx.forEach(p => {                                   // sparks / dust
      g.globalAlpha = Math.max(0, 1 - p.age / p.life); g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
    if (local) {
      g.textAlign = 'left'; g.fillStyle = T.fg; g.font = 'bold 28px monospace'; g.fillText(this.score, 12, 36);
      g.font = '12px monospace'; g.fillStyle = T.dim; g.fillText(this.name, 12, 54);
      g.textAlign = 'center'; g.fillStyle = T.accent; g.font = 'bold 26px monospace';
      if (mt >= 0 && mt <= matchMs) g.fillText(Math.ceil((matchMs - mt) / 1000), W - 34, 36);
    } else {
      g.textAlign = 'left'; g.fillStyle = T.fg; g.font = 'bold 54px monospace'; g.fillText(this.score, 16, 56);
      g.font = 'bold 24px monospace'; g.fillStyle = T.dim; g.fillText(this.name, 16, 86);
    }
    this.toasts.forEach(t => { g.fillStyle = t.good ? T.good : T.bad; g.font = 'bold 22px monospace'; g.fillText(t.text, W / 2, HOOP_Y + 80 - (mt - t.t) / 14); });
    g.fillStyle = T.accent; g.font = 'bold 64px monospace';
    if (mt < 0) g.fillText(Math.ceil(-mt / 1000), W / 2, H / 2); else if (mt > matchMs) { g.font = 'bold 40px monospace'; g.fillText('BUZZER', W / 2, H / 2); }
    if (local && mt >= 0 && mt <= matchMs) { g.fillStyle = T.dim; g.font = '12px monospace'; g.fillText('flick up to shoot', W / 2, H - 14); }
  };

  ED.Games.hoops = {
    create(stage, match, cfg, cb) {
      const h = ED.h, cv1 = h('canvas', { width: W, height: H }), cv2 = h('canvas', { width: W, height: H });
      stage.append(
        h('div', { class: 'hoops-arena' },
          h('div', { class: 'hoops-frame' },
            cv1,
            h('div', { class: 'hoops-pip' }, cv2)
          )
        ),
        h('div', { class: 'hint' }, cfg.rules)
      );
      const me = new Panel(cv1, 'YOU', cfg), rival = new Panel(cv2, match.opponent.name, cfg);
      me.isLocal = true;                       // only local scores fire the screen glow
      const matchMs = cfg.matchSeconds * 1000, rnd = ED.rng(match.seed ^ 0xB07), skill = ED.CONFIG.dev.botSkill;
      let startAt = 0, raf = 0, dead = false, done = false, nextBot = 700, samples = [];

      function mtNow() { return performance.now() - startAt; }
      function pos(e) {
        const r = cv1.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height), t: performance.now() };
      }
      const down = e => { samples = [pos(e)]; cv1.setPointerCapture && cv1.setPointerCapture(e.pointerId); };
      const move = e => { if (samples.length) samples.push(pos(e)); };
      const up = e => {
        if (!samples.length) return; samples.push(pos(e));
        const end = samples[samples.length - 1], recent = samples.filter(s => end.t - s.t <= 120), a = recent[0], dt = (end.t - a.t) / 1000;
        samples = []; const mt = mtNow();
        if (dt < 0.005 || mt < 0 || mt > matchMs || !me.canShoot(mt)) return;
        const vx = (end.x - a.x) / dt, vy = (end.y - a.y) / dt, speed = Math.hypot(vx, vy);
        if (vy >= 0 || speed < 350) return;                                   // must be an upward flick
        const power = speed / IDEAL, slope = ED.clamp(vx / -vy, -0.9, 0.9);
        me.shoot(mt, power, slope);
        ED.Bus.emit('hoops:localShot', { matchId: match.matchId, t: Math.round(mt), power, slope });   // NET HOOK: send to server/opponent
      };
      cv1.addEventListener('pointerdown', down); cv1.addEventListener('pointermove', move); cv1.addEventListener('pointerup', up);

      function botShoot(mt) {                                                 // MOCK opponent. Real: apply remote {t,power,slope} events.
        const power = Math.max(0.5, 1 + ED.gauss(rnd) * (0.22 * (1 - skill) + 0.03));
        const err = ED.gauss(rnd) * (45 * (1 - skill) + 5), target = hoopXAt(cfg, mt + FLIGHT * 1000);
        rival.shoot(mt, power, (target - BX + err - (power - 1) * 60) / DIST);
      }
      function loop() {
        if (dead) return; const mt = mtNow();
        if (mt >= 0 && mt <= matchMs) while (mt >= nextBot) { botShoot(nextBot); nextBot += (1000 + rnd() * 900) / (0.7 + skill * 0.6); }
        me.update(mt); rival.update(mt); me.draw(mt, matchMs, true); rival.draw(mt, matchMs, false);
        if (!done && mt > matchMs + FLIGHT * 1000 + 600) {
          done = true; const a = me.score, b = rival.score;
          setTimeout(() => cb.onFinish({ result: a > b ? 'win' : a < b ? 'loss' : 'draw', summary: 'Final score: You ' + a + ' - ' + b + ' ' + match.opponent.name }), 400);
        }
        raf = requestAnimationFrame(loop);
      }
      return { start(at) { startAt = at; raf = requestAnimationFrame(loop); }, destroy() { dead = true; cancelAnimationFrame(raf); } };
    },
    _evaluate: evaluate    // exposed for server-side/unit testing
  };
})(window.ED);
