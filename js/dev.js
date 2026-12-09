/* DEV / QA PANEL. Delete this file + <aside id="dev"> before shipping. */
(function (ED) {
  'use strict';
  const h = ED.h, S = ED.Schedule, el = document.getElementById('dev');
  const clock = h('span', { class: 'dim' });
  const upd = () => { clock.textContent = 'Sim clock: ' + new Date(S.now()).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'; ED.Hub.tick(); };
  const jump = ms => () => { S.shift(ms); upd(); };
  const toNext = id => () => { const st = S.status(id); if (st.opensAt) S.shift(st.opensAt - st.now + 1000); upd(); };
  const slider = (label, min, max, step, get, set) => {
    const v = h('span', {}, String(get())), i = h('input', { type: 'range', min, max, step, value: get() });
    i.oninput = () => { set(+i.value); v.textContent = i.value; }; return h('label', {}, label + ' ', i, ' ', v);
  };
  const force = (id, label) => { const c = h('input', { type: 'checkbox' }); c.onchange = () => { S.force(id, c.checked); upd(); }; return h('label', {}, c, ' force-open ' + label); };
  el.append(h('details', { open: 'open' }, h('summary', {}, 'DEV / QA PANEL (not for production)'),
    h('div', { class: 'row' }, clock,
      h('button', { onclick: jump(36e5) }, '+1h'), h('button', { onclick: jump(864e5) }, '+1d'), h('button', { onclick: jump(-864e5) }, '-1d'),
      h('button', { onclick: toNext('hoops') }, 'Jump to Hoops opening'), h('button', { onclick: toNext('drag') }, 'Jump to Drag opening'),
      h('button', { onclick: () => { S.resetClock(); upd(); } }, 'Reset clock')),
    h('div', { class: 'row' }, force('hoops', 'Hoops'), force('drag', 'Drag'),
      (() => { const c = h('input', { type: 'checkbox' }); c.onchange = () => { ED.CONFIG.dev.fakeLiveOpponent = c.checked; }; return h('label', {}, c, ' simulate a live opponent being found (off = nobody online -> sparring dummy)'); })(),
      h('button', { onclick: () => ED.Wallet.earn(1000) }, '+1000 wallet'), h('button', { onclick: () => ED.Wallet.reset() }, 'Reset wallet')),
    h('div', { class: 'row' },
      slider('Bot skill', 0, 1, 0.05, () => ED.CONFIG.dev.botSkill, v => ED.CONFIG.dev.botSkill = v),
      slider('Fake latency ms', 0, 2000, 50, () => ED.CONFIG.dev.fakeLatencyMs, v => ED.CONFIG.dev.fakeLatencyMs = v))));
  upd(); setInterval(upd, 1000);
})(window.ED);
