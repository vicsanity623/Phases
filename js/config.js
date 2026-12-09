/* ALL tunables live here. Nothing in this file is themed. */
window.ED = window.ED || {};
ED.CONFIG = {
  currency: 'Diamonds',          // TODO: map to the real currency id used by the live economy
  startBalance: 1000,            // shell only (mock wallet)
  payoutRake: 0.10,              // % of the pot removed = the currency sink
  ranked: { start: 1000, k: 24 },

  games: {
    hoops: {
      id: 'hoops', title: 'Street Hoops',
      blurb: 'Real-time 1v1 flick-shot showdown. Most points before the buzzer wins.',
      rules: 'Flick UP on your panel to shoot. Flick speed = power, direction = aim. Swish = 3, bucket = 2. Hoop starts swaying near the end.',
      fee: 50,
      scheduleLabel: 'Opens the 7th of every month, runs 7 days (UTC)',
      schedule: { type: 'monthly', dayOfMonth: 7, durationDays: 7 },
      matchSeconds: 45, cooldownMs: 350,
      points: { swish: 3, normal: 2 },
      swayAmp: 40, swayLastSeconds: 15      // 0 amp = never sways
    },
    drag: {
      id: 'drag', title: 'Street Drag Race',
      blurb: 'Split-screen 1v1 QTE drag race. Nail the launch, time your shifts, grab nitro.',
      rules: 'Tap LAUNCH on green (not before!). SHIFT inside the bright zone of the rev bar. GRAB as nitro pickups pass - each grab banks 2s of boost. NITRO burns whatever you have banked, full gauge or not. Gas is automatic - no steering.',
      fee: 75,
      scheduleLabel: 'Opens every Thursday for 24 hours (UTC)',
      schedule: { type: 'weekly', weekday: 4, durationHours: 24 },   // 0=Sun ... 4=Thu
      distance: 800, lightsSec: 3, autoLaunchSec: 0.6, graceAfterFirstFinishSec: 8,
      launch: { perfect: 0.12, great: 0.25, good: 0.40,
                mult: { perfect: 1.10, great: 1.05, good: 1.0, slow: 0.90 },
                falseStartDelay: 0.5, falseMult: 0.8 },
      gears: [ { accel: 14, dur: 1.4 }, { accel: 12, dur: 1.6 }, { accel: 10, dur: 1.8 },
               { accel: 8, dur: 2.0 }, { accel: 6, dur: 0 } ],            // last gear: dur 0 = no more shifts
      shift: { goodFrom: 0.6, perfectFrom: 0.82, perfectTo: 0.97, perfectBoost: 2.0, earlyLoss: 2.0, lateLoss: 2.0 },
      // BOOST ECONOMY (2026-12-09): gauge is measured in SECONDS of burn time.
      // Every grab banks boostSeconds (capped at maxBoostSeconds); NITRO taps
      // burn whatever is banked - no minimum, a half-empty tank still goes.
      nitro: { pickups: 8, firstAt: 50, spacing: 100, jitter: 25,
               grabWindow: 8, perfectWindow: 3, boostSeconds: 2, maxBoostSeconds: 6,
               missLockSec: 0.4, accelMult: 1.7 }
    }
  },

  // Sparring dummy: used when matchmaking finds nobody (or the player taps Practice). Free, no rewards, no rating change.
  sparring: { enabled: true, searchTimeoutSec: 6 },

  dev: { botSkill: 0.6, fakeLatencyMs: 300,   // bot skill 0..1 (also drives the sparring dummy)
         fakeLiveOpponent: false }            // true = mock matchmaking "finds" an opponent instead of timing out
};
