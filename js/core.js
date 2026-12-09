/* Shared helpers + MOCK services. Everything marked MOCK is replaced by the live backend. */
window.ED = window.ED || {};
(function (ED) {
  'use strict';

  /* ---- Theme tokens for canvas drawing (Elden Earth palette) ---- */
  ED.Theme = { bg: '#0a0e15', fg: '#e8eef6', dim: '#8095ad', accent: '#ffd770', good: '#4fd6c4', bad: '#ff6b6b' };

  /* ---- tiny utils ---- */
  ED.h = function (tag, attrs) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (v == null) continue;                 // null/undefined = omit (e.g. disabled: st.open ? null : 'disabled')
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const c of [].slice.call(arguments, 2).flat()) { if (c == null) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
    return e;
  };
  ED.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  ED.rng = function (seed) {            // mulberry32: same seed => same sequence on every client
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  };
  ED.gauss = r => (r() + r() + r() + r() - 2) * 1.7;
  ED.store = {
    get(k, d) { try { const v = localStorage.getItem('ed_shell_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ed_shell_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  ED.toast = function (msg) {
    let t = document.getElementById('toast'); if (t) t.remove();
    t = ED.h('div', { id: 'toast' }, msg); document.body.append(t); setTimeout(() => t.remove(), 2200);
  };

  /* ---- Event bus. Hooks for sound/analytics/network: sfx, hoops:localShot, drag:localInput ---- */
  ED.Bus = (function () {
    const m = {};
    return { on(e, f) { (m[e] = m[e] || []).push(f); }, off(e, f) { m[e] = (m[e] || []).filter(x => x !== f); },
             emit(e, d) { (m[e] || []).slice().forEach(f => f(d)); } };
  })();
  ED.sfx = key => ED.Bus.emit('sfx', key);          // e.g. 'hoops.swish', 'drag.nitro' - wire audio here

  /* ---- MOCK wallet: replace with the live currency service (spend must be transactional/server-side) ---- */
  ED.Wallet = {
    get() { return ED.store.get('wallet', ED.CONFIG.startBalance); },
    set(v) { ED.store.set('wallet', v); ED.Bus.emit('wallet'); },
    spend(n) { const b = this.get(); if (b < n) return false; this.set(b - n); return true; },
    earn(n) { this.set(this.get() + n); },
    reset() { this.set(ED.CONFIG.startBalance); }
  };

  /* ---- MOCK ranked ladder (Elo). Replace with seasonal ladder service ---- */
  ED.Ladder = {
    get(id) { return ED.store.get('rating_' + id, ED.CONFIG.ranked.start); },
    apply(id, oppRating, score) {
      const me = this.get(id), e = 1 / (1 + Math.pow(10, (oppRating - me) / 400));
      const delta = Math.round(ED.CONFIG.ranked.k * (score - e)); ED.store.set('rating_' + id, me + delta);
      return { delta, rating: me + delta };
    }
  };

  /* ---- ASSET PLACEHOLDERS ----
     Every visual in both games goes through ED.Assets.draw(ctx, key, x, y, w, h).
     Until a key has a `src`, a labeled gray box is drawn. Theme by setting src (or edit manifest). */
  ED.Assets = {
    manifest: {
      'hoops.bg': {}, 'hoops.backboard': {}, 'hoops.hoop': {}, 'hoops.ball': { shape: 'circle' },
      'drag.bg': {}, 'drag.sideline.plot': {}, 'drag.car.player': {}, 'drag.car.rival': {},
      'drag.pickup.nitro': { shape: 'circle' }, 'drag.finish': {}, 'drag.nitro.flame': {}
    },
    _imgs: {},
    set(key, src) { (this.manifest[key] = this.manifest[key] || {}).src = src; delete this._imgs[key]; },
    _img(key) {
      const m = this.manifest[key]; if (!m || !m.src) return null;
      if (!this._imgs[key]) { const i = new Image(); i.src = m.src; this._imgs[key] = i; }
      return this._imgs[key];
    },
    draw(g, key, x, y, w, h, o) {
      o = o || {}; const T = ED.Theme, m = this.manifest[key] || {}, img = this._img(key);
      if (img && img.complete && img.naturalWidth) { g.drawImage(img, x, y, w, h); return; }
      g.save(); g.lineWidth = 1.5; g.strokeStyle = o.stroke || T.dim; g.fillStyle = o.fill || 'rgba(128,133,143,.16)';
      if (m.shape === 'circle') { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); g.stroke(); }
      else { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
        if (!o.noX) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); } }
      if (!o.noLabel && w > 40) { g.fillStyle = T.dim; g.font = '10px monospace'; g.textAlign = 'center'; g.fillText(key, x + w / 2, y + h / 2 + 3); }
      g.restore();
    }
  };

  /* ---- MOCK matchmaking/netcode. The real service must implement the same two calls. ----
     findMatch -> { matchId, seed, opponent:{id,name,rating,isBot}, track? }   (seed shared by both clients)
     submitResult -> server verifies (drag: replays the input log) and returns the authoritative outcome. */
  ED.Net = {
    delay(ms) { return new Promise(r => setTimeout(r, ms)); },
    async findMatch(gameId, o) {            // resolves null when nobody is available before the timeout
      if (!ED.CONFIG.dev.fakeLiveOpponent) { await this.delay((o && o.timeoutMs) || 6000); return null; }   // MOCK: empty queue
      await this.delay(1200 + Math.random() * 1000);
      const seed = (Math.random() * 4294967295) >>> 0, mine = ED.Ladder.get(gameId);
      return { matchId: 'm_' + seed.toString(36), gameId, seed, track: this.track(seed),
               opponent: { id: 'bot', name: 'Rival ' + (100 + seed % 900), rating: Math.round(mine + (Math.random() - .5) * 140), isBot: true } };
    },
    sparringMatch(gameId) {                  // local-only match vs the dummy; never touches the server/ladder/wallet
      const seed = (Math.random() * 4294967295) >>> 0;
      return { matchId: 'sparring_' + seed.toString(36), gameId, seed, track: this.track(seed),
               opponent: { id: 'dummy', name: 'Sparring Dummy', rating: ED.Ladder.get(gameId), isBot: true, isSparring: true } };
    },
    track(seed) {
      const t = [ { name: 'Times Square, NY (placeholder)', lat: 40.758, lng: -73.9855 }, { name: 'Street B (placeholder)' }, { name: 'Street C (placeholder)' } ];
      return t[seed % t.length];
    },
    async submitResult(match, payload) { await this.delay(ED.CONFIG.dev.fakeLatencyMs); return { ok: true }; }
  };

  ED.Games = {};   // each game registers ED.Games[id] = { create(stage, match, cfg, cb) -> {start, destroy} }
})(window.ED);
