/* Opening-window logic. UTC based. In production the SERVER must own this (never trust client clock). */
(function (ED) {
  'use strict';
  const DAY = 864e5, HOUR = 36e5;
  let offset = 0; const forced = {};

  function startsAround(s, t) {
    const d = new Date(t), out = [];
    if (s.type === 'monthly') {
      for (let k = -2; k <= 2; k++) out.push(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, s.dayOfMonth));
    } else {   // weekly
      const day0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      const s0 = day0 - ((d.getUTCDay() - s.weekday + 7) % 7) * DAY;
      for (let k = -2; k <= 3; k++) out.push(s0 + k * 7 * DAY);
    }
    return out.sort((a, b) => a - b);
  }

  ED.Schedule = {
    now() { return Date.now() + offset; },
    shift(ms) { offset += ms; },
    resetClock() { offset = 0; },
    force(id, on) { forced[id] = !!on; },
    isForced(id) { return !!forced[id]; },
    status(id, atMs) {
      const s = ED.CONFIG.games[id].schedule, t = atMs == null ? this.now() : atMs;
      const dur = s.durationDays ? s.durationDays * DAY : s.durationHours * HOUR;
      const starts = startsAround(s, t), cur = starts.find(x => t >= x && t < x + dur), next = starts.find(x => x > t);
      return { open: !!forced[id] || !!cur, forced: !!forced[id], now: t, closesAt: cur ? cur + dur : null, opensAt: next };
    },
    fmt(ms) {
      ms = Math.max(0, ms); const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
        m = Math.floor(s % 3600 / 60), sec = s % 60;
      return (d ? d + 'd ' : '') + (d || h ? h + 'h ' : '') + m + 'm ' + String(sec).padStart(2, '0') + 's';
    }
  };
})(window.ED);
