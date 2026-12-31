# Movement 13:19 — flight-readiness feedback

Independent scoped lane starting exact remote commit 22a58ec477d4384c4b19d253fefe95b06d0e9c34/source tree 151f4c95c60a6ecb0ad8710058fc4c15a68ba19e; Copper Interlock authored independently.

* Compact flight row exposes E recharge, release-to-rearm, thrust disabled, charged/airborne-only, Q descending-only/armed/gliding and the wallslide override. Charged does not assert a successful impulse: aim and momentum still determine whether the physical projection cap permits thrust.
* Derived from accepted rocket events and exact fixed-tick cadence/profile. Recovery resets cooldown; pause holds the remaining time and releases the held-input indication. New run resets the observer. Classic/replay hide it. No physics, replay, bindings, scoring, city files or route edits. The HUD is textual and does not use colour alone.
* Native 66/100 Hz actual movement ticks witness accepted rocket, recharge boundary, held/release negatives, an early rejected press, glide actual state/release, disabled thrust, and real fall recovery. Existing courier/passport/profile/replay/fullscreen/combo/movement tests retained. 61 focused native tests passed. Build and offline bundle validation passed (264 checksummed local files).
* A local Chromium keyboard smoke was attempted but Chromium executable wrapper points to absent /usr/lib/chromium/chromium; no browser launch or playtest is claimed. No use of the owner desktops, no push/deploy/merge by this lane.
