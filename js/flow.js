/* Shared match flow: lobby -> pay fee -> matchmaking -> (no players? sparring dummy) -> versus -> game -> settle -> results. */
(function (ED) {
  'use strict';
  const h = ED.h; let S = null;
  const screen = () => document.getElementById('screen'), hub = () => document.getElementById('hub');
  const sparOn = () => ED.CONFIG.sparring && ED.CONFIG.sparring.enabled;

  function lobby(s, msg) {
    const c = s.cfg, st = ED.Schedule.status(s.id);
    s.body.replaceChildren(h('div', { class: 'lobby' },
      h('h2', {}, c.title), h('p', {}, c.rules),
      h('p', { class: 'dim' }, 'Entry fee: ' + c.fee + ' ' + ED.CONFIG.currency + '  |  Rating: ' + ED.Ladder.get(s.id)),
      h('p', { class: 'dim' }, c.scheduleLabel),
      msg ? h('p', { style: 'color:var(--bad)' }, msg) : null,
      h('button', { class: 'primary', disabled: st.open ? null : 'disabled', onclick: () => find(s) }, st.open ? 'Find Match (' + c.fee + ')' : 'Closed'),
      sparOn() ? h('button', { onclick: () => sparring(s) }, 'Practice vs Sparring Dummy (free)') : null,
      sparOn() ? h('p', { class: 'dim' }, 'Sparring: no fee, no rewards, no rating change.') : null));
  }

  async function find(s) {
    if (!ED.Schedule.status(s.id).open) return lobby(s, 'This diversion just closed.');
    if (!ED.Wallet.spend(s.cfg.fee)) return lobby(s, 'Not enough ' + ED.CONFIG.currency + '.');
    let cancelled = false;
    s.body.replaceChildren(h('div', { class: 'search' }, h('h3', {}, 'Searching for opponent...'),
      h('button', { onclick: () => { cancelled = true; ED.Wallet.earn(s.cfg.fee); lobby(s); } }, 'Cancel (refund)')));
    const match = await ED.Net.findMatch(s.id, { timeoutMs: (ED.CONFIG.sparring.searchTimeoutSec || 6) * 1000 });
    if (cancelled || s.dead) return;
    if (!match) {                                           // nobody available
      ED.Wallet.earn(s.cfg.fee);                            // entry fee refunded - no real match happened
      if (!sparOn()) return lobby(s, 'No players available. Fee refunded.');
      s.body.replaceChildren(h('div', { class: 'search' }, h('h3', {}, 'No players available right now'),
        h('p', { class: 'dim' }, 'Fee refunded. Starting a free sparring match (no rewards, no rating change).')));
      await ED.Net.delay(1800); if (s.dead) return;
      return sparring(s);
    }
    versus(s, match);
  }

  function sparring(s) {
    if (!ED.Schedule.status(s.id).open) return lobby(s, 'This diversion just closed.');
    versus(s, ED.Net.sparringMatch(s.id));
  }

  async function versus(s, match) {
    s.body.replaceChildren(h('div', { class: 'vs' }, 'YOU vs ' + match.opponent.name,
      h('span', { class: 'dim' }, (match.opponent.isSparring ? 'Sparring (free, no rewards)' : 'Rating ' + match.opponent.rating) + (match.track ? '  |  ' + match.track.name : ''))));
    await ED.Net.delay(1400); if (s.dead) return;
    play(s, match);
  }

  function play(s, match) {
    const stage = h('div', { class: 'stage' }); s.body.replaceChildren(stage);
    match.startAt = performance.now() + 3500;          // shell: both clients share this; real: server-issued start time
    s.ctrl = s.mod.create(stage, match, s.cfg, { onFinish: o => finish(s, match, o) });
    s.ctrl.start(match.startAt);
  }

  function finish(s, match, o) {
    if (s.dead) return;
    if (s.ctrl) { s.ctrl.destroy(); s.ctrl = null; }
    const title = o.result === 'win' ? 'VICTORY' : o.result === 'loss' ? 'DEFEAT' : 'DRAW';
    if (match.opponent.isSparring) {                         // sparring never touches wallet / ladder / server
      s.body.replaceChildren(h('div', { class: 'results' }, h('h2', {}, title + ' (sparring)'), h('p', {}, o.summary),
        h('p', { class: 'dim' }, 'No fee, no rewards, no rating change.'),
        h('div', {}, h('button', { class: 'primary', onclick: () => sparring(s) }, 'Spar Again'), ' ',
          h('button', { onclick: () => lobby(s) }, 'Find Real Match'), ' ', h('button', { onclick: () => ED.Flow.close() }, 'Back to Arcade'))));
      return;
    }
    ED.Net.submitResult(match, o);
    const fee = s.cfg.fee; let pay = 0, score = 0.5;
    if (o.result === 'win') { pay = Math.floor(fee * 2 * (1 - ED.CONFIG.payoutRake)); score = 1; }
    else if (o.result === 'draw') pay = fee; else score = 0;
    if (pay) ED.Wallet.earn(pay);
    const lad = ED.Ladder.apply(s.id, match.opponent.rating, score);
    s.body.replaceChildren(h('div', { class: 'results' }, h('h2', {}, title), h('p', {}, o.summary),
      h('p', {}, (pay ? '+' + pay : '-' + fee) + ' ' + ED.CONFIG.currency + (o.result === 'draw' ? ' (fee refunded)' : '')),
      h('p', { class: 'dim' }, 'Rating ' + lad.rating + ' (' + (lad.delta >= 0 ? '+' : '') + lad.delta + ')'),
      h('div', {}, h('button', { class: 'primary', onclick: () => find(s) }, 'Rematch (' + fee + ')'), ' ',
        h('button', { onclick: () => ED.Flow.close() }, 'Back to Arcade'))));
  }

  ED.Flow = {
    open(id) {
      if (S) this.close();
      const s = S = { id, cfg: ED.CONFIG.games[id], mod: ED.Games[id], ctrl: null, dead: false };
      const bal = h('span', { class: 'bal' }), stat = h('span', { class: 'dim' }); s.body = h('div', { class: 'body' });
      const upd = () => { bal.textContent = ED.Wallet.get() + ' ' + ED.CONFIG.currency; };
      ED.Bus.on('wallet', upd); s.off = () => ED.Bus.off('wallet', upd); upd();
      s.timer = setInterval(() => { const x = ED.Schedule.status(id);
        stat.textContent = x.open ? (x.forced ? 'DEV OPEN' : 'Closes in ' + ED.Schedule.fmt(x.closesAt - x.now)) : 'Closed'; }, 1000);
      hub().hidden = true; screen().hidden = false;
      screen().replaceChildren(h('div', { class: 'bar' }, h('button', { onclick: () => ED.Flow.close() }, '< Arcade'),
        h('strong', {}, s.cfg.title), stat, bal), s.body);
      lobby(s);
    },
    close() {
      if (!S) return; S.dead = true; clearInterval(S.timer); S.off();
      if (S.ctrl) S.ctrl.destroy(); S = null;
      screen().hidden = true; hub().hidden = false; ED.Hub && ED.Hub.render();
    }
  };
})(window.ED);
