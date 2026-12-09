/* Arcade hub: registry of entries. Register the existing Orbital Bastion here (mount point). */
(function (ED) {
  'use strict';
  const h = ED.h;
  ED.Hub = {
    entries: [
      { id: 'bastion', title: 'Orbital Bastion', blurb: 'Existing single-player offline game (no rewards).',
        alwaysOpen: true, launch() { ED.toast('Mount the existing Orbital Bastion launcher here.'); } },
      { id: 'hoops' }, { id: 'drag' }
    ],
    els: {},
    render() {
      const root = document.getElementById('cards'); root.replaceChildren(); this.els = {};
      this.entries.forEach(e => {
        const cfg = ED.CONFIG.games[e.id] || e, status = h('div', { class: 'status' }), btn = h('button', { class: 'primary' }, 'Play');
        btn.onclick = () => e.launch ? e.launch() : ED.Flow.open(e.id);
        const card = h('article', { class: 'card' }, h('h3', {}, cfg.title), h('p', {}, cfg.blurb), status,
          cfg.scheduleLabel ? h('p', {}, cfg.scheduleLabel) : null,
          cfg.fee ? h('p', {}, 'Entry: ' + cfg.fee + ' ' + ED.CONFIG.currency) : null, btn);
        root.append(card); this.els[e.id] = { card, status, btn };
      });
      this.tick();
    },
    tick() {
      this.entries.forEach(e => {
        const x = this.els[e.id]; if (!x) return;
        let open = true, txt = 'Open - always available';
        if (!e.alwaysOpen) {
          const st = ED.Schedule.status(e.id); open = st.open;
          txt = st.open ? (st.forced ? 'Open (dev override)' : 'Open - Closes in ' + ED.Schedule.fmt(st.closesAt - st.now))
                        : 'Locked - Opens in ' + ED.Schedule.fmt(st.opensAt - st.now);
        }
        x.status.textContent = txt; x.card.className = 'card ' + (open ? 'open' : 'locked');
        x.btn.disabled = !open; x.btn.textContent = open ? 'Play' : 'Locked';
      });
      const b = document.getElementById('hubBal'); if (b) b.textContent = ED.Wallet.get() + ' ' + ED.CONFIG.currency;
    }
  };
  ED.Bus.on('wallet', () => ED.Hub.tick());
  ED.Hub.render(); setInterval(() => ED.Hub.tick(), 1000);
})(window.ED);
