/* STREET HOOPS - real-time 1v1 flick shooter (shell, unthemed).
   Sync model: a shot's OUTCOME is a pure function of {power, slope, release time} -> evaluate().
   Clients only need to exchange shot events {t, power, slope}; the server can re-evaluate them. */
(function (ED) {
  'use strict';
  const W = 360, H = 520, HOOP_Y = 150, RIM_W = 76, BX = W / 2, BY = H - 80, BR = 24, FLIGHT = 0.75, DIST = BY - HOOP_Y, IDEAL = 1500;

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

  function Panel(canvas, name, cfg) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.name = name; this.cfg = cfg;
    this.score = 0; this.shots = []; this.last = -1e9; this.toasts = [];
  }
  Panel.prototype.canShoot = function (mt) { return mt - this.last >= this.cfg.cooldownMs; };
  Panel.prototype.shoot = function (mt, power, slope) {
    const r = evaluate(this.cfg, power, slope, hoopXAt(this.cfg, mt + FLIGHT * 1000));
    this.last = mt; this.shots.push({ t: mt, r, done: false }); ED.sfx('hoops.shoot'); return r;
  };
  Panel.prototype.update = function (mt) {
    this.shots.forEach(s => {
      if (!s.done && mt >= s.t + FLIGHT * 1000) {
        s.done = true; this.score += s.r.pts; this.toasts.push({ t: mt, text: LABEL[s.r.kind] + (s.r.pts ? ' +' + s.r.pts : ''), good: !!s.r.pts });
        ED.sfx('hoops.' + s.r.kind);
      }
    });
    this.shots = this.shots.filter(s => mt < s.t + FLIGHT * 1000 + 700);
    this.toasts = this.toasts.filter(t => mt - t.t < 900);
  };
  function ballPos(s, mt) {
    const e = (mt - s.t) / 1000, f = Math.min(e / FLIGHT, 1), r = s.r, short = r.kind === 'short';
    const tx = short ? BX + (r.x - BX) * 0.8 : r.x, ty = short ? HOOP_Y + 120 : HOOP_Y;
    let x = BX + (tx - BX) * f, y = BY + (ty - BY) * f - 280 * f * (1 - f), sc = 1 - 0.4 * f;
    if (e > FLIGHT) {
      const p = e - FLIGHT; x = tx; y = ty; sc = 0.6;
      if (r.pts) y += p * 260; else if (r.kind === 'rim') { x += (r.off >= 0 ? 1 : -1) * p * 180; y += p * 240; } else y += p * 320;
    }
    return { x, y, sc };
  }
  Panel.prototype.draw = function (mt, matchMs, local) {
    const g = this.g, T = ED.Theme, hx = hoopXAt(this.cfg, Math.max(0, mt));
    g.clearRect(0, 0, W, H); g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    ED.Assets.draw(g, 'hoops.bg', 0, 0, W, H, { noX: true });
    ED.Assets.draw(g, 'hoops.backboard', hx - 60, HOOP_Y - 80, 120, 70);
    ED.Assets.draw(g, 'hoops.hoop', hx - RIM_W / 2, HOOP_Y - 8, RIM_W, 16, { noLabel: true });
    this.shots.forEach(s => { const p = ballPos(s, mt), r = BR * p.sc; ED.Assets.draw(g, 'hoops.ball', p.x - r, p.y - r, r * 2, r * 2, { noLabel: true }); });
    if (mt >= 0 && mt <= matchMs && this.canShoot(mt)) ED.Assets.draw(g, 'hoops.ball', BX - BR, BY - BR, BR * 2, BR * 2);
    g.textAlign = 'left'; g.fillStyle = T.fg; g.font = 'bold 28px monospace'; g.fillText(this.score, 12, 36);
    g.font = '12px monospace'; g.fillStyle = T.dim; g.fillText(this.name, 12, 54);
    g.textAlign = 'center'; g.fillStyle = T.accent; g.font = 'bold 26px monospace';
    if (mt >= 0 && mt <= matchMs) g.fillText(Math.ceil((matchMs - mt) / 1000), W - 34, 36);
    this.toasts.forEach(t => { g.fillStyle = t.good ? T.good : T.bad; g.font = 'bold 22px monospace'; g.fillText(t.text, W / 2, HOOP_Y + 80 - (mt - t.t) / 14); });
    g.fillStyle = T.accent; g.font = 'bold 64px monospace';
    if (mt < 0) g.fillText(Math.ceil(-mt / 1000), W / 2, H / 2); else if (mt > matchMs) { g.font = 'bold 40px monospace'; g.fillText('BUZZER', W / 2, H / 2); }
    if (local && mt >= 0 && mt <= matchMs) { g.fillStyle = T.dim; g.font = '12px monospace'; g.fillText('flick up to shoot', W / 2, H - 14); }
  };

  ED.Games.hoops = {
    create(stage, match, cfg, cb) {
      const h = ED.h, cv1 = h('canvas', { width: W, height: H }), cv2 = h('canvas', { width: W, height: H });
      stage.append(h('div', { class: 'split' }, cv1, cv2), h('div', { class: 'hint' }, cfg.rules));
      const me = new Panel(cv1, 'YOU', cfg), rival = new Panel(cv2, match.opponent.name, cfg);
      const matchMs = cfg.matchSeconds * 1000, rnd = ED.rng(match.seed ^ 0xB07), skill = ED.CONFIG.dev.botSkill;
      let startAt = 0, raf = 0, dead = false, done = false, nextBot = 700, samples = [];

      function mtNow() { return performance.now() - startAt; }
      function pos(e) { const r = cv1.getBoundingClientRect(), k = W / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, t: performance.now() }; }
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
