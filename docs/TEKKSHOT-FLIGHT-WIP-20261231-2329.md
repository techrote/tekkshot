# Flight playground control pass — 2026-12-31 23:29 UTC

Default game-local movement now uses a separately identified flight suite. Old
movement-6 replays retain their original six input flags and state hashes;
new suite records eight flags and its explicit nested profile. Old exact yard
replays may select the retained historical scene on import. New player
control uses ordinary in-game input, with keyboard fallbacks.

* Crouch lifts the feet without a downward center teleport; a normal gravity
  drop seats the shortened shape. Standing expansion still checks real geometry.
* Enter crouch while moving to slide. Held slide uses the existing projected
  airstrafe controller on ground and in air, with zero passive ground friction.
* Crouch + jump retains the previous directional bullet blend and existing
  higher incoming speed, but raises the default minimum from 350 to 1400 u/s.
* Shift uses forward-planar 1G acceleration, ramping over 0.55 s. Airborne Space
  uses vertical 2G acceleration, ramping over 0.18 s. Each default reserve
  is independently 3 s of fixed-tick use. Grounded rearm follows sustained
  normal airborne contact; short stance drops don't reset the reserve.
* M2/right mouse locks the SR50 heading (Z fallback). M3/middle mouse or
  M4/back mouse (Q fallback) hold unlimited descent glide, settling at -22 u/s.
* W maintains earned forward overspeed without passive decay; deliberate
  reversal, release, crouch walking and real collision retain normal effects.
* E near an authored pad triggers an actual velocity launch once per fresh press;
  no teleport. Invalid, duplicate, non-unit or out-of-range pad data is rejected.
* Replay and pause preserve real fixed-step fuel/inputs; release stops thrusters
  and clears heading/slide/mouse state. UI includes tuning fields and actual fuel.
  Disable the flight-suite checkbox or use ?flight=legacy to retain old bindings.

Native focused tests at 66/100 Hz: exact linear ramp integral, independent fuel,
rearm, legs-up drop, zero-friction slide and steering, overspeed and controls,
1400 bullet, real two-axis jet, four-second glide, nearby/remote/held E,
extended replay exactness and old replay identity. All 11 new tests and 58
existing focused tests passed. Legacy movement browser witnesses explicitly
select the original profile to avoid changing their purpose.
A new browser witness exercises actual game-local controls and replay export;
actual execution requires working Chromium/Playwright. The CloudPC Chromium
wrapper lacked its executable; no browser evidence is claimed here.

The initial aiming and acceleration tuning are intentionally configurable.
A high-speed body remains subject to the existing world collision and speed limits.
