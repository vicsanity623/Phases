# Elden Earth - Arcade Diversions Shell (Street Hoops + Street Drag Race)

Unthemed, playable HTML/CSS/JS shell. No build step, no dependencies. **Double-click `index.html`** (works from file://).
A bottom **DEV / QA panel** lets you time-travel the clock, force-unlock games, tune bot skill/latency and top up the mock wallet.

## Files
| File | Purpose |
|---|---|
| `js/config.js` | Every tunable: fees, schedules, rake, hoops timing, full drag physics/QTE windows |
| `js/schedule.js` | Open/closed windows (UTC). Hoops: 7th of each month for 7 days. Drag: every Thursday for 24h |
| `js/hub.js` | Arcade cards + "Locked - Opens in ..." countdown. Orbital Bastion is a stub entry: mount the real launcher in `entries[0].launch` |
| `js/flow.js` | Shared match flow: lobby -> fee -> matchmaking -> versus -> game -> settle -> results/rematch |
| `js/core.js` | Utils, event bus, **MOCK** wallet / ladder / matchmaking, **asset placeholder system** |
| `js/games/hoops.js`, `drag.js` | The two games |
| `js/dev.js` + `#dev` in index.html | QA panel. Delete both for production |

## Theming (agents)
- All art goes through `ED.Assets.draw(ctx, key, x, y, w, h)`. Set `ED.Assets.set('hoops.ball', 'img/ball.png')` or edit `ED.Assets.manifest`. Keys: `hoops.bg|backboard|hoop|ball`, `drag.bg|sideline.plot|car.player|car.rival|pickup.nitro|finish|nitro.flame`.
- DOM colors: CSS variables at the top of `css/shell.css`. Canvas colors: `ED.Theme` in core.js.
- Drag `drag.sideline.plot` tiles scroll on both sides of the strip = slot for player-owned plots. `match.track` (name/lat/lng) is the slot for the MapLibre street-view scene behind `drag.bg`.
- Audio hook: listen to `ED.Bus.on('sfx', key)` (e.g. `hoops.swish`, `drag.nitro`).

## Replace the MOCKS before shipping
1. **Schedule**: server must own it. Client clock is only for the countdown UI.
2. **Wallet**: fee escrow + payout must be a server transaction (e.g. Cloud Function). Pot = 2 x fee; rake (`payoutRake`) is the sink. Draw refunds.
3. **`ED.Net.findMatch` / `submitResult`**: `findMatch` must resolve `null` when no opponent is found before `timeoutMs` (that triggers the sparring dummy). Real matchmaking returns `{matchId, seed, opponent, track, startAt}`; both clients share `seed` and a server start time.
4. **Opponent**: replace the bot. Hoops: apply remote `{t, power, slope}` shots to the rival panel (`rival.shoot`). Drag: stream remote input logs into the rival `RaceSim` (`sim.input(type, t)`).
5. **Net hooks already emitted**: `hoops:localShot`, `drag:localInput`.
6. **Ladder**: `ED.Ladder` is local Elo; swap for the seasonal ladder.

## Sparring dummy
If matchmaking finds nobody (shell: the mock queue is always empty unless the QA toggle "simulate a live opponent" is on), the entry fee is refunded and a free sparring match starts automatically. The lobby also has a "Practice vs Sparring Dummy (free)" button. Sparring never touches the wallet, ladder or server (`match.opponent.isSparring`). Dummy skill = the QA "Bot skill" slider (`ED.CONFIG.dev.botSkill`; make a real difficulty setting before launch). Toggle/timeout: `ED.CONFIG.sparring`.

## Fair-sync design
- **Hoops**: a shot outcome is a pure function `evaluate(power, slope, hoopX)` of the flick and its release time. Server re-evaluates the shot list.
- **Drag**: deterministic fixed-step sim (10 ms). Players only submit `{type, t}` with t relative to the shared green light; pickups come from the shared seed. Final times come from `RaceSim.replay(...)` (already used for the results screen), so ping can't decide the winner. The server should run the same replay (`RaceSim` is plain JS, runs in Node).

## Known shell limits
- Drag QTE tap latency compensation is not applied (add input-delay offsets or server timestamps).
- Hoops is mouse/touch flick only; tune `IDEAL` (flick speed) in hoops.js per device testing.
- Both games are fixed-size canvases scaled by CSS; layout/orientation is for the themers.
