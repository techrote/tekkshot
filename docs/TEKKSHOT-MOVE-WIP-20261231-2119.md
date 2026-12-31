# 2026-12-31 21:19 UTC — Optional descending glide airbrake

Exact parent `4f7e5347e86a026829cf05003179e0272cfc4335`. A landing coach shows speed but the existing backward input can reverse airborne movement almost immediately. The new custom profile opt-in **Q + S airbrake** is a distinct controllable landing action. During descending Q glide with backward input, reduce incoming horizontal speed by a provisional 480 units/s², proportional to backward request; preserve its direction until zero, no reversal or steering while braking. Release S to resume ordinary Q glide and steering; release Q to drop normal. Ground and rising movement, ordinary S, default glide, verified wallslide, rocket priority remain unchanged. No hidden acceleration, path steering, OS input hook or browser shortcut change. Sustained glide-brake counts as existing Glide style only once, not a new score multiplier. Actual flight HUD describes braking and release.

Absent/false field preserves exact movement-6 identity and old replay frames/checksums, enabled custom profiles get explicit identity field; coexists with held E. Same strict profile import/local storage validates both. No change to city/world/yard geometry or shared simulation. Baseline from exact parent was captured before code modifications.

| actual spawn → run → bullet jump → descend → Q+S | 66 Hz | 100 Hz |
|---|---:|---:|
| baseline first landing tick | 130 | 198 |
| airbrake first landing tick | 130 | 198 |
| actual braking air ticks | 31 | 50 |
| normal S+Q airborne reversed | yes | yes |
| enabled S+Q airborne reversed | no | no |
| normal first landing horizontal speed | 30 | 30 |
| enabled first landing horizontal speed | 0 | 0 |
| normal landing z | -20.49 | -17.25 |
| enabled landing z | -76.67 | -74.72 |

Ordinary matched movement on real Switchyard floor. Same descent and landing time; controlled stopping while still in flight rather than backtracking. Zero falls, teleports, invalid state. Tests also use priority and input negative cases, zero speed, steering release, fixed-tick braking and shared Glide style. Focused CPU 59/59 pass; exact old default/explicit false identities/checkpoint/final hashes and new custom replay playback at both rates pass. Prior held rocket/default movement/flight HUD/combos/profiles/replays retained. Browser test authored, pending actual runtime qualification; no human feel or GPU/Windows claims.

## Browser and package qualification (same production source)

Actual Chromium 141.0.7390.0 local headless WebGL/SwiftShader on CloudPC, external requests blocked, ordinary visible keyboard/menu only. Final test at 66 and 100 Hz selected the custom airbrake, sprinted, accepted a bullet jump, aimed back toward the yard and engaged Q+S while descending. Released S, landed normally, paused, exported actual accepted browser input, independently verified full replay in Node including each braking tick and **first landing** speed, and reopened persisted option before opt-out. No state injection. Final observed runs:

| Browser witness | 66 Hz | 100 Hz |
|---|---:|---:|
| input ticks | 208 | 323 |
| brake ticks | 18 | 21 |
| first brake speed | 154.49 | 150.91 |
| last airbrake speed / actual first contact | 23.58 | 50.11 |
| replay final | `64637e8d105d33a1` | `c32ccf3b5f45e627` |
| invalid/fall/teleport/page errors | 0 | 0 |

Earlier capture at 100 Hz visibly showed the actual AIR/glide-brake state with speed 30.1 and the yard in view; the longer capture delay kept S down on landing, so later ground motion was explicitly not treated as airbrake failure. Final timed ordinary browser runs use precise replay first-contact measurement, not the post-landing UI sample; no claim of exact cross-rate timing from independently played browser inputs. Both final runs verified identity and replay. Browser evidence is automated actual input, not human play or hardware GPU.

Offline package build and bundle gate pass 275 checksummed files, local module imports, Node and Python portable servers. No deployment or native Windows/Firefox/WebGPU claims.
